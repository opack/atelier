import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, openWorkItems, tableReader } from './helpers-overview-table.mjs'

// Sort of the table of the work items by its headers: the script of the page is run on the generated
// page, then the headers are clicked as a reader does.

const COLUMNS = ['Favoris', 'Identifiant', 'Titre', 'EPIC', 'Lot', 'État', 'Historique', 'Avancement', 'Causes', 'Branche', 'Documents']
// Every column sorts but the last one, whose cells hold links.
const SORTED_COLUMNS = COLUMNS.slice(0, -1)
// The texts of the sort buttons of `column`.
const sortTextsOf = (column) => (['Identifiant', 'Causes'].includes(column) ? ['ID', 'N°'] : [column])
const CLOSED = { status: 'done', step: 'done', closed: true }
const UNREADABLE = { step: 'unreadable', unreadable: { file: 'docs/work-items/FEAT-1-x/spec.md', key: 'language', value: 'de' } }

// The identifiers shown at the opening, then after each click on the button `key` of the header of `column`.
function ordersOf(table, column, clicks = 2, key = column) {
  const orders = [table.shownIds()]

  for (let done = 0; done < clicks; done++) {
    table.sortBy(column, key)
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

    assert.deepEqual(ordersOf(openTable(workItems), 'Identifiant', 3, 'N°'), [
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

  it('par Identifiant : « N° » suit le numéro, « ID » le type puis le numéro, chacun croissant, décroissant, puis par défaut [FEAT-151 AC-10]', () => {
    const workItems = [
      workItemOf('FEAT-9'),
      workItemOf('FIX-8', { state: 'ready', step: 'plan' }),
      workItemOf('FEAT-74', { state: 'signed', step: 'plan' }),
    ]
    const byDefault = ['FEAT-9', 'FIX-8', 'FEAT-74']
    const ordersBy = (key) => ordersOf(openTable(workItems), 'Identifiant', 3, key)

    assert.deepEqual(ordersBy('N°'), [byDefault, ['FIX-8', 'FEAT-9', 'FEAT-74'], ['FEAT-74', 'FEAT-9', 'FIX-8'], byDefault])
    assert.deepEqual(ordersBy('ID'), [byDefault, ['FEAT-9', 'FEAT-74', 'FIX-8'], ['FIX-8', 'FEAT-74', 'FEAT-9'], byDefault])
  })

  it('par ID : les types se suivent par ordre alphabétique, quelle que soit la longueur des numéros [FEAT-151 AC-10]', () => {
    const table = openTable(['TEC-2', 'REF-3', 'SPIKE-4', 'FIX-8', 'EPIC-80', 'FEAT-1200'].map((id) => workItemOf(id)))

    table.sortBy('Identifiant', 'ID')
    assert.deepEqual(table.shownIds(), ['EPIC-80', 'FEAT-1200', 'FIX-8', 'REF-3', 'SPIKE-4', 'TEC-2'])
  })

  it('par EPIC : lots croissants dans chaque EPIC dans les deux sens, puis ses chantiers sans lot, ceux sans EPIC à la fin [FEAT-151 AC-11]', () => {
    const table = openTable([
      workItemOf('FEAT-1', { parent: ['EPIC-12'], lot: 10 }),
      workItemOf('FEAT-2', { parent: ['EPIC-12'], lot: 2 }),
      workItemOf('FEAT-3', { parent: ['EPIC-12'] }),
      workItemOf('FEAT-4', { parent: ['EPIC-5'], lot: 3 }),
      workItemOf('FEAT-5', { parent: ['EPIC-5'] }),
      workItemOf('FEAT-6', { parent: ['EPIC-5'], lot: 1 }),
      workItemOf('FEAT-7'),
      workItemOf('FEAT-8', { parent: ['EPIC-12'], lot: 2 }),
    ])
    const inEpic5 = ['FEAT-6', 'FEAT-4', 'FEAT-5']
    const inEpic12 = ['FEAT-2', 'FEAT-8', 'FEAT-1', 'FEAT-3']
    const [, ascending, descending] = ordersOf(table, 'EPIC')

    assert.deepEqual(ascending, [...inEpic5, ...inEpic12, 'FEAT-7'])
    assert.deepEqual(descending, [...inEpic12, ...inEpic5, 'FEAT-7'])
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
    // Released, it lets the closed ones be shown too.
    table.clickCounter('Ouverts')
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

  it('par Titre et Branche : ordre de leur texte, les vides à la fin dans les deux sens [FEAT-143 AC-8]', () => {
    const workItems = [
      workItemOf('FEAT-1', { title: 'Zone' }),
      workItemOf('FEAT-2', { title: 'Écran', branch: 'feat/b' }),
      workItemOf('FEAT-3', { title: 'Eau', branch: 'feat/a' }),
      workItemOf('FEAT-4', { title: 'aide', branch: 'feat/c' }),
    ]
    const sortsOf = (column) => ordersOf(openTable(workItems), column).slice(1)

    assert.deepEqual(sortsOf('Titre'), [['FEAT-4', 'FEAT-3', 'FEAT-2', 'FEAT-1'], ['FEAT-1', 'FEAT-2', 'FEAT-3', 'FEAT-4']])
    assert.deepEqual(sortsOf('Branche'), [['FEAT-3', 'FEAT-2', 'FEAT-4', 'FEAT-1'], ['FEAT-4', 'FEAT-2', 'FEAT-3', 'FEAT-1']])
  })

  it('par Branche : les numéros écrits dans le texte se comparent comme des nombres [FEAT-143 AC-8]', () => {
    const table = openTable([workItemOf('FEAT-1', { branch: 'feat/FEAT-100-page' }), workItemOf('FEAT-2', { branch: 'feat/FEAT-86-suites' })])
    const [, ascending, descending] = ordersOf(table, 'Branche')

    assert.deepEqual(ascending, ['FEAT-2', 'FEAT-1'])
    assert.deepEqual(descending, ['FEAT-1', 'FEAT-2'])
  })

  it('par Causes : « N° » suit le numéro du premier chantier cité, « ID » son type puis son numéro ; sans cause, ou sans chantier cité, à la fin dans les deux sens [FEAT-151 AC-37]', () => {
    const waitingFor = (dependency) => ({ cause: 'not-done', dependency, status: 'signed' })
    // It names a branch, not a work item.
    const missingBase = { cause: 'base-unavailable', branch: 'epic/EPIC-7-vue', reason: 'missing' }
    const blockedBy = (...causes) => ({ state: 'blocked', step: 'plan', causes })
    const workItems = [
      workItemOf('FEAT-1', blockedBy(missingBase)),
      workItemOf('FEAT-2', blockedBy()),
      workItemOf('FEAT-3', blockedBy(waitingFor('FEAT-74'), waitingFor('FIX-5'))),
      workItemOf('FEAT-4', blockedBy(missingBase, waitingFor('FIX-8'))),
      workItemOf('FEAT-5', blockedBy(waitingFor('FEAT-9'))),
    ]
    const ordersBy = (key) => ordersOf(openTable(workItems), 'Causes', 2, key).slice(1)
    const citingNone = ['FEAT-1', 'FEAT-2']

    assert.deepEqual(ordersBy('N°'), [['FEAT-4', 'FEAT-5', 'FEAT-3', ...citingNone], ['FEAT-3', 'FEAT-5', 'FEAT-4', ...citingNone]])
    assert.deepEqual(ordersBy('ID'), [['FEAT-5', 'FEAT-3', 'FEAT-4', ...citingNone], ['FEAT-4', 'FEAT-3', 'FEAT-5', ...citingNone]])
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

  it('seul le bouton de la clé du tri est annoncé comme actif ; une autre clé repart en croissant, une colonne sans choix de clé n’en laisse aucun, « Effacer les filtres » le garde [FEAT-151 AC-10]', () => {
    const table = openTable([workItemOf('FEAT-1'), workItemOf('FEAT-2')])
    const identifierSort = () => [table.sorts()[COLUMNS.indexOf('Identifiant')], table.activeSorts()]
    const observed = [identifierSort()]

    for (const button of [['Identifiant', 'N°'], ['Identifiant', 'N°'], ['Identifiant', 'ID'], ['Titre'], ['Identifiant', 'ID']]) {
      table.sortBy(...button)
      observed.push(identifierSort())
    }
    table.search('titre')
    table.reset()
    observed.push(identifierSort())

    assert.deepEqual(observed, [
      ['none', []],
      ['ascending', [['Identifiant', 'N°']]],
      ['descending', [['Identifiant', 'N°']]],
      ['ascending', [['Identifiant', 'ID']]],
      ['none', []],
      ['ascending', [['Identifiant', 'ID']]],
      ['ascending', [['Identifiant', 'ID']]],
    ])
  })
})

describe('page of the overview: headers of the table of the work items', () => {
  const model = modelOf({ workItems: [workItemOf('FEAT-1')] })
  const buttonTexts = (buttons) => buttons.map((button) => button.textContent.trim())

  it('chaque en-tête porte le nom de la colonne sur son bouton de tri, devant les siens pour Identifiant et Causes, ou seul pour Documents, dans une cellule qui porte aria-sort [FEAT-143 AC-22]', () => {
    const table = tableReader(openPage(model, { withScript: false }), 'Identifiant')

    assert.deepEqual([...table.headers.keys()], COLUMNS)
    assert.deepEqual(COLUMNS.map((column) => buttonTexts(table.sortButtons(column))), [...SORTED_COLUMNS.map(sortTextsOf), []])
    assert.deepEqual(table.sorts(), COLUMNS.map(() => 'none'))
  })

  it('les boutons de tri sont désactivés tant que le script n’a pas tourné, puis actifs [FEAT-143 AC-17]', () => {
    for (const withScript of [false, true]) {
      const table = tableReader(openPage(model, { withScript }), 'Identifiant')
      const disabledButtons = COLUMNS.flatMap(table.sortButtons).filter((button) => button.disabled)

      assert.deepEqual(buttonTexts(disabledButtons), withScript ? [] : SORTED_COLUMNS.flatMap(sortTextsOf))
    }
  })
})
