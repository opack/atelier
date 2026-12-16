import assert from 'node:assert/strict'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { assertLine, assertRefused, atelierRun, branchWith, commit, decisionsOf, decisionsPathOf, git, makeRepository, pointerOf, pointTo, repositoryWithOrigin, specData, specOf, specPathOf, writeWorkItem } from './helpers.mjs'
import { currentOf, entriesOfToday, refusedMove } from './helpers-move.mjs'

// `atelier move <ID> [branch]` when the official branch of the work item cannot be found (no version declares its
// own branch, ADR 0050): the move is the remedy, allowed from any branch where the work item exists, without the
// containment of an official version; a target branch is only switched to when it already holds the work item.

const move = (directory, ...args) => atelierRun(directory, 'move', ...args)
const use = (directory, ...args) => atelierRun(directory, 'use', ...args)

// FEAT-1 committed on feat/a and on feat/b, both from main, each declaring feat/disparue (a branch that does not
// exist): no version declares its own branch, and neither version contains the other.
function undeclaredRepository() {
  const directory = makeRepository('main')
  branchWith(directory, 'feat/a', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }])
  branchWith(directory, 'feat/b', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }], 'main')
  return directory
}

// A `move --json` expected to move FEAT-1 from the declared branch `from` to the current branch `to`: only the
// `branch:` line of the spec changes, the output gives the spec and decisions.md to commit, the pointer names
// FEAT-1, one entry of today names both branches, and a warning lists the `others` branches that hold FEAT-1.
// When `fromGone`, the branch `from` does not exist: neither the warnings nor the entry say it still exists.
// → the run.
function assertMoved(directory, run, { from, to, before, others, fromGone = false }) {
  assert.equal(run.status, 0, run.output)
  const result = JSON.parse(run.stdout)
  assert.equal(result.actions, undefined, 'aucune action git')
  assert.equal(result.id, 'FEAT-1')
  assert.equal(result.branch, to)
  assert.equal(result.spec?.path, specPathOf(directory, 'FEAT-1'), 'spec à commiter')
  assert.equal(result.decisions?.path, decisionsPathOf(directory, 'FEAT-1'), 'decisions.md à commiter')
  assert.equal(specOf(directory, 'FEAT-1'), before.replace(`branch: ${from}`, `branch: ${to}`), 'seule la ligne branch: change')
  assert.deepEqual(JSON.parse(pointerOf(directory)), { [to]: 'FEAT-1' })
  const entries = entriesOfToday(decisionsOf(directory, 'FEAT-1') ?? '')
  assert.equal(entries.length, 1, decisionsOf(directory, 'FEAT-1') ?? 'decisions.md absent')
  assert.ok(entries[0].includes(from), `ancienne branche ${from} absente de l’entrée :\n${entries[0]}`)
  assert.ok(entries[0].includes(to), `nouvelle branche ${to} absente de l’entrée :\n${entries[0]}`)
  assert.doesNotMatch(entries[0], /\(Claude\)/)
  if (fromGone) {
    assert.doesNotMatch(run.stderr, /existe encore/, `aucun avertissement ne dit que ${from}, absente, existe encore`)
    assert.doesNotMatch(entries[0], /existe encore/, `l’entrée ne dit pas que ${from}, absente, existe encore :\n${entries[0]}`)
  }
  for (const other of others) {
    assertLine(run.stderr, [/^atelier : /, new RegExp(other.replaceAll('/', '\\/'))], `avertissement qui liste ${other}, qui porte aussi FEAT-1`)
  }
  assert.equal(currentOf(directory), to, 'aucune bascule')
  return run
}

// Once the move is committed (as the skill does) and the pointer gone: `use FEAT-1` attaches it here, no action.
function assertUsedHere(directory, branch) {
  git(directory, 'add', 'docs')
  commit(directory, 'docs(work-items): [FEAT-1] move')
  rmSync(join(directory, '.atelier', 'pointer.json'))
  const spec = specOf(directory, 'FEAT-1')
  const run = use(directory, 'FEAT-1', '--json')
  assert.equal(run.status, 0, run.output)
  const result = JSON.parse(run.stdout)
  assert.equal(result.actions, undefined, 'aucune action git')
  assert.equal(result.branch, branch)
  assert.deepEqual(JSON.parse(pointerOf(directory)), { [branch]: 'FEAT-1' })
  assert.equal(specOf(directory, 'FEAT-1'), spec, 'spec intacte')
  assert.equal(specData(directory, 'FEAT-1').branch, branch)
}

describe('atelier move: the current branch becomes the official branch of a work item whose official branch cannot be found', () => {
  it('branche déclarée supprimée : depuis une branche où X existe, branch: la nomme, entrée datée dans decisions.md, pointeur, avertissement qui liste les autres branches portant X ; use X rend ensuite X actif ici sans action [FEAT-119 AC-25]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/z')
    git(directory, 'switch', '-q', '-c', 'feat/y')
    git(directory, 'branch', '-q', '-D', 'feat/x')
    const before = specOf(directory, 'FEAT-1')

    const run = move(directory, 'FEAT-1', '--reason', 'la branche a disparu', '--json')
    assertMoved(directory, run, { from: 'feat/x', to: 'feat/y', before, others: ['feat/z'], fromGone: true })
    assert.match(entriesOfToday(decisionsOf(directory, 'FEAT-1'))[0], /la branche a disparu/)

    assertUsedHere(directory, 'feat/y')
  })

  it('X seulement sur des branches qui ne se déclarent pas, versions qui ne se contiennent pas : le déplacement s’applique sans exigence de contenance, l’avertissement liste l’autre branche ; use X rend ensuite X actif ici sans action [FEAT-119 AC-25]', () => {
    const directory = undeclaredRepository()
    git(directory, 'switch', '-q', 'feat/a')
    const before = specOf(directory, 'FEAT-1')

    assertMoved(directory, move(directory, 'FEAT-1', '--json'), { from: 'feat/disparue', to: 'feat/a', before, others: ['feat/b'], fromGone: true })

    assertUsedHere(directory, 'feat/a')
  })

  it('branche déclarée renommée, aucune autre branche ne porte X : le déplacement s’applique sans avertissement ni liste vide ; use X rend ensuite X actif ici sans action [FEAT-119 AC-25]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', '-m', 'feat/x', 'feat/y')
    const before = specOf(directory, 'FEAT-1')

    const run = move(directory, 'FEAT-1', '--json')
    assertMoved(directory, run, { from: 'feat/x', to: 'feat/y', before, others: [], fromGone: true })
    assert.doesNotMatch(run.stderr, /undefined|null|: *$/m)

    assertUsedHere(directory, 'feat/y')
  })

  it('X sur plusieurs autres branches : l’avertissement les liste toutes [FEAT-119 AC-25]', () => {
    const directory = undeclaredRepository()
    branchWith(directory, 'feat/c', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }], 'main')
    git(directory, 'switch', '-q', 'feat/a')
    const before = specOf(directory, 'FEAT-1')

    assertMoved(directory, move(directory, 'FEAT-1', '--json'), { from: 'feat/disparue', to: 'feat/a', before, others: ['feat/b', 'feat/c'], fromGone: true })
  })

  it('un autre chantier actif de la branche avec du code non commité : refus qui cite le code, comme use, et rien n’est écrit [FEAT-119 AC-25]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }])
    branchWith(directory, 'feat/y', [{ id: 'FEAT-2' }], 'feat/x')
    writeFileSync(join(directory, 'app.js'), 'export const a = 1\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')
    pointTo(directory, 'FEAT-2')
    writeFileSync(join(directory, 'app.js'), 'export const a = 2\n')
    const pointer = pointerOf(directory)
    const spec = specOf(directory, 'FEAT-1')

    const run = move(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', run, { pointer, spec })
    assert.equal(decisionsOf(directory, 'FEAT-1'), null, 'decisions.md non créé')
    assert.match(run.output, /non commit/)
    assert.match(run.output, /app\.js/)
  })
})

describe('atelier move <ID> <t>: a target, when the official branch cannot be found', () => {
  it('t qui porte X : seule la bascule sur t est rendue, sans rien écrire (refusée sur un arbre qui n’est pas propre) ; une fois sur t, move X t s’applique [FEAT-119 AC-25]', () => {
    const directory = undeclaredRepository()
    git(directory, 'switch', '-q', 'main')

    writeFileSync(join(directory, 'brouillon.txt'), 'idée\n')
    assert.match(refusedMove(directory, 'FEAT-1', 'feat/b').output, /brouillon\.txt/)
    rmSync(join(directory, 'brouillon.txt'))

    const run = move(directory, 'FEAT-1', 'feat/b', '--json')
    assert.equal(run.status, 0, run.output)
    assert.equal(pointerOf(directory), null, 'pointeur intact')
    assert.equal(currentOf(directory), 'main', 'aucune bascule lancée par la CLI')
    const result = JSON.parse(run.stdout)
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/b']] })

    result.actions.forEach((action) => git(directory, ...action))
    const before = specOf(directory, 'FEAT-1')
    assertMoved(directory, move(directory, 'FEAT-1', 'feat/b', '--json'), { from: 'feat/disparue', to: 'feat/b', before, others: ['feat/a'], fromGone: true })
  })

  it('t seulement sur le remote désigné et qui y porte X : seule la création de t qui suit sa ref distante est rendue ; t seulement sur le remote sans X : refus qui nomme t [FEAT-119 AC-25]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/a', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }])
    branchWith(directory, 'feat/b', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }], 'main')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/b', 'feat/b')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/vide', 'main')
    git(directory, 'switch', '-q', 'feat/a')
    git(directory, 'branch', '-q', '-D', 'feat/b')

    const run = move(directory, 'FEAT-1', 'feat/b', '--json')
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(JSON.parse(run.stdout), { id: 'FEAT-1', actions: [['switch', '-c', 'feat/b', '--track', 'origin/feat/b']] })
    assert.equal(pointerOf(directory), null, 'pointeur intact')
    assert.equal(currentOf(directory), 'feat/a', 'aucune bascule lancée par la CLI')

    assert.match(refusedMove(directory, 'FEAT-1', 'feat/vide').output, /feat\/vide/)
  })

  it('t absente en local et sur le remote, ou t existante qui ne porte pas X : refus qui nomme t, sans rendre ni création ni bascule [FEAT-119 AC-25]', () => {
    const directory = undeclaredRepository()
    git(directory, 'branch', 'feat/vide', 'main')
    git(directory, 'switch', '-q', 'feat/a')

    assert.match(refusedMove(directory, 'FEAT-1', 'feat/nouvelle').output, /feat\/nouvelle/)
    assert.match(refusedMove(directory, 'FEAT-1', 'feat/vide').output, /feat\/vide/)
  })
})

describe('atelier move: refusals that stay when the official branch cannot be found', () => {
  it('cible égale à la branche par défaut, courante ou donnée, X présent sur elle : refus « par défaut » [FEAT-119 AC-25]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: 'feat/disparue' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] spec')

    const current = refusedMove(directory, 'FEAT-1')
    assert.match(current.output, /\bmain\b/)
    assert.match(current.output, /par défaut/)

    git(directory, 'switch', '-q', '-c', 'feat/a')
    const given = refusedMove(directory, 'FEAT-1', 'main')
    assert.match(given.output, /\bmain\b/)
    assert.match(given.output, /par défaut/)
  })

  it('X absent de la branche courante : refus qui liste les branches où X existe, aucune version n’est créée ici [FEAT-119 AC-25]', () => {
    const directory = undeclaredRepository()
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const run = refusedMove(directory, 'FEAT-1')
    assert.match(run.output, /feat\/a/)
    assert.match(run.output, /feat\/b/)
    assert.equal(specOf(directory, 'FEAT-1'), null, 'aucune spec créée ici')
  })
})
