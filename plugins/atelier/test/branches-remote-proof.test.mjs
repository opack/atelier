import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { git, makeRepository, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { branchesOf, commitAll, run } from './helpers-branches.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// Proof by the remote branch (`atelier branches`, rule 9 amended after RD20 of the review of the whole
// work item): a local branch whose work item is `done` on the reference branch and whose content differs
// from the merge commit is deletable, reason `delivered-upstream`, when its last commit is an ancestor of
// its remote branch, that remote branch still exists and the content comparison applied to it finds no
// differing file. Otherwise it stays kept, reason `content-differs`. `--delete` deletes it.

// The merge commit of a work item on origin/main, as a short hash.
const mergeCommitOf = (directory, number) => git(directory, 'log', '-1', '--format=%h', `--grep=(#${number})`, 'origin/main').trim()

// A work item branch pushed with its code and its closing commit (which also corrects the code: the
// branch moved back before it differs from the merge commit), then squashed into main from its remote
// branch. `afterMerge`: a file committed and pushed on the branch after the merge.
function deliverFromRemote(directory, id, number, file, { afterMerge = null } = {}) {
  const name = `feat/${id}-x`
  git(directory, 'switch', '-q', '-c', name, 'main')
  commitAll(directory, `feat: [${id}] code`, { [file]: `${id} v1\n` })
  writeWorkItem(directory, { id, status: 'done', relations: { branch: '' } })
  commitAll(directory, `fix: [${id}] correction et clôture`, { [file]: `${id} v2\n` })
  git(directory, 'push', '-q', '-u', 'origin', name)
  git(directory, 'switch', '-q', 'main')
  git(directory, 'merge', '--squash', '-q', `origin/${name}`)
  commitAll(directory, `[${id}] Essai (#${number})`)
  if (afterMerge) {
    git(directory, 'switch', '-q', name)
    commitAll(directory, `feat: [${id}] après la fusion`, afterMerge)
    git(directory, 'push', '-q', 'origin', name)
    git(directory, 'switch', '-q', 'main')
  }
  return name
}

// The local branch `name` moved back by `count` commits: it is behind its remote branch, as a branch
// whose work was pushed from another copy.
function moveBack(directory, name, count) {
  git(directory, 'branch', '-f', name, `${name}~${count}`)
}

// A repository pushed to a bare `origin` (reference branch `origin/main`), with the local branches of
// work items done on main by a squash of their remote branch:
// - feat/FEAT-4-x: behind its remote branch by the closing commit (its code differs from the merge
//   commit), the remote branch delivered: deletable, delivered by its remote branch;
// - feat/FEAT-5-x: the same, its remote branch deleted afterwards ([gone]): kept;
// - feat/FEAT-6-x: its remote branch delivered, a local commit after the merge not pushed: kept;
// - feat/FEAT-7-x: behind its remote branch, which carries a commit after the merge: kept;
// - main (local default branch) and travail (current branch), kept.
function remoteProofWorld() {
  const directory = makeRepository('main')
  commitAll(directory, 'chore: base', { 'src/a.txt': 'a0\n' })
  for (const id of ['FEAT-4', 'FEAT-5', 'FEAT-6', 'FEAT-7']) writeWorkItem(directory, { id, relations: { branch: '' } })
  commitAll(directory, 'docs(work-items): chantiers')
  const origin = temporaryDirectory('atelier-feat100-origin-')
  git(origin, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', 'origin', origin)
  git(directory, 'push', '-q', '-u', 'origin', 'main')

  moveBack(directory, deliverFromRemote(directory, 'FEAT-4', 4, 'src/d4.txt'), 1)
  const gone = deliverFromRemote(directory, 'FEAT-5', 5, 'src/d5.txt')
  moveBack(directory, gone, 1)
  const ahead = deliverFromRemote(directory, 'FEAT-6', 6, 'src/d6.txt')
  git(directory, 'switch', '-q', ahead)
  commitAll(directory, 'feat: [FEAT-6] après la fusion, non poussé', { 'src/d6.txt': 'local\n' })
  git(directory, 'switch', '-q', 'main')
  moveBack(directory, deliverFromRemote(directory, 'FEAT-7', 7, 'src/d7.txt', { afterMerge: { 'src/d7.txt': 'après\n' } }), 2)

  git(directory, 'push', '-q', 'origin', 'main')
  git(directory, 'push', '-q', 'origin', '--delete', gone)
  git(directory, 'fetch', '-q', '--prune', 'origin')
  git(directory, 'switch', '-q', '-c', 'travail')
  return directory
}

describe('atelier branches : preuve par la distante', () => {
  const directory = remoteProofWorld()
  let computed = null
  const resultOf = () => (computed ??= branchesOf(directory))
  const entry = (name) => {
    const found = resultOf().branches.find((branch) => branch.name === name)
    assert.ok(found, `${name} absente du résultat : ${resultOf().branches.map((branch) => branch.name).join(', ')}`)
    return found
  }

  it('branche en retard sur sa distante livrée : supprimable, raison delivered-upstream, distante et commit de fusion nommés [FEAT-100 AC-20]', () => {
    const branch = entry('feat/FEAT-4-x')
    assert.deepEqual(branch.workItem, { id: 'FEAT-4', status: 'done' })
    assert.deepEqual(branch.upstream, { name: 'origin/feat/FEAT-4-x', gone: false, ahead: 0 })
    assert.equal(branch.verdict, 'deletable')
    assert.equal(branch.reason, 'delivered-upstream')
    assert.match(branch.text, new RegExp(`livrée par sa distante origin/feat/FEAT-4-x dans ${mergeCommitOf(directory, 4)}`))
  })

  it('branche en retard sur une distante supprimée : gardée, fichiers différents [FEAT-100 AC-20]', () => {
    const branch = entry('feat/FEAT-5-x')
    assert.equal(branch.upstream.gone, true)
    assert.equal(branch.verdict, 'kept')
    assert.equal(branch.reason, 'content-differs')
    assert.match(branch.text, /src\/d5\.txt/)
  })

  it('branche qui porte un commit absent de sa distante livrée : gardée, fichiers différents [FEAT-100 AC-20]', () => {
    const branch = entry('feat/FEAT-6-x')
    assert.equal(branch.upstream.ahead, 1)
    assert.equal(branch.verdict, 'kept')
    assert.equal(branch.reason, 'content-differs')
    assert.match(branch.text, /src\/d6\.txt/)
  })

  it('branche en retard sur une distante qui porte un fichier différent du commit de fusion : gardée, fichiers différents [FEAT-100 AC-20]', () => {
    const branch = entry('feat/FEAT-7-x')
    assert.deepEqual(branch.upstream, { name: 'origin/feat/FEAT-7-x', gone: false, ahead: 0 })
    assert.equal(branch.verdict, 'kept')
    assert.equal(branch.reason, 'content-differs')
  })

  it('sortie texte : la branche livrée par sa distante est supprimable, avec la distante [FEAT-100 AC-20]', () => {
    const result = run(directory, 'branches')
    assert.equal(result.status, 0, result.output)
    const line = result.stdout.split(/\r?\n/).find((text) => text.includes('feat/FEAT-4-x'))
    assert.ok(line, result.stdout)
    assert.match(line, /^supprimable : /)
    assert.match(line, /livrée par sa distante origin\/feat\/FEAT-4-x/)
  })
})

describe('atelier branches --delete : preuve par la distante', () => {
  it('sans nom : supprime la branche livrée par sa distante, et elle seule, sans toucher aux distantes, code 0 [FEAT-100 AC-20]', () => {
    const directory = remoteProofWorld()
    const remotes = git(directory, 'for-each-ref', '--format=%(refname) %(objectname)', 'refs/remotes')
    const outcome = run(directory, 'branches', '--json', '--delete')
    assert.equal(outcome.status, 0, outcome.output)
    const result = JSON.parse(outcome.stdout)
    const deleted = result.branches.filter((branch) => branch.deleted).map((branch) => branch.name)
    assert.deepEqual(deleted, ['feat/FEAT-4-x'])
    const locals = git(directory, 'for-each-ref', '--format=%(refname:short)', 'refs/heads').split('\n').filter(Boolean).toSorted()
    assert.deepEqual(locals, ['feat/FEAT-5-x', 'feat/FEAT-6-x', 'feat/FEAT-7-x', 'main', 'travail'])
    assert.equal(git(directory, 'for-each-ref', '--format=%(refname) %(objectname)', 'refs/remotes'), remotes)
  })
})

// Upstreams added to the world of remoteProofWorld (OB3 and OD19 of the overfit check):
// - feat/FEAT-4-complete: the remote branch of FEAT-4 as a local branch (delivered);
// - feat/FEAT-4-locale: the local branch of FEAT-4 behind by the closing commit, whose upstream is the
//   local branch feat/FEAT-4-complete (`branch.<name>.remote = .`): its upstream is not under
//   refs/remotes;
// - feat/FEAT-7-egale: equal to its remote branch origin/feat/FEAT-7-x, which carries a commit after
//   the merge (ahead 0, behind 0): its content differs, and so does its remote branch's.
function otherUpstreamsWorld() {
  const directory = remoteProofWorld()
  git(directory, 'branch', '--no-track', 'feat/FEAT-4-complete', 'origin/feat/FEAT-4-x')
  git(directory, 'branch', '--no-track', 'feat/FEAT-4-locale', 'feat/FEAT-4-x')
  git(directory, 'branch', '--set-upstream-to=feat/FEAT-4-complete', 'feat/FEAT-4-locale')
  git(directory, 'branch', '--track', 'feat/FEAT-7-egale', 'origin/feat/FEAT-7-x')
  return directory
}

describe('atelier branches : distante locale, branche égale à sa distante', () => {
  const directory = otherUpstreamsWorld()
  let computed = null
  const resultOf = () => (computed ??= branchesOf(directory))
  const entry = (name) => {
    const found = resultOf().branches.find((branch) => branch.name === name)
    assert.ok(found, `${name} absente du résultat : ${resultOf().branches.map((branch) => branch.name).join(', ')}`)
    return found
  }

  it('branche qui suit une branche locale livrée : la commande la juge sans échouer, supprimable, livrée par sa distante [FEAT-100 AC-20]', () => {
    const branch = entry('feat/FEAT-4-locale')
    assert.deepEqual(branch.upstream, { name: 'feat/FEAT-4-complete', gone: false, ahead: 0 })
    assert.equal(branch.verdict, 'deletable')
    assert.equal(branch.reason, 'delivered-upstream')
    assert.match(branch.text, new RegExp(`livrée par sa distante feat/FEAT-4-complete dans ${mergeCommitOf(directory, 4)}`))
  })

  it('branche égale à sa distante, contenu différent du commit de fusion : gardée, fichiers différents [FEAT-100 AC-20]', () => {
    const branch = entry('feat/FEAT-7-egale')
    assert.deepEqual(branch.upstream, { name: 'origin/feat/FEAT-7-x', gone: false, ahead: 0 })
    assert.equal(branch.verdict, 'kept')
    assert.equal(branch.reason, 'content-differs')
    assert.match(branch.text, /src\/d7\.txt/)
  })
})

// The ranges of the `git log` run by `atelier branches --json` in `directory` (RB2 of the review of the
// whole work item: at most one git call per ref attached to a `done` work item, ADR 0025): one trace
// file per git process (GIT_TRACE2_EVENT), the range read in the argv of each `log` that has one (the
// content comparison; the search of the merge commits has none).
function logRangesOf(directory) {
  const traces = temporaryDirectory('atelier-feat100-trace-')
  const result = atelierWithEnv(directory, { GIT_TRACE2_EVENT: traces }, 'branches', '--json')
  assert.equal(result.status, 0, result.output)
  const files = (folder) => readdirSync(folder, { withFileTypes: true })
    .flatMap((entry) => entry.isDirectory() ? files(join(folder, entry.name)) : [join(folder, entry.name)])
  return files(traces).flatMap((file) => readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)))
    .filter((event) => event.event === 'start' && event.argv?.[1] === 'log')
    .map((event) => event.argv.find((argument) => argument.includes('..')))
    .filter(Boolean)
}

describe('atelier branches : coût de la preuve par la distante', () => {
  it('un seul git log par ref, même pour deux branches qui suivent la même distante ou une branche qui suit une branche locale déjà comparée [FEAT-100 AC-20]', () => {
    const ranges = logRangesOf(otherUpstreamsWorld())
    assert.ok(ranges.some((range) => range.endsWith('refs/remotes/origin/feat/FEAT-7-x')), ranges.join(', '))
    assert.ok(ranges.some((range) => range.endsWith('refs/heads/feat/FEAT-4-complete')), ranges.join(', '))
    assert.deepEqual(ranges.filter((range, index) => ranges.indexOf(range) !== index), [], ranges.join(', '))
  })
})
