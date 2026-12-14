import assert from 'node:assert/strict'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierRun, commit, git, makeRepository, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'

// `atelier use` when the current branch is the official one but behind its remote ref (FEAT-119, AC-32):
// a refusal exits non-zero and writes nothing.

const use = (directory, ...args) => atelierRun(directory, 'use', ...args)

const pointerOf = (directory) => {
  const path = join(directory, '.atelier', 'pointer.json')
  return existsSync(path) ? readFileSync(path, 'utf8') : null
}
const specPathOf = (directory, id) => join(workItemDirectoryOf(directory, id), 'spec.md')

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

// A `use` expected to be refused: non-zero exit, no actions given, pointer and spec unchanged.
function assertRefused(directory, id, run, { pointer = null, spec = null } = {}) {
  assert.notEqual(run.status, 0, run.output)
  assert.doesNotMatch(run.stdout, /actions/)
  assert.doesNotMatch(run.output, /TypeError|Cannot read|undefined/)
  assert.equal(pointerOf(directory), pointer, 'pointeur intact')
  const path = specPathOf(directory, id)
  assert.equal(existsSync(path) ? readFileSync(path, 'utf8') : null, spec, 'spec intacte')
}

describe('atelier use: the current branch behind its remote', () => {
  it('X absent de l’arbre courant mais déclaré sur origin/<branche courante> : refus propre, rien n’est écrit [FEAT-119 AC-32]', () => {
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'origin', directory)
    git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')

    const run = use(directory, 'FEAT-1', '--json')
    assert.notEqual(run.status, 0, run.output)
    assert.match(run.output, /atelier : .*FEAT-1/)
    assert.doesNotMatch(run.output, /TypeError|Cannot read|undefined/)
    assert.doesNotMatch(run.stdout, /actions/)
    assert.equal(pointerOf(directory), null, 'pointeur intact')
  })

  it('branche officielle égale à la branche courante, version officielle portée seulement par r/b : refuse en proposant de fusionner r/b dans b, X absent ou présent dans l’arbre [FEAT-119 AC-32]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')

    const absent = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', absent)
    assert.match(absent.output, /fusionne origin\/feat\/x dans feat\/x/i)

    git(directory, 'reset', '-q', '--hard', 'origin/feat/x')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    const spec = readFileSync(specPathOf(directory, 'FEAT-1'), 'utf8')
    const present = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', present, { spec })
    assert.match(present.output, /fusionne origin\/feat\/x dans feat\/x/i)
  })

  it('b en retard sur r/b d’un commit hors de X : b contient la version officielle, X est rattaché [FEAT-119 AC-32]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    writeFileSync(join(directory, 'app.js'), '\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')

    const run = use(directory, 'FEAT-1', '--json')
    assert.equal(run.status, 0, run.output)
    assert.doesNotMatch(run.output, /[Ff]usionne/)
    assert.equal(JSON.parse(run.stdout).actions, undefined)
    assert.deepEqual(JSON.parse(pointerOf(directory)), { 'feat/x': 'FEAT-1' })
  })

  it('branche officielle courante à jour avec r/b, dossier de X supprimé sur le disque sans commit : refus « absent », sans proposer de fusion [FEAT-119 AC-32]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    rmSync(workItemDirectoryOf(directory, 'FEAT-1'), { recursive: true, force: true })

    const run = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', run)
    assert.match(run.output, /absent de l’arbre courant/)
    assert.doesNotMatch(run.output, /[Ff]usionne/)
  })
})
