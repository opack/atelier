import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { git, makeRepository, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { commitAll, refsAndWorktrees, run } from './helpers-branches.mjs'

// `atelier branches --delete` (FEAT-100 slice 4): without a name, deletes the deletable branches only;
// with names, the named branches that are deletable or deletable by hand, nothing at all when one of
// them is kept or unknown (exit code 1, the reason of each refused branch). A branch without a work item
// (rule 4) is deleted by `git branch -d`, a delivered one (rule 10) or one deletable by hand (rule 6) by
// `git branch -D`. The verdict is computed again at deletion time. A deletion refused by git does not
// stop the others: git's error is reported for that branch and the exit code is 1.
//
// --json --delete → the result of `atelier branches --json`, plus `refused: [{ name, reason, text }]`
// (empty when nothing is refused, `reason` being `unknown` for a branch that does not exist) and, on each
// branch, `deleted` (boolean) and `error` (git's error, null when none).

const localBranches = (directory) => git(directory, 'for-each-ref', '--format=%(refname:short)', 'refs/heads').split('\n').filter(Boolean).toSorted()
const remoteRefs = (directory) => git(directory, 'for-each-ref', '--format=%(refname) %(objectname)', 'refs/remotes')

// First line of the error that git itself prints when it deletes `name` with `flag`, without its
// `error: ` prefix: the command reports git's error as it is.
function gitDeletionError(directory, flag, name) {
  const result = spawnSync('git', ['branch', flag, name], { cwd: directory, encoding: 'utf8' })
  assert.notEqual(result.status, 0, `git branch ${flag} ${name} aurait dû échouer`)
  return result.stderr.split(/\r?\n/)[0].replace(/^error: /, '')
}

// A repository pushed to a bare `origin` (reference branch `origin/main`), with the local branches:
// - feat/FEAT-4-x: FEAT-4 done on main by a squash merge, nothing after: deletable (delivered). Its
//   commits are not in HEAD: only `git branch -D` deletes it;
// - opack/contenue: no work item, last commit contained in main: deletable (`git branch -d`);
// - feat/FEAT-7-x: FEAT-7 abandoned on main, a commit of its own: deletable by hand;
// - feat/FEAT-5-x: FEAT-5 signed on main: kept;
// - main (local default branch) and travail (current branch), kept.
function deleteWorld() {
  const directory = makeRepository('main')
  commitAll(directory, 'chore: base', { 'src/a.txt': 'a0\n' })
  writeWorkItem(directory, { id: 'FEAT-4', relations: { branch: 'feat/FEAT-4-x' } })
  writeWorkItem(directory, { id: 'FEAT-5', relations: { branch: '' } })
  writeWorkItem(directory, { id: 'FEAT-7', status: 'abandoned', relations: { branch: '' } })
  commitAll(directory, 'docs(work-items): chantiers')
  git(directory, 'branch', 'opack/contenue')

  git(directory, 'switch', '-q', '-c', 'feat/FEAT-4-x')
  commitAll(directory, 'feat: [FEAT-4] code', { 'src/a.txt': 'a1\n', 'src/c.txt': 'c1\n' })
  writeWorkItem(directory, { id: 'FEAT-4', status: 'done', relations: { branch: 'feat/FEAT-4-x' } })
  commitAll(directory, 'docs(work-items): [FEAT-4] close')
  git(directory, 'switch', '-q', 'main')
  git(directory, 'merge', '--squash', '-q', 'feat/FEAT-4-x')
  commitAll(directory, '[FEAT-4] Essai (#4)')

  git(directory, 'switch', '-q', '-c', 'feat/FEAT-5-x', 'main')
  commitAll(directory, 'feat: [FEAT-5] début', { 'src/e.txt': 'e1\n' })
  git(directory, 'switch', '-q', '-c', 'feat/FEAT-7-x', 'main')
  commitAll(directory, 'feat: [FEAT-7] essai écarté', { 'src/g.txt': 'g1\n' })

  const origin = temporaryDirectory('atelier-feat100-origin-')
  git(origin, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', 'origin', origin)
  git(directory, 'switch', '-q', 'main')
  git(directory, 'push', '-q', 'origin', 'main')
  git(directory, 'fetch', '-q', 'origin')
  git(directory, 'switch', '-q', '-c', 'travail')
  return directory
}

const ALL = ['feat/FEAT-4-x', 'feat/FEAT-5-x', 'feat/FEAT-7-x', 'main', 'opack/contenue', 'travail']
const without = (...names) => ALL.filter((name) => !names.includes(name))

// `atelier branches --json --delete …` parsed: { status, result }.
function deleteJson(directory, ...names) {
  const outcome = run(directory, 'branches', '--json', '--delete', ...names)
  return { status: outcome.status, output: outcome.output, result: JSON.parse(outcome.stdout) }
}

describe('atelier branches --delete', () => {
  it('sans nom : supprime les seules supprimables (livrée par -D, sans chantier contenue), chacune rapportée, jamais une supprimable à la main ni une gardée, aucune ref distante ni worktree touché, code 0 [FEAT-100 AC-11, AC-16]', () => {
    const directory = deleteWorld()
    const remotesBefore = remoteRefs(directory)
    const worktreesBefore = refsAndWorktrees(directory).worktrees
    const outcome = run(directory, 'branches', '--delete')
    assert.equal(outcome.status, 0, outcome.output)
    assert.deepEqual(localBranches(directory), without('feat/FEAT-4-x', 'opack/contenue'))
    for (const name of ['feat/FEAT-4-x', 'opack/contenue']) {
      assert.ok(outcome.stdout.split(/\r?\n/).some((line) => line.includes(name) && /supprimée/.test(line)), `${name} non rapportée :\n${outcome.stdout}`)
    }
    assert.equal(remoteRefs(directory), remotesBefore)
    assert.equal(refsAndWorktrees(directory).worktrees, worktreesBefore)
  })

  it('avec des noms : supprime les branches nommées, supprimable et supprimable à la main (par -D), et elles seules, code 0 [FEAT-100 AC-11, AC-16]', () => {
    const directory = deleteWorld()
    const outcome = run(directory, 'branches', '--delete', 'feat/FEAT-7-x', 'feat/FEAT-4-x')
    assert.equal(outcome.status, 0, outcome.output)
    assert.deepEqual(localBranches(directory), without('feat/FEAT-4-x', 'feat/FEAT-7-x'))
  })

  it('une branche nommée gardée (chantier ouvert, branche par défaut, branche courante) : rien n’est supprimé, code 1, raison de chaque branche refusée [FEAT-100 AC-11]', () => {
    const directory = deleteWorld()
    const before = refsAndWorktrees(directory)
    const outcome = run(directory, 'branches', '--delete', 'feat/FEAT-4-x', 'feat/FEAT-5-x', 'main', 'travail')
    assert.equal(outcome.status, 1, outcome.output)
    assert.deepEqual(refsAndWorktrees(directory), before)
    const lines = outcome.output.split(/\r?\n/)
    for (const [name, reason] of [['feat/FEAT-5-x', /signed/], ['main', /par défaut/], ['travail', /courante/]]) {
      assert.ok(lines.some((line) => line.includes(name) && reason.test(line)), `refus de ${name} sans sa raison :\n${outcome.output}`)
    }
  })

  it('une branche nommée inexistante : rien n’est supprimé, code 1, la branche refusée nommée [FEAT-100 AC-11]', () => {
    const directory = deleteWorld()
    const before = refsAndWorktrees(directory)
    const outcome = run(directory, 'branches', '--delete', 'opack/contenue', 'feat/FEAT-404-x')
    assert.equal(outcome.status, 1, outcome.output)
    assert.deepEqual(refsAndWorktrees(directory), before)
    assert.ok(outcome.output.split(/\r?\n/).some((line) => line.includes('feat/FEAT-404-x') && /inexistante|n’existe pas|n'existe pas/.test(line)), outcome.output)
  })

  it('verdict recalculé à la suppression : une branche livrée qui reçoit un commit après la liste n’est plus supprimée, code 1 [FEAT-100 AC-11]', () => {
    const directory = deleteWorld()
    const listed = JSON.parse(run(directory, 'branches', '--json').stdout)
    assert.equal(listed.branches.find(({ name }) => name === 'feat/FEAT-4-x').verdict, 'deletable')
    git(directory, 'switch', '-q', 'feat/FEAT-4-x')
    commitAll(directory, 'feat: [FEAT-4] après la liste', { 'src/c.txt': 'c2\n' })
    git(directory, 'switch', '-q', 'travail')
    const before = refsAndWorktrees(directory)
    const outcome = run(directory, 'branches', '--delete', 'feat/FEAT-4-x')
    assert.equal(outcome.status, 1, outcome.output)
    assert.deepEqual(refsAndWorktrees(directory), before)
    assert.match(outcome.output, /src\/c\.txt/)
  })

  it('sortie texte : une branche supprimable à la main se lit « supprimable à la main » [FEAT-100 AC-16]', () => {
    const directory = deleteWorld()
    const outcome = run(directory, 'branches')
    assert.equal(outcome.status, 0, outcome.output)
    const line = outcome.stdout.split(/\r?\n/).find((candidate) => candidate.includes('feat/FEAT-7-x'))
    assert.ok(line, outcome.stdout)
    assert.match(line, /supprimable à la main/)
    assert.match(line, /abandonné/)
  })
})

describe('atelier branches --delete --json', () => {
  it('un seul objet JSON : chaque branche porte deleted et error (null), refused vide, deleted vrai pour les seules supprimées, code 0 [FEAT-100 AC-12]', () => {
    const directory = deleteWorld()
    const { status, output, result } = deleteJson(directory)
    assert.equal(status, 0, output)
    assert.equal(result.schemaVersion, 1)
    assert.equal(result.referenceBranch, 'origin/main')
    assert.equal(result.unavailable, null)
    assert.deepEqual(result.refused, [])
    assert.deepEqual(result.branches.map(({ name }) => name).toSorted(), ALL)
    for (const branch of result.branches) {
      assert.equal(branch.deleted, ['feat/FEAT-4-x', 'opack/contenue'].includes(branch.name), branch.name)
      assert.equal(branch.error, null, branch.name)
    }
    assert.equal(result.branches.find(({ name }) => name === 'feat/FEAT-7-x').verdict, 'manual')
  })

  it('refus en bloc : refused liste chaque branche refusée avec son code (unknown pour une branche inexistante) et sa raison, rien de supprimé, code 1 [FEAT-100 AC-11, AC-12]', () => {
    const directory = deleteWorld()
    const { status, output, result } = deleteJson(directory, 'feat/FEAT-4-x', 'feat/FEAT-5-x', 'feat/FEAT-404-x')
    assert.equal(status, 1, output)
    assert.deepEqual(localBranches(directory), ALL)
    assert.deepEqual(result.refused.map(({ name, reason }) => ({ name, reason })), [
      { name: 'feat/FEAT-5-x', reason: 'work-item-open' },
      { name: 'feat/FEAT-404-x', reason: 'unknown' },
    ])
    for (const refusal of result.refused) assert.equal(typeof refusal.text, 'string', refusal.name)
    for (const branch of result.branches) assert.equal(branch.deleted, false, branch.name)
  })
})

describe('atelier branches --delete sans branche supprimable', () => {
  // main and a branch whose work item is still a draft on main: nothing deletable.
  function nothingDeletable() {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft' })
    commitAll(directory, 'docs(work-items): [FEAT-3] spec')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-3-x')
    commitAll(directory, 'feat: [FEAT-3] code', { 'src/x.txt': 'x\n' })
    git(directory, 'switch', '-q', 'main')
    return directory
  }

  it('le dit, ne supprime rien et sort en code 0, en texte comme en JSON [FEAT-100 AC-14]', () => {
    const directory = nothingDeletable()
    const before = refsAndWorktrees(directory)
    const outcome = run(directory, 'branches', '--delete')
    assert.equal(outcome.status, 0, outcome.output)
    assert.match(outcome.stdout, /aucune branche supprimable/i)
    const { status, output, result } = deleteJson(directory)
    assert.equal(status, 0, output)
    assert.deepEqual(result.refused, [])
    for (const branch of result.branches) assert.equal(branch.deleted, false, branch.name)
    assert.deepEqual(refsAndWorktrees(directory), before)
  })
})

describe('atelier branches --delete refusé par git', () => {
  it('git branch -d refuse une branche sans chantier absente de HEAD : les autres sont supprimées, l’erreur de git est rapportée pour elle, code 1 [FEAT-100 AC-19]', () => {
    const directory = deleteWorld()
    // Current branch on the first commit, without upstream: `git branch -d` checks HEAD, which does
    // not hold opack/contenue, although the reference branch does.
    git(directory, 'switch', '-q', '-c', 'ailleurs', 'main~3')
    git(directory, 'branch', '-q', '-D', 'travail')
    const outcome = run(directory, 'branches', '--delete')
    assert.equal(outcome.status, 1, outcome.output)
    assert.deepEqual(localBranches(directory), ['ailleurs', 'feat/FEAT-5-x', 'feat/FEAT-7-x', 'main', 'opack/contenue'])
    assert.ok(outcome.output.includes(gitDeletionError(directory, '-d', 'opack/contenue')), outcome.output)
  })

  it('git branch -D refuse une branche livrée (ref verrouillée) : les autres sont supprimées, deleted false et l’erreur de git en JSON, code 1 [FEAT-100 AC-12, AC-19]', () => {
    const directory = deleteWorld()
    writeFileSync(join(directory, '.git', 'refs', 'heads', 'feat', 'FEAT-4-x.lock'), '')
    const { status, output, result } = deleteJson(directory)
    assert.equal(status, 1, output)
    assert.deepEqual(localBranches(directory), without('opack/contenue'))
    const refusedByGit = result.branches.find(({ name }) => name === 'feat/FEAT-4-x')
    assert.equal(refusedByGit.deleted, false)
    assert.ok(refusedByGit.error.includes(gitDeletionError(directory, '-D', 'feat/FEAT-4-x')), refusedByGit.error)
    const deleted = result.branches.find(({ name }) => name === 'opack/contenue')
    assert.equal(deleted.deleted, true)
    assert.equal(deleted.error, null)
  })
})

describe('atelier branches --json --delete : commit restaurable', () => {
  it('commit : hash court de la branche avant suppression pour une supprimée, null pour une non supprimée et pour une non visée [FEAT-100 AC-12]', () => {
    const directory = deleteWorld()
    const before = git(directory, 'rev-parse', '--short', 'refs/heads/feat/FEAT-4-x').trim()
    const { status, output, result } = deleteJson(directory, 'feat/FEAT-4-x')
    assert.equal(status, 0, output)
    const entry = (name) => result.branches.find((branch) => branch.name === name)
    assert.equal(entry('feat/FEAT-4-x').deleted, true)
    assert.equal(entry('feat/FEAT-4-x').commit, before)
    assert.equal(entry('opack/contenue').deleted, false)
    assert.equal(entry('opack/contenue').commit, null)
    for (const branch of result.branches) if (!branch.deleted) assert.equal(branch.commit, null, branch.name)
  })

  it('commit : null pour une branche que git refuse de supprimer [FEAT-100 AC-12, AC-19]', () => {
    const directory = deleteWorld()
    writeFileSync(join(directory, '.git', 'refs', 'heads', 'feat', 'FEAT-4-x.lock'), '')
    const { result } = deleteJson(directory)
    assert.equal(result.branches.find(({ name }) => name === 'feat/FEAT-4-x').commit, null)
  })
})
