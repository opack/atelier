import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { UNVERIFIABLE_CAUSES } from '../lib/delivery.mjs'
import { renderOverviewPage, TEXTS } from '../lib/overview-page.mjs'
import { isShown } from './helpers-overview-dom.mjs'
import { modelOf, sectionTitled, workItemOf } from './helpers-overview-page.mjs'
import { openPage, openWorkItems, tableReader } from './helpers-overview-table.mjs'

// Counters, filters and search of the table of the work items: the script of the page is run on the
// generated page, then the reader clicks, chooses and types.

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

const COUNTS = { Brouillon: 0, Prêt: 1, Bloqué: 1, Signé: 0, 'En cours': 5, Clos: 2, Livré: 2, Abandonné: 1 }
const countsOf = (table) => Object.fromEntries(table.counters().map(({ label, count }) => [label, count]))

// Fails unless `table` shows the rows `ids`, and their number out of the total.
function assertShown(table, ids, message) {
  assert.deepEqual(table.shownIds(), ids, message)
  assert.deepEqual(table.result(), [ids.length, ALL_IDS.length], message)
}

describe('page of the overview: counters of the work items', () => {
  it('un compteur par état, égal au nombre de ses chantiers, zéro et clos masqués compris, que ni les filtres ni la recherche ne changent [FEAT-143 AC-7]', () => {
    const table = openWorkItems(MODEL)
    assert.deepEqual(countsOf(table), COUNTS)

    table.choose('Type', 'FIX')
    table.search('lenteur')
    assert.deepEqual(table.shownIds(), ['FIX-21'])
    assert.deepEqual(countsOf(table), COUNTS)
  })

  it('cliquer un compteur ne montre que son état, en cliquer un autre le remplace, le recliquer retire le filtre [FEAT-143 AC-7]', () => {
    const table = openWorkItems(MODEL)

    table.clickCounter('En cours')
    assertShown(table, ['FEAT-20', 'FIX-21', 'FEAT-22', 'FEAT-23', 'EPIC-2'])

    table.clickCounter('Livré')
    assertShown(table, ['FEAT-32', 'FIX-33'])

    table.clickCounter('Livré')
    assertShown(table, SHOWN_AT_OPENING)
  })

  it('le compteur enfoncé et la liste « État » restent d’accord, quel que soit celui qui change [FEAT-143 AC-7]', () => {
    const table = openWorkItems(MODEL)
    const firstChoice = table.chosen('État')
    const stateFilter = () => ({ pressed: table.pressedCounters(), chosen: table.chosen('État') })
    assert.deepEqual(stateFilter(), { pressed: [], chosen: firstChoice })

    table.clickCounter('Prêt')
    assert.deepEqual(stateFilter(), { pressed: ['Prêt'], chosen: 'Prêt' })

    table.choose('État', 'Bloqué')
    assert.deepEqual(stateFilter(), { pressed: ['Bloqué'], chosen: 'Bloqué' })

    table.clickCounter('Bloqué')
    assert.deepEqual(stateFilter(), { pressed: [], chosen: firstChoice })

    table.clickCounter('Clos')
    table.release('État')
    assert.deepEqual(stateFilter(), { pressed: [], chosen: firstChoice })
  })

  it('seuls les compteurs à zéro ne se cliquent pas [FEAT-143 AC-7]', () => {
    const table = openWorkItems(MODEL)
    const disabledLabels = table.counters().filter(({ button }) => button.disabled).map(({ label }) => label)

    assert.deepEqual(disabledLabels.sort(), ['Brouillon', 'Signé'])
  })

  it('sans chantier, ni compteur ni barre de filtres, et le script de la page tourne [FEAT-143 AC-7]', () => {
    const model = modelOf()
    const section = sectionTitled(renderOverviewPage(model), TEXTS.sections.workItems)

    assert.doesNotMatch(section, /<(button|select|input)\b/)
    assert.doesNotThrow(() => openPage(model))
  })
})

describe('page of the overview: filters of the work items', () => {
  it('les listes proposent les huit états, les EPIC présents par numéro et les types présents, après un choix qui ne filtre pas [FEAT-143 AC-9]', () => {
    const table = openWorkItems(MODEL)
    const choicesOf = (label) => table.choices(label).slice(1)

    assert.deepEqual(choicesOf('État').sort(), Object.keys(COUNTS).sort())
    assert.deepEqual(choicesOf('EPIC'), ['EPIC-2', 'EPIC-12'])
    assert.deepEqual(choicesOf('Type').sort(), ['EPIC', 'FEAT', 'FIX', 'TEC'])
  })

  it('état, EPIC, type et recherche se cumulent : seules restent les lignes qui satisfont tous les filtres actifs, avec leur nombre sur le total [FEAT-143 AC-9]', () => {
    const filters = [
      { apply: (table) => table.choose('État', 'En cours'), missedBy: 'FEAT-24' },
      { apply: (table) => table.choose('EPIC', 'EPIC-2'), missedBy: 'FEAT-22' },
      { apply: (table) => table.choose('Type', 'FEAT'), missedBy: 'FIX-21' },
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

    table.choose('EPIC', 'EPIC-12')
    assertShown(table, ['FEAT-22', 'FEAT-24'])

    table.choose('EPIC', 'EPIC-2')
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

    table.choose('EPIC', 'EPIC-2')
    table.sortBy('Titre')
    assertShown(table, ['FEAT-24', 'FIX-21', 'FEAT-20', 'FEAT-23'])

    table.choose('État', 'En cours')
    assertShown(table, ['FIX-21', 'FEAT-20', 'FEAT-23'])
  })

  it('la remise à zéro rend l’affichage d’ouverture : filtres, recherche, clos montrés et tri [FEAT-143 AC-9]', () => {
    const table = openWorkItems(MODEL)
    const display = () => ({
      ids: table.shownIds(),
      result: table.result(),
      sorts: table.sorts(),
      choices: ['État', 'EPIC', 'Type'].map(table.chosen),
      searched: table.searchField().value,
      pressed: table.pressedCounters(),
      closedShown: table.button('Montrer les clos').getAttribute('aria-pressed'),
    })
    const atOpening = display()

    table.clickCounter('Livré')
    table.choose('EPIC', 'EPIC-2')
    table.choose('Type', 'FEAT')
    table.search('bandeau')
    table.press('Montrer les clos')
    table.sortBy('Lot')
    assertShown(table, ['FEAT-32'])

    table.reset()
    assert.deepEqual(display(), atOpening)

    table.press('Montrer les clos')
    assertShown(table, ALL_IDS, 'après la remise à zéro, les clos se montrent de nouveau')
  })
})

describe('page of the overview: closed work items', () => {
  it('à l’ouverture, clos, livrés et abandonnés sont masqués, même montrés encore signés ; ceux qui attendent leur livraison sont montrés [FEAT-143 AC-10]', () => {
    const table = openWorkItems(MODEL)

    assertShown(table, SHOWN_AT_OPENING)
  })

  it('un filtre d’état ou un mot du titre montre les clos qu’il retient [FEAT-143 AC-10]', () => {
    const table = openWorkItems(MODEL)

    table.choose('État', 'Livré')
    assertShown(table, ['FEAT-32', 'FIX-33'])

    table.choose('État', 'Clos')
    assertShown(table, ['FEAT-30', 'FEAT-31'])

    table.release('État')
    table.search('colore')
    assertShown(table, ['FEAT-32'])

    table.search('')
    assertShown(table, SHOWN_AT_OPENING)

    table.search(' - ')
    assertShown(table, SHOWN_AT_OPENING, 'une recherche sans aucun mot ne montre pas les clos')
  })

  it('un filtre d’EPIC ou de type seul laisse les clos masqués [FEAT-143 AC-10]', () => {
    const table = openWorkItems(MODEL)

    table.choose('EPIC', 'EPIC-2')
    assertShown(table, ['FEAT-20', 'FIX-21', 'FEAT-23', 'FEAT-24'])

    table.release('EPIC')
    table.choose('Type', 'FIX')
    assertShown(table, ['FIX-21'])
  })

  it('« Montrer les clos » les montre tous à leur place, dit par aria-pressed s’il est enfoncé, et les masque en le recliquant [FEAT-143 AC-10]', () => {
    const table = openWorkItems(MODEL)
    const isPressed = () => table.button('Montrer les clos').getAttribute('aria-pressed')
    assert.equal(isPressed(), 'false')

    table.press('Montrer les clos')
    assertShown(table, ALL_IDS)
    assert.equal(isPressed(), 'true')

    table.press('Montrer les clos')
    assertShown(table, SHOWN_AT_OPENING)
    assert.equal(isPressed(), 'false')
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
  const barOf = (table) => [...['État', 'EPIC', 'Type'].map(table.list), table.searchField(), table.button('Montrer les clos'), table.resetButton()]

  it('sans le script, toutes les lignes et tous les compteurs sont là, les compteurs désactivés, sans texte d’absence de résultat [FEAT-143 AC-17]', () => {
    const table = readWith(false)

    assert.deepEqual(table.shownIds(), ALL_IDS)
    assert.equal(table.saysNoResult(), false)
    assert.deepEqual(countsOf(table), COUNTS)
    assert.ok(table.counters().every(({ button }) => button.disabled && isShown(button)), 'compteur actif ou masqué')
  })

  it('la barre de filtres est masquée tant que le script n’a pas tourné [FEAT-143 AC-17]', () => {
    assert.deepEqual(barOf(readWith(false)).filter(isShown), [])
    assert.ok(barOf(readWith(true)).every(isShown), 'commande encore masquée après le script')
  })

  it('la feuille de style masque tout élément « hidden », quelle que soit la règle qui l’affiche [FEAT-143 AC-17]', () => {
    const style = openPage(MODEL, { withScript: false }).querySelector('style').textContent
    const hiddenRule = /(?:^|[},])\s*\[hidden\]\s*(?:,[^{}]*)?\{(?:[^{}]*;)?\s*display\s*:\s*none\s*!\s*important\s*[;}]/

    assert.match(style, hiddenRule)
  })

  it('chaque liste et la recherche ont une étiquette, et le nombre de lignes sur le total est dans une zone aria-live [FEAT-143 AC-22]', () => {
    const table = readWith(true)
    const listLabels = [...table.section.querySelectorAll('select')].map(table.label)

    assert.deepEqual(listLabels.sort(), ['EPIC', 'Type', 'État'])
    assert.notEqual(table.label(table.searchField()), '')
    assert.deepEqual(table.result(), [SHOWN_AT_OPENING.length, ALL_IDS.length])
  })
})
