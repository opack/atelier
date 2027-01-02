import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { commit, git, makeRepository, pointTo, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// `atelier base --json` without a merge base (TEC-96, slices 3 to 5): `base.error.reason`
// merge-base-missing when HEAD has no common ancestor with `base.ref` (contract in
// integration-base.test.mjs). The message names the ref (short name) and advises
// `git fetch --unshallow` only in a shallow clone.

function commitAll(directory, subject = 'docs(work-items): chantiers') {
  git(directory, 'add', '-A')
  commit(directory, subject)
}

// A bare repository declared as the remote `name` of `directory`.
function addRemote(directory, name) {
  const bare = temporaryDirectory(`atelier-tec96-${name}-`)
  git(bare, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', name, bare)
}

// Pushes `refspecs` to `name`, then fetches it.
function push(directory, name, ...refspecs) {
  git(directory, 'push', '-q', name, ...refspecs)
  git(directory, 'fetch', '-q', name)
}

// `atelier base --json <options>` in `directory`: parsed, exit code 0 checked.
function baseOf(directory, ...options) {
  const run = atelierWithEnv(directory, {}, 'base', '--json', ...options)
  assert.equal(run.status, 0, run.output)
  return JSON.parse(run.stdout)
}

describe('atelier base --json: no merge base', () => {
  it('branche par défaut sans ancêtre commun avec HEAD : pas de ref, l’erreur merge-base-missing nomme la ref, pas de base de fusion [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-3-x')
    writeWorkItem(directory, { id: 'FEAT-3', tdd: 'yes' })
    commitAll(directory, 'docs(work-items): [FEAT-3] spec')
    pointTo(directory, 'FEAT-3')
    // origin/main holds a history unrelated to HEAD (no common ancestor).
    git(directory, 'switch', '-q', '--orphan', 'unrelated')
    commit(directory, 'chore: unrelated history')
    push(directory, 'origin', 'unrelated:main')
    git(directory, 'switch', '-q', '-f', 'feat/FEAT-3-x')

    const result = baseOf(directory)
    assert.equal(result.base.branch, 'main')
    assert.equal(result.base.remote, 'origin')
    assert.equal(result.base.ref, null)
    assert.equal(result.base.error.reason, 'merge-base-missing')
    assert.match(result.base.error.message, /origin\/main/)
    assert.equal(result.mergeBase, null)
  })

  it('clone superficiel où HEAD et la branche par défaut n’ont pas d’ancêtre commun récupéré : merge-base-missing, le message conseille git fetch --unshallow [TEC-96 AC-2]', () => {
    const source = makeRepository('main')
    git(source, 'switch', '-q', '-c', 'feat/FEAT-3-x')
    writeWorkItem(source, { id: 'FEAT-3', tdd: 'yes' })
    commitAll(source, 'docs(work-items): [FEAT-3] spec')
    git(source, 'switch', '-q', 'main')
    commit(source, 'chore: main moves on')
    // Only the tip of main and of the branch: their common ancestor is not fetched.
    const directory = temporaryDirectory('atelier-tec96-shallow-')
    git(directory, 'clone', '-q', '--depth', '1', '--branch', 'main', `file://${source}`, '.')
    git(directory, 'fetch', '-q', '--depth', '1', 'origin', 'feat/FEAT-3-x:refs/remotes/origin/feat/FEAT-3-x')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-3-x', 'origin/feat/FEAT-3-x')
    pointTo(directory, 'FEAT-3')

    const result = baseOf(directory)
    assert.equal(result.base.ref, null)
    assert.equal(result.base.error.reason, 'merge-base-missing')
    assert.match(result.base.error.message, /origin\/main/)
    assert.match(result.base.error.message, /git fetch --unshallow/)
    assert.equal(result.mergeBase, null)
  })

  it('enfant d’un EPIC dont la branche d’intégration n’a aucun ancêtre commun avec HEAD : merge-base-missing nomme sa ref courte, sans --unshallow hors clone superficiel [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    writeWorkItem(directory, { id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: 'epic/EPIC-1-x' } })
    commitAll(directory, 'docs(work-items): [EPIC-1] spec')
    push(directory, 'origin', 'main')
    // The integration branch on the remote holds a history unrelated to HEAD.
    git(directory, 'switch', '-q', '--orphan', 'unrelated')
    writeWorkItem(directory, { id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: 'epic/EPIC-1-x' } })
    commitAll(directory, 'docs(work-items): [EPIC-1] unrelated')
    push(directory, 'origin', 'unrelated:epic/EPIC-1-x')
    git(directory, 'switch', '-q', '-f', '-c', 'feat/FEAT-2-x', 'main')
    git(directory, 'branch', '-q', '-D', 'unrelated')
    writeWorkItem(directory, { id: 'FEAT-2', tdd: 'yes', relations: { rel_parent: 'EPIC-1' } })
    commitAll(directory, 'docs(work-items): [FEAT-2] spec')
    pointTo(directory, 'FEAT-2')

    const result = baseOf(directory)
    assert.equal(result.epic, 'EPIC-1')
    assert.equal(result.base.branch, 'epic/EPIC-1-x')
    assert.equal(result.base.ref, null)
    assert.equal(result.base.error.reason, 'merge-base-missing')
    assert.match(result.base.error.message, /origin\/epic\/EPIC-1-x/)
    assert.doesNotMatch(result.base.error.message, /refs\/|unshallow/)
    assert.equal(result.mergeBase, null)
  })
})
