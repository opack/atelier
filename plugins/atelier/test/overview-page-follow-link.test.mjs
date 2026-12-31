import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isShown } from './helpers-overview-dom.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, rowNameOf, tableReader } from './helpers-overview-table.mjs'
import { tabsReader } from './helpers-overview-tabs.mjs'
import { followLink, goBack, takeEffects } from './helpers-overview-window.mjs'

// Following a link of the page of the overview to a row, hidden or not: what its table then shows, and the row
// brought to the screen and highlighted. How the highlight looks is checked in a browser.

const CLOSED = { status: 'done', step: 'done', closed: true }

const followUpOf = (id, text, by = []) => ({ id, origin: id.split('/')[0], text, state: by.length ? 'in-progress' : 'open', closedAt: '2026-11-20', by })

// In the default order of the page.
const WORK_ITEMS = [
  workItemOf('FEAT-20', { title: 'Lenteur des tests', parent: ['EPIC-2'] }),
  workItemOf('FIX-21', { title: 'Affichage', parent: ['EPIC-2'] }),
  workItemOf('FEAT-22', { title: 'Couleurs' }),
  workItemOf('EPIC-2', { title: 'Vue exploitable', step: 'epic-children' }),
  workItemOf('FEAT-30', { ...CLOSED, title: 'Lots', state: 'done', awaitingDelivery: true }),
  workItemOf('FEAT-31', { ...CLOSED, title: 'Compteurs', state: 'done' }),
  workItemOf('FEAT-32', { ...CLOSED, title: 'Bandeau', state: 'delivered', parent: ['EPIC-2'] }),
  workItemOf('FEAT-34', { title: 'Hors ligne', status: 'abandoned', step: 'abandoned', closed: true }),
]
const FOLLOW_UPS = [
  followUpOf('FEAT-32/F10', 'Zone de recherche'),
  followUpOf('FEAT-31/F1', 'Durée des contrôles'),
  followUpOf('FEAT-32/F2', 'Aide', [{ id: 'FEAT-20', state: 'in-progress', branches: [] }]),
]
const SHOWN_AT_OPENING = ['FEAT-20', 'FIX-21', 'FEAT-22', 'EPIC-2', 'FEAT-30']

// The reason of a bypass, always shown, cites every row of the two tables.
const reason = [...WORK_ITEMS, ...FOLLOW_UPS].map(({ id }) => id).join(', ')
const bypass = { worktree: '.', branch: 'main', reason, at: '2026-12-01T09:00:00Z', checkedOut: 'main', workItems: [], forgotten: null }
const MODEL = modelOf({
  workItems: WORK_ITEMS,
  followUps: FOLLOW_UPS,
  problems: { ...modelOf().problems, bypasses: [bypass] },
})

// The page opened at the anchor `hash`, with its two tables; `linkTo` gives the link that reads `text` in
// `container`, by default the inconsistency that cites every row, and `follow` clicks it.
function open(hash = '') {
  const document = openPage(MODEL, { hash })
  const citingItem = [...document.querySelectorAll('li')].find((item) => item.textContent.includes(reason))

  function linkTo(text, container = citingItem) {
    const link = [...container.querySelectorAll('a')].find((candidate) => candidate.textContent === text)
    assert.ok(link, `aucun lien « ${text} »`)
    return link
  }

  function follow(text, container = citingItem) {
    const link = linkTo(text, container)
    takeEffects(document)
    followLink(link)
  }

  return { document, workItems: tableReader(document, 'Identifiant'), followUps: tableReader(document, 'Suite'), linkTo, follow }
}

// The names of the rows that hold `elements`, each one once.
const rowsOf = (elements) => [...new Set(elements.map(rowNameOf).filter((name) => name !== null))]

// Fails unless the last action on `document` brought the row `id`, shown, to the screen and highlighted it alone.
function assertReached(document, id, message = id) {
  const { scrolled, highlighted } = takeEffects(document)
  const lastScrolled = scrolled.at(-1)

  assert.ok(lastScrolled, `rien n’est amené à l’écran (${message})`)
  assert.equal(rowNameOf(lastScrolled), id, `ligne amenée à l’écran (${message})`)
  assert.ok(isShown(lastScrolled), `ligne masquée (${message})`)
  assert.deepEqual(rowsOf(highlighted), [id], `ligne surlignée (${message})`)
}

describe('page of the overview: following a link to a hidden work item', () => {
  it('vers un chantier clos masqué à l’ouverture : le compteur de son état remplace « Ouverts » ; lui libéré et « Ouverts » choisi de nouveau, les clos sont masqués [FEAT-151 AC-36]', () => {
    const EXAMPLES = [
      { id: 'FEAT-31', state: 'Clos', shownIds: ['FEAT-30', 'FEAT-31'] },
      { id: 'FEAT-32', state: 'Livré', shownIds: ['FEAT-32'] },
      { id: 'FEAT-34', state: 'Abandonné', shownIds: ['FEAT-34'] },
    ]

    for (const { id, state, shownIds } of EXAMPLES) {
      const { document, workItems, follow } = open()
      const atOpening = workItems.display()

      follow(id)
      assertReached(document, id)
      assert.deepEqual(workItems.shownIds(), shownIds)
      assert.deepEqual(workItems.result(), [shownIds.length, WORK_ITEMS.length])
      assert.deepEqual(workItems.pressedCounters(), [state])

      workItems.clickCounter(state)
      workItems.clickCounter('Ouverts')
      assert.deepEqual(workItems.display(), atOpening)
    }
  })

  it('vers un chantier masqué par le champ « EPIC », un compteur ou la recherche : filtres et recherche sont vidés, les clos restent masqués [FEAT-143 AC-14]', () => {
    const EXAMPLES = {
      'champ « EPIC »': (table) => table.typeIn('EPIC', 'EPIC-2'),
      'compteur d’un type': (table) => table.clickCounter('FIX'),
      'compteur d’un état': (table) => ['Ouverts', 'Livré'].forEach(table.clickCounter),
      recherche: (table) => table.search('lenteur'),
      'champ et recherche': (table) => {
        table.typeIn('EPIC', 'EPIC-2')
        table.search('lenteur')
      },
    }

    for (const [name, hide] of Object.entries(EXAMPLES)) {
      const { document, workItems, follow } = open()
      const atOpening = workItems.display()

      hide(workItems)
      assert.ok(!workItems.shownIds().includes('FEAT-22'), name)
      follow('FEAT-22')
      assertReached(document, 'FEAT-22', name)
      assert.deepEqual(workItems.display(), atOpening, name)
    }
  })

  it('vers un chantier clos masqué par un filtre : filtres vidés, et le seul compteur de son état choisi [FEAT-143 AC-14]', () => {
    const { document, workItems, follow } = open()

    workItems.clickCounter('FIX')
    workItems.search('affichage')
    follow('FEAT-32')
    assertReached(document, 'FEAT-32')
    assert.deepEqual(workItems.shownIds(), ['FEAT-32'])
    assert.deepEqual(workItems.pressedCounters(), ['Livré'])
    assert.equal(workItems.searchField().value, '')
  })

  it('vers un chantier masqué par la recherche, des clos déjà montrés par le lecteur : leur compteur est libéré, celui de la cible choisi si elle est close, « Ouverts » sinon [FEAT-143 AC-14]', () => {
    const EXAMPLES = [
      { id: 'FEAT-32', shownIds: ['FEAT-32'], pressed: ['Livré'] },
      { id: 'FEAT-22', shownIds: SHOWN_AT_OPENING, pressed: ['Ouverts'] },
      // Closed, awaiting its delivery: it is among the open ones.
      { id: 'FEAT-30', shownIds: SHOWN_AT_OPENING, pressed: ['Ouverts'] },
    ]

    for (const { id, shownIds, pressed } of EXAMPLES) {
      const { document, workItems, follow } = open()

      workItems.clickCounter('Clos')
      workItems.search('compteurs')
      assert.deepEqual(workItems.shownIds(), ['FEAT-31'], id)

      follow(id)
      assertReached(document, id)
      assert.deepEqual(workItems.shownIds(), shownIds, id)
      assert.deepEqual(workItems.pressedCounters(), pressed, id)
    }
  })

  it('vers un chantier masqué par le champ « Chantier » : le champ est vidé [FEAT-151 AC-34]', () => {
    const { document, workItems, follow } = open()
    const atOpening = workItems.display()

    workItems.typeIn('Chantier', 'FIX-21')
    follow('FEAT-22')
    assertReached(document, 'FEAT-22')
    assert.deepEqual(workItems.display(), atOpening)
  })

  it('depuis le tableau lui-même, l’EPIC d’une ligne filtrée sur cet EPIC [FEAT-143 AC-14]', () => {
    const { document, workItems, follow } = open()

    workItems.typeIn('EPIC', 'EPIC-2')
    assert.deepEqual(workItems.shownIds(), ['FEAT-20', 'FIX-21'])
    follow('EPIC-2', workItems.cell('FEAT-20', 'EPIC'))
    assertReached(document, 'EPIC-2')
    assert.deepEqual(workItems.shownIds(), SHOWN_AT_OPENING)
  })

  it('le tri reste celui que le lecteur a choisi [FEAT-143 AC-14]', () => {
    const { document, workItems, follow } = open()

    workItems.sortBy('Titre')
    const sorts = workItems.sorts()
    workItems.search('lenteur')
    follow('FEAT-22')
    assertReached(document, 'FEAT-22')
    assert.deepEqual(workItems.sorts(), sorts)
    assert.deepEqual(workItems.shownIds(), ['FIX-21', 'FEAT-22', 'FEAT-20', 'FEAT-30', 'EPIC-2'])
  })
})

describe('page of the overview: what following a link leaves as it is', () => {
  it('vers une ligne déjà visible, ses filtres, sa recherche et ses clos masqués ne changent pas [FEAT-143 AC-14]', () => {
    const EXAMPLES = [
      { id: 'FIX-21', filter: (table) => table.typeIn('EPIC', 'EPIC-2') },
      { id: 'FEAT-32', filter: (table) => table.clickCounter('Livré') },
      {
        id: 'FEAT-31',
        // Closed, and shown without any counter chosen.
        filter: (table) => {
          table.clickCounter('Ouverts')
          table.search('compteurs')
        },
      },
    ]

    for (const { id, filter } of EXAMPLES) {
      const { document, workItems, follow } = open()

      filter(workItems)
      const filtered = workItems.display()
      follow(id)
      assertReached(document, id)
      assert.deepEqual(workItems.display(), filtered, id)
    }
  })

  it('l’autre tableau garde ses filtres, sa recherche et son tri, dans les deux sens [FEAT-143 AC-14]', () => {
    const { document, workItems, followUps, follow } = open()
    for (const table of [workItems, followUps]) {
      table.typeIn('EPIC', 'EPIC-2')
      table.sortBy('EPIC')
    }
    workItems.search('lenteur')
    followUps.search('aide')

    const followUpsFiltered = followUps.display()
    follow('FEAT-22')
    assertReached(document, 'FEAT-22')
    assert.deepEqual(followUps.display(), followUpsFiltered)

    workItems.search('lenteur')
    const workItemsFiltered = workItems.display()
    follow('FEAT-31/F1')
    assertReached(document, 'FEAT-31/F1')
    assert.deepEqual(workItems.display(), workItemsFiltered)
  })
})

describe('page of the overview: following a link to a follow-up', () => {
  it('vers une suite masquée par un champ ou par la recherche : filtres et recherche sont vidés, toutes les suites montrées [FEAT-143 AC-14]', () => {
    const EXAMPLES = {
      'champ « EPIC »': (table) => table.typeIn('EPIC', 'EPIC-2'),
      'champ d’origine': (table) => table.typeIn('Chantier d’origine', 'FEAT-32'),
      recherche: (table) => table.search('zone'),
    }

    for (const [name, hide] of Object.entries(EXAMPLES)) {
      const { document, followUps, follow } = open()
      const atOpening = followUps.display()

      hide(followUps)
      assert.ok(!followUps.shownIds().includes('FEAT-31/F1'), name)
      follow('FEAT-31/F1')
      assertReached(document, 'FEAT-31/F1', name)
      assert.deepEqual(followUps.display(), atOpening, name)
    }
  })
})

describe('page of the overview: the same link again, and the address of the page', () => {
  it('un second clic sur le même lien amène et surligne de nouveau la ligne, masquée entre-temps ou non [FEAT-143 AC-14]', () => {
    const { document, workItems, follow } = open()

    follow('FEAT-22')
    assertReached(document, 'FEAT-22', 'premier clic')

    follow('FEAT-22')
    assertReached(document, 'FEAT-22', 'second clic')

    workItems.search('lenteur')
    follow('FEAT-22')
    assertReached(document, 'FEAT-22', 'clic après un nouveau filtre')
    assert.deepEqual(workItems.shownIds(), SHOWN_AT_OPENING)
  })

  it('ouvrir la page avec l’ancre d’un chantier clos ou d’une suite mène à sa ligne [FEAT-143 AC-14]', () => {
    for (const id of ['FEAT-32', 'FEAT-31/F1']) {
      const anchor = open().linkTo(id).getAttribute('href')
      const { document, workItems } = open(anchor)

      assertReached(document, id)
      assert.deepEqual(workItems.shownIds(), id === 'FEAT-32' ? ['FEAT-32'] : SHOWN_AT_OPENING)
    }
  })

  it('le retour en arrière mène à la ligne du lien précédent, même masquée depuis [FEAT-143 AC-14]', () => {
    const { document, workItems, follow } = open()

    follow('FEAT-22')
    follow('FIX-21')
    workItems.search('lenteur')
    takeEffects(document)
    // The link followed is in another tab: the first step back returns to that tab, the second to the row.
    goBack(document)
    goBack(document)
    assertReached(document, 'FEAT-22')
    assert.deepEqual(workItems.shownIds(), SHOWN_AT_OPENING)
  })

  it('une ancre inconnue, ou qui n’est pas celle d’une ligne, ne change rien, et les liens marchent ensuite [FEAT-143 AC-14]', () => {
    const atOpening = open().workItems.display()

    for (const hash of ['#atelier-FEAT-999', '#atelier-overview']) {
      const { document, workItems, follow } = open(hash)
      assert.deepEqual(rowsOf(takeEffects(document).highlighted), [], hash)
      assert.deepEqual(workItems.display(), atOpening, hash)

      follow('FEAT-32')
      assertReached(document, 'FEAT-32', hash)
    }
  })
})

describe('page of the overview: following a link to a row of another tab', () => {
  // Fails unless the tab `name` is the only one selected, and its section the only one shown.
  function assertTabOpened(document, name) {
    const tabs = tabsReader(document)
    assert.deepEqual([tabs.selectedTabs(), tabs.shownSections()], [[name], [name]])
  }

  it('l’onglet de la ligne s’ouvre d’abord : la ligne, même masquée par un filtre, est amenée à l’écran et surlignée [FEAT-151 AC-3]', () => {
    const EXAMPLES = [
      { id: 'FEAT-22', tab: 'Chantiers', hide: ({ workItems }) => workItems.search('lenteur') },
      { id: 'FEAT-31/F1', tab: 'Suites ouvertes', hide: ({ followUps }) => followUps.search('zone') },
    ]

    for (const { id, tab, hide } of EXAMPLES) {
      const page = open()

      hide(page)
      tabsReader(page.document).open('Incohérences')
      page.follow(id)
      assertReached(page.document, id)
      assertTabOpened(page.document, tab)
    }
  })

  it('la page ouverte à l’adresse d’une ligne ouvre son onglet et montre la ligne, même close [FEAT-151 AC-3]', () => {
    for (const [id, tab] of [['FEAT-32', 'Chantiers'], ['FEAT-31/F1', 'Suites ouvertes']]) {
      const { document } = open(`#atelier-${id}`)

      assertReached(document, id)
      assertTabOpened(document, tab)
    }
  })

  it('un second clic sur un lien de l’onglet de la ligne, l’adresse étant la même, l’amène et la surligne de nouveau [FEAT-151 AC-3]', () => {
    const { document, workItems, follow } = open()
    const citingCell = workItems.cell('FEAT-20', 'EPIC')

    follow('EPIC-2', citingCell)
    workItems.search('lenteur')
    follow('EPIC-2', citingCell)
    assertReached(document, 'EPIC-2')
    assert.deepEqual(workItems.shownIds(), SHOWN_AT_OPENING)
  })
})
