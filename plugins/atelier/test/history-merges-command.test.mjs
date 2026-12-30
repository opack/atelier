import assert from 'node:assert/strict'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { pathToFileURL } from 'node:url'
import { git, headOf, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { attachedCommits, attachedSubjects, beforeNow, commitAt, gitAt, historyOf, historyRepository, unattachedSubjects } from './helpers-history.mjs'

// `atelier overview --json`, section `history`, on real repositories: the merges, read at the first
// commit of the reference branch, following the first parent, where the work item is `done`.

const SIGNED_AT = '2026-11-28'
const ACCEPTED_AT = '2026-12-12'
const acceptedReport = { 'report.md': `# Bilan : essai\n\n## 7. Suites\nAucune.\n\n## 8. Verdict de revue\n- Verdict : accepté\n- Date : ${ACCEPTED_AT}\n` }

const branchOf = (id) => `feat/${id}-x`

// Writes the signed spec of `id` with `status`; `spec`: other fields of writeWorkItem.
function writeSigned(directory, id, { status = 'signed', ...spec } = {}) {
  writeWorkItem(directory, { id, status, relations: { signed_by: 'Ada Lovelace', signed_at: SIGNED_AT }, ...spec })
}

// Creates the branch of `id` from main and leaves it checked out: signature `signed` days before NOW,
// then the last commit `closed` days before NOW, where the spec has `status` (and the extra `files`).
// Returns the hash of the signature.
function workOnBranch(directory, id, { signed, closed, status = 'done', files }) {
  git(directory, 'switch', '-q', '-c', branchOf(id), 'main')
  writeSigned(directory, id)
  const signature = commitAt(directory, `docs(work-items): [${id}] sign spec`, { at: beforeNow(signed) })
  writeSigned(directory, id, { status, files })
  commitAt(directory, `docs(work-items): [${id}] close`, { at: beforeNow(closed) })
  return signature
}

// The ways a branch reaches main, checked out; the commits they create have the date `at`.
const mergeStyles = {
  'commit de fusion': (directory, branch, at) => gitAt(directory, { at }, 'merge', '-q', '--no-ff', '-m', `Merge ${branch}`, branch),
  squash: (directory, branch, at) => {
    gitAt(directory, { at }, 'merge', '-q', '--squash', branch)
    commitAt(directory, `Squash ${branch}`, { at })
  },
  rebase: (directory, branch, at) => gitAt(directory, { at }, 'cherry-pick', `main..${branch}`),
}

// Merges the branch of `id` into main, left checked out, `days` days before NOW; returns the hash of
// the last commit of main.
function mergeBranch(directory, id, style, days) {
  git(directory, 'switch', '-q', 'main')
  mergeStyles[style](directory, branchOf(id), beforeNow(days))
  return headOf(directory)
}

const decisionsOf = (history, id) => history.workItems.find((workItem) => workItem.id === id)?.decisions ?? []

// The decisions of `id` as [kind, hash of the commit].
const kindsOf = (history, id) => decisionsOf(history, id).map(({ kind, commit }) => [kind, commit.hash])

describe('squash of a deleted branch', () => {
  // Squashes the branch of `id` into main 5 days before NOW with `subject`, then deletes the branch.
  function squashAndDelete(directory, id, subject) {
    git(directory, 'switch', '-q', 'main')
    gitAt(directory, { at: beforeNow(5) }, 'merge', '-q', '--squash', branchOf(id))
    const hash = commitAt(directory, subject, { at: beforeNow(5) })
    git(directory, 'branch', '-q', '-D', branchOf(id))
    return hash
  }

  it('le commit de squash porte, dans cet ordre, la fusion datée par lui, le verdict daté par la ligne « Date » et la signature datée par signed_at ; ni répété parmi les autres commits ni compté non rattaché, même si son sujet ne suit pas commitFormat [FEAT-90 AC-5]', () => {
    const directory = historyRepository()
    workOnBranch(directory, 'FEAT-1', { signed: 20, closed: 8, files: acceptedReport })
    const hash = squashAndDelete(directory, 'FEAT-1', '[FEAT-1] Ajoute la page (#12)')
    const { history } = historyOf(directory)
    assert.deepEqual(decisionsOf(history, 'FEAT-1').map(({ kind, date, signedBy, verdict, commit }) => ({ kind, date, value: signedBy ?? verdict, hash: commit.hash })), [
      { kind: 'merge', date: beforeNow(5), value: undefined, hash },
      { kind: 'verdict', date: ACCEPTED_AT, value: 'accepté', hash },
      { kind: 'signature', date: SIGNED_AT, value: 'Ada Lovelace', hash },
    ])
    assert.deepEqual(attachedSubjects(history), [])
    assert.deepEqual(unattachedSubjects(history), [])
  })

  it('chantier signé puis abandoned : garde sa signature au commit de squash et n’a pas de fusion, à côté d’un chantier done qui en a une [FEAT-90 AC-5]', () => {
    const directory = historyRepository()
    workOnBranch(directory, 'FEAT-1', { signed: 20, closed: 8, status: 'abandoned' })
    const abandoned = squashAndDelete(directory, 'FEAT-1', '[FEAT-1] Abandon (#12)')
    workOnBranch(directory, 'FEAT-2', { signed: 20, closed: 8 })
    const delivered = squashAndDelete(directory, 'FEAT-2', '[FEAT-2] Livraison (#13)')
    const { history } = historyOf(directory)
    assert.deepEqual(kindsOf(history, 'FEAT-2'), [['merge', delivered], ['signature', delivered]])
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['signature', abandoned]])
  })
})

describe('merges of the history', () => {
  for (const style of Object.keys(mergeStyles)) {
    it(`chantier fusionné par ${style}, puis retouché sur la branche de référence : une seule fusion, datée par le premier commit de cette branche où il est done, qui n’est pas répété parmi les autres commits [FEAT-90 AC-7]`, () => {
      const directory = historyRepository()
      const signature = workOnBranch(directory, 'FEAT-1', { signed: 20, closed: 10 })
      git(directory, 'switch', '-q', 'main')
      // A commit of main after the branch point, so that a rebase rewrites the commits of the branch.
      commitAt(directory, 'chore: autre chose', { at: beforeNow(9) })
      const merged = mergeBranch(directory, 'FEAT-1', style, 5)
      writeSigned(directory, 'FEAT-1', { status: 'done', body: 'Texte retouché.\n' })
      commitAt(directory, 'docs(work-items): [FEAT-1] retouche', { at: beforeNow(3) })
      const { history } = historyOf(directory)
      assert.deepEqual(kindsOf(history, 'FEAT-1'), [['merge', merged], ['signature', signature]])
      assert.equal(decisionsOf(history, 'FEAT-1')[0].date, beforeNow(5))
      assert.equal(decisionsOf(history, 'FEAT-1')[0].dateFromCommit, false)
      assert.ok(!attachedCommits(history, 'FEAT-1').some(({ hash }) => hash === merged), 'commit de fusion répété')
      assert.deepEqual(unattachedSubjects(history), ['chore: autre chose'], 'seul « chore: autre chose » n’est pas rattaché')
    })
  }

  it('commit de fusion de la fenêtre qui apporte une clôture plus ancienne qu’elle : la fusion est montrée à ce commit [FEAT-90 AC-7]', () => {
    const directory = historyRepository()
    workOnBranch(directory, 'FEAT-1', { signed: 105, closed: 100 })
    const merged = mergeBranch(directory, 'FEAT-1', 'commit de fusion', 5)
    const { history } = historyOf(directory)
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['merge', merged]])
  })

  it('commit de fusion qui livre plusieurs chantiers : la fusion de chacun est montrée à ce commit [FEAT-90 AC-7]', () => {
    const directory = historyRepository()
    git(directory, 'switch', '-q', '-c', 'epic/EPIC-9-x')
    writeSigned(directory, 'FEAT-1', { status: 'done' })
    const first = commitAt(directory, 'docs(work-items): [FEAT-1] close', { at: beforeNow(10) })
    writeSigned(directory, 'FEAT-2', { status: 'done' })
    const second = commitAt(directory, 'docs(work-items): [FEAT-2] close', { at: beforeNow(9) })
    git(directory, 'switch', '-q', 'main')
    mergeStyles['commit de fusion'](directory, 'epic/EPIC-9-x', beforeNow(5))
    const merged = headOf(directory)
    const { history } = historyOf(directory)
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['merge', merged], ['signature', first]])
    assert.deepEqual(kindsOf(history, 'FEAT-2'), [['merge', merged], ['signature', second]])
  })

  it('chantier fusionné avant la fenêtre et retouché dedans : aucune fusion montrée, à côté d’un chantier fusionné dans la fenêtre [FEAT-90 AC-7]', () => {
    const directory = historyRepository()
    workOnBranch(directory, 'FEAT-1', { signed: 110, closed: 105 })
    mergeBranch(directory, 'FEAT-1', 'squash', 100)
    writeSigned(directory, 'FEAT-1', { status: 'done', body: 'Texte retouché.\n' })
    commitAt(directory, 'docs(work-items): [FEAT-1] retouche', { at: beforeNow(10) })
    const signature = workOnBranch(directory, 'FEAT-2', { signed: 9, closed: 8 })
    const merged = mergeBranch(directory, 'FEAT-2', 'squash', 5)
    const { history } = historyOf(directory)
    assert.deepEqual(kindsOf(history, 'FEAT-2'), [['merge', merged], ['signature', signature]])
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [])
  })

  it('chantier done sur sa seule branche, même quand elle est la branche courante : pas de fusion, à côté d’un chantier fusionné [FEAT-90 AC-7]', () => {
    const directory = historyRepository()
    const signature = workOnBranch(directory, 'FEAT-2', { signed: 20, closed: 8 })
    const merged = mergeBranch(directory, 'FEAT-2', 'squash', 5)
    const unmerged = workOnBranch(directory, 'FEAT-1', { signed: 4, closed: 3 })
    const { history } = historyOf(directory)
    assert.deepEqual(kindsOf(history, 'FEAT-2'), [['merge', merged], ['signature', signature]])
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['signature', unmerged]])
  })

  it('dépôt avec un remote : la fusion se lit sur sa branche par défaut, même si la branche locale du même nom est en retard ; un chantier done sur cette seule branche locale n’a pas de fusion [FEAT-90 AC-7]', () => {
    const directory = historyRepository()
    const before = headOf(directory)
    const signature = workOnBranch(directory, 'FEAT-1', { signed: 20, closed: 8 })
    const merged = mergeBranch(directory, 'FEAT-1', 'squash', 5)
    const origin = temporaryDirectory('atelier-history-origin-')
    git(origin, 'init', '-q', '--bare', '-b', 'main')
    git(directory, 'remote', 'add', 'origin', origin)
    git(directory, 'push', '-q', 'origin', 'main')
    git(directory, 'reset', '-q', '--hard', before)
    writeSigned(directory, 'FEAT-2', { status: 'done' })
    const local = commitAt(directory, 'docs(work-items): [FEAT-2] close', { at: beforeNow(3) })
    const { history, model } = historyOf(directory)
    assert.equal(model.referenceBranch, 'origin/main', 'la fixture doit avoir sa branche de référence sur le remote')
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['merge', merged], ['signature', signature]])
    assert.deepEqual(kindsOf(history, 'FEAT-2'), [['signature', local]])
  })
})

describe('merges of a shallow history', () => {
  it('chantier déjà done à la limite du clone : aucune décision montrée, à côté d’un chantier fusionné après la limite, qui a sa fusion et sa signature [FEAT-90 AC-13]', () => {
    const directory = historyRepository()
    // Squashes `id` into main `days` days before NOW and deletes its branch.
    const deliver = (id, days) => {
      workOnBranch(directory, id, { signed: days + 2, closed: days + 1 })
      const hash = mergeBranch(directory, id, 'squash', days)
      git(directory, 'branch', '-q', '-D', branchOf(id))
      return hash
    }
    const boundary = deliver('FEAT-1', 10)
    const merged = deliver('FEAT-2', 5)
    const clone = join(temporaryDirectory('atelier-history-shallow-'), 'clone')
    git(directory, 'clone', '-q', '--depth', '2', pathToFileURL(directory).href, clone)
    assert.equal(git(clone, 'rev-list', '--max-parents=0', 'HEAD').trim(), boundary, 'la fixture doit avoir sa limite au squash de FEAT-1')
    const { history } = historyOf(clone)
    assert.deepEqual(kindsOf(history, 'FEAT-2'), [['merge', merged], ['signature', merged]])
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [])
  })
})

describe('history without a reference branch', () => {
  it('fusions signalées non disponibles par mergesUnavailable, sans entrée history dans unavailable ; signature, verdict et autres commits montrés [FEAT-90 AC-14]', () => {
    const directory = historyRepository()
    git(directory, 'branch', '-m', 'main', 'trunk')
    writeSigned(directory, 'FEAT-1')
    const signature = commitAt(directory, 'docs(work-items): [FEAT-1] sign spec', { at: beforeNow(20) })
    writeSigned(directory, 'FEAT-1', { status: 'done', files: acceptedReport })
    const closed = commitAt(directory, 'docs(work-items): [FEAT-1] close', { at: beforeNow(10) })
    commitAt(directory, 'docs(work-items): [FEAT-1] suite', { at: beforeNow(5) })
    commitAt(directory, 'sans identifiant', { at: beforeNow(4) })
    const { history, model } = historyOf(directory)
    assert.equal(model.referenceBranch, null, 'la fixture ne doit pas avoir de branche de référence')
    assert.equal(history.mergesUnavailable, 'no-reference-branch')
    assert.ok(!model.unavailable.some(({ section }) => section === 'history'), JSON.stringify(model.unavailable))
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['verdict', closed], ['signature', signature]])
    assert.deepEqual(attachedSubjects(history), ['docs(work-items): [FEAT-1] suite'])
    assert.deepEqual(unattachedSubjects(history), ['sans identifiant'])
  })
})
