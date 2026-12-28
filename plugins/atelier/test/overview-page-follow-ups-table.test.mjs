import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { TEXTS } from '../lib/overview-page.mjs'
import { isShown } from './helpers-overview-dom.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'

// The table of the open follow-ups: its content, then its sort, filters and search, used as a reader does
// on the generated page, beside the table of the work items.

const COLUMNS = ['Suite', 'Chantier d’origine', 'EPIC', 'Texte', 'État', 'Close le']
const LISTS = ['Chantier d’origine', 'EPIC', 'État']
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

const followUpsOf = (document) => tableReader(document, 'Suite')
const workItemsOf = (document) => tableReader(document, 'Identifiant')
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
    searched: table.searchField().value,
  }
}

describe('page of the overview: content of the table of the follow-ups', () => {
  it('une ligne par suite, une seule fois, dans l’ordre du modèle, avec son origine, l’EPIC de celle-ci, son texte et sa date [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const sectionText = table.section.textContent
    const shownRows = table.shownIds().map((id) => {
      const cells = table.cellsOf(id)
      return [id, cells['Chantier d’origine'], cells.EPIC, cells.Texte, cells['Close le']]
    })

    assert.deepEqual([...table.headers.keys()], COLUMNS)
    assert.deepEqual(shownRows, [
      ['FIX-22/F10', 'FIX-22', 'EPIC-12', 'Zone de recherche trop étroite', '2026-11-20'],
      ['TEC-1/F2', 'TEC-1', '', 'mesurer la durée des contrôles', 'date inconnue'],
      ['FIX-22/F2', 'FIX-22', 'EPIC-12', 'aide à la recherche', '2026-12-01'],
      ['FEAT-9/F1', 'FEAT-9', 'EPIC-5', 'Recherche par date', '2026-10-05'],
      ['SPIKE-30/F1', 'SPIKE-30', '', 'comparer les navigateurs', '2026-11-02'],
      ['FEAT-14/F1', 'FEAT-14', 'EPIC-12', 'Élargir la recherche', '2026-11-12'],
      ['FIX-22/F3', 'FIX-22', 'EPIC-12', 'couleur des titres', '2026-11-20'],
    ])
    for (const { id, text } of FOLLOW_UPS) {
      assert.equal(sectionText.split(text).length - 1, 1, `${id} : texte montré une seule fois`)
    }
  })

  it('l’état d’une suite en cours nomme chaque chantier qui la traite, suivi de ses branches ou de « branche de référence » [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const stateOf = (id) => table.cellsOf(id)['État']

    assert.equal(stateOf('FEAT-9/F1'), 'Ouverte')
    assert.match(stateOf('FIX-22/F2'), /^En cours\b.*FEAT-41\b.*feat\/FEAT-41-aide/)
    assert.match(
      stateOf('TEC-1/F2'),
      /^En cours\b.*FEAT-40\b.*feat\/FEAT-40-mesure\b.*origin\/feat\/FEAT-40-mesure\b.*FEAT-41\b.*branche de référence/,
    )
  })

  it('l’état d’une suite reprise porte le libellé de celui du chantier, « Ouverte » pour celle que personne ne reprend [FEAT-151 AC-17]', () => {
    const LABELS = {
      open: 'Ouverte',
      draft: 'Brouillon',
      signed: 'Signé',
      blocked: 'Bloqué',
      ready: 'Prêt',
      'in-progress': 'En cours',
      done: 'Clos',
      delivered: 'Livré',
    }
    const followUps = followUpsInStates(Object.keys(LABELS))
    const table = followUpsOf(openPage(modelOf({ followUps })))

    for (const { id, state } of followUps) {
      // Not `\b`, which does not see the end of a word after « é ».
      assert.match(table.cellsOf(id)['État'], new RegExp(`^${LABELS[state]}( |$)`), state)
    }
  })

  it('toutes les suites sont montrées à l’ouverture, sans compteur ni bouton « Montrer les clos » [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const buttonTexts = [...table.section.querySelectorAll('button')].map((button) => button.textContent.trim())

    assertShown(table, ALL_IDS)
    assert.deepEqual(table.counters(), [])
    assert.ok(!buttonTexts.includes('Montrer les clos'), buttonTexts.join(' | '))
  })
})

describe('page of the overview: sort of the follow-ups by a header', () => {
  // Fails unless three clicks on `column` give `ascending`, `descending`, then the default order.
  function assertSorts(column, ascending, descending) {
    const table = openFollowUps()

    for (const [click, ids] of [ascending, descending, ALL_IDS].entries()) {
      table.sortBy(column)
      assert.deepEqual(table.shownIds(), ids, `« ${column} », clic ${click + 1}`)
    }
  }

  it('par Suite, Chantier d’origine et EPIC : ordre des numéros, puis inverse avec les vides à la fin, puis ordre du modèle [FEAT-143 AC-12]', () => {
    const byFollowUp = ['TEC-1/F2', 'FEAT-9/F1', 'FEAT-14/F1', 'FIX-22/F2', 'FIX-22/F3', 'FIX-22/F10', 'SPIKE-30/F1']

    assertSorts('Suite', byFollowUp, byFollowUp.toReversed())
    assertSorts(
      'Chantier d’origine',
      ['TEC-1/F2', 'FEAT-9/F1', 'FEAT-14/F1', 'FIX-22/F10', 'FIX-22/F2', 'FIX-22/F3', 'SPIKE-30/F1'],
      ['SPIKE-30/F1', 'FIX-22/F10', 'FIX-22/F2', 'FIX-22/F3', 'FEAT-14/F1', 'FEAT-9/F1', 'TEC-1/F2'],
    )
    assertSorts(
      'EPIC',
      ['FEAT-9/F1', 'FIX-22/F10', 'FIX-22/F2', 'FEAT-14/F1', 'FIX-22/F3', 'TEC-1/F2', 'SPIKE-30/F1'],
      ['FIX-22/F10', 'FIX-22/F2', 'FEAT-14/F1', 'FIX-22/F3', 'FEAT-9/F1', 'TEC-1/F2', 'SPIKE-30/F1'],
    )
  })

  it('par État : les ouvertes puis celles en cours ; par Texte : ordre du texte [FEAT-143 AC-12]', () => {
    const byText = ['FIX-22/F2', 'SPIKE-30/F1', 'FIX-22/F3', 'FEAT-14/F1', 'TEC-1/F2', 'FEAT-9/F1', 'FIX-22/F10']
    const open = ['FIX-22/F10', 'FEAT-9/F1', 'SPIKE-30/F1', 'FEAT-14/F1', 'FIX-22/F3']
    const inProgress = ['TEC-1/F2', 'FIX-22/F2']

    assertSorts('État', [...open, ...inProgress], [...inProgress, ...open])
    assertSorts('Texte', byText, byText.toReversed())
  })

  it('par Close le : ordre des dates, la date inconnue à la fin dans les deux sens [FEAT-143 AC-12]', () => {
    assertSorts(
      'Close le',
      ['FEAT-9/F1', 'SPIKE-30/F1', 'FEAT-14/F1', 'FIX-22/F10', 'FIX-22/F3', 'FIX-22/F2', 'TEC-1/F2'],
      ['FIX-22/F2', 'FIX-22/F10', 'FIX-22/F3', 'FEAT-14/F1', 'SPIKE-30/F1', 'FEAT-9/F1', 'TEC-1/F2'],
    )
  })

  it('aria-sort dit la colonne triée et son sens, « none » pour les autres et dans l’ordre par défaut [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const sortsWith = (sorted) => COLUMNS.map((column) => sorted[column] ?? 'none')
    const observed = [table.sorts()]

    for (const column of ['Suite', 'Close le', 'Close le', 'Close le']) {
      table.sortBy(column)
      observed.push(table.sorts())
    }
    assert.deepEqual(observed, [
      sortsWith({}),
      sortsWith({ Suite: 'ascending' }),
      sortsWith({ 'Close le': 'ascending' }),
      sortsWith({ 'Close le': 'descending' }),
      sortsWith({}),
    ])
  })
})

describe('page of the overview: filters of the follow-ups', () => {
  it('les listes proposent les origines et les EPIC présents par numéro, et les deux états, après un choix qui ne filtre pas [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const choicesOf = (label) => table.choices(label).slice(1)

    assert.deepEqual(choicesOf('Chantier d’origine'), ['TEC-1', 'FEAT-9', 'FEAT-14', 'FIX-22', 'SPIKE-30'])
    assert.deepEqual(choicesOf('EPIC'), ['EPIC-5', 'EPIC-12'])
    assert.deepEqual(choicesOf('État').sort(), ['En cours', 'Ouverte'])

    table.choose('État', 'En cours')
    assertShown(table, ['TEC-1/F2', 'FIX-22/F2'])
    table.release('État')
    assertShown(table, ALL_IDS)
  })

  it('la liste des états ne propose que ceux du tableau, chacun une fois [FEAT-151 AC-17]', () => {
    const table = followUpsOf(openPage(modelOf({ followUps: followUpsInStates(['draft', 'ready', 'draft']) })))
    assert.deepEqual(table.choices('État').slice(1).sort(), ['Brouillon', 'Prêt'])

    table.choose('État', 'Brouillon')
    assert.deepEqual(table.shownIds(), ['FIX-1/F1', 'FIX-3/F1'])
  })

  it('origine, EPIC, état et recherche se cumulent, avec le nombre de lignes sur le total [FEAT-143 AC-12]', () => {
    const byOrigin = (table) => table.choose('Chantier d’origine', 'FIX-22')
    const byEpic = (table) => table.choose('EPIC', 'EPIC-12')
    const byState = (table) => table.choose('État', 'Ouverte')
    const byWords = (table) => table.search('recherche')
    // Each filter of a group is left out in turn: every one of them counts.
    const EXAMPLES = [
      { filters: [byOrigin, byState, byWords], ids: ['FIX-22/F10'] },
      { filters: [byState, byWords], ids: ['FIX-22/F10', 'FEAT-9/F1', 'FEAT-14/F1'] },
      { filters: [byOrigin, byWords], ids: ['FIX-22/F10', 'FIX-22/F2'] },
      { filters: [byOrigin, byState], ids: ['FIX-22/F10', 'FIX-22/F3'] },
      { filters: [byEpic, byState, byWords], ids: ['FIX-22/F10', 'FEAT-14/F1'] },
      { filters: [byEpic, byWords], ids: ['FIX-22/F10', 'FIX-22/F2', 'FEAT-14/F1'] },
      { filters: [byEpic, byState], ids: ['FIX-22/F10', 'FEAT-14/F1', 'FIX-22/F3'] },
      { filters: [byOrigin, byEpic], ids: ['FIX-22/F10', 'FIX-22/F2', 'FIX-22/F3'] },
    ]

    for (const [index, { filters, ids }] of EXAMPLES.entries()) {
      const table = openFollowUps()
      for (const apply of filters) {
        apply(table)
      }
      assertShown(table, ids, `exemple ${index + 1}`)
    }
  })

  it('la recherche porte sur la référence et le texte, pas sur l’EPIC, l’état, les chantiers qui traitent la suite ni la date [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const EXAMPLES = [
      ['tec-1/f2', ['TEC-1/F2']],
      ['22', ['FIX-22/F10', 'FIX-22/F2', 'FIX-22/F3']],
      ['elargir', ['FEAT-14/F1']],
      ['recherche date', ['FEAT-9/F1']],
      ['epic-12', []],
      ['ouverte', []],
      ['cours', []],
      ['feat-41', []],
      ['origin', []],
      ['2026', []],
      ['inconnue', []],
    ]

    for (const [query, ids] of EXAMPLES) {
      table.search(query)
      assertShown(table, ids, `recherche « ${query} »`)
    }
  })

  it('sans aucune ligne, un texte le dit, sans parler de clos masqués, et disparaît dès qu’une ligne revient [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    assert.equal(table.saysNoResult(), false)

    table.choose('Chantier d’origine', 'FIX-22')
    table.choose('EPIC', 'EPIC-5')
    assertShown(table, [])
    assert.equal(table.saysNoResult(), true)
    assert.doesNotMatch(table.section.textContent, /Montrer les clos/)

    table.release('EPIC')
    assert.equal(table.saysNoResult(), false)
  })

  it('la remise à zéro rend l’affichage d’ouverture : filtres, recherche et tri [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const atOpening = displayOf(table)

    table.sortBy('Suite')
    table.choose('État', 'Ouverte')
    assertShown(table, ['FEAT-9/F1', 'FEAT-14/F1', 'FIX-22/F3', 'FIX-22/F10', 'SPIKE-30/F1'])
    table.choose('Chantier d’origine', 'FIX-22')
    table.choose('EPIC', 'EPIC-12')
    table.search('zone')
    assertShown(table, ['FIX-22/F10'])

    table.reset()
    assert.deepEqual(displayOf(table), atOpening)
  })
})

describe('page of the overview: the table of the follow-ups beside the one of the work items', () => {
  it('trier, filtrer ou remettre à zéro un tableau ne change pas l’autre [FEAT-143 AC-12]', () => {
    const document = openPage(MODEL)
    const followUps = followUpsOf(document)
    const workItems = workItemsOf(document)

    const workItemsAtOpening = displayOf(workItems)
    followUps.sortBy('EPIC')
    followUps.choose('EPIC', 'EPIC-12')
    followUps.search('recherche')
    assertShown(followUps, ['FIX-22/F10', 'FIX-22/F2', 'FEAT-14/F1'])
    assert.deepEqual(displayOf(workItems), workItemsAtOpening)

    const followUpsFiltered = displayOf(followUps)
    workItems.sortBy('Titre')
    workItems.choose('EPIC', 'EPIC-7')
    workItems.search('mesure')
    assert.deepEqual(workItems.shownIds(), ['FEAT-40'])
    assert.deepEqual(displayOf(followUps), followUpsFiltered)

    workItems.reset()
    assert.deepEqual(displayOf(workItems), workItemsAtOpening)
    assert.deepEqual(displayOf(followUps), followUpsFiltered)
  })

  it('sans chantier, le tableau des suites marche [FEAT-143 AC-12]', () => {
    const table = followUpsOf(openPage(modelOf({ followUps: FOLLOW_UPS })))

    table.sortBy('Suite')
    table.search('recherche')
    assertShown(table, ['FEAT-9/F1', 'FEAT-14/F1', 'FIX-22/F2', 'FIX-22/F10'])
  })

  it('sans suite ou sans branche de référence, ni tableau des suites ni commande, et celui des chantiers marche [FEAT-143 AC-12]', () => {
    const unavailable = [{ section: 'followUps', reason: 'no-reference-branch' }]
    const hasFollowUpsTable = (document) => [...document.querySelectorAll('th')].some((header) => header.textContent.trim() === 'Suite')
    assert.ok(hasFollowUpsTable(openPage(MODEL)), 'tableau des suites absent de la page qui en a')

    for (const fields of [{}, { unavailable }]) {
      const document = openPage(modelOf({ workItems: WORK_ITEMS, ...fields }))
      const workItems = workItemsOf(document)

      assert.ok(!hasFollowUpsTable(document), 'tableau des suites sans suite')
      assert.equal(document.querySelectorAll('[type="search"]').length, 1, 'une seule recherche, celle des chantiers')
      workItems.search('mesure')
      assert.deepEqual(workItems.shownIds(), ['FEAT-40'])
    }
  })

  it('les chantiers à l’arrêt sont marqués dans la page aux deux tableaux [FEAT-143 AC-12]', () => {
    const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
    const stale = [{ id: 'FEAT-40', lastCommitAt: daysAgo(3.5), stale: false }, { id: 'FEAT-41', lastCommitAt: daysAgo(20.5), stale: true }]
    const document = openPage({ ...MODEL, problems: { ...MODEL.problems, stale } })
    const markOf = (id) => document.querySelector(`[data-stale-id="${id}"] [data-halted-mark]`).textContent

    assert.deepEqual(followUpsOf(document).shownIds(), ALL_IDS)
    assert.deepEqual(workItemsOf(document).shownIds(), ['FEAT-40', 'FEAT-41'])
    assert.equal(markOf('FEAT-41'), `${TEXTS.problems.haltedBefore}20${TEXTS.problems.haltedAfter}`)
    assert.equal(markOf('FEAT-40'), '')
  })
})

describe('page of the overview: table of the follow-ups with and without its script', () => {
  const readWith = (withScript) => followUpsOf(openPage(MODEL, { withScript }))
  const barOf = (table) => [...LISTS.map(table.list), table.searchField(), table.resetButton()]

  it('sans le script, toutes les suites sont là, sans texte d’absence de résultat [FEAT-143 AC-12]', () => {
    const table = readWith(false)

    assertShown(table, ALL_IDS)
    assert.equal(table.saysNoResult(), false)
  })

  it('la barre de filtres est masquée et les boutons de tri désactivés tant que le script n’a pas tourné [FEAT-143 AC-12]', () => {
    for (const withScript of [false, true]) {
      const table = readWith(withScript)
      const activeColumns = COLUMNS.filter((column) => !table.sortButton(column).disabled)
      const shownControls = barOf(table).filter(isShown)

      assert.deepEqual(activeColumns, withScript ? COLUMNS : [])
      assert.equal(shownControls.length, withScript ? LISTS.length + 2 : 0)
    }
  })

  it('chaque liste et la recherche ont une étiquette, et aucun id n’est en double dans la page [FEAT-143 AC-12]', () => {
    const document = openPage({ ...MODEL, relations: [{ source: 'FEAT-40', relation: 'depends-on', target: 'FEAT-41', targetKnown: true }] })
    const table = followUpsOf(document)
    const listLabels = [...table.section.querySelectorAll('select')].map(table.label)
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.getAttribute('id'))

    assert.deepEqual(listLabels.sort(), [...LISTS].sort())
    assert.notEqual(table.label(table.searchField()), '')
    assert.deepEqual(ids.filter((id, index) => ids.indexOf(id) !== index), [])
  })
})
