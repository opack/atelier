import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { atelierRun, commit, git, makeRepository, writeWorkItem } from './helpers.mjs'
import { assertRefused, branchWith, pointerOf, repositoryWithOrigin, specOf, specPathOf, touchWorkItem } from './helpers-pointer.mjs'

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

  it('branche par défaut qui est la branche officielle de X : pas de refus, use X --here équivaut à use X [FEAT-119 AC-16, AC-18]', () => {
    // X declared on main, main being the default branch: by itself, then by the rule of the remote (origin/HEAD).
    const onMain = (directory) => {
      writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: 'main' } })
      git(directory, 'add', '-A')
      commit(directory, 'docs(work-items): [FEAT-1] spec on main')
      return directory
    }
    const withOrigin = () => {
      const directory = onMain(repositoryWithOrigin())
      git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
      git(directory, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main')
      return directory
    }
    for (const repository of [() => onMain(makeRepository('main')), withOrigin]) {
      const here = repository()
      const plain = repository()
      const before = specOf(here, 'FEAT-1')

      const withHere = use(here, 'FEAT-1', '--here', '--json')
      const without = use(plain, 'FEAT-1', '--json')
      assert.equal(withHere.status, 0, withHere.output)
      assert.equal(without.status, 0, without.output)
      const relative = (run, directory) => {
        const result = JSON.parse(run.stdout)
        assert.equal(result.spec.path, specPathOf(directory, 'FEAT-1'))
        return { ...result, spec: { ...result.spec, path: null } }
      }
      assert.deepEqual(relative(withHere, here), relative(without, plain))
      assert.equal(JSON.parse(withHere.stdout).actions, undefined, 'aucune action git')
      assert.deepEqual(JSON.parse(pointerOf(here)), { main: 'FEAT-1' })
      assert.equal(specOf(here, 'FEAT-1'), before, 'spec intacte')
      assert.equal(withHere.stderr, without.stderr)
    }
  })

  it('branche par défaut où branch: dit main mais branche officielle ailleurs : refus, jamais d’avance rapide de la branche par défaut [FEAT-119 AC-18]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: 'main' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] spec on main')
    branchWith(directory, 'feat/y', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', 'main')
    const head = git(directory, 'rev-parse', 'HEAD').trim()
    const spec = specOf(directory, 'FEAT-1')

    // Witness: the official branch of X is feat/y.
    const plain = use(directory, 'FEAT-1', '--json')
    assert.equal(plain.status, 0, plain.output)
    assert.deepEqual(JSON.parse(plain.stdout).actions, [['switch', 'feat/y']])

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', run, { spec })
    assert.match(run.output, /\bmain\b/)
    assert.doesNotMatch(run.stdout, /--ff-only/)
    assert.equal(git(directory, 'rev-parse', 'HEAD').trim(), head)
  })

  it('branche par défaut qui est la branche officielle de X mais en retard sur origin/main : refus comme use X, sans avance rapide [FEAT-119 AC-16, AC-18]', () => {
    const directory = repositoryWithOrigin()
    writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: 'main' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] spec on main')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'update-ref', 'refs/remotes/origin/main', 'HEAD')
    git(directory, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    const head = git(directory, 'rev-parse', 'HEAD').trim()
    const spec = specOf(directory, 'FEAT-1')

    const withHere = use(directory, 'FEAT-1', '--here', '--json')
    const without = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', withHere, { spec })
    assert.doesNotMatch(withHere.stdout, /--ff-only/)
    assert.match(withHere.output, /fusionne origin\/main dans main/i)
    assert.equal(withHere.status, without.status)
    assert.equal(withHere.stderr, without.stderr)
    assert.equal(git(directory, 'rev-parse', 'HEAD').trim(), head)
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

  it('branche par défaut qui est la branche officielle de X, versions de X sur main et origin/main divergentes : refus comme use X, qui propose de fusionner origin/main dans main [FEAT-119 AC-16, AC-18]', () => {
    const directory = repositoryWithOrigin()
    writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: 'main' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] spec on main')
    touchWorkItem(directory, 'FEAT-1', 'distante\n')
    git(directory, 'update-ref', 'refs/remotes/origin/main', 'HEAD')
    git(directory, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    touchWorkItem(directory, 'FEAT-1', 'locale\n')
    const head = git(directory, 'rev-parse', 'HEAD').trim()
    const spec = specOf(directory, 'FEAT-1')

    const withHere = use(directory, 'FEAT-1', '--here', '--json')
    const without = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', withHere, { spec })
    assert.doesNotMatch(withHere.stdout, /--ff-only/)
    assert.match(withHere.output, /fusionne origin\/main dans main/i)
    assert.match(withHere.output, /diverg/)
    assert.equal(withHere.status, without.status)
    assert.equal(withHere.stderr, without.stderr)
    assert.equal(git(directory, 'rev-parse', 'HEAD').trim(), head)
  })
})
