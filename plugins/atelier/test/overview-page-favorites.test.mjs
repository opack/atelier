import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { click, clickWithMouse } from './helpers-overview-dom.mjs'
import { accessibleName } from './helpers-overview-history.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'
import { browserStorage, followLink } from './helpers-overview-window.mjs'

// The favorites of the table of the work items: the star of each row, in a column of its own that sorts, kept by the
// browser for this page, and the counter that shows them alone. How a star looks is checked in a browser.

const DELIVERED = { status: 'done', step: 'done', closed: true }

// In the default order of the page: FEAT-20 in progress, FIX-23 delivered.
const WORK_ITEMS = [
  workItemOf('FEAT-20', { title: 'Lenteur des tests', parent: ['EPIC-7'] }),
  workItemOf('FEAT-21', { title: 'Lenteur de la page' }),
  workItemOf('FEAT-22', { title: 'Couleurs', state: 'ready', step: 'plan' }),
  workItemOf('FIX-23', { ...DELIVERED, title: 'Affichage', parent: ['EPIC-9'] }),
  workItemOf('FEAT-24', { ...DELIVERED, title: 'Compteurs' }),
]
const MODEL = modelOf({ workItems: WORK_ITEMS })
const ALL_IDS = WORK_ITEMS.map(({ id }) => id)
const SHOWN_AT_OPENING = ['FEAT-20', 'FEAT-21', 'FEAT-22']

const PATHNAME = '/home/ada/projet/.atelier/overview.html'
// What the browser keeps for the page at PATHNAME, and how.
const STORAGE_KEY = `atelier-favorites:${PATHNAME}`

const FAVORITES = '★ Favoris'
// The column of the stars.
const COLUMN = 'Favoris'

// The table of the work items of the page of `model` at PATHNAME, with its stars.
function open({ model = MODEL, pathname = PATHNAME, ...options } = {}) {
  const table = tableReader(openPage(model, { pathname, ...options }), 'Identifiant')
  const starOf = (id) => {
    const star = table.cell(id, COLUMN).querySelector('button[aria-pressed]')
    assert.ok(star, `étoile de ${id} absente`)
    return star
  }

  return {
    ...table,
    starOf,
    pressStar: (id) => click(starOf(id)),
    starredIds: () => model.workItems.map(({ id }) => id).filter((id) => starOf(id).getAttribute('aria-pressed') === 'true'),
    favoritesCount: () => table.counter(FAVORITES).count,
  }
}

// The table with a work item in progress and a delivered one as favorites, no counter chosen: every row is shown.
function openWithFavorites(options) {
  const table = open(options)
  table.pressStar('FEAT-20')
  // The delivered one is hidden at the opening.
  table.clickCounter('Livré')
  table.pressStar('FIX-23')
  table.clickCounter('Livré')
  return table
}

describe('page of the overview: stars of the work items', () => {
  it('chaque chantier a une étoile, nommée d’après lui, qu’un clic choisit et qu’un second retire [FEAT-151 AC-43]', () => {
    const table = open()
    assert.deepEqual(table.starredIds(), [])

    for (const { id } of WORK_ITEMS) {
      assert.ok(accessibleName(table.starOf(id)).includes(id), id)
    }
    table.pressStar('FEAT-20')
    assert.deepEqual(table.starredIds(), ['FEAT-20'])
    table.pressStar('FEAT-20')
    assert.deepEqual(table.starredIds(), [])
  })

  it('rechargée, ou générée de nouveau au même emplacement, la page garde les étoiles ; celle d’un autre projet, dans le même navigateur, ne les a pas [FEAT-151 AC-43]', () => {
    const storage = browserStorage()
    const newGeneration = modelOf({ workItems: [...WORK_ITEMS, workItemOf('FEAT-30')], generatedAt: '2026-12-09T08:00:00.000Z' })
    openWithFavorites({ storage })

    assert.deepEqual(open({ storage }).starredIds(), ['FEAT-20', 'FIX-23'], 'page rechargée')
    assert.deepEqual(open({ storage, model: newGeneration }).starredIds(), ['FEAT-20', 'FIX-23'], 'nouvelle génération')
    assert.deepEqual(open({ storage, pathname: '/home/ada/autre/.atelier/overview.html' }).starredIds(), [], 'autre projet')

    open({ storage }).pressStar('FEAT-20')
    assert.deepEqual(open({ storage }).starredIds(), ['FIX-23'], 'étoile retirée')
  })

  it('ouverte deux fois dans le même navigateur, la page garde les étoiles mises dans chaque ouverture [FEAT-151 AC-43]', () => {
    const storage = browserStorage()
    // Both are open before the first star: neither has read the star of the other.
    const [firstTab, secondTab] = [open({ storage }), open({ storage })]

    firstTab.pressStar('FEAT-20')
    secondTab.pressStar('FEAT-21')
    assert.deepEqual(open({ storage }).starredIds(), ['FEAT-20', 'FEAT-21'])
  })

  it('ouverte deux fois dans le même navigateur, une étoile retirée dans une ouverture ne revient pas par l’autre, et une étoile mise dans les deux reste [FEAT-151 AC-43]', () => {
    const storage = browserStorage()
    open({ storage }).pressStar('FEAT-20')
    const [firstTab, secondTab] = [open({ storage }), open({ storage })]

    firstTab.pressStar('FEAT-20')
    secondTab.pressStar('FEAT-21')
    assert.deepEqual(open({ storage }).starredIds(), ['FEAT-21'], 'étoile retirée')

    // The first one does not show the star of the other: its click chooses, it does not remove.
    firstTab.pressStar('FEAT-21')
    assert.deepEqual(open({ storage }).starredIds(), ['FEAT-21'], 'étoile mise dans les deux')
  })

  it('le navigateur garde la liste des identifiants en JSON, sous une clé propre à l’emplacement de la page [FEAT-151 AC-43]', () => {
    const storage = browserStorage()

    openWithFavorites({ storage })
    assert.deepEqual(JSON.parse(storage.getItem(STORAGE_KEY)).sort(), ['FEAT-20', 'FIX-23'])
  })

  it('une valeur illisible vaut une liste vide et un identifiant inconnu est ignoré ; l’étoile marche et se conserve ensuite [FEAT-151 AC-43]', () => {
    const EXAMPLES = [
      { kept: '[FEAT-20', starred: [] },
      { kept: '', starred: [] },
      { kept: 'null', starred: [] },
      { kept: '{"FEAT-20":true}', starred: [] },
      { kept: '"FEAT-20"', starred: [] },
      { kept: '["FEAT-999","FEAT-20",null,3]', starred: ['FEAT-20'] },
    ]

    for (const { kept, starred } of EXAMPLES) {
      const storage = browserStorage({ [STORAGE_KEY]: kept })
      const table = open({ storage })
      assert.deepEqual([table.starredIds(), table.favoritesCount()], [starred, starred.length], kept)
      assert.deepEqual(table.shownIds(), SHOWN_AT_OPENING, kept)

      table.pressStar('FEAT-21')
      assert.deepEqual(open({ storage }).starredIds(), [...starred, 'FEAT-21'], kept)
    }
  })

  it('quand le navigateur refuse de lire ou de conserver, la page et l’étoile marchent jusqu’à sa fermeture [FEAT-151 AC-43]', () => {
    const refuse = () => { throw new Error('stockage refusé') }
    const REFUSALS = {
      'aucun accès': refuse,
      'lecture refusée': () => ({ ...browserStorage(), getItem: refuse, setItem: refuse }),
      'écriture refusée': () => ({ ...browserStorage(), setItem: refuse }),
    }

    for (const [name, readStorage] of Object.entries(REFUSALS)) {
      const table = openWithFavorites({ readStorage })
      assert.deepEqual([table.starredIds(), table.favoritesCount()], [['FEAT-20', 'FIX-23'], 2], name)

      table.clickCounter(FAVORITES)
      assert.deepEqual(table.shownIds(), ['FEAT-20', 'FIX-23'], name)
      table.search('lenteur')
      assert.deepEqual(table.shownIds(), ['FEAT-20'], name)
    }
  })

  it('sans le script, les étoiles sont inactives [FEAT-151 AC-43]', () => {
    const starsWith = (withScript) => {
      const table = open({ withScript })
      return WORK_ITEMS.map(({ id }) => table.starOf(id).disabled)
    }

    assert.deepEqual(starsWith(false), WORK_ITEMS.map(() => true))
    assert.deepEqual(starsWith(true), WORK_ITEMS.map(() => false))
  })
})

describe('page of the overview: column of the favorites', () => {
  it('l’étoile a sa propre colonne, la première, à part de l’identifiant [FEAT-151 AC-45]', () => {
    const table = open()

    assert.equal([...table.headers.keys()][0], COLUMN)
    for (const { id } of WORK_ITEMS) {
      assert.equal(table.cell(id, 'Identifiant').querySelectorAll('button').length, 0, id)
    }
  })

  it('un premier clic sur l’en-tête met les favoris en tête, un deuxième en fin, un troisième rend l’ordre par défaut ; mises avant ou retrouvées à l’ouverture, les étoiles comptent [FEAT-151 AC-45]', () => {
    const storage = browserStorage()
    const table = open({ storage })
    table.pressStar('FEAT-21')
    table.pressStar('FEAT-22')

    for (const [name, page] of Object.entries({ 'étoiles mises': table, 'page rechargée': open({ storage }) })) {
      const orders = [1, 2, 3].map(() => {
        page.sortBy(COLUMN)
        return page.shownIds()
      })
      assert.deepEqual(orders, [['FEAT-21', 'FEAT-22', 'FEAT-20'], ['FEAT-20', 'FEAT-21', 'FEAT-22'], SHOWN_AT_OPENING], name)
    }
  })

  it('trié par favoris, dans un sens comme dans l’autre, le tableau replace aussitôt la ligne d’une étoile mise ou retirée, et l’étoile garde le focus [FEAT-151 AC-45]', () => {
    const table = open()
    // The mouse gives the focus to the star that it presses.
    function assertMoved(id, ids) {
      clickWithMouse(table.starOf(id))
      assert.deepEqual(table.shownIds(), ids, `étoile de ${id}`)
      assert.ok(table.section.ownerDocument.activeElement === table.starOf(id), `focus sorti de l’étoile de ${id}`)
    }

    table.sortBy(COLUMN)
    assertMoved('FEAT-22', ['FEAT-22', 'FEAT-20', 'FEAT-21'])
    assertMoved('FEAT-21', ['FEAT-21', 'FEAT-22', 'FEAT-20'])
    assertMoved('FEAT-22', ['FEAT-21', 'FEAT-20', 'FEAT-22'])

    table.sortBy(COLUMN)
    assertMoved('FEAT-20', ['FEAT-22', 'FEAT-20', 'FEAT-21'])
    assertMoved('FEAT-21', ['FEAT-21', 'FEAT-22', 'FEAT-20'])

    table.sortBy(COLUMN)
    assert.deepEqual(table.shownIds(), SHOWN_AT_OPENING, 'ordre par défaut')
  })

  it('sans tri ou sous un autre tri, mettre ou retirer une étoile ne déplace aucune ligne ; le tri par favoris suivant en tient compte [FEAT-151 AC-45]', () => {
    const table = open()

    table.pressStar('FEAT-22')
    assert.deepEqual(table.shownIds(), SHOWN_AT_OPENING, 'avant tout tri')

    table.sortBy('Titre')
    const sortedByTitle = ['FEAT-22', 'FEAT-21', 'FEAT-20']
    assert.deepEqual(table.shownIds(), sortedByTitle)
    table.pressStar('FEAT-22')
    table.pressStar('FEAT-21')
    assert.deepEqual(table.shownIds(), sortedByTitle, 'étoiles changées, tableau trié par titre')

    table.sortBy(COLUMN)
    assert.deepEqual(table.shownIds(), ['FEAT-21', 'FEAT-20', 'FEAT-22'])
  })
})

describe('page of the overview: counter of the favorites', () => {
  it('premier de la rangée, il ne montre que les favoris, clos compris, avec leur nombre ; libéré, il ne filtre plus [FEAT-151 AC-44]', () => {
    const table = openWithFavorites()
    assert.equal(table.counters()[0].label, FAVORITES)
    assert.deepEqual([table.favoritesCount(), table.shownIds()], [2, ALL_IDS])

    table.clickCounter(FAVORITES)
    assert.deepEqual(table.shownIds(), ['FEAT-20', 'FIX-23'])
    assert.deepEqual(table.result(), [2, WORK_ITEMS.length])
    assert.deepEqual(table.pressedCounters(), [FAVORITES])

    table.clickCounter(FAVORITES)
    assert.deepEqual(table.shownIds(), ALL_IDS)
  })

  it('sous « Ouverts », il ne montre et ne compte que les favoris ouverts ; « Ouverts » libérée, tous les favoris, et eux seuls [FEAT-151 AC-44]', () => {
    const table = openWithFavorites()
    const STEPS = [
      { counters: ['Ouverts', FAVORITES], ids: ['FEAT-20'] },
      { counters: ['Ouverts'], ids: ['FEAT-20', 'FIX-23'] },
      { counters: ['En cours'], ids: ['FEAT-20'] },
      { counters: ['Livré', 'En cours'], ids: ['FIX-23'] },
    ]

    for (const { counters, ids } of STEPS) {
      counters.forEach(table.clickCounter)
      assert.deepEqual([table.shownIds(), table.favoritesCount()], [ids, ids.length], `après : ${counters.join(', ')}`)
    }
  })

  it('il se croise avec les états, les types, les champs et la recherche, et les nombres en tiennent compte [FEAT-151 AC-44]', () => {
    const EXAMPLES = [
      { narrow: (table) => table.clickCounter('En cours'), ids: ['FEAT-20'] },
      { narrow: (table) => table.clickCounter('FIX'), ids: ['FIX-23'] },
      { narrow: (table) => table.typeIn('EPIC', 'EPIC-7'), ids: ['FEAT-20'] },
      { narrow: (table) => table.typeIn('EPIC', 'EPIC-9'), ids: ['FIX-23'] },
      { narrow: (table) => table.typeIn('Chantier', 'FEAT-21'), ids: [] },
      { narrow: (table) => table.search('affichage'), ids: ['FIX-23'] },
    ]

    for (const [index, { narrow, ids }] of EXAMPLES.entries()) {
      const table = openWithFavorites()

      table.clickCounter(FAVORITES)
      assert.deepEqual(['En cours', 'Livré', 'FEAT', 'FIX'].map((label) => table.counter(label).count), [1, 1, 1, 1], 'compteurs des favoris')

      narrow(table)
      assert.deepEqual([table.shownIds(), table.favoritesCount()], [ids, ids.length], `exemple ${index + 1}`)
    }
  })

  it('retirer une étoile, la pastille choisie, ôte aussitôt le chantier du tableau et le nombre baisse [FEAT-151 AC-44]', () => {
    const table = openWithFavorites()

    table.clickCounter(FAVORITES)
    table.pressStar('FEAT-20')
    assert.deepEqual([table.shownIds(), table.favoritesCount()], [['FIX-23'], 1])
    assert.deepEqual(table.result(), [1, WORK_ITEMS.length])

    // Without any favorite left, the counter stays active until it is released.
    table.pressStar('FIX-23')
    assert.deepEqual([table.shownIds(), table.favoritesCount()], [[], 0])
    assert.equal(table.counter(FAVORITES).button.disabled, false)

    table.clickCounter(FAVORITES)
    assert.deepEqual(table.shownIds(), ALL_IDS)
    assert.equal(table.counter(FAVORITES).button.disabled, true)
  })

  it('« Effacer les filtres » libère la pastille et garde les étoiles [FEAT-151 AC-44]', () => {
    const table = openWithFavorites()

    table.clickCounter(FAVORITES)
    table.reset()
    assert.deepEqual([table.pressedCounters(), table.shownIds()], [[], ALL_IDS])
    assert.deepEqual([table.starredIds(), table.favoritesCount()], [['FEAT-20', 'FIX-23'], 2])
  })

  it('suivre un lien vers un chantier que la pastille masque la libère et garde les étoiles [FEAT-151 AC-3, AC-44]', () => {
    const epic = workItemOf('EPIC-7', { title: 'Vue exploitable', step: 'epic-children' })
    const table = open({ model: modelOf({ workItems: [...WORK_ITEMS, epic] }) })
    const shownAtOpening = table.shownIds()

    table.pressStar('FEAT-20')
    table.clickCounter(FAVORITES)
    assert.deepEqual(table.shownIds(), ['FEAT-20'])

    followLink(table.cell('FEAT-20', 'EPIC').querySelector('a'))
    assert.deepEqual(table.shownIds(), shownAtOpening)
    assert.deepEqual(table.pressedCounters(), ['Ouverts'])
    assert.deepEqual(table.starredIds(), ['FEAT-20'])
  })

  it('sans favori, il est inactif ; la première étoile l’active [FEAT-151 AC-44]', () => {
    const table = open()
    assert.deepEqual([table.favoritesCount(), table.counter(FAVORITES).button.disabled], [0, true])

    table.pressStar('FEAT-21')
    assert.deepEqual([table.favoritesCount(), table.counter(FAVORITES).button.disabled], [1, false])
  })

  it('choisi, il ne l’est plus à la prochaine ouverture de la page, qui garde les étoiles [FEAT-151 AC-44]', () => {
    const storage = browserStorage()
    openWithFavorites({ storage }).clickCounter(FAVORITES)

    const reopened = open({ storage })
    assert.deepEqual([reopened.pressedCounters(), reopened.shownIds()], [['Ouverts'], SHOWN_AT_OPENING])
    assert.deepEqual([reopened.starredIds(), reopened.favoritesCount()], [['FEAT-20', 'FIX-23'], 1])
  })
})
