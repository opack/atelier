import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { followUpsInStates } from './helpers-overview-follow-ups.mjs'
import { bypassOf, commitOf, historyModelOf } from './helpers-overview-history.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, openWorkItems, tableReader } from './helpers-overview-table.mjs'

// What the tables of the overview page share, used as a reader does on the generated page: the counters above
// them, which filter by state, by type or by relation, and their centered columns. What is proper to a table is in
// its own file. How a counter and a centered column look is checked in a browser.

const DELIVERED = { status: 'done', step: 'done', closed: true }
const READY = { state: 'ready', step: 'plan' }

const relationOf = (source, relation, target) => ({ source, relation, target, targetKnown: true })

// In the default order of each table.
const MODEL = historyModelOf({
  unattachedCommits: [
    commitOf('2026-12-07T10:00:00.000Z', { subject: 'Merge branch main', kind: 'merge' }),
    commitOf('2026-12-06T10:00:00.000Z', { subject: 'chore: ménage sur main', kind: 'other' }),
    commitOf('2026-12-04T10:00:00.000Z', { subject: 'chore: outillage', kind: 'other' }),
  ],
  unattachedBypasses: [bypassOf(commitOf('2026-12-05T10:00:00.000Z'), 'serveur arrêté')],
}, {
  workItems: [
    workItemOf('FEAT-20', { title: 'Lenteur des tests', parent: ['EPIC-7'] }),
    workItemOf('FEAT-21', { ...READY, parent: ['EPIC-7'] }),
    workItemOf('FIX-22', READY),
    workItemOf('FIX-23', { state: 'blocked', step: 'plan' }),
    workItemOf('EPIC-7', { step: 'epic-children' }),
    workItemOf('TEC-24', { ...DELIVERED, title: 'Lenteur de la page' }),
    workItemOf('FEAT-25', { ...DELIVERED, parent: ['EPIC-7'] }),
  ],
  followUps: followUpsInStates(['open', 'draft', 'open', 'ready']),
  relations: [
    relationOf('FEAT-21', 'parent', 'EPIC-7'),
    relationOf('FIX-22', 'depends-on', 'FEAT-20'),
    relationOf('FIX-23', 'parent', 'EPIC-7'),
    relationOf('TEC-24', 'replaces', 'FIX-22'),
  ],
})

// The first column of each table that has counters.
const WORK_ITEMS = 'Identifiant'
const FOLLOW_UPS = 'Suite'
const UNATTACHED = 'Date'
const RELATIONS = 'Chantier'

const openTable = (firstColumn, options) => tableReader(openPage(MODEL, options), firstColumn)

// The counters that do not read zero: { label: count }.
const countsOf = (table) => Object.fromEntries(table.counters().filter(({ count }) => count > 0).map(({ label, count }) => [label, count]))

// The buttons above `table` other than its counters and the arrow of its field.
function otherButtonsOf(table) {
  const counterButtons = table.counters().map(({ button }) => button)

  return [...table.section.querySelectorAll('button')]
    .filter((button) => !button.closest('table') && !button.hasAttribute('aria-controls') && !counterButtons.includes(button))
    .map((button) => button.textContent)
}

describe('page of the overview: counters that filter a table', () => {
  it('chaque tableau a un compteur par état, par type ou par relation, « EPIC » pour seule liste et « Réinitialiser » pour seul autre bouton [FEAT-151 AC-32, AC-36]', () => {
    const EVERY_STATE = ['Abandonné', 'Bloqué', 'Brouillon', 'Clos', 'En cours', 'Livré', 'Prêt', 'Signé']
    const EXAMPLES = [
      { firstColumn: WORK_ITEMS, counters: [...EVERY_STATE, 'EPIC', 'FEAT', 'FIX', 'TEC'], lists: ['EPIC'] },
      { firstColumn: FOLLOW_UPS, counters: ['Brouillon', 'Ouverte', 'Prêt'], lists: ['EPIC'] },
      { firstColumn: UNATTACHED, counters: ['Débrayage', 'Fusion', 'Hors chantier'], lists: [] },
      { firstColumn: RELATIONS, counters: ['a pour parent', 'dépend de', 'remplace'], lists: [] },
    ]

    for (const { firstColumn, counters, lists } of EXAMPLES) {
      const table = openTable(firstColumn)

      assert.deepEqual(table.counters().map(({ label }) => label).sort(), [...counters].sort(), firstColumn)
      assert.deepEqual([...table.section.querySelectorAll('select')].map(table.label), lists, firstColumn)
      assert.deepEqual(otherButtonsOf(table), ['Réinitialiser'], firstColumn)
    }
  })

  it('deux compteurs d’un groupe montrent les lignes de l’un et de l’autre, en libérer un retire les siennes ; aucun choisi ou la remise à zéro ne filtre plus, et chacun est annoncé choisi ou non [FEAT-151 AC-32]', () => {
    const EXAMPLES = [
      { firstColumn: WORK_ITEMS, first: ['Prêt', ['FEAT-21', 'FIX-22']], second: ['Bloqué', ['FIX-23']], together: ['FEAT-21', 'FIX-22', 'FIX-23'] },
      { firstColumn: WORK_ITEMS, first: ['FEAT', ['FEAT-20', 'FEAT-21']], second: ['EPIC', ['EPIC-7']], together: ['FEAT-20', 'FEAT-21', 'EPIC-7'] },
      { firstColumn: FOLLOW_UPS, first: ['Ouverte', ['FIX-1/F1', 'FIX-3/F1']], second: ['Brouillon', ['FIX-2/F1']], together: ['FIX-1/F1', 'FIX-2/F1', 'FIX-3/F1'] },
      { firstColumn: UNATTACHED, first: ['Hors chantier', ['2026-12-06', '2026-12-04']], second: ['Débrayage', ['2026-12-05']], together: ['2026-12-06', '2026-12-05', '2026-12-04'] },
      { firstColumn: RELATIONS, first: ['a pour parent', ['FEAT-21', 'FIX-23']], second: ['dépend de', ['FIX-22']], together: ['FEAT-21', 'FIX-22', 'FIX-23'] },
    ]

    for (const { firstColumn, first: [first, rowsOfFirst], second: [second, rowsOfSecond], together } of EXAMPLES) {
      const table = openTable(firstColumn)
      const atOpening = table.shownIds()
      // Fails unless the rows `ids` are shown and the counters `chosen` alone are announced as chosen.
      function assertFiltered(ids, chosen) {
        const step = `${firstColumn}, choisis : ${chosen.join(', ')}`
        const announced = table.counters().map(({ label, button }) => [label, button.getAttribute('aria-pressed')])

        assert.deepEqual(table.shownIds(), ids, step)
        assert.deepEqual(announced, announced.map(([label]) => [label, String(chosen.includes(label))]), step)
      }
      assertFiltered(atOpening, [])

      table.clickCounter(first)
      assertFiltered(rowsOfFirst, [first])
      table.clickCounter(second)
      assertFiltered(together, [first, second])
      table.clickCounter(first)
      assertFiltered(rowsOfSecond, [second])
      table.clickCounter(second)
      assertFiltered(atOpening, [])

      table.clickCounter(first)
      table.clickCounter(second)
      table.reset()
      assertFiltered(atOpening, [])
    }
  })

  it('les compteurs d’états et de types se croisent : restent les chantiers d’un état choisi et d’un type choisi [FEAT-151 AC-32]', () => {
    const table = openTable(WORK_ITEMS)

    for (const label of ['En cours', 'Prêt', 'FEAT', 'FIX']) {
      table.clickCounter(label)
    }
    assert.deepEqual(table.shownIds(), ['FEAT-20', 'FEAT-21', 'FIX-22'])

    table.clickCounter('FEAT')
    assert.deepEqual(table.shownIds(), ['FIX-22'])
  })
})

describe('page of the overview: number of rows of a counter', () => {
  it('« En cours » compte les chantiers des types choisis, quel que soit l’état choisi ; à zéro, un compteur est inactif, sauf s’il est choisi [FEAT-151 AC-33]', () => {
    const table = openWorkItems(modelOf({
      workItems: [workItemOf('FEAT-1'), workItemOf('FEAT-2'), workItemOf('EPIC-3', { step: 'epic-children' }), workItemOf('FIX-4', READY)],
    }))
    const isDisabled = (label) => table.counter(label).button.disabled
    assert.deepEqual(countsOf(table), { 'En cours': 3, Prêt: 1, EPIC: 1, FEAT: 2, FIX: 1 })

    table.clickCounter('FEAT')
    table.clickCounter('FIX')
    assert.deepEqual(countsOf(table), { 'En cours': 2, Prêt: 1, EPIC: 1, FEAT: 2, FIX: 1 })

    table.clickCounter('Prêt')
    assert.deepEqual(countsOf(table), { 'En cours': 2, Prêt: 1, FIX: 1 })
    assert.deepEqual(['FEAT', 'EPIC', 'FIX'].map(isDisabled), [false, true, false])

    table.clickCounter('FEAT')
    assert.deepEqual(table.pressedCounters().sort(), ['FIX', 'Prêt'])
    assert.equal(isDisabled('FEAT'), true, 'à zéro une fois libéré')

    table.clickCounter('Prêt')
    assert.equal(isDisabled('FEAT'), false, 'des lignes de nouveau')
  })

  it('chacun donne le nombre de lignes qu’il montrerait avec tous les autres filtres, sans ceux de son groupe : un type ne compte les clos que si l’un d’eux les montre [FEAT-151 AC-33]', () => {
    const statesAtOpening = { 'En cours': 2, Prêt: 2, Bloqué: 1, Livré: 2 }
    const typesAtOpening = { EPIC: 1, FEAT: 2, FIX: 2 }
    const EXAMPLES = [
      { firstColumn: WORK_ITEMS, narrow: () => {}, counts: { ...statesAtOpening, ...typesAtOpening } },
      { firstColumn: WORK_ITEMS, narrow: (table) => table.choose('EPIC', 'EPIC-7'), counts: { 'En cours': 1, Prêt: 1, Livré: 1, FEAT: 2 } },
      { firstColumn: WORK_ITEMS, narrow: (table) => table.search('lenteur'), counts: { 'En cours': 1, Livré: 1, FEAT: 1, TEC: 1 } },
      { firstColumn: WORK_ITEMS, narrow: (table) => table.typeIn('Chantier', 'FEAT-25'), counts: { Livré: 1, FEAT: 1 } },
      { firstColumn: WORK_ITEMS, narrow: (table) => table.clickCounter('Livré'), counts: { ...statesAtOpening, FEAT: 1, TEC: 1 } },
      { firstColumn: WORK_ITEMS, narrow: (table) => table.clickCounter('FEAT'), counts: { 'En cours': 1, Prêt: 1, Livré: 1, ...typesAtOpening } },
      { firstColumn: FOLLOW_UPS, narrow: () => {}, counts: { Ouverte: 2, Brouillon: 1, Prêt: 1 } },
      { firstColumn: FOLLOW_UPS, narrow: (table) => table.typeIn('Chantier d’origine', 'FIX-3'), counts: { Ouverte: 1 } },
      { firstColumn: UNATTACHED, narrow: () => {}, counts: { 'Hors chantier': 2, Débrayage: 1, Fusion: 1 } },
      { firstColumn: UNATTACHED, narrow: (table) => table.search('main'), counts: { 'Hors chantier': 1, Fusion: 1 } },
      { firstColumn: RELATIONS, narrow: () => {}, counts: { 'a pour parent': 2, 'dépend de': 1, remplace: 1 } },
      { firstColumn: RELATIONS, narrow: (table) => table.typeIn('Chantier', 'FIX-22'), counts: { 'dépend de': 1, remplace: 1 } },
    ]

    for (const [index, { firstColumn, narrow, counts }] of EXAMPLES.entries()) {
      const table = openTable(firstColumn)

      narrow(table)
      assert.deepEqual(countsOf(table), counts, `exemple ${index + 1}`)
    }
  })

  it('sans le script, les compteurs de chaque tableau sont montrés et désactivés, avec les nombres de l’ouverture [FEAT-151 AC-33]', () => {
    const numbersOf = (table) => table.counters().map(({ label, count }) => [label, count])

    for (const firstColumn of [WORK_ITEMS, FOLLOW_UPS, UNATTACHED, RELATIONS]) {
      const table = openTable(firstColumn, { withScript: false })

      assert.ok(table.counters().length > 0, `aucun compteur : ${firstColumn}`)
      assert.deepEqual(numbersOf(table), numbersOf(openTable(firstColumn)), firstColumn)
      assert.ok(table.counters().every(({ button }) => button.disabled), `compteur actif : ${firstColumn}`)
    }
  })
})

describe('page of the overview: centered columns', () => {
  const isCentered = (cell) => (cell.getAttribute('class') ?? '').split(' ').includes('centered')

  // Fails unless the header and every row of `table` have the class `centered` in the columns `titles`, and there only.
  function assertCentered(table, titles) {
    const columns = [...table.headers.keys()]
    const headers = [...table.headers.values()]
    const rows = [...headers[0].closest('table').querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')])

    for (const cells of [headers, ...rows]) {
      assert.deepEqual(columns.filter((_, index) => isCentered(cells[index])), titles, `tableau ${columns.join(', ')}`)
    }
  }

  it('les colonnes courtes de chaque tableau, en-têtes compris, et elles seules [FEAT-151 AC-21]', () => {
    assertCentered(openTable(WORK_ITEMS), ['Identifiant', 'EPIC', 'Lot', 'État'])
    assertCentered(openTable(FOLLOW_UPS), ['Suite', 'EPIC', 'État', 'Créée le'])
    assertCentered(openTable(UNATTACHED), ['Date', 'Type', 'Commit', 'Auteur'])
    assertCentered(openTable(RELATIONS), ['Chantier', 'Relation', 'Chantier lié'])

    const stale = [{ id: 'FEAT-20', lastCommitAt: '2026-11-20T10:00:00.000Z', stale: true }, { id: 'FEAT-21', code: 'branch-not-found' }]
    const signedWorkItems = openPage(modelOf({ problems: { ...modelOf().problems, stale } }))
    assertCentered(tableReader(signedWorkItems, 'Chantier'), ['Chantier', 'Dernier commit', 'À l’arrêt'])
  })
})
