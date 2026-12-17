import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { commit, git, makeRepository, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'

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
