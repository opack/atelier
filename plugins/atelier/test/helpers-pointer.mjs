import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { commit, git, makeRepository, runCli, temporaryDirectory, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'

// ---------- pointer : use ----------

// The pointer file of the working copy, null when absent.
const pointerOf = (directory) => {
  const path = join(directory, '.atelier', 'pointer.json')
  return existsSync(path) ? readFileSync(path, 'utf8') : null
}
const specPathOf = (directory, id) => join(workItemDirectoryOf(directory, id), 'spec.md')
const specOf = (directory, id) => (existsSync(specPathOf(directory, id)) ? readFileSync(specPathOf(directory, id), 'utf8') : null)

// A repository on `main` whose remote `origin` is itself, `origin/main` known.
function repositoryWithOrigin() {
  const directory = makeRepository('main')
  git(directory, 'remote', 'add', 'origin', directory)
  git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
  return directory
}

// Creates `branch` from `from` with the `specs` committed on it (declaring `branch` unless they set it),
// and leaves it checked out.
function branchWith(directory, branch, specs, from = 'main') {
  git(directory, 'switch', '-q', '-c', branch, from)
  specs.forEach((spec) => writeWorkItem(directory, spec))
  git(directory, 'add', '-A')
  commit(directory, `docs(work-items): specs on ${branch}`)
}

// Commits a change of the folder of work item `id` (a note file) on the current branch.
function touchWorkItem(directory, id, text = 'note\n') {
  writeFileSync(join(workItemDirectoryOf(directory, id), 'notes.md'), text)
  git(directory, 'add', '-A')
  commit(directory, `docs(work-items): [${id}] notes`)
}

// A `use` (or `move`) expected to be refused: non-zero exit, a message of atelier, no actions given, pointer
// and spec unchanged.
function assertRefused(directory, id, run, { pointer = null, spec = null } = {}) {
  assert.notEqual(run.status, 0, run.output)
  assert.match(run.output, /atelier : /)
  assert.doesNotMatch(run.stdout, /actions/)
  assert.doesNotMatch(run.output, /TypeError|Cannot read|undefined/)
  assert.equal(pointerOf(directory), pointer, 'pointeur intact')
  assert.equal(specOf(directory, id), spec, 'spec intacte')
}

export { pointerOf, specPathOf, specOf, repositoryWithOrigin, branchWith, touchWorkItem, assertRefused }

// ---------- pointer : move ----------

// The decisions.md of work item `id`, its path and its text (null when absent).
const decisionsPathOf = (directory, id) => join(workItemDirectoryOf(directory, id), 'decisions.md')
const decisionsOf = (directory, id) => (existsSync(decisionsPathOf(directory, id)) ? readFileSync(decisionsPathOf(directory, id), 'utf8') : null)

export { decisionsPathOf, decisionsOf }

// ---------- pointer : fetch of the remote ----------

// A clone of a bare repository made from a fresh one (its remote named `remote`), on `main`: the remote is distinct from
// the working copy, as in a session that has just cloned the project. → the path of the clone.
function clonedRepository(remote = 'origin') {
  const parent = temporaryDirectory('atelier-clone-')
  git(parent, 'clone', '-q', '--bare', makeRepository('main'), 'origin.git')
  git(parent, 'clone', '-q', '-o', remote, 'origin.git', 'clone')
  return join(parent, 'clone')
}

// An empty bare repository, to serve as a remote. → its path, with `/` as separator.
function bareRepository() {
  const parent = temporaryDirectory('atelier-bare-')
  git(parent, 'init', '-q', '--bare', 'remote.git')
  return join(parent, 'remote.git').replaceAll('\\', '/')
}

// Pushes `branch` to `remote`, then forgets it in `directory` (local branch and remote ref): the branch lives only on
// the remote, not yet fetched. `directory` must be on another branch.
function onRemoteOnly(directory, branch, remote = 'origin') {
  git(directory, 'push', '-q', remote, branch)
  git(directory, 'branch', '-q', '-D', branch)
  git(directory, 'update-ref', '-d', `refs/remotes/${remote}/${branch}`)
}

// A witness of the fetches: branch `temoin` (at main) pushed to `remote` and forgotten in `directory`. Its remote ref appears only
// if `remote` is fetched (see knowsRef).
function fetchWitness(directory, remote = 'origin') {
  git(directory, 'branch', 'temoin', 'main')
  onRemoteOnly(directory, 'temoin', remote)
}

// Whether the remote ref `ref` (`origin/temoin`) exists in `directory`.
const knowsRef = (directory, ref) => git(directory, 'for-each-ref', '--format=%(refname)', `refs/remotes/${ref}`).trim() !== ''

// Runs `atelier <args>` in `directory` (`env` added) with its git processes traced (GIT_TRACE2_EVENT): → { run, fetches },
// one entry per `git fetch` process: `args` (from `fetch` on) and `prompt`, the GIT_TERMINAL_PROMPT it saw (null: unset).
function tracedRun(directory, args, env = {}) {
  const traces = temporaryDirectory('atelier-fetch-trace-')
  const run = runCli(directory, args, { ...env, GIT_TRACE2_EVENT: traces, GIT_TRACE2_ENV_VARS: 'GIT_TERMINAL_PROMPT' })
  const files = (folder) => readdirSync(folder, { withFileTypes: true })
    .flatMap((entry) => (entry.isDirectory() ? files(join(folder, entry.name)) : [join(folder, entry.name)]))
  const events = files(traces).flatMap((file) => readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)))
  const prompt = (sid) => events.find((event) => event.event === 'def_param' && event.sid === sid && event.param === 'GIT_TERMINAL_PROMPT')?.value ?? null
  const fetches = events
    .filter((event) => event.event === 'start' && event.argv?.includes('fetch'))
    .map((start) => ({ args: start.argv.slice(start.argv.indexOf('fetch')), prompt: prompt(start.sid) }))
  return { run, fetches }
}

export { bareRepository, clonedRepository, fetchWitness, knowsRef, onRemoteOnly, tracedRun }
