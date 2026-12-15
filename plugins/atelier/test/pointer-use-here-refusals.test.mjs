import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { assertRefused, atelierRun, branchWith, commit, git, makeRepository, pointerOf, repositoryWithOrigin, specOf, specPathOf, touchWorkItem } from './helpers.mjs'

// Refusals of `atelier use <ID> --here` (FEAT-119, slice 3): nothing is written.

const use = (directory, ...args) => atelierRun(directory, 'use', ...args)

describe('atelier use --here: refusals', () => {
  it('branche courante égale à la branche par défaut : refus [FEAT-119 AC-18]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', 'main')
    git(directory, 'merge', '-q', '--ff-only', 'feat/x')
    const spec = specOf(directory, 'FEAT-1')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', run, { spec })
    assert.match(run.output, /\bmain\b/)

    // With a remote: the default branch is the one of the rule of the remote (origin/HEAD → main).
    const withOrigin = repositoryWithOrigin()
    branchWith(withOrigin, 'feat/x', [{ id: 'FEAT-1' }])
    git(withOrigin, 'switch', '-q', 'main')
    git(withOrigin, 'merge', '-q', '--ff-only', 'feat/x')
    git(withOrigin, 'update-ref', 'refs/remotes/origin/main', 'main')
    git(withOrigin, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main')
    assertRefused(withOrigin, 'FEAT-1', use(withOrigin, 'FEAT-1', '--here', '--json'), { spec: specOf(withOrigin, 'FEAT-1') })
  })

  it('branche courante égale à la branche par défaut et en retard sur la version officielle : refus, jamais d’avance rapide de la branche par défaut [FEAT-119 AC-18]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', 'main')
    const head = git(directory, 'rev-parse', 'HEAD').trim()

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', run)
    assert.doesNotMatch(run.stdout, /--ff-only/)
    assert.equal(git(directory, 'rev-parse', 'HEAD').trim(), head)
  })

  it('la branche par défaut vient de la règle du remote, pas de son nom : refus sur develop (origin/HEAD), fork accepté sur une branche locale main [FEAT-119 AC-18]', () => {
    const directory = repositoryWithOrigin()
    git(directory, 'branch', 'develop')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }], 'develop')
    git(directory, 'switch', '-q', 'develop')
    git(directory, 'merge', '-q', '--ff-only', 'feat/x')
    git(directory, 'update-ref', 'refs/remotes/origin/develop', 'develop')
    git(directory, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop')
    const spec = specOf(directory, 'FEAT-1')

    assertRefused(directory, 'FEAT-1', use(directory, 'FEAT-1', '--here', '--json'), { spec })

    git(directory, 'switch', '-q', 'main')
    git(directory, 'merge', '-q', '--ff-only', 'feat/x')
    const accepted = use(directory, 'FEAT-1', '--here', '--json')
    assert.equal(accepted.status, 0, accepted.output)
    assert.equal(JSON.parse(accepted.stdout).actions, undefined)
    assert.deepEqual(JSON.parse(pointerOf(directory)), { main: 'FEAT-1' })
  })

  it('X clos dans l’arbre courant : refus [FEAT-119 AC-18]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1', status: 'done' }])
    git(directory, 'switch', '-q', '-c', 'fork')
    const spec = specOf(directory, 'FEAT-1')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', run, { spec })
    assert.match(run.output, /clos/)
  })

  it('branche officielle ambiguë : refus qui liste les candidates [FEAT-119 AC-18]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/a', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/b')
    const path = specPathOf(directory, 'FEAT-1')
    writeFileSync(path, readFileSync(path, 'utf8').replace('branch: feat/a', 'branch: feat/b'))
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] branch feat/b')
    git(directory, 'switch', '-q', 'feat/a')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', '-c', 'fork', 'feat/a~1')
    const spec = specOf(directory, 'FEAT-1')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', run, { spec })
    assert.match(run.output, /feat\/a/)
    assert.match(run.output, /feat\/b/)
  })

  it('branche officielle introuvable : refus [FEAT-119 AC-18]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'fork', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }])
    const spec = specOf(directory, 'FEAT-1')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', run, { spec })
    assert.match(run.output, /introuvable/)
  })

  it('versions de X sur b et sur r/b divergentes : refus qui propose de fusionner r/b dans b [FEAT-119 AC-18]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'fork')
    touchWorkItem(directory, 'FEAT-1', 'distante\n')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    touchWorkItem(directory, 'FEAT-1', 'locale\n')
    git(directory, 'switch', '-q', 'fork')
    const spec = specOf(directory, 'FEAT-1')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', run, { spec })
    assert.match(run.output, /fusionne origin\/feat\/x dans feat\/x/i)
  })
})
