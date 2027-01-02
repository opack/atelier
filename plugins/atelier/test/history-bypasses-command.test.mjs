import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { git, headOf, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { attachedSubjects, beforeNow, commitAt, gitAt, historyOf, historyRepository, unattachedSubjects } from './helpers-history.mjs'

// `atelier overview --json`, section `history`, on real repositories: the bypasses, read in the lines
// `Atelier-Bypass: <reason>` of the commit messages, and the work items they are attached to.

const UNATTACHED = 'sans chantier'

// Commits everything `days` days before NOW with `subject` and a bypass line; returns the hash.
const bypassAt = (directory, subject, days, reason = 'urgence') => commitAt(directory, `${subject}\n\nAtelier-Bypass: ${reason}`, { at: beforeNow(days) })

// Creates and checks out the branch of `id` from `from`, with its draft spec, whose `branch:` names it.
function startBranch(directory, id, from = 'main') {
  git(directory, 'switch', '-q', '-c', `feat/${id}-x`, from)
  writeWorkItem(directory, { id, status: 'draft' })
  commitAt(directory, `docs(work-items): [${id}] spec`, { at: beforeNow(25) })
}

// Writes the signed spec of `id`, which names no branch.
const writeSigned = (directory, id, status = 'signed') => writeWorkItem(directory, { id, status, relations: { signed_by: 'Ada Lovelace', signed_at: '2026-12-01', branch: '' } })

const workItemOf = (history, id) => history.workItems.find((workItem) => workItem.id === id)

// Subject of each bypass shown → the sorted ids of the work items that show it, UNATTACHED for none.
function placesOf(history) {
  const shown = [...history.workItems.map(({ id, bypasses }) => [id, bypasses]), [UNATTACHED, history.unattachedBypasses]]
  const pairs = shown.flatMap(([id, bypasses]) => bypasses.map(({ commit }) => ({ id, subject: commit.subject })))
  return Object.fromEntries([...Map.groupBy(pairs, ({ subject }) => subject)].map(([subject, own]) => [subject, own.map(({ id }) => id).sort()]))
}

describe('bypasses of the history', () => {
  it('commit qui porte une ligne Atelier-Bypass : montré dans son chantier avec sa raison, sa date et son auteur, ni répété parmi les autres commits ni compté non rattaché ; sans chantier, montré à part et pas compté non plus [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    const attached = bypassAt(directory, 'fix(page): [FEAT-1] répare la page', 10, 'panne en production')
    const unattached = commitAt(directory, 'répare le serveur\n\nAtelier-Bypass: pas de chantier', { at: beforeNow(9), author: 'Grace Hopper' })
    const { history } = historyOf(directory)
    assert.deepEqual(history.workItems, [{
      id: 'FEAT-1',
      decisions: [],
      bypasses: [{
        commit: { repository: 'project', hash: attached, committedAt: beforeNow(10), author: 'Test', subject: 'fix(page): [FEAT-1] répare la page' },
        reasons: ['panne en production'],
      }],
      commits: [],
    }])
    assert.deepEqual(history.unattachedBypasses, [{
      commit: { repository: 'project', hash: unattached, committedAt: beforeNow(9), author: 'Grace Hopper', subject: 'répare le serveur' },
      reasons: ['pas de chantier'],
    }])
    assert.deepEqual(unattachedSubjects(history), [])
  })

  it('ligne séparée du bloc de trailers par une ligne vide, ou lignes au milieu du message : toutes les raisons, dans l’ordre du message, une raison répétée une seule fois, à sa première place ; « Atelier-Bypass » au milieu d’une phrase n’est pas un débrayage [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    const coAuthor = 'Co-Authored-By: Grace Hopper <grace@example.com>'
    const messages = [
      ['fix(page): [FEAT-1] ligne séparée', `Atelier-Bypass: panne en production\n\n${coAuthor}`],
      ['fix(page): [FEAT-1] lignes au milieu', `* premier commit\n\nAtelier-Bypass: panne en production\n\n* second commit\n\nAtelier-Bypass: spec à signer\nTexte qui suit.\n\n${coAuthor}`],
      ['fix(page): [FEAT-1] raison répétée', `* premier commit\n\nAtelier-Bypass: panne en production\n\n* second commit\n\nAtelier-Bypass: spec à signer\n\n* troisième commit\n\nAtelier-Bypass: panne en production`],
      ['docs(page): [FEAT-1] phrase', `Ajouter « Atelier-Bypass: raison » à chaque commit.\n\n${coAuthor}`],
    ]
    messages.forEach(([subject, body], index) => commitAt(directory, `${subject}\n\n${body}`, { at: beforeNow(10 - index) }))
    const { history } = historyOf(directory)
    assert.deepEqual((workItemOf(history, 'FEAT-1')?.bypasses ?? []).map(({ commit, reasons }) => [commit.subject, reasons]), [
      ['fix(page): [FEAT-1] raison répétée', ['panne en production', 'spec à signer']],
      ['fix(page): [FEAT-1] lignes au milieu', ['panne en production', 'spec à signer']],
      ['fix(page): [FEAT-1] ligne séparée', ['panne en production']],
    ])
    assert.deepEqual(attachedSubjects(history), ['docs(page): [FEAT-1] phrase'])
  })

  it('débrayages du plus récent au plus ancien, seulement ceux de la fenêtre ; un débrayage compte dans l’activité de son chantier [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft' })
    commitAt(directory, 'docs(work-items): [FEAT-2] spec', { at: beforeNow(100) })
    bypassAt(directory, 'fix(page): [FEAT-1] hors fenêtre', 95)
    bypassAt(directory, 'fix(page): [FEAT-1] ancien', 12)
    bypassAt(directory, 'sans identifiant, ancien', 11)
    commitAt(directory, 'fix(page): [FEAT-2] ordinaire', { at: beforeNow(8) })
    bypassAt(directory, 'fix(page): [FEAT-1] récent', 4)
    bypassAt(directory, 'sans identifiant, récent', 3)
    const { history } = historyOf(directory)
    const subjects = (bypasses) => bypasses.map(({ commit }) => commit.subject)
    assert.deepEqual(history.workItems.map(({ id, bypasses }) => [id, subjects(bypasses)]), [
      ['FEAT-1', ['fix(page): [FEAT-1] récent', 'fix(page): [FEAT-1] ancien']],
      ['FEAT-2', []],
    ])
    assert.deepEqual(subjects(history.unattachedBypasses), ['sans identifiant, récent', 'sans identifiant, ancien'])
  })
})

describe('bypasses attached by the decisions of their commit', () => {
  // Closes `ids` on a branch with a bypass, then squashes it into main 5 days before NOW with `subject`,
  // the bypass line in the middle of the message, and deletes the branch. Returns the hash of the squash.
  function squashDelivery(directory, ids, subject) {
    git(directory, 'switch', '-q', '-c', 'livraison', 'main')
    ids.forEach((id) => writeSigned(directory, id, 'done'))
    bypassAt(directory, 'clôture', 8)
    git(directory, 'switch', '-q', 'main')
    gitAt(directory, { at: beforeNow(5) }, 'merge', '-q', '--squash', 'livraison')
    const hash = commitAt(directory, `${subject}\n\n* clôture\n\nAtelier-Bypass: urgence\n\n* suite\n\nCo-Authored-By: Grace Hopper <grace@example.com>`, { at: beforeNow(5) })
    git(directory, 'branch', '-q', '-D', 'livraison')
    return hash
  }

  it('squash « [<ID>] Titre (#n) » d’une branche supprimée, qui livre un chantier : montré dans le bloc de ce chantier, à côté de ses décisions, et pas sans chantier [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    const hash = squashDelivery(directory, ['FEAT-1'], '[FEAT-1] Ajoute la page (#12)')
    const { history } = historyOf(directory)
    const { decisions, bypasses } = workItemOf(history, 'FEAT-1')
    assert.deepEqual(decisions.map(({ kind, commit }) => [kind, commit.hash]), [['merge', hash], ['signature', hash]])
    assert.deepEqual(bypasses.map(({ commit, reasons }) => [commit.hash, reasons]), [[hash, ['urgence']]])
    assert.deepEqual(history.unattachedBypasses, [])
    assert.deepEqual(unattachedSubjects(history), [])
  })

  it('squash qui livre plusieurs chantiers : montré dans le bloc de chacun [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    squashDelivery(directory, ['FEAT-1', 'FEAT-2'], 'Livraison commune (#13)')
    const { history } = historyOf(directory)
    assert.deepEqual(placesOf(history), { 'Livraison commune (#13)': ['FEAT-1', 'FEAT-2'] })
  })

  it('l’identifiant du sujet passe avant les décisions du commit, qui passent avant la branche qui le contient [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    writeWorkItem(directory, { id: 'FEAT-3', status: 'draft' })
    commitAt(directory, 'docs(work-items): [FEAT-3] spec', { at: beforeNow(100) })
    startBranch(directory, 'FEAT-1')
    writeSigned(directory, 'FEAT-2')
    bypassAt(directory, 'signe FEAT-2', 10)
    writeSigned(directory, 'FEAT-4')
    bypassAt(directory, 'docs(work-items): [FEAT-3] signe aussi FEAT-4', 9)
    const { history } = historyOf(directory)
    assert.deepEqual(['FEAT-2', 'FEAT-4'].map((id) => workItemOf(history, id)?.decisions.length), [1, 1], 'chaque commit de la fixture doit porter une signature')
    assert.deepEqual(placesOf(history), {
      'signe FEAT-2': ['FEAT-2'],
      'docs(work-items): [FEAT-3] signe aussi FEAT-4': ['FEAT-3'],
    })
  })
})

describe('bypasses attached by the branch that contains their commit', () => {
  it('sujet sans identifiant connu : rattaché à chaque chantier dont la branche le contient ; sans chantier quand la branche par défaut le contient aussi, ou qu’aucun chantier ne nomme sa branche [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    bypassAt(directory, 'sur main', 28)
    startBranch(directory, 'FEAT-1')
    bypassAt(directory, 'sur la première branche', 20)
    bypassAt(directory, 'fix(page): [FEAT-99] chantier inconnu', 19)
    startBranch(directory, 'FEAT-2', 'feat/FEAT-1-x')
    bypassAt(directory, 'sur la seconde branche, partie de la première', 15)
    git(directory, 'switch', '-q', '-c', 'essai', 'main')
    bypassAt(directory, 'sur une branche sans chantier', 10)
    const { history } = historyOf(directory)
    assert.deepEqual(placesOf(history), {
      'sur main': [UNATTACHED],
      'sur la première branche': ['FEAT-1', 'FEAT-2'],
      'fix(page): [FEAT-99] chantier inconnu': ['FEAT-1', 'FEAT-2'],
      'sur la seconde branche, partie de la première': ['FEAT-2'],
      'sur une branche sans chantier': [UNATTACHED],
    })
  })

  it('commit apporté à la branche du chantier par un commit de fusion, sa propre branche étant supprimée : rattaché à ce chantier [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    startBranch(directory, 'FEAT-1')
    git(directory, 'switch', '-q', '-c', 'aide')
    bypassAt(directory, 'coup de main', 10)
    git(directory, 'switch', '-q', 'feat/FEAT-1-x')
    gitAt(directory, { at: beforeNow(9) }, 'merge', '-q', '--no-ff', '-m', 'Merge aide', 'aide')
    git(directory, 'branch', '-q', '-D', 'aide')
    const { history } = historyOf(directory)
    assert.deepEqual(placesOf(history), { 'coup de main': ['FEAT-1'] })
  })

  it('squash et commit d’origine encore présent sur la branche du chantier : montrés tous les deux [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    startBranch(directory, 'FEAT-1')
    const original = bypassAt(directory, 'correctif', 10)
    git(directory, 'switch', '-q', 'main')
    gitAt(directory, { at: beforeNow(5) }, 'merge', '-q', '--squash', 'feat/FEAT-1-x')
    const squash = bypassAt(directory, 'fix(page): [FEAT-1] correctif', 5)
    const { history } = historyOf(directory)
    assert.deepEqual((workItemOf(history, 'FEAT-1')?.bypasses ?? []).map(({ commit }) => commit.hash), [squash, original])
  })

  it('dépôt avec un remote : une branche seulement distante rattache ; la branche par défaut est celle du remote, même si la branche locale du même nom est en retard [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    const before = headOf(directory)
    bypassAt(directory, 'déjà sur la branche par défaut du remote', 20)
    startBranch(directory, 'FEAT-1')
    bypassAt(directory, 'sur la branche distante', 10)
    const origin = temporaryDirectory('atelier-history-origin-')
    git(origin, 'init', '-q', '--bare', '-b', 'main')
    git(directory, 'remote', 'add', 'origin', origin)
    git(directory, 'push', '-q', 'origin', 'main', 'feat/FEAT-1-x')
    git(directory, 'switch', '-q', 'main')
    git(directory, 'reset', '-q', '--hard', before)
    git(directory, 'branch', '-q', '-D', 'feat/FEAT-1-x')
    const { history, model } = historyOf(directory)
    assert.equal(model.referenceBranch, 'origin/main', 'la fixture doit avoir sa branche par défaut sur le remote')
    assert.deepEqual(placesOf(history), {
      'déjà sur la branche par défaut du remote': [UNATTACHED],
      'sur la branche distante': ['FEAT-1'],
    })
  })

  it('branchBase déclarée : un débrayage que contient cette branche reste sans chantier, même si la branche par défaut de git ne le contient pas', () => {
    const directory = historyRepository({ branchBase: 'dev' })
    git(directory, 'switch', '-q', '-c', 'dev')
    bypassAt(directory, 'sur dev', 20)
    startBranch(directory, 'FEAT-1', 'dev')
    bypassAt(directory, 'sur la branche du chantier', 10)
    const { history } = historyOf(directory)
    assert.deepEqual(placesOf(history), {
      'sur dev': [UNATTACHED],
      'sur la branche du chantier': ['FEAT-1'],
    })
  })

  it('branche du chantier en retard en local : un débrayage que seule la branche distante du même nom contient est rattaché au chantier [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    startBranch(directory, 'FEAT-1')
    const before = headOf(directory)
    const pushed = bypassAt(directory, 'poussé depuis une autre machine', 10)
    const origin = temporaryDirectory('atelier-history-origin-')
    git(origin, 'init', '-q', '--bare', '-b', 'main')
    git(directory, 'remote', 'add', 'origin', origin)
    git(directory, 'push', '-q', 'origin', 'main', 'feat/FEAT-1-x')
    git(directory, 'reset', '-q', '--hard', before)
    const containing = git(directory, 'for-each-ref', '--format=%(refname)', '--contains', pushed)
    assert.equal(containing.trim(), 'refs/remotes/origin/feat/FEAT-1-x', 'seule la branche distante de la fixture doit contenir le débrayage')
    const { history } = historyOf(directory)
    assert.deepEqual(placesOf(history), { 'poussé depuis une autre machine': ['FEAT-1'] })
  })

  it('commitFormat null : un sujet sans « [<ID>] » ne rattache rien, la branche rattache toujours [FEAT-90 AC-11]', () => {
    const directory = historyRepository({ commitFormat: null })
    writeWorkItem(directory, { id: 'FEAT-2', status: 'draft' })
    commitAt(directory, 'brouillon', { at: beforeNow(100) })
    startBranch(directory, 'FEAT-1')
    bypassAt(directory, 'fix: FEAT-2 cité, correctif', 10)
    const { history } = historyOf(directory)
    assert.deepEqual(placesOf(history), { 'fix: FEAT-2 cité, correctif': ['FEAT-1'] })
  })

  it('branche par défaut inconnue : aucun débrayage rattaché par la branche [FEAT-90 AC-11]', () => {
    const directory = historyRepository()
    git(directory, 'branch', '-m', 'main', 'trunk')
    startBranch(directory, 'FEAT-1', 'trunk')
    bypassAt(directory, 'sur la branche du chantier', 10)
    const { history, model } = historyOf(directory)
    assert.equal(model.referenceBranch, null, 'la fixture ne doit pas avoir de branche par défaut')
    assert.equal(model.workItems.find(({ id }) => id === 'FEAT-1').branch, 'feat/FEAT-1-x', 'la fixture doit nommer la branche du chantier')
    assert.deepEqual(placesOf(history), { 'sur la branche du chantier': [UNATTACHED] })
  })
})

describe('bypasses without a reference branch', () => {
  it('fusions non disponibles, débrayages montrés avec leur raison, dans leur chantier ou sans chantier [FEAT-90 AC-14]', () => {
    const directory = historyRepository()
    git(directory, 'branch', '-m', 'main', 'trunk')
    bypassAt(directory, 'fix(page): [FEAT-1] correctif', 10, 'panne en production')
    bypassAt(directory, 'sans identifiant', 9, 'pas de chantier')
    const { history } = historyOf(directory)
    assert.equal(history.mergesUnavailable, 'no-reference-branch')
    assert.deepEqual((workItemOf(history, 'FEAT-1')?.bypasses ?? []).map(({ reasons }) => reasons), [['panne en production']])
    assert.deepEqual(history.unattachedBypasses.map(({ reasons }) => reasons), [['pas de chantier']])
  })
})
