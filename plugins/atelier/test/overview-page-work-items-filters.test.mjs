import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { UNVERIFIABLE_CAUSES } from '../lib/delivery.mjs'
import { renderOverviewPage, TEXTS } from '../lib/overview-page.mjs'
import { isShown } from './helpers-overview-dom.mjs'
import { modelOf, sectionTitled, workItemOf } from './helpers-overview-page.mjs'
import { openPage, openWorkItems, tableReader } from './helpers-overview-table.mjs'

// Counters, filters and search of the table of the work items: the script of the page is run on the
// generated page, then the reader clicks and types. The counters that every table has:
// overview-page-table.test.mjs; the list that a field opens: overview-page-choices.test.mjs; which rows the field
// « EPIC » keeps: overview-page-epic-field.test.mjs.

const CLOSED = { status: 'done', step: 'done', closed: true }

// In the default order of the page. FEAT-20 is the only one in progress, child of EPIC-2, of type FEAT and
// about « lenteur »: each of the four following ones misses one of the four.
const WORK_ITEMS = [
  workItemOf('FEAT-20', { title: 'Lenteur des tests', parent: ['EPIC-2'] }),
  workItemOf('FIX-21', { title: 'Lenteur de l’affichage', parent: ['EPIC-2'] }),
  workItemOf('FEAT-22', { title: 'Lenteur de la page', parent: ['EPIC-12'], lot: 7, branch: 'feat/FEAT-22-rapide' }),
  workItemOf('FEAT-23', { title: 'Suites ouvertes', parent: ['EPIC-2'] }),
  workItemOf('FEAT-24', { title: 'Lenteur au démarrage', parent: ['EPIC-12', 'EPIC-2'], state: 'ready', step: 'plan' }),
  workItemOf('TEC-25', {
    title: 'Ménage',
    state: 'blocked',
    step: 'plan',
    causes: [{ cause: 'not-found', dependency: 'FEAT-90' }, { cause: 'not-found', dependency: 'SPIKE-91' }],
  }),
  workItemOf('EPIC-2', { title: 'Vue exploitable', step: 'epic-children' }),
  workItemOf('FEAT-30', { ...CLOSED, title: 'Lecture des lots', state: 'done', awaitingDelivery: true }),
  workItemOf('FEAT-31', { ...CLOSED, title: 'Compteurs', state: 'done' }),
  workItemOf('FEAT-32', { ...CLOSED, title: 'Bandeau coloré', state: 'delivered', parent: ['EPIC-2'] }),
  // Delivered from another branch: the shown version still says that it is signed.
  workItemOf('FIX-33', { title: 'Index figé', state: 'delivered', status: 'signed', closed: false }),
  workItemOf('FEAT-34', { title: 'Mode hors ligne', state: 'abandoned', status: 'abandoned', step: 'abandoned', closed: true }),
]
const MODEL = modelOf({ workItems: WORK_ITEMS })
const ALL_IDS = WORK_ITEMS.map((item) => item.id)
const SHOWN_AT_OPENING = ['FEAT-20', 'FIX-21', 'FEAT-22', 'FEAT-23', 'FEAT-24', 'TEC-25', 'EPIC-2', 'FEAT-30']

// At the opening: a state counts its closed work items, which it would show, a type only those that are shown.
const STATE_COUNTS = { Ouverts: 8, Brouillon: 0, Prêt: 1, Bloqué: 1, Signé: 0, 'En cours': 5, Clos: 2, Livré: 2, Abandonné: 1 }
const TYPE_COUNTS = { EPIC: 1, FEAT: 5, FIX: 1, TEC: 1 }
const COUNTS = { '★ Favoris': 0, ...STATE_COUNTS, ...TYPE_COUNTS }
const countsOf = (table) => Object.fromEntries(table.counters().map(({ label, count }) => [label, count]))

// Fails unless `table` shows the rows `ids`, and their number out of the total.
function assertShown(table, ids, message) {
  assert.deepEqual(table.shownIds(), ids, message)
  assert.deepEqual(table.result(), [ids.length, ALL_IDS.length], message)
}

describe('page of the overview: counters of the work items', () => {
  it('un compteur par état, zéro et clos masqués compris, et un par type ; un autre filtre et la recherche ne leur laissent que les chantiers qu’ils retiennent [FEAT-143 AC-7]', () => {
    const table = openWorkItems(MODEL)
    const noRow = Object.fromEntries(Object.keys(COUNTS).map((label) => [label, 0]))
    assert.deepEqual(countsOf(table), COUNTS)

    table.clickCounter('FIX')
    table.search('lenteur')
    assert.deepEqual(table.shownIds(), ['FIX-21'])
    assert.deepEqual(countsOf(table), { ...noRow, Ouverts: 1, 'En cours': 1, FEAT: 3, FIX: 1 })
  })

  it('cliquer un compteur ne montre que son état, en cliquer un autre l’ajoute, le recliquer le retire [FEAT-143 AC-7]', () => {
    const table = openWorkItems(MODEL)

    table.clickCounter('En cours')
    assertShown(table, ['FEAT-20', 'FIX-21', 'FEAT-22', 'FEAT-23', 'EPIC-2'])

    table.clickCounter('Livré')
    assertShown(table, ['FEAT-20', 'FIX-21', 'FEAT-22', 'FEAT-23', 'EPIC-2', 'FEAT-32', 'FIX-33'])

    table.clickCounter('En cours')
    assertShown(table, ['FEAT-32', 'FIX-33'])

    table.clickCounter('Livré')
    assertShown(table, ALL_IDS)
  })

  it('les compteurs choisis, et eux seuls, sont enfoncés, jusqu’à ce qu’un second clic les libère [FEAT-143 AC-7]', () => {
    const table = openWorkItems(MODEL)
    const observed = [table.pressedCounters()]

    for (const label of ['Prêt', 'Bloqué', 'Prêt', 'Bloqué']) {
      table.clickCounter(label)
      observed.push(table.pressedCounters())
    }
    assert.deepEqual(observed, [['Ouverts'], ['Prêt'], ['Prêt', 'Bloqué'], ['Bloqué'], []])
  })

  it('seuls les compteurs à zéro ne se cliquent pas [FEAT-143 AC-7]', () => {
    const table = openWorkItems(MODEL)
    const disabledLabels = table.counters().filter(({ button }) => button.disabled).map(({ label }) => label)

    assert.deepEqual(disabledLabels.sort(), ['Brouillon', 'Signé', '★ Favoris'])
  })

  it('sans chantier, ni compteur ni barre de filtres, et le script de la page tourne [FEAT-143 AC-7]', () => {
    const model = modelOf()
    const section = sectionTitled(renderOverviewPage(model), TEXTS.sections.workItems)

    assert.doesNotMatch(section, /<(button|select|input)\b/)
    assert.doesNotThrow(() => openPage(model))
  })
})

describe('page of the overview: filters of the work items', () => {
  it('les compteurs proposent les favoris, les ouverts, les huit états et les types présents ; le champ « EPIC », les EPIC présents par numéro [FEAT-143 AC-9]', () => {
    const table = openWorkItems(MODEL)
    const labels = table.counters().map(({ label }) => label)

    assert.deepEqual(labels.sort(), Object.keys(COUNTS).sort())
    assert.deepEqual(table.suggestions('EPIC').map(([id]) => id), ['EPIC-2', 'EPIC-12'])
  })

  it('état, EPIC, type et recherche se cumulent : seules restent les lignes qui satisfont tous les filtres actifs, avec leur nombre sur le total [FEAT-143 AC-9]', () => {
    const filters = [
      { apply: (table) => table.clickCounter('En cours'), missedBy: 'FEAT-24' },
      { apply: (table) => table.typeIn('EPIC', 'EPIC-2'), missedBy: 'FEAT-22' },
      { apply: (table) => table.clickCounter('FEAT'), missedBy: 'FIX-21' },
      { apply: (table) => table.search('lenteur'), missedBy: 'FEAT-23' },
    ]
    const allFilters = openWorkItems(MODEL)
    for (const { apply } of filters) {
      apply(allFilters)
    }
    assertShown(allFilters, ['FEAT-20'])

    // Without one of the filters, the work item that misses only this one is shown too.
    for (const absent of filters) {
      const table = openWorkItems(MODEL)
      for (const { apply } of filters.filter((filter) => filter !== absent)) {
        apply(table)
      }
      assertShown(table, ['FEAT-20', absent.missedBy], `sans le filtre que ${absent.missedBy} ne satisfait pas`)
    }
  })

  it('un chantier à plusieurs parents répond à chacun d’eux [FEAT-143 AC-9]', () => {
    const table = openWorkItems(MODEL)

    table.typeIn('EPIC', 'EPIC-12')
    assertShown(table, ['FEAT-22', 'FEAT-24'])

    table.typeIn('EPIC', 'EPIC-2')
    assertShown(table, ['FEAT-20', 'FIX-21', 'FEAT-23', 'FEAT-24'])
  })

  it('la recherche porte sur l’identifiant, le titre, l’EPIC, les causes et la branche, pas sur le lot, l’état ni l’avancement [FEAT-143 AC-9]', () => {
    const table = openWorkItems(MODEL)
    const EXAMPLES = [
      ['tec-25', ['TEC-25']],
      ['suites', ['FEAT-23']],
      ['epic-12', ['FEAT-22', 'FEAT-24']],
      ['introuvable', ['TEC-25']],
      ['spike-91', ['TEC-25']],
      ['rapide', ['FEAT-22']],
      ['7', []],
      ['bloqué', []],
      ['implémentation', []],
    ]

    for (const [query, ids] of EXAMPLES) {
      table.search(query)
      assertShown(table, ids, `recherche « ${query} »`)
    }
  })

  it('sans aucune ligne, un texte le dit, et disparaît dès qu’une ligne revient [FEAT-143 AC-9]', () => {
    const table = openWorkItems(MODEL)
    assert.equal(table.saysNoResult(), false)

    table.search('zzz')
    assertShown(table, [])
    assert.equal(table.saysNoResult(), true)

    table.search('lenteur')
    assert.equal(table.saysNoResult(), false)
  })

  it('le tri et les filtres s’appliquent ensemble, dans un ordre comme dans l’autre [FEAT-143 AC-9]', () => {
    const table = openWorkItems(MODEL)

    table.typeIn('EPIC', 'EPIC-2')
    table.sortBy('Titre')
    assertShown(table, ['FEAT-24', 'FIX-21', 'FEAT-20', 'FEAT-23'])

    table.clickCounter('En cours')
    assertShown(table, ['FIX-21', 'FEAT-20', 'FEAT-23'])
  })

  it('« Effacer les filtres » libère les compteurs et vide la recherche, et garde le champ de l’en-tête et le tri [FEAT-143 AC-9]', () => {
    const table = openWorkItems(MODEL)
    table.typeIn('EPIC', 'EPIC-2')
    table.sortBy('Titre')
    table.clickCounter('Ouverts')
    const withoutCriteria = table.display()

    table.clickCounter('Livré')
    table.clickCounter('FEAT')
    table.search('bandeau')
    assertShown(table, ['FEAT-32'])

    table.reset()
    assertShown(table, ['FEAT-32', 'FEAT-24', 'FIX-21', 'FEAT-20', 'FEAT-23'])
    assert.deepEqual(table.display(), withoutCriteria)

    table.clickCounter('Livré')
    assertShown(table, ['FEAT-32'], 'critères effacés, un compteur ne se croise plus qu’avec le champ')
  })
})

describe('page of the overview: closed work items', () => {
  it('à l’ouverture, clos, livrés et abandonnés sont masqués, même montrés encore signés ; ceux qui attendent leur livraison sont montrés [FEAT-143 AC-10]', () => {
    const table = openWorkItems(MODEL)

    assertShown(table, SHOWN_AT_OPENING)
  })

  it('un filtre d’état montre les clos qu’il retient, avec ou sans recherche ; un mot du titre seul n’en montre aucun [FEAT-151 AC-36]', () => {
    const table = openWorkItems(MODEL)

    table.clickCounter('Ouverts')
    table.clickCounter('Livré')
    assertShown(table, ['FEAT-32', 'FIX-33'])

    table.clickCounter('Livré')
    table.clickCounter('Clos')
    assertShown(table, ['FEAT-30', 'FEAT-31'])

    table.clickCounter('Clos')
    table.clickCounter('Ouverts')
    table.search('colore')
    assertShown(table, [])

    table.clickCounter('Livré')
    assertShown(table, ['FEAT-32'])

    table.search(' - ')
    table.clickCounter('Livré')
    assertShown(table, SHOWN_AT_OPENING, 'une recherche sans aucun mot ne montre pas les clos')
  })

  it('un filtre d’EPIC ou de type seul laisse les clos masqués [FEAT-143 AC-10]', () => {
    const table = openWorkItems(MODEL)

    table.typeIn('EPIC', 'EPIC-2')
    assertShown(table, ['FEAT-20', 'FIX-21', 'FEAT-23', 'FEAT-24'])

    table.typeIn('EPIC', '')
    table.clickCounter('FIX')
    assertShown(table, ['FIX-21'])
  })

  it('les compteurs « Clos », « Livré » et « Abandonné », choisis ensemble sans « Ouverts », montrent tous les clos et eux seuls ; libérés, les ouverts sont montrés aussi [FEAT-151 AC-36]', () => {
    const table = openWorkItems(MODEL)
    const clickClosedStates = () => ['Clos', 'Livré', 'Abandonné'].forEach(table.clickCounter)
    assertShown(table, SHOWN_AT_OPENING)

    table.clickCounter('Ouverts')
    clickClosedStates()
    assertShown(table, ['FEAT-30', 'FEAT-31', 'FEAT-32', 'FIX-33', 'FEAT-34'])

    clickClosedStates()
    assertShown(table, ALL_IDS)
  })
})

describe('page of the overview: field « Chantier » of the work items', () => {
  const FIELD = 'Chantier'

  it('un identifiant ne montre que ce chantier, un numéro ou des mots, ceux dont l’identifiant ou le titre les porte, parmi les lignes que montrent les compteurs ; vidé, il ne filtre plus [FEAT-151 AC-34]', () => {
    const EXAMPLES = [
      ['FEAT-20', ['FEAT-20']],
      ['feat-32', ['FEAT-32']],
      ['FEAT-3', []],
      ['33', ['FIX-33']],
      ['lenteur', ['FEAT-20', 'FIX-21', 'FEAT-22', 'FEAT-24']],
      ['fige index', ['FIX-33']],
      ['feat', ['FEAT-20', 'FEAT-22', 'FEAT-23', 'FEAT-24', 'FEAT-30', 'FEAT-31', 'FEAT-32', 'FEAT-34']],
      // Read by the search, not by the field: an EPIC, a branch.
      ['epic-12', []],
      ['rapide', []],
      // As in the search, a text without any word asks for nothing.
      [' - ', ALL_IDS],
      ['', ALL_IDS],
    ]
    const tableUnderOpen = openWorkItems(MODEL)
    const wholeTable = openWorkItems(MODEL)
    wholeTable.clickCounter('Ouverts')

    for (const [typed, ids] of EXAMPLES) {
      tableUnderOpen.typeIn(FIELD, typed)
      assertShown(tableUnderOpen, ids.filter((id) => SHOWN_AT_OPENING.includes(id)), `sous « Ouverts », saisie « ${typed} »`)

      wholeTable.typeIn(FIELD, typed)
      assertShown(wholeTable, ids, `aucun compteur choisi, saisie « ${typed} »`)
    }
  })

  it('il se cumule avec les compteurs, l’EPIC et la recherche [FEAT-151 AC-34]', () => {
    const EXAMPLES = [
      { narrow: (table) => ['Ouverts', 'Livré'].forEach(table.clickCounter), ids: ['FEAT-32'] },
      { narrow: (table) => table.typeIn('EPIC', 'EPIC-12'), ids: ['FEAT-22', 'FEAT-24'] },
      { narrow: (table) => table.search('lenteur'), ids: ['FEAT-20', 'FEAT-22', 'FEAT-24'] },
    ]

    for (const { narrow, ids } of EXAMPLES) {
      const table = openWorkItems(MODEL)

      table.typeIn(FIELD, 'feat')
      narrow(table)
      assertShown(table, ids)
    }
  })

  it('ses suggestions donnent chaque chantier du tableau par numéro, clos compris, avec son titre [FEAT-151 AC-34]', () => {
    const suggestions = openWorkItems(MODEL).suggestions(FIELD)
    const byNumber = ['EPIC-2', 'FEAT-20', 'FIX-21', 'FEAT-22', 'FEAT-23', 'FEAT-24', 'TEC-25', 'FEAT-30', 'FEAT-31', 'FEAT-32', 'FIX-33', 'FEAT-34']

    assert.deepEqual(suggestions, byNumber.map((id) => [id, WORK_ITEMS.find((item) => item.id === id).title]))
  })

  it('en compagnon, un chantier clos est montré à l’ouverture et dit si sa livraison est non prouvée, ou non vérifiable avec la cause ; un chantier livré est masqué et reste « Livré » [FEAT-146 AC-9]', () => {
    const closed = (id, delivery) => workItemOf(id, { ...CLOSED, state: 'done', awaitingDelivery: true, delivery })
    const delivered = (id, delivery) => workItemOf(id, { ...CLOSED, state: 'delivered', delivery })
    const unverifiable = Object.entries(UNVERIFIABLE_CAUSES).map(([cause, words], position) => ({ id: `FEAT-${position + 2}`, cause, words }))
    const table = openWorkItems(modelOf({
      mode: 'companion',
      workItems: [
        closed('FEAT-1', { code: 'not-proven' }),
        ...unverifiable.map(({ id, cause }) => closed(id, { code: 'unverifiable', cause })),
        delivered('FEAT-20', { code: 'recorded', at: '2026-12-20' }),
        delivered('FEAT-21', { code: 'proven' }),
        delivered('SPIKE-22', { code: 'nothing-to-deliver' }),
      ],
    }))
    const stateOf = (id) => table.cellsOf(id).État

    assert.deepEqual(table.shownIds(), ['FEAT-1', ...unverifiable.map(({ id }) => id)])
    assert.match(stateOf('FEAT-1'), /^Clos\b.*non prouvée/)
    assert.doesNotMatch(stateOf('FEAT-1'), /non vérifiable/)
    for (const { id, words } of unverifiable) {
      assert.match(stateOf(id), /^Clos\b.*non vérifiable/)
      assert.ok(stateOf(id).includes(words), `cause « ${words} » absente : ${stateOf(id)}`)
      assert.doesNotMatch(stateOf(id), /non prouvée/)
    }

    table.press('Montrer les clos')
    assert.deepEqual(['FEAT-20', 'FEAT-21', 'SPIKE-22'].map(stateOf), ['Livré', 'Livré', 'Livré'])
  })
})

describe('page of the overview: table of the work items with and without its script', () => {
  const readWith = (withScript) => tableReader(openPage(MODEL, { withScript }), 'Identifiant')
  const fieldsOf = (table) => ['EPIC', 'Chantier'].map(table.suggestionField)

  it('sans le script, toutes les lignes et tous les compteurs sont là, les compteurs désactivés, sans texte d’absence de résultat [FEAT-143 AC-17]', () => {
    const table = readWith(false)

    assert.deepEqual(table.shownIds(), ALL_IDS)
    assert.equal(table.saysNoResult(), false)
    assert.deepEqual(countsOf(table), COUNTS)
    assert.ok(table.counters().every(({ button }) => button.disabled && isShown(button)), 'compteur actif ou masqué')
  })

  it('la barre de filtres et les champs sont masqués tant que le script n’a pas tourné [FEAT-143 AC-17]', () => {
    const withoutScript = readWith(false)

    assert.deepEqual([withoutScript.searchField(), withoutScript.resetButton(), ...fieldsOf(withoutScript)].filter(isShown), [])
    assert.ok(isShown(readWith(true).searchField()), 'recherche encore masquée après le script')
  })

  it('la feuille de style masque tout élément « hidden », quelle que soit la règle qui l’affiche [FEAT-143 AC-17]', () => {
    const style = openPage(MODEL, { withScript: false }).querySelector('style').textContent
    const hiddenRule = /(?:^|[},])\s*\[hidden\]\s*(?:,[^{}]*)?\{(?:[^{}]*;)?\s*display\s*:\s*none\s*!\s*important\s*[;}]/

    assert.match(style, hiddenRule)
  })

  it('les champs et la recherche ont une étiquette, et le nombre de lignes sur le total est dans une zone aria-live [FEAT-143 AC-22]', () => {
    const table = readWith(true)
    const labels = [...table.section.querySelectorAll('input, select')].map(table.label)

    assert.deepEqual(labels.filter((label) => label !== table.label(table.searchField())).sort(), ['Causes', 'Chantier', 'EPIC'])
    assert.notEqual(table.label(table.searchField()), '')
    assert.deepEqual(table.result(), [SHOWN_AT_OPENING.length, ALL_IDS.length])
  })
})
