import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ALL_IDS, COLUMNS, followUpsInStates, followUpsOf, openFollowUp, openFollowUps } from './helpers-overview-follow-ups.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage } from './helpers-overview-table.mjs'

// Sort of the table of the open follow-ups by its headers: the script of the page is run on the generated
// page, then the headers are clicked as a reader does.

// The orders of the rows of `model` after one, then two clicks on the button `key` of `column`.
function ordersOf(model, column, key) {
  const table = followUpsOf(openPage(model))

  return ['ascending', 'descending'].map(() => {
    table.sortBy(column, key)
    return table.shownIds()
  })
}

describe('page of the overview: sort of the follow-ups by a header', () => {
  // Fails unless three clicks on the button `key` of `column` give `ascending`, `descending`, then the default order.
  function assertSorts([column, key = column], ascending, descending) {
    const table = openFollowUps()

    for (const [click, ids] of [ascending, descending, ALL_IDS].entries()) {
      table.sortBy(column, key)
      assert.deepEqual(table.shownIds(), ids, `« ${column} », « ${key} », clic ${click + 1}`)
    }
  }

  it('par Suite et EPIC : ordre des numéros, puis inverse avec les vides à la fin, puis ordre du modèle [FEAT-143 AC-12]', () => {
    const byFollowUp = ['TEC-1/F2', 'FEAT-9/F1', 'FEAT-14/F1', 'FIX-22/F2', 'FIX-22/F3', 'FIX-22/F10', 'SPIKE-30/F1']

    assertSorts(['Suite', 'N°'], byFollowUp, byFollowUp.toReversed())
    assertSorts(
      ['EPIC'],
      ['FEAT-9/F1', 'FIX-22/F10', 'FIX-22/F2', 'FEAT-14/F1', 'FIX-22/F3', 'TEC-1/F2', 'SPIKE-30/F1'],
      ['FIX-22/F10', 'FIX-22/F2', 'FEAT-14/F1', 'FIX-22/F3', 'FEAT-9/F1', 'TEC-1/F2', 'SPIKE-30/F1'],
    )
  })

  it('par État : les ouvertes puis celles en cours ; par Texte : ordre du texte [FEAT-143 AC-12]', () => {
    const byText = ['FIX-22/F2', 'SPIKE-30/F1', 'FIX-22/F3', 'FEAT-14/F1', 'TEC-1/F2', 'FEAT-9/F1', 'FIX-22/F10']
    const open = ['FIX-22/F10', 'FEAT-9/F1', 'SPIKE-30/F1', 'FEAT-14/F1', 'FIX-22/F3']
    const inProgress = ['TEC-1/F2', 'FIX-22/F2']

    assertSorts(['État'], [...open, ...inProgress], [...inProgress, ...open])
    assertSorts(['Texte'], byText, byText.toReversed())
  })

  it('par Créée le : ordre des dates, la date inconnue à la fin dans les deux sens [FEAT-143 AC-12]', () => {
    assertSorts(
      ['Créée le'],
      ['FEAT-9/F1', 'SPIKE-30/F1', 'FEAT-14/F1', 'FIX-22/F10', 'FIX-22/F3', 'FIX-22/F2', 'TEC-1/F2'],
      ['FIX-22/F2', 'FIX-22/F10', 'FIX-22/F3', 'FEAT-14/F1', 'SPIKE-30/F1', 'FEAT-9/F1', 'TEC-1/F2'],
    )
  })

  it('aria-sort dit la colonne triée et son sens, « none » pour les autres et dans l’ordre par défaut [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const sortsWith = (sorted) => COLUMNS.map((column) => sorted[column] ?? 'none')
    const observed = [table.sorts()]

    for (const button of [['Suite', 'N°'], ['Créée le'], ['Créée le'], ['Créée le']]) {
      table.sortBy(...button)
      observed.push(table.sorts())
    }
    assert.deepEqual(observed, [
      sortsWith({}),
      sortsWith({ Suite: 'ascending' }),
      sortsWith({ 'Créée le': 'ascending' }),
      sortsWith({ 'Créée le': 'descending' }),
      sortsWith({}),
    ])
  })

  it('par Suite : « N° » suit le numéro, « ID » le type puis le numéro ; le numéro de la suite départage [FEAT-151 AC-10]', () => {
    const ids = ['FEAT-9/F10', 'FEAT-74/F1', 'FIX-8/F1', 'FEAT-9/F2']
    const model = modelOf({ followUps: ids.map((id) => openFollowUp(id, 'texte', '2026-11-20')) })
    const byNumber = ['FIX-8/F1', 'FEAT-9/F2', 'FEAT-9/F10', 'FEAT-74/F1']
    const byId = ['FEAT-9/F2', 'FEAT-9/F10', 'FEAT-74/F1', 'FIX-8/F1']

    assert.deepEqual(ordersOf(model, 'Suite', 'N°'), [byNumber, byNumber.toReversed()])
    assert.deepEqual(ordersOf(model, 'Suite', 'ID'), [byId, byId.toReversed()])
  })

  it('un seul bouton est annoncé comme actif dans tout le tableau, celui de la clé du tri [FEAT-151 AC-10]', () => {
    const table = openFollowUps()

    for (const button of [['Suite', 'ID'], ['Suite', 'N°']]) {
      table.sortBy(...button)
      assert.deepEqual(table.activeSorts(), [button])
    }
    table.sortBy('Créée le')
    assert.deepEqual(table.activeSorts(), [], 'clé encore active après le tri par une autre colonne')
  })

  it('par EPIC : lots de l’origine croissants dans chaque EPIC dans les deux sens, puis les origines sans lot, celles sans EPIC à la fin [FEAT-151 AC-11]', () => {
    const model = modelOf({
      workItems: [
        workItemOf('FEAT-1', { parent: ['EPIC-12'], lot: 10 }),
        workItemOf('FEAT-2', { parent: ['EPIC-12'], lot: 2 }),
        workItemOf('FEAT-3', { parent: ['EPIC-12'] }),
        workItemOf('FEAT-4', { parent: ['EPIC-5'], lot: 3 }),
        workItemOf('FEAT-5', { parent: ['EPIC-5'], lot: 1 }),
        workItemOf('FEAT-6'),
      ],
      followUps: ['FEAT-3/F1', 'FEAT-1/F1', 'FEAT-6/F1', 'FEAT-4/F1', 'FEAT-2/F2', 'FEAT-5/F1', 'FEAT-2/F1'].map((id) => openFollowUp(id, 'texte', '2026-11-20')),
    })
    const inEpic5 = ['FEAT-5/F1', 'FEAT-4/F1']
    const inEpic12 = ['FEAT-2/F2', 'FEAT-2/F1', 'FEAT-1/F1', 'FEAT-3/F1']

    assert.deepEqual(ordersOf(model, 'EPIC'), [
      [...inEpic5, ...inEpic12, 'FEAT-6/F1'],
      [...inEpic12, ...inEpic5, 'FEAT-6/F1'],
    ])
  })

  it('par État : les ouvertes, puis l’ordre des états du tableau des chantiers [FEAT-151 AC-12]', () => {
    const followUps = followUpsInStates(['delivered', 'draft', 'open', 'signed', 'done', 'in-progress', 'blocked', 'ready'])
    const stateOf = new Map(followUps.map(({ id, state }) => [id, state]))
    const statesSorted = ordersOf(modelOf({ followUps }), 'État').map((ids) => ids.map((id) => stateOf.get(id)))
    const byProgress = ['open', 'in-progress', 'ready', 'blocked', 'signed', 'draft', 'done', 'delivered']

    assert.deepEqual(statesSorted, [byProgress, byProgress.toReversed()])
  })

  it('par Traitée par : « N° » suit le numéro du chantier, « ID » son type puis son numéro, les suites ouvertes à la fin dans les deux sens [FEAT-151 AC-37]', () => {
    const resumedBy = (id, citer) => ({ ...openFollowUp(id, 'texte', '2026-11-20'), state: 'in-progress', by: [{ id: citer, state: 'in-progress', branches: [] }] })
    const model = modelOf({
      followUps: [openFollowUp('TEC-1/F1', 'texte', '2026-11-20'), resumedBy('TEC-1/F2', 'FEAT-74'), resumedBy('TEC-1/F3', 'FIX-8')],
    })
    const citersSorted = (key) => {
      const table = followUpsOf(openPage(model))
      return ['ascending', 'descending'].map(() => {
        table.sortBy('Traitée par', key)
        return table.shownIds().map((id) => table.cellsOf(id)['Traitée par'])
      })
    }

    assert.deepEqual(citersSorted('N°'), [['FIX-8', 'FEAT-74', ''], ['FEAT-74', 'FIX-8', '']])
    assert.deepEqual(citersSorted('ID'), [['FEAT-74', 'FIX-8', ''], ['FIX-8', 'FEAT-74', '']])
  })

  it('« Créée le » montre la date de clôture du chantier d’origine et trie par elle, l’inconnue en dernier dans les deux sens [FEAT-151 AC-18]', () => {
    const table = openFollowUps()
    const shownDates = () => table.shownIds().map((id) => table.cellsOf(id)['Créée le'])
    const byDate = ['2026-10-05', '2026-11-02', '2026-11-12', '2026-11-20', '2026-11-20', '2026-12-01']

    table.sortBy('Créée le')
    assert.deepEqual(shownDates(), [...byDate, 'date inconnue'])
    table.sortBy('Créée le')
    assert.deepEqual(shownDates(), [...byDate.toReversed(), 'date inconnue'])
  })
})
