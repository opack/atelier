import assert from 'node:assert/strict'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'
import { openTabOf } from './helpers-overview-window.mjs'

// Shared by the tests of the table of the open follow-ups: the page given to them, and what its reader sees.

const COLUMNS = ['Suite', 'EPIC', 'Texte', 'État', 'Créée le']
const DONE = { status: 'done', step: 'done', closed: true }

const openFollowUp = (id, text, closedAt) => ({ id, origin: id.split('/')[0], text, state: 'open', closedAt, by: [] })
const followUpInProgress = (id, text, closedAt, by) => ({ ...openFollowUp(id, text, closedAt), state: 'in-progress', by: by.map((citer) => ({ ...citer, state: 'in-progress' })) })

// In an order that no column gives. SPIKE-30 is absent from the work items of the model.
const FOLLOW_UPS = [
  openFollowUp('FIX-22/F10', 'Zone de recherche trop étroite', '2026-11-20'),
  followUpInProgress('TEC-1/F2', 'mesurer la durée des contrôles', '', [
    { id: 'FEAT-40', branches: ['feat/FEAT-40-mesure', 'origin/feat/FEAT-40-mesure'] },
    { id: 'FEAT-41', branches: [] },
  ]),
  followUpInProgress('FIX-22/F2', 'aide à la recherche', '2026-12-01', [{ id: 'FEAT-41', branches: ['feat/FEAT-41-aide'] }]),
  openFollowUp('FEAT-9/F1', 'Recherche par date', '2026-10-05'),
  openFollowUp('SPIKE-30/F1', 'comparer les navigateurs', '2026-11-02'),
  openFollowUp('FEAT-14/F1', 'Élargir la recherche', '2026-11-12'),
  openFollowUp('FIX-22/F3', 'couleur des titres', '2026-11-20'),
]
const ALL_IDS = FOLLOW_UPS.map((followUp) => followUp.id)

// EPIC-7 has a child without any follow-up.
const WORK_ITEMS = [
  workItemOf('FEAT-40', { title: 'Mesure', parent: ['EPIC-7'] }),
  workItemOf('FEAT-41', { title: 'Aide', parent: ['EPIC-12'] }),
  workItemOf('TEC-1', DONE),
  workItemOf('FEAT-9', { ...DONE, parent: ['EPIC-5'] }),
  workItemOf('FEAT-14', { ...DONE, parent: ['EPIC-12'] }),
  workItemOf('FIX-22', { ...DONE, parent: ['EPIC-12'] }),
]
const MODEL = modelOf({ workItems: WORK_ITEMS, followUps: FOLLOW_UPS })

// Follow-ups FIX-1/F1, FIX-2/F1… in the states `states`, each worked on by FEAT-40 unless it is open.
const followUpsInStates = (states) => states.map((state, index) => {
  const followUp = openFollowUp(`FIX-${index + 1}/F1`, 'texte', '2026-11-20')
  return state === 'open' ? followUp : { ...followUp, state, by: [{ id: 'FEAT-40', state, branches: [] }] }
})

// The table of the follow-ups of `document`, its tab open.
function followUpsOf(document) {
  const table = tableReader(document, 'Suite')
  openTabOf(table.section)
  return table
}

const openFollowUps = () => followUpsOf(openPage(MODEL))

// Fails unless `table` shows the rows `ids`, and their number out of the total.
function assertShown(table, ids, message) {
  assert.deepEqual(table.shownIds(), ids, message)
  assert.deepEqual(table.result(), [ids.length, ALL_IDS.length], message)
}

// All that the reader can change in `table`.
function displayOf(table) {
  return {
    ids: table.shownIds(),
    result: table.result(),
    sorts: table.sorts(),
    choices: [...table.section.querySelectorAll('select')].map((select) => select.value),
    pressed: table.pressedCounters(),
    typed: [...table.section.querySelectorAll('input')].map((input) => input.value),
  }
}

export { ALL_IDS, assertShown, COLUMNS, displayOf, FOLLOW_UPS, followUpsInStates, followUpsOf, MODEL, openFollowUp, openFollowUps, WORK_ITEMS }
