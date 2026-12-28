import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, openWorkItems, tableReader } from './helpers-overview-table.mjs'

// Sort of the table of the work items by its headers: the script of the page is run on the generated
// page, then the headers are clicked as a reader does.

const COLUMNS = ['Identifiant', 'Titre', 'EPIC', 'Lot', 'État', 'Avancement', 'Causes', 'Branche']
const CLOSED = { status: 'done', step: 'done', closed: true }
const UNREADABLE = { step: 'unreadable', unreadable: { file: 'docs/work-items/FEAT-1-x/spec.md', key: 'language', value: 'de' } }

// The identifiers shown at the opening, then after each click on the header of `column`.
function ordersOf(table, column, clicks = 2) {
  const orders = [table.shownIds()]

  for (let done = 0; done < clicks; done++) {
    table.sortBy(column)
    orders.push(table.shownIds())
  }
  return orders
}

const openTable = (workItems) => openWorkItems(modelOf({ workItems }))

describe('page of the overview: sort of the work items by a header', () => {
  it('par Identifiant et par Lot : ordre des numéros, inverse avec les vides à la fin, puis ordre par défaut [FEAT-143 AC-8]', () => {
    const workItems = [
      workItemOf('FEAT-9', { parent: ['EPIC-2'], lot: 10 }),
      workItemOf('FEAT-86'),
      workItemOf('TEC-10', { state: 'ready', step: 'plan', parent: ['EPIC-2'], lot: 2 }),
    ]
    const byDefault = ['FEAT-9', 'FEAT-86', 'TEC-10']

    assert.deepEqual(ordersOf(openTable(workItems), 'Identifiant', 3), [
      byDefault,
      ['FEAT-9', 'TEC-10', 'FEAT-86'],
      ['FEAT-86', 'TEC-10', 'FEAT-9'],
      byDefault,
    ])
    assert.deepEqual(ordersOf(openTable(workItems), 'Lot', 3), [
      byDefault,
      ['TEC-10', 'FEAT-9', 'FEAT-86'],
      ['FEAT-9', 'TEC-10', 'FEAT-86'],
      byDefault,
    ])
  })

  it('par EPIC : numéro du premier parent, les chantiers sans parent à la fin dans les deux sens [FEAT-143 AC-8]', () => {
    const table = openTable([
      workItemOf('FEAT-1'),
      workItemOf('FEAT-2', { parent: ['EPIC-12'] }),
      workItemOf('FEAT-3', { parent: ['EPIC-5', 'EPIC-1'] }),
      workItemOf('FEAT-4', { parent: ['EPIC-2'] }),
    ])
    const [, ascending, descending] = ordersOf(table, 'EPIC')

    assert.deepEqual(ascending, ['FEAT-4', 'FEAT-3', 'FEAT-2', 'FEAT-1'])
    assert.deepEqual(descending, ['FEAT-2', 'FEAT-3', 'FEAT-4', 'FEAT-1'])
  })

  it('par État : en cours, prêts, bloqués, signés, brouillons, clos, livrés, abandonnés ; un EPIC avec les chantiers de son état [FEAT-143 AC-8]', () => {
    const table = openTable([
      workItemOf('FEAT-1', { state: 'abandoned', status: 'abandoned', step: 'abandoned', closed: true }),
      workItemOf('FEAT-2', { ...CLOSED, state: 'delivered' }),
      workItemOf('FEAT-3', { ...CLOSED, state: 'done' }),
      workItemOf('FEAT-4', { state: 'draft', status: 'draft', step: 'draft' }),
      workItemOf('FEAT-5', { state: 'signed', step: 'plan' }),
      workItemOf('FEAT-6', { state: 'blocked', step: 'plan' }),
      workItemOf('FEAT-7', { state: 'ready', step: 'plan' }),
      workItemOf('FEAT-8', { state: 'in-progress' }),
      workItemOf('EPIC-20', { state: 'in-progress', step: 'epic-children' }),
      workItemOf('EPIC-21', { state: 'draft', status: 'draft', step: 'draft' }),
    ])
    table.press('Montrer les clos')
    const [, ascending, descending] = ordersOf(table, 'État')

    assert.deepEqual(ascending, ['FEAT-8', 'EPIC-20', 'FEAT-7', 'FEAT-6', 'FEAT-5', 'FEAT-4', 'EPIC-21', 'FEAT-3', 'FEAT-2', 'FEAT-1'])
    assert.deepEqual(descending, ['FEAT-1', 'FEAT-2', 'FEAT-3', 'FEAT-4', 'EPIC-21', 'FEAT-5', 'FEAT-6', 'FEAT-7', 'FEAT-8', 'EPIC-20'])
  })

  it('par Avancement : ordre des étapes, puis numéro de tranche, l’illisible après les étapes, les vides à la fin dans les deux sens [FEAT-143 AC-8]', () => {
    const table = openTable([
      workItemOf('FEAT-1', { state: 'signed', ...UNREADABLE }),
      workItemOf('FEAT-2', { step: 'build', slice: { current: 10, count: 12 } }),
      workItemOf('FEAT-3', { step: 'build', slice: { current: 2, count: 12 } }),
      workItemOf('FEAT-4', { step: 'tests', slice: { current: 3, count: 4 } }),
      workItemOf('FEAT-5', { step: 'reviewed' }),
      workItemOf('FEAT-6', { step: 'work-item-review' }),
      workItemOf('EPIC-7', { step: 'epic-abandon' }),
      workItemOf('EPIC-8', { step: 'epic-close' }),
      workItemOf('EPIC-9', { step: 'epic-children' }),
      workItemOf('FEAT-10', { state: 'ready', step: 'plan' }),
    ])
    const [, ascending, descending] = ordersOf(table, 'Avancement')

    const bySteps = ['FEAT-4', 'FEAT-3', 'FEAT-2', 'FEAT-6', 'FEAT-5', 'EPIC-9', 'EPIC-8', 'EPIC-7', 'FEAT-1']
    assert.deepEqual(ascending, [...bySteps, 'FEAT-10'])
    assert.deepEqual(descending, [...bySteps.toReversed(), 'FEAT-10'])
  })

  it('par Titre, Causes et Branche : ordre de leur texte, les vides à la fin dans les deux sens [FEAT-143 AC-8]', () => {
    const waitingFor = (dependency) => ({ state: 'blocked', step: 'plan', causes: [{ cause: 'not-found', dependency }] })
    const workItems = [
      workItemOf('FEAT-1', { title: 'Zone', ...waitingFor('FEAT-91') }),
      workItemOf('FEAT-2', { title: 'Écran', branch: 'feat/b', ...waitingFor('FEAT-92') }),
      workItemOf('FEAT-3', { title: 'Eau', branch: 'feat/a', ...waitingFor('FEAT-90') }),
      workItemOf('FEAT-4', { title: 'aide', branch: 'feat/c', state: 'blocked', step: 'plan' }),
    ]
    const sortsOf = (column) => ordersOf(openTable(workItems), column).slice(1)

    assert.deepEqual(sortsOf('Titre'), [['FEAT-4', 'FEAT-3', 'FEAT-2', 'FEAT-1'], ['FEAT-1', 'FEAT-2', 'FEAT-3', 'FEAT-4']])
    assert.deepEqual(sortsOf('Causes'), [['FEAT-3', 'FEAT-1', 'FEAT-2', 'FEAT-4'], ['FEAT-2', 'FEAT-1', 'FEAT-3', 'FEAT-4']])
    assert.deepEqual(sortsOf('Branche'), [['FEAT-3', 'FEAT-2', 'FEAT-4', 'FEAT-1'], ['FEAT-4', 'FEAT-2', 'FEAT-3', 'FEAT-1']])
  })

  it('par Causes et Branche : les numéros écrits dans le texte se comparent comme des nombres [FEAT-143 AC-8]', () => {
    const waitingFor = (dependency) => ({ state: 'blocked', step: 'plan', causes: [{ cause: 'not-found', dependency }] })
    const workItems = [
      workItemOf('FEAT-1', { branch: 'feat/FEAT-100-page', ...waitingFor('FEAT-100') }),
      workItemOf('FEAT-2', { branch: 'feat/FEAT-86-suites', ...waitingFor('FEAT-86') }),
    ]

    for (const column of ['Causes', 'Branche']) {
      const [, ascending, descending] = ordersOf(openTable(workItems), column)

      assert.deepEqual(ascending, ['FEAT-2', 'FEAT-1'], column)
      assert.deepEqual(descending, ['FEAT-1', 'FEAT-2'], column)
    }
  })

  it('aria-sort dit la colonne triée et son sens, « none » pour les autres et dans l’ordre par défaut [FEAT-143 AC-8]', () => {
    const table = openTable([workItemOf('FEAT-1'), workItemOf('FEAT-2')])
    const sortsWith = (sorted) => COLUMNS.map((column) => sorted[column] ?? 'none')
    const observed = [table.sorts()]

    for (const column of ['Lot', 'Lot', 'Titre', 'Titre', 'Titre']) {
      table.sortBy(column)
      observed.push(table.sorts())
    }
    assert.deepEqual(observed, [
      sortsWith({}),
      sortsWith({ Lot: 'ascending' }),
      sortsWith({ Lot: 'descending' }),
      sortsWith({ Titre: 'ascending' }),
      sortsWith({ Titre: 'descending' }),
      sortsWith({}),
    ])
  })
})

describe('page of the overview: headers of the table of the work items', () => {
  const model = modelOf({ workItems: [workItemOf('FEAT-1')] })

  it('chaque en-tête est un bouton qui porte le nom de la colonne, dans une cellule qui porte aria-sort [FEAT-143 AC-22]', () => {
    const table = tableReader(openPage(model, { withScript: false }), 'Identifiant')

    assert.deepEqual([...table.headers.keys()], COLUMNS)
    assert.deepEqual(COLUMNS.map((column) => table.sortButton(column).textContent.trim()), COLUMNS)
    assert.deepEqual(table.sorts(), COLUMNS.map(() => 'none'))
  })

  it('les boutons de tri sont désactivés tant que le script n’a pas tourné, puis actifs [FEAT-143 AC-17]', () => {
    for (const withScript of [false, true]) {
      const table = tableReader(openPage(model, { withScript }), 'Identifiant')
      const disabledColumns = COLUMNS.filter((column) => table.sortButton(column).disabled)

      assert.deepEqual(disabledColumns, withScript ? [] : COLUMNS)
    }
  })
})
