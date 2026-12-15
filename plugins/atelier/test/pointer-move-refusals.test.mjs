import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { describe, it } from 'node:test'
import { assertRefused, atelierRun, branchWith, commit, decisionsOf, git, makeRepository, repositoryWithOrigin, specOf, specPathOf, temporaryDirectory, touchWorkItem } from './helpers.mjs'

// Refusals of `atelier move <ID> [branch]` (FEAT-119, slice 5): a non-zero exit, nothing written (spec, decisions.md,
// pointer), no git action given nor run.

const move = (directory, ...args) => atelierRun(directory, 'move', ...args)
const currentOf = (directory) => git(directory, 'rev-parse', '--abbrev-ref', 'HEAD').trim()
const headOf = (directory) => git(directory, 'rev-parse', 'HEAD').trim()

// Runs `atelier move FEAT-1 <args> --json` and asserts it is refused without writing anything; → the run.
function refusedMove(directory, ...args) {
  const before = { head: headOf(directory), branch: currentOf(directory), spec: specOf(directory, 'FEAT-1'), decisions: decisionsOf(directory, 'FEAT-1') }
  const run = move(directory, 'FEAT-1', ...args, '--json')
  assertRefused(directory, 'FEAT-1', run, { spec: before.spec })
  assert.equal(decisionsOf(directory, 'FEAT-1'), before.decisions, 'decisions.md intact')
  assert.equal(headOf(directory), before.head, 'HEAD intacte')
  assert.equal(currentOf(directory), before.branch, 'aucune bascule')
  return run
}

describe('atelier move: target that cannot become the official branch', () => {
  it('cible égale à la branche par défaut, courante ou donnée : refus [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', 'main')
    git(directory, 'merge', '-q', '--ff-only', 'feat/x')

    const current = refusedMove(directory)
    assert.match(current.output, /\bmain\b/)
    assert.match(current.output, /par défaut/)

    git(directory, 'switch', '-q', '-c', 'feat/y')
    const given = refusedMove(directory, 'main')
    assert.match(given.output, /\bmain\b/)
    assert.match(given.output, /par défaut/)
  })

  it('la branche par défaut vient de la règle du remote, pas de son nom : refus vers develop (origin/HEAD) [FEAT-119 AC-23]', () => {
    const directory = repositoryWithOrigin()
    git(directory, 'branch', 'develop')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }], 'develop')
    git(directory, 'switch', '-q', 'develop')
    git(directory, 'merge', '-q', '--ff-only', 'feat/x')
    git(directory, 'update-ref', 'refs/remotes/origin/develop', 'develop')
    git(directory, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop')

    const run = refusedMove(directory)
    assert.match(run.output, /\bdevelop\b/)
    assert.match(run.output, /par défaut/)
  })

  it('cible égale à la branche officielle, courante ou donnée : refus « déjà la branche officielle » [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])

    const current = refusedMove(directory)
    assert.match(current.output, /déjà la branche officielle/)
    assert.match(current.output, /feat\/x/)

    git(directory, 'switch', '-q', '-c', 'feat/y')
    const given = refusedMove(directory, 'feat/x')
    assert.match(given.output, /déjà la branche officielle/)
    assert.match(given.output, /feat\/x/)
  })
})

describe('atelier move: work item that cannot be moved', () => {
  it('move : X clos dans l’arbre courant : refus [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1', status: 'done' }])
    git(directory, 'switch', '-q', '-c', 'feat/y')

    assert.match(refusedMove(directory).output, /clos/)
  })

  it('move : branche officielle ambiguë : refus qui liste les candidates [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/a', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/b')
    const path = specPathOf(directory, 'FEAT-1')
    writeFileSync(path, readFileSync(path, 'utf8').replace('branch: feat/a', 'branch: feat/b'))
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] branch feat/b')
    git(directory, 'switch', '-q', 'feat/a')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', '-c', 'feat/y', 'feat/a~1')

    const run = refusedMove(directory)
    assert.match(run.output, /ambiguë/)
    assert.match(run.output, /feat\/a/)
    assert.match(run.output, /feat\/b/)
  })

  it('versions de X sur b et sur r/b divergentes : refus qui nomme la divergence et propose de fusionner r/b dans b [FEAT-119 AC-23]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    touchWorkItem(directory, 'FEAT-1', 'distante\n')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    touchWorkItem(directory, 'FEAT-1', 'locale\n')
    git(directory, 'switch', '-q', '-c', 'feat/y')

    const run = refusedMove(directory)
    assert.match(run.output, /diverg/)
    assert.match(run.output, /fusionne origin\/feat\/x dans feat\/x/i)
  })

  it('branche, donnée ou courante, qui n’est pas ancêtre de la version officielle : refus [FEAT-119 AC-22]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/y')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', 'feat/y')
    writeFileSync(join(directory, 'app.js'), 'export const a = 1\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')

    const current = refusedMove(directory)
    assert.match(current.output, /feat\/x/)
    assert.doesNotMatch(current.stdout, /--ff-only/)

    git(directory, 'switch', '-q', 'feat/x')
    const given = refusedMove(directory, 'feat/y')
    assert.match(given.output, /feat\/y/)
    assert.doesNotMatch(given.stdout, /switch|--ff-only/)
  })
})

describe('atelier move: guards of the git actions', () => {
  it('cible donnée avec un arbre qui n’est pas propre : refus qui cite les fichiers, que t soit à créer ou existante [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/existante')
    writeFileSync(join(directory, 'brouillon.txt'), 'idée\n')

    assert.match(refusedMove(directory, 'feat/clair').output, /brouillon\.txt/)
    assert.match(refusedMove(directory, 'feat/existante').output, /brouillon\.txt/)
  })

  it('cible donnée extraite dans un autre worktree : refus qui donne le chemin de ce worktree [FEAT-119 AC-23]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/clair')
    const parent = temporaryDirectory('atelier-worktree-')
    git(directory, 'worktree', 'add', '-q', join(parent, 'wt'), 'feat/clair')

    const run = refusedMove(directory, 'feat/clair')
    assert.match(run.output.replaceAll('\\', '/'), new RegExp(`${basename(parent)}/wt`))
  })

  it('sans cible, avance rapide nécessaire sur un arbre qui n’est pas propre : refus qui cite les fichiers, sans rendre l’avance rapide [FEAT-119 AC-22]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/y')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', 'feat/y')
    writeFileSync(join(directory, 'brouillon.txt'), 'idée\n')

    const run = refusedMove(directory)
    assert.match(run.output, /brouillon\.txt/)
    assert.doesNotMatch(run.output, /--ff-only/)
  })
})
