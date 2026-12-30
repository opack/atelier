import assert from 'node:assert/strict'
import { click, isShown, shownText } from './helpers-overview-dom.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { focusOn } from './helpers-overview-popup.mjs'
import { tableReader } from './helpers-overview-table.mjs'

// Shared by the tests of the history of the overview page (`history` of the contract): the models given to the
// page, and the column « Historique » and its panel as their reader uses them.

// ---------- Models ----------

let commitCount = 0
// A commit of the contract, committed at `committedAt`; `fields` replaces the defaults.
export const commitOf = (committedAt, fields = {}) => ({ repository: 'project', hash: String(++commitCount).padStart(40, 'a'), committedAt, author: 'Zoé', subject: 'chore: sujet', ...fields })
export const signatureOf = (date, commit, fields = {}) => ({ kind: 'signature', date, dateFromCommit: false, signedBy: 'Opack', commit, ...fields })
export const verdictOf = (date, commit, fields = {}) => ({ kind: 'verdict', date, dateFromCommit: false, verdict: 'livré conforme', commit, ...fields })
// A merge, or a closure with `kind`: always dated by its commit, `dateFromCommit` false.
export const mergeOf = (commit, kind = 'merge') => ({ kind, date: commit.committedAt, dateFromCommit: false, commit })
export const bypassOf = (commit, ...reasons) => ({ commit, reasons })
// A work item of `history.workItems`; `fields` replaces the empty defaults.
export const activityOf = (id, fields = {}) => ({ id, decisions: [], bypasses: [], commits: [], ...fields })

// A model whose `history` has `fields` in place of the defaults (30 days before 2026-12-08 18:30 UTC, no action).
export function historyModelOf(fields = {}, modelFields = {}) {
  const { history } = modelOf()
  return modelOf({ workItems: [workItemOf('FEAT-20')], history: { ...history, ...fields }, ...modelFields })
}

// Fails unless the texts of `expected` are all in `text`, in this order.
export function assertInOrder(text, expected) {
  const positions = expected.map((part) => text.toLowerCase().indexOf(part.toLowerCase()))
  expected.forEach((part, index) => assert.ok(positions[index] >= 0, `« ${part} » absent : ${text}`))
  assert.deepEqual(positions, [...positions].sort((a, b) => a - b), `ordre attendu ${expected.join(' > ')} : ${text}`)
}

// Runs `act` on a machine whose time zone is `zone`.
export function inTimeZone(zone, act) {
  const previous = process.env.TZ
  process.env.TZ = zone

  try {
    return act()
  } finally {
    if (previous === undefined) {
      delete process.env.TZ
    } else {
      process.env.TZ = previous
    }
  }
}

// ---------- The reader ----------

// What a screen reader announces for `element`: the elements that name it, else its label, else its text.
export function accessibleName(element) {
  const namingIds = element.getAttribute('aria-labelledby')?.split(' ') ?? []
  const namingTexts = namingIds.map((id) => element.ownerDocument.getElementById(id)?.textContent ?? '')
  const name = namingTexts.join(' ') || (element.getAttribute('aria-label') ?? element.textContent)
  return name.replace(/\s+/g, ' ').trim()
}

// The table of the other commits in `block`, the block of a work item, shown or not: its titles, then the cells of
// each of its rows.
export function commitsTableOf(block) {
  const rows = [...block.querySelectorAll('table tr')]
  assert.ok(rows.length > 0, `aucun tableau des autres commits : ${block.textContent}`)
  const [titles, ...commits] = rows.map((row) => [...row.querySelectorAll('th, td')].map(shownText))

  return { titles, commits }
}

// The panel of the history in `document`, and the buttons of the column « Historique » that open it.
export function historyReader(document) {
  const workItems = tableReader(document, 'Identifiant')
  const panel = document.getElementById('atelier-history')
  assert.ok(panel, 'panneau « atelier-history » absent de la page')

  function buttonOf(id) {
    const button = workItems.cell(id, 'Historique').querySelector('button')
    assert.ok(button, `bouton de l’historique de ${id} absent`)
    return button
  }

  // As with the keyboard: the button has the focus when it is pressed.
  function press(button) {
    focusOn(button)
    click(button)
  }

  const closeButton = () => [...panel.querySelectorAll('button')].find((button) => button.textContent.trim() === 'Fermer')
  const blocks = () => [...panel.querySelectorAll('[data-history-of]')]

  return {
    panel,
    buttonOf,
    pressButtonOf: (id) => press(buttonOf(id)),
    close: () => press(closeButton()),
    isOpen: () => isShown(panel),
    // The work items whose history is shown: at most one.
    shownIds: () => blocks().filter(isShown).map((block) => block.getAttribute('data-history-of')),
  }
}
