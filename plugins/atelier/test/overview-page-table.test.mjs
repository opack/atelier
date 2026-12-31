import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isShown, isShownInSection, shownText, shownTexts } from './helpers-overview-dom.mjs'
import { descendantsOf } from './helpers-overview-nodes.mjs'
import { followUpsInStates } from './helpers-overview-follow-ups.mjs'
import { bypassOf, commitOf, historyModelOf } from './helpers-overview-history.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, openWorkItems, tableReader } from './helpers-overview-table.mjs'

// What the tables of the overview page share, used as a reader does on the generated page: the counters above
// them, which filter by state, by type or by relation, the links that clear what filters above a table and what is
// set in its headers, and its centered columns. What is proper to a table is in its own file. How a counter and a
// centered column look is checked in a browser.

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
const FIRST_COLUMNS = [WORK_ITEMS, FOLLOW_UPS, UNATTACHED, RELATIONS]

const openTable = (firstColumn, options) => tableReader(openPage(MODEL, options), firstColumn)

// The counters that do not read zero: { label: count }.
const countsOf = (table) => Object.fromEntries(table.counters().filter(({ count }) => count > 0).map(({ label, count }) => [label, count]))

// The buttons above `table` other than its counters and those of its field.
function otherButtonsOf(table) {
  const counterButtons = table.counters().map(({ button }) => button)

  return [...table.section.querySelectorAll('button')]
    .filter((button) => !button.closest('table') && !button.closest('[data-choices]') && !counterButtons.includes(button))
    .map((button) => button.textContent)
}

describe('page of the overview: counters that filter a table', () => {
  it('chaque tableau a un compteur par état, par type ou par relation, et « Effacer les filtres » puis « Effacer les tris » pour seuls autres boutons ; celui des chantiers, un compteur des favoris et un des ouverts [FEAT-151 AC-32, AC-36]', () => {
    const EVERY_STATE = ['Abandonné', 'Bloqué', 'Brouillon', 'Clos', 'En cours', 'Livré', 'Prêt', 'Signé']
    const EXAMPLES = [
      { firstColumn: WORK_ITEMS, counters: ['★ Favoris', 'Ouverts', ...EVERY_STATE, 'EPIC', 'FEAT', 'FIX', 'TEC'] },
      { firstColumn: FOLLOW_UPS, counters: ['Brouillon', 'Ouverte', 'Prêt'] },
      { firstColumn: UNATTACHED, counters: ['Débrayage', 'Fusion', 'Hors chantier'] },
      { firstColumn: RELATIONS, counters: ['A pour parent', 'Dépend de', 'Remplace'] },
    ]

    for (const { firstColumn, counters } of EXAMPLES) {
      const table = openTable(firstColumn)

      assert.deepEqual(table.counters().map(({ label }) => label).sort(), [...counters].sort(), firstColumn)
      assert.deepEqual(otherButtonsOf(table), ['Effacer les filtres', 'Effacer les tris'], firstColumn)
    }
  })

  it('deux compteurs d’un groupe montrent les lignes de l’un et de l’autre, en libérer un retire les siennes ; aucun choisi ou « Effacer les filtres » ne filtre plus, clos compris, et chacun est annoncé choisi ou non [FEAT-151 AC-32]', () => {
    const EXAMPLES = [
      { firstColumn: WORK_ITEMS, first: ['Prêt', ['FEAT-21', 'FIX-22']], second: ['Bloqué', ['FIX-23']], together: ['FEAT-21', 'FIX-22', 'FIX-23'] },
      { firstColumn: WORK_ITEMS, first: ['FEAT', ['FEAT-20', 'FEAT-21', 'FEAT-25']], second: ['EPIC', ['EPIC-7']], together: ['FEAT-20', 'FEAT-21', 'EPIC-7', 'FEAT-25'] },
      { firstColumn: FOLLOW_UPS, first: ['Ouverte', ['FIX-1/F1', 'FIX-3/F1']], second: ['Brouillon', ['FIX-2/F1']], together: ['FIX-1/F1', 'FIX-2/F1', 'FIX-3/F1'] },
      { firstColumn: UNATTACHED, first: ['Hors chantier', ['2026-12-06', '2026-12-04']], second: ['Débrayage', ['2026-12-05']], together: ['2026-12-06', '2026-12-05', '2026-12-04'] },
      { firstColumn: RELATIONS, first: ['A pour parent', ['FEAT-21', 'FIX-23']], second: ['Dépend de', ['FIX-22']], together: ['FEAT-21', 'FIX-22', 'FIX-23'] },
    ]

    for (const { firstColumn, first: [first, rowsOfFirst], second: [second, rowsOfSecond], together } of EXAMPLES) {
      const table = openTable(firstColumn)
      assert.deepEqual(table.pressedCounters(), firstColumn === WORK_ITEMS ? ['Ouverts'] : [], `à l’ouverture : ${firstColumn}`)
      table.pressedCounters().forEach(table.clickCounter)
      const everyRow = table.shownIds()
      assert.equal(everyRow.length, table.result().at(-1), `lignes sans compteur choisi : ${firstColumn}`)
      // Fails unless the rows `ids` are shown and the counters `chosen` alone are announced as chosen.
      function assertFiltered(ids, chosen) {
        const step = `${firstColumn}, choisis : ${chosen.join(', ')}`
        const announced = table.counters().map(({ label, button }) => [label, button.getAttribute('aria-pressed')])

        assert.deepEqual(table.shownIds(), ids, step)
        assert.deepEqual(announced, announced.map(([label]) => [label, String(chosen.includes(label))]), step)
      }
      assertFiltered(everyRow, [])

      table.clickCounter(first)
      assertFiltered(rowsOfFirst, [first])
      table.clickCounter(second)
      assertFiltered(together, [first, second])
      table.clickCounter(first)
      assertFiltered(rowsOfSecond, [second])
      table.clickCounter(second)
      assertFiltered(everyRow, [])

      table.clickCounter(first)
      table.clickCounter(second)
      table.reset()
      assertFiltered(everyRow, [])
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

describe('page of the overview: text of a counter', () => {
  it('le libellé commence par une majuscule et le nombre est un élément à part, après lui [FEAT-151 AC-48]', () => {
    for (const firstColumn of FIRST_COLUMNS) {
      const counters = openTable(firstColumn).counters()
      assert.ok(counters.length > 0, `aucun compteur : ${firstColumn}`)

      for (const { button, label, count } of counters) {
        const number = String(count)
        const hasOwnElement = descendantsOf(button).some((element) => element.textContent.trim() === number)

        assert.ok(hasOwnElement, `nombre sans élément à lui : ${label}`)
        assert.equal(shownTexts(button).at(-1), number, label)
        // The star of the favorites comes before their label.
        assert.match(label, /^(?:★ )?\p{Lu}/u, firstColumn)
      }
    }
  })
})

describe('page of the overview: clearing what filters above a table', () => {
  const isOffered = (table) => isShownInSection(table.resetButton())

  it('le lien n’est montré que s’il y a une pastille choisie, une recherche ou, dans « Relations », un champ rempli ; ni le champ d’un en-tête ni un tri ne le montrent [FEAT-151 AC-47]', () => {
    const search = { fill: (table) => table.search('zzz'), empty: (table) => table.search('') }
    const counter = (label) => ({ fill: (table) => table.clickCounter(label), empty: (table) => table.clickCounter(label) })
    const field = (label) => ({ fill: (table) => table.typeIn(label, 'feat'), empty: (table) => table.typeIn(label, '') })
    const EXAMPLES = [
      { firstColumn: WORK_ITEMS, criteria: [search, counter('Ouverts'), counter('Prêt'), counter('FEAT')], others: [field('Chantier'), field('EPIC')], sort: ['Titre'] },
      { firstColumn: FOLLOW_UPS, criteria: [search, counter('Ouverte')], others: [field('Chantier d’origine')], sort: ['Suite', 'N°'] },
      { firstColumn: UNATTACHED, criteria: [search, counter('Fusion')], others: [field('Auteur')], sort: ['Date'] },
      { firstColumn: RELATIONS, criteria: [search, counter('Dépend de'), field('Chantier ou chantier lié')], others: [field('Chantier'), field('Chantier lié')], sort: ['Relation'] },
    ]

    for (const { firstColumn, criteria, others, sort } of EXAMPLES) {
      const table = openTable(firstColumn)
      assert.equal(isOffered(table), firstColumn === WORK_ITEMS, `à l’ouverture : ${firstColumn}`)
      table.pressedCounters().forEach(table.clickCounter)

      for (const [index, { fill, empty }] of criteria.entries()) {
        fill(table)
        assert.equal(isOffered(table), true, `critère ${index + 1} : ${firstColumn}`)
        empty(table)
        assert.equal(isOffered(table), false, `critère ${index + 1} retiré : ${firstColumn}`)
      }

      others.forEach(({ fill }) => fill(table))
      table.sortBy(...sort)
      assert.equal(isOffered(table), false, `champs d’en-tête remplis et tri : ${firstColumn}`)
    }
  })

  it('il libère les pastilles et vide la recherche, garde le champ de l’en-tête et le tri, puis disparaît [FEAT-151 AC-47]', () => {
    const table = openTable(WORK_ITEMS)
    table.typeIn('EPIC', 'EPIC-7')
    table.sortBy('Identifiant', 'N°')
    table.sortBy('Identifiant', 'N°')
    table.clickCounter('Ouverts')
    const withoutCriteria = table.display()
    assert.deepEqual(table.shownIds(), ['FEAT-25', 'FEAT-21', 'FEAT-20'])

    table.clickCounter('Prêt')
    table.clickCounter('En cours')
    table.clickCounter('FEAT')
    table.search('lenteur')
    assert.deepEqual(table.shownIds(), ['FEAT-20'])

    table.reset()
    assert.deepEqual(table.pressedCounters(), [])
    assert.equal(table.searchField().value, '')
    assert.deepEqual(table.display(), withoutCriteria)
    assert.equal(isOffered(table), false)
  })

  it('dans « Relations », il vide aussi le champ au-dessus du tableau, et garde le tri [FEAT-151 AC-47]', () => {
    const table = openTable(RELATIONS)
    table.sortBy('Chantier lié', 'N°')
    const withoutCriteria = table.display()

    table.typeIn('Chantier ou chantier lié', 'FIX-22')
    table.clickCounter('Remplace')
    assert.deepEqual(table.shownIds(), ['TEC-24'])

    table.reset()
    assert.equal(table.suggestionField('Chantier ou chantier lié').value, '')
    assert.deepEqual(table.display(), withoutCriteria)
  })

  it('il se lit sur la ligne du nombre de lignes affichées, à part de la recherche ; sans le script, il n’est pas montré [FEAT-151 AC-47]', () => {
    for (const firstColumn of FIRST_COLUMNS) {
      const table = openTable(firstColumn)
      table.search('zzz')
      const line = shownText(table.resetButton().parentNode)

      assert.match(line, /^Lignes affichées : 0 sur \d+ Effacer les filtres$/, firstColumn)
      assert.equal(isShown(openTable(firstColumn, { withScript: false }).resetButton()), false, firstColumn)
    }
  })
})

describe('page of the overview: clearing the sort and the fields of the headers', () => {
  const stale = [{ id: 'FEAT-20', lastCommitAt: '2026-11-20T10:00:00.000Z', stale: true }, { id: 'FEAT-21', code: 'branch-not-found' }]
  const openHalted = () => tableReader(openPage(modelOf({ problems: { ...modelOf().problems, stale } })), 'Chantier')
  const isOffered = (table) => isShownInSection(table.clearSortsButton())
  const counter = (label) => (table) => table.clickCounter(label)
  const search = (text) => (table) => table.search(text)
  const field = (label, text) => (table) => table.typeIn(label, text)
  // `above`: gestures that filter above the table and leave several rows.
  const EXAMPLES = [
    { open: () => openTable(WORK_ITEMS), sort: ['Identifiant', 'N°'], headerFields: ['Chantier', 'EPIC', 'Causes'], above: [counter('En cours'), search('epic')] },
    { open: () => openTable(FOLLOW_UPS), sort: ['Suite', 'ID'], headerFields: ['Chantier d’origine', 'EPIC', 'Traitée par'], above: [counter('Ouverte'), search('fix')] },
    { open: () => openTable(UNATTACHED), sort: ['Date'], headerFields: ['Auteur'], above: [counter('Hors chantier'), search('chore')] },
    { open: () => openTable(RELATIONS), sort: ['Relation'], headerFields: ['Chantier', 'Chantier lié'], above: [counter('Dépend de'), counter('Remplace'), field('Chantier ou chantier lié', 'FIX-22')] },
    { open: openHalted, sort: ['Dernier commit'], headerFields: ['Chantier'], above: [] },
  ]

  it('le lien n’est montré que s’il y a un tri ou un champ d’en-tête rempli ; rien de ce qui filtre au-dessus du tableau ne le montre [FEAT-151 AC-51]', () => {
    for (const [index, { open, sort, headerFields, above }] of EXAMPLES.entries()) {
      const table = open()
      above.forEach((filter) => filter(table))
      assert.equal(isOffered(table), false, `sans tri : exemple ${index + 1}`)

      const offeredByClick = [1, 2, 3].map(() => {
        table.sortBy(...sort)
        return isOffered(table)
      })
      assert.deepEqual(offeredByClick, [true, true, false], `croissant, décroissant, par défaut : exemple ${index + 1}`)

      for (const label of headerFields) {
        const offeredByText = ['feat', ''].map((typed) => {
          table.typeIn(label, typed)
          return isOffered(table)
        })
        assert.deepEqual(offeredByText, [true, false], `champ « ${label} » rempli, puis vidé : exemple ${index + 1}`)
      }
    }
  })

  it('il rend l’ordre par défaut et vide les champs des en-têtes, garde tout ce qui filtre au-dessus du tableau, puis disparaît [FEAT-151 AC-51]', () => {
    for (const [index, { open, sort, headerFields, above }] of EXAMPLES.entries()) {
      // Ascending, then descending: one of the two may be the default order.
      for (const clicks of [[sort], [sort, sort]]) {
        const table = open()
        above.forEach((filter) => filter(table))
        const withoutSort = table.display()

        clicks.forEach((button) => table.sortBy(...button))
        headerFields.forEach((label) => table.typeIn(label, 'feat'))
        table.clearSorts()
        assert.deepEqual(table.display(), withoutSort, `exemple ${index + 1}, clics sur le tri : ${clicks.length}`)
        assert.equal(isOffered(table), false, `exemple ${index + 1}, clics sur le tri : ${clicks.length}`)
      }
    }
  })

  it('il se lit sur la ligne du nombre de lignes affichées, après « Effacer les filtres » ; son texte au survol dit qu’il vide aussi les champs des en-têtes, quand il y en a ; sans le script, il n’est pas montré [FEAT-151 AC-51]', () => {
    const NAME = 'Effacer les tris'

    for (const [index, { open, sort, headerFields, above }] of EXAMPLES.entries()) {
      const table = open()
      above.forEach((filter) => filter(table))
      table.sortBy(...sort)
      const button = table.clearSortsButton()

      const links = above.length > 0 ? `Effacer les filtres ${NAME}` : NAME
      assert.match(shownText(button.parentNode), new RegExp(`^Lignes affichées : \\d+ sur \\d+ ${links}$`), `exemple ${index + 1}`)
      assert.equal(/champ|filtre/i.test(button.getAttribute('title') ?? ''), headerFields.length > 0, `texte au survol : exemple ${index + 1}`)
    }
    assert.equal(isShown(openTable(WORK_ITEMS, { withScript: false }).clearSortsButton()), false)
  })
})

describe('page of the overview: number of rows of a counter', () => {
  it('« En cours » compte les chantiers des types choisis, quel que soit l’état choisi ; à zéro, un compteur est inactif, sauf s’il est choisi [FEAT-151 AC-33]', () => {
    const table = openWorkItems(modelOf({
      workItems: [workItemOf('FEAT-1'), workItemOf('FEAT-2'), workItemOf('EPIC-3', { step: 'epic-children' }), workItemOf('FIX-4', READY)],
    }))
    const isDisabled = (label) => table.counter(label).button.disabled
    assert.deepEqual(countsOf(table), { Ouverts: 4, 'En cours': 3, Prêt: 1, EPIC: 1, FEAT: 2, FIX: 1 })

    table.clickCounter('FEAT')
    table.clickCounter('FIX')
    assert.deepEqual(countsOf(table), { Ouverts: 3, 'En cours': 2, Prêt: 1, EPIC: 1, FEAT: 2, FIX: 1 })

    table.clickCounter('Prêt')
    assert.deepEqual(countsOf(table), { Ouverts: 3, 'En cours': 2, Prêt: 1, FIX: 1 })
    assert.deepEqual(['FEAT', 'EPIC', 'FIX'].map(isDisabled), [false, true, false])

    table.clickCounter('FEAT')
    assert.deepEqual(table.pressedCounters().sort(), ['FIX', 'Prêt'])
    assert.equal(isDisabled('FEAT'), true, 'à zéro une fois libéré')

    table.clickCounter('Prêt')
    assert.equal(isDisabled('FEAT'), false, 'des lignes de nouveau')
  })

  it('chacun donne le nombre de lignes qu’il montrerait avec tous les autres filtres, sans ceux de son groupe : sous « Ouverts », un type ne compte pas les clos [FEAT-151 AC-33]', () => {
    const statesAtOpening = { Ouverts: 5, 'En cours': 2, Prêt: 2, Bloqué: 1, Livré: 2 }
    const typesAtOpening = { EPIC: 1, FEAT: 2, FIX: 2 }
    const EXAMPLES = [
      { firstColumn: WORK_ITEMS, narrow: () => {}, counts: { ...statesAtOpening, ...typesAtOpening } },
      { firstColumn: WORK_ITEMS, narrow: (table) => table.typeIn('EPIC', 'EPIC-7'), counts: { Ouverts: 2, 'En cours': 1, Prêt: 1, Livré: 1, FEAT: 2 } },
      { firstColumn: WORK_ITEMS, narrow: (table) => table.search('lenteur'), counts: { Ouverts: 1, 'En cours': 1, Livré: 1, FEAT: 1 } },
      { firstColumn: WORK_ITEMS, narrow: (table) => table.typeIn('Chantier', 'FEAT-25'), counts: { Livré: 1 } },
      { firstColumn: WORK_ITEMS, narrow: (table) => ['Ouverts', 'Livré'].forEach(table.clickCounter), counts: { ...statesAtOpening, FEAT: 1, TEC: 1 } },
      { firstColumn: WORK_ITEMS, narrow: (table) => table.clickCounter('Ouverts'), counts: { ...statesAtOpening, EPIC: 1, FEAT: 3, FIX: 2, TEC: 1 } },
      { firstColumn: WORK_ITEMS, narrow: (table) => table.clickCounter('FEAT'), counts: { Ouverts: 2, 'En cours': 1, Prêt: 1, Livré: 1, ...typesAtOpening } },
      { firstColumn: FOLLOW_UPS, narrow: () => {}, counts: { Ouverte: 2, Brouillon: 1, Prêt: 1 } },
      { firstColumn: FOLLOW_UPS, narrow: (table) => table.typeIn('Chantier d’origine', 'FIX-3'), counts: { Ouverte: 1 } },
      { firstColumn: UNATTACHED, narrow: () => {}, counts: { 'Hors chantier': 2, Débrayage: 1, Fusion: 1 } },
      { firstColumn: UNATTACHED, narrow: (table) => table.search('main'), counts: { 'Hors chantier': 1, Fusion: 1 } },
      { firstColumn: RELATIONS, narrow: () => {}, counts: { 'A pour parent': 2, 'Dépend de': 1, Remplace: 1 } },
      { firstColumn: RELATIONS, narrow: (table) => table.typeIn('Chantier ou chantier lié', 'FIX-22'), counts: { 'Dépend de': 1, Remplace: 1 } },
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

  // Fails unless `table` has the class `centered` on every header, and on its cells in the columns `titles` only.
  function assertCentered(table, titles) {
    const columns = [...table.headers.keys()]
    const headers = [...table.headers.values()]
    const rows = [...headers[0].closest('table').querySelectorAll('tbody tr')].map((row) => [...row.querySelectorAll('td')])

    assert.ok(headers.every(isCentered), `en-tête pas centré : ${columns.join(', ')}`)
    for (const cells of rows) {
      assert.deepEqual(columns.filter((_, index) => isCentered(cells[index])), titles, `tableau ${columns.join(', ')}`)
    }
  }

  it('tous les en-têtes de chaque tableau, et le contenu des seules colonnes courtes [FEAT-151 AC-21]', () => {
    assertCentered(openTable(WORK_ITEMS), ['Favoris', 'Identifiant', 'EPIC', 'Lot', 'État', 'Historique', 'Documents'])
    assertCentered(openTable(FOLLOW_UPS), ['Suite', 'EPIC', 'État', 'Traitée par', 'Créée le'])
    assertCentered(openTable(UNATTACHED), ['Date', 'Type', 'Commit', 'Auteur'])
    assertCentered(openTable(RELATIONS), ['Chantier', 'Relation', 'Chantier lié'])

    const stale = [{ id: 'FEAT-20', lastCommitAt: '2026-11-20T10:00:00.000Z', stale: true }, { id: 'FEAT-21', code: 'branch-not-found' }]
    const haltedWorkItems = openPage(modelOf({ problems: { ...modelOf().problems, stale } }))
    assertCentered(tableReader(haltedWorkItems, 'Chantier'), ['Chantier', 'Dernier commit', 'À l’arrêt'])
  })
})
