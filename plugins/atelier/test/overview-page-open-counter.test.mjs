import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isShownInSection } from './helpers-overview-dom.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, openWorkItems, tableReader } from './helpers-overview-table.mjs'

// The counter « Ouverts » of the table of the work items, the one that hides the closed ones: chosen when the page
// opens, it gives way to the states and they give way to it. The other counters:
// overview-page-work-items-filters.test.mjs and overview-page-table.test.mjs; the favorites:
// overview-page-favorites.test.mjs; a link to a closed work item: overview-page-follow-link.test.mjs.

const CLOSED = { status: 'done', step: 'done', closed: true }

// In the default order of the page.
const WORK_ITEMS = [
  workItemOf('FEAT-20', { title: 'Lenteur des tests' }),
  workItemOf('FEAT-21', { title: 'Affichage', state: 'ready', step: 'plan' }),
  workItemOf('TEC-27', { title: 'Outillage', status: 'draft', step: 'draft' }),
  workItemOf('FEAT-22', { ...CLOSED, title: 'Lots', state: 'done', awaitingDelivery: true }),
  workItemOf('FEAT-23', { ...CLOSED, title: 'Couleurs', state: 'done' }),
  workItemOf('FIX-24', { ...CLOSED, title: 'Bandeau' }),
  workItemOf('FEAT-25', { ...CLOSED, title: 'Compteurs' }),
  workItemOf('TEC-26', { title: 'Hors ligne', status: 'abandoned', step: 'abandoned', closed: true }),
]
const MODEL = modelOf({ workItems: WORK_ITEMS })
const ALL_IDS = WORK_ITEMS.map(({ id }) => id)
// The closed one that awaits its delivery is among them.
const OPEN_IDS = ['FEAT-20', 'FEAT-21', 'TEC-27', 'FEAT-22']
const DELIVERED_IDS = ['FIX-24', 'FEAT-25']

const OPEN = 'Ouverts'

// Fails unless `table` shows the rows `ids`, the counters `chosen` being the only ones chosen.
function assertFiltered(table, chosen, ids, message) {
  assert.deepEqual([table.pressedCounters(), table.shownIds()], [chosen, ids], message)
}

describe('page of the overview: counter of the open work items', () => {
  it('placé avant les états, il est choisi à l’ouverture et porte le nombre des chantiers montrés : ni clos, ni livrés, ni abandonnés, sauf en attente de livraison [FEAT-151 AC-36]', () => {
    const table = openWorkItems(MODEL)
    const labels = table.counters().map(({ label }) => label)

    assertFiltered(table, [OPEN], OPEN_IDS)
    assert.equal(table.counter(OPEN).count, OPEN_IDS.length)
    assert.deepEqual(labels.slice(labels.indexOf(OPEN)).slice(0, 2), [OPEN, 'Brouillon'])
  })

  it('un état choisi le remplace, et lui tous les états choisis ; aucun des deux choisi, tous les chantiers sont montrés [FEAT-151 AC-36]', () => {
    const table = openWorkItems(MODEL)
    const STEPS = [
      { click: 'Livré', chosen: ['Livré'], ids: DELIVERED_IDS },
      { click: 'Prêt', chosen: ['Prêt', 'Livré'], ids: ['FEAT-21', ...DELIVERED_IDS] },
      { click: OPEN, chosen: [OPEN], ids: OPEN_IDS },
      { click: OPEN, chosen: [], ids: ALL_IDS },
      { click: OPEN, chosen: [OPEN], ids: OPEN_IDS },
      { click: 'Clos', chosen: ['Clos'], ids: ['FEAT-22', 'FEAT-23'] },
      { click: 'Clos', chosen: [], ids: ALL_IDS },
    ]

    for (const [index, { click, chosen, ids }] of STEPS.entries()) {
      table.clickCounter(click)
      assertFiltered(table, chosen, ids, `clic ${index + 1}, « ${click} »`)
    }
  })

  it('un type choisi se croise avec lui et le laisse choisi [FEAT-151 AC-32]', () => {
    const table = openWorkItems(MODEL)

    table.clickCounter('FEAT')
    assertFiltered(table, [OPEN, 'FEAT'], ['FEAT-20', 'FEAT-21', 'FEAT-22'])

    table.clickCounter(OPEN)
    assertFiltered(table, ['FEAT'], ['FEAT-20', 'FEAT-21', 'FEAT-22', 'FEAT-23', 'FEAT-25'])
  })

  it('sans aucun chantier ouvert, il reste choisi, à zéro, et se libère [FEAT-151 AC-33, AC-36]', () => {
    const table = openWorkItems(modelOf({ workItems: WORK_ITEMS.filter(({ id }) => DELIVERED_IDS.includes(id)) }))
    assertFiltered(table, [OPEN], [])
    assert.equal(table.counter(OPEN).count, 0)

    table.clickCounter(OPEN)
    assertFiltered(table, [], DELIVERED_IDS)
    assert.equal(table.counter(OPEN).button.disabled, true)
  })

  it('un chantier livré demandé par le champ « Chantier » ou par la recherche n’est pas montré, mais « Livré » porte 1 et le montre [FEAT-151 AC-34]', () => {
    const WAYS_TO_ASK = {
      champ: (table) => table.typeIn('Chantier', 'FEAT-25'),
      recherche: (table) => table.search('compteurs'),
    }

    for (const [name, ask] of Object.entries(WAYS_TO_ASK)) {
      const table = openWorkItems(MODEL)

      ask(table)
      assertFiltered(table, [OPEN], [], name)
      assert.deepEqual([table.counter(OPEN).count, table.counter('Livré').count], [0, 1], name)

      table.clickCounter('Livré')
      assertFiltered(table, ['Livré'], ['FEAT-25'], name)
    }
  })

  it('« Effacer les filtres », montré dès l’ouverture, le libère, clos compris, et disparaît [FEAT-151 AC-47]', () => {
    const table = openWorkItems(MODEL)
    assert.equal(isShownInSection(table.resetButton()), true)

    table.reset()
    assertFiltered(table, [], ALL_IDS)
    assert.equal(isShownInSection(table.resetButton()), false)
  })

  it('sans le script, il n’est pas choisi, est inactif, et tous les chantiers sont montrés [FEAT-151 AC-36]', () => {
    const table = tableReader(openPage(MODEL, { withScript: false }), 'Identifiant')

    assertFiltered(table, [], ALL_IDS)
    assert.equal(table.counter(OPEN).button.disabled, true)
  })
})
