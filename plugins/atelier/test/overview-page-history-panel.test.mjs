import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { clickWithMouse, shownText } from './helpers-overview-dom.mjs'
import {
  accessibleName,
  activityOf,
  assertInOrder,
  bypassOf,
  commitOf,
  historyModelOf,
  historyReader,
  signatureOf,
  verdictOf,
} from './helpers-overview-history.mjs'
import { workItemOf } from './helpers-overview-page.mjs'
import { focusOn, hover, popupContent, popupOf, pressKey, removeFocus } from './helpers-overview-popup.mjs'
import { openPage, openWorkItems, tableReader } from './helpers-overview-table.mjs'
import { tabsReader } from './helpers-overview-tabs.mjs'
import { followLink, goBack } from './helpers-overview-window.mjs'

// The column « Historique » of the table of the work items and the panel that its buttons open. What the block
// of a work item says: overview-page-history.test.mjs. How the panel looks is checked in a browser.

// Runs `act` on a machine whose time zone is `zone`.
function inTimeZone(zone, act) {
  const previous = process.env.TZ
  process.env.TZ = zone

  try {
    return act()
  } finally {
    if (previous === undefined) {
      delete process.env.TZ
    } else {
      process.env.TZ = previous
    }
  }
}

describe('page of the overview: column of the history', () => {
  // Each one has its most recent commit in another list; FEAT-23 has no action.
  const COLUMN_MODEL = historyModelOf({
    workItems: [
      activityOf('FEAT-20', {
        decisions: [signatureOf('2026-11-28', commitOf('2026-12-05T23:30:00.000Z'))],
        commits: [commitOf('2026-12-01T10:00:00.000Z')],
      }),
      activityOf('FEAT-21', {
        decisions: [signatureOf('2026-11-20', commitOf('2026-11-20T10:00:00.000Z'))],
        bypasses: [bypassOf(commitOf('2026-12-07T00:30:00.000Z'), 'essai')],
      }),
      activityOf('FEAT-22', {
        bypasses: [bypassOf(commitOf('2026-11-15T10:00:00.000Z'), 'essai')],
        commits: [commitOf('2026-12-02T10:00:00.000Z'), commitOf('2026-11-30T10:00:00.000Z')],
      }),
    ],
  }, { workItems: ['FEAT-20', 'FEAT-21', 'FEAT-22', 'FEAT-23'].map((id) => workItemOf(id)) })

  it('un bouton porte le jour UTC du commit le plus récent, toutes actions confondues ; sans action, la cellule est vide [FEAT-151 AC-6]', () => {
    for (const zone of ['Pacific/Kiritimati', 'America/Los_Angeles']) {
      const document = inTimeZone(zone, () => openPage(COLUMN_MODEL))
      const table = tableReader(document, 'Identifiant')
      const shownDays = table.shownIds().map((id) => table.cellsOf(id).Historique)

      assert.deepEqual(shownDays, ['2026-12-05', '2026-12-07', '2026-12-02', ''], zone)
      assert.equal(table.cell('FEAT-23', 'Historique').querySelectorAll('button').length, 0)
    }
  })

  it('le nom accessible du bouton dit le chantier et le jour [FEAT-151 AC-6]', () => {
    const name = accessibleName(historyReader(openPage(COLUMN_MODEL)).buttonOf('FEAT-20'))

    assert.match(name, /\bFEAT-20\b/)
    assert.match(name, /\b2026-12-05\b/)
  })

  it('l’historique n’a ni section ni onglet à lui [FEAT-151 AC-6]', () => {
    const document = openPage(COLUMN_MODEL)
    const sectionTitles = [...document.querySelectorAll('section h2')].map((title) => title.textContent)

    assert.deepEqual(sectionTitles, ['Chantiers', 'Suites ouvertes (0)', 'Incohérences', 'Relations', 'À propos'])
    assert.deepEqual(tabsReader(document).names, ['Chantiers', 'Suites ouvertes', 'Incohérences', 'Relations', 'À propos'])
  })

  it('la colonne se trie par la date de la dernière action, les chantiers sans action à la fin dans les deux sens [FEAT-151 AC-6]', () => {
    const table = openWorkItems(COLUMN_MODEL)
    const orders = [1, 2, 3].map(() => {
      table.sortBy('Historique')
      return table.shownIds()
    })

    assert.deepEqual(orders, [
      ['FEAT-22', 'FEAT-20', 'FEAT-21', 'FEAT-23'],
      ['FEAT-21', 'FEAT-20', 'FEAT-22', 'FEAT-23'],
      ['FEAT-20', 'FEAT-21', 'FEAT-22', 'FEAT-23'],
    ])
  })
})

const PANEL_MODEL = historyModelOf({
  workItems: [
    activityOf('FEAT-20', {
      decisions: [signatureOf('2026-12-03', commitOf('2026-12-03T10:00:00.000Z'))],
      bypasses: [bypassOf(commitOf('2026-12-05T10:00:00.000Z'), 'serveur arrêté'), bypassOf(commitOf('2026-12-01T10:00:00.000Z'), 'essai client')],
      commits: [commitOf('2026-12-06T10:00:00.000Z', { subject: 'feat: reprise de FIX-21' })],
    }),
    activityOf('FIX-21', { decisions: [verdictOf('2026-12-04', commitOf('2026-12-04T10:00:00.000Z'))] }),
  ],
}, {
  workItems: [
    workItemOf('FEAT-20', { title: 'Lenteur des tests' }),
    workItemOf('FIX-21', { title: 'Affichage' }),
    workItemOf('FEAT-22', { title: 'Suite de FEAT-20' }),
  ],
})

function open(model = PANEL_MODEL) {
  const document = openPage(model)
  const hasFocus = (element) => element === document.activeElement

  return { document, history: historyReader(document), tabs: tabsReader(document), hasFocus }
}

const isCentered = (header) => (header.getAttribute('class') ?? '').split(' ').includes('centered')
const linkIn = (element, text) => [...element.querySelectorAll('a')].find((link) => link.textContent === text)
const expandedState = (button) => button.getAttribute('aria-expanded')

describe('page of the overview: opening the panel of the history', () => {
  it('le bouton montre les décisions et débrayages du chantier, du plus récent au plus ancien, puis ses autres commits, visibles sans rien déplier [FEAT-151 AC-7]', () => {
    const { history } = open()
    assert.equal(history.isOpen(), false, 'panneau ouvert avec la page')

    history.pressButtonOf('FEAT-20')
    assert.equal(history.isOpen(), true)
    assert.deepEqual(history.shownIds(), ['FEAT-20'])
    assertInOrder(shownText(history.panel), ['FEAT-20', 'Lenteur des tests', 'serveur arrêté', 'Opack', 'essai client', 'reprise de FIX-21'])

    const foldedElements = [...history.panel.querySelectorAll('details')].filter((element) => !element.hasAttribute('open'))
    assert.deepEqual(foldedElements.map(shownText), [])
  })

  it('le panneau, non modal, prend le focus et porte le nom du chantier ; le bouton annonce qu’il l’a ouvert [FEAT-151 AC-7]', () => {
    const { document, history } = open()
    const { panel } = history
    const button = history.buttonOf('FEAT-20')
    assert.equal(button.getAttribute('aria-controls'), panel.getAttribute('id'))
    assert.equal(expandedState(button), 'false')

    history.pressButtonOf('FEAT-20')
    assert.equal(expandedState(button), 'true')
    assert.ok(document.activeElement.closest('[id="atelier-history"]'), 'focus resté hors du panneau')
    assert.equal(panel.getAttribute('role'), 'dialog')
    assert.equal(panel.hasAttribute('aria-modal'), false)
    assertInOrder(accessibleName(panel), ['FEAT-20', 'Lenteur des tests'])
  })

  it('le bouton d’un autre chantier remplace le contenu, et c’est à lui que revient le focus [FEAT-151 AC-7]', () => {
    const { document, history, hasFocus } = open()

    history.pressButtonOf('FEAT-20')
    history.pressButtonOf('FIX-21')
    assert.deepEqual(history.shownIds(), ['FIX-21'])
    assertInOrder(accessibleName(history.panel), ['FIX-21', 'Affichage'])
    assert.deepEqual(['FEAT-20', 'FIX-21'].map((id) => expandedState(history.buttonOf(id))), ['false', 'true'])

    pressKey(document, 'Escape')
    assert.ok(hasFocus(history.buttonOf('FIX-21')))
  })

  it('titre, sujet, auteur, signataire et raison qui contiennent du HTML se lisent tels quels, sans rien interpréter [FEAT-151 AC-23]', () => {
    const trap = (label) => `${label} </script><img src=x onerror="alert(1)"> & <b>fin</b>`
    const commit = commitOf('2026-12-02T10:00:00.000Z', { author: trap('auteur'), subject: trap('sujet') })
    const activity = activityOf('FEAT-20', {
      decisions: [signatureOf('2026-12-02', commit, { signedBy: trap('signataire') })],
      bypasses: [bypassOf(commit, trap('raison'))],
      commits: [commit],
    })
    const { document, history } = open(historyModelOf({ workItems: [activity] }, { workItems: [workItemOf('FEAT-20', { title: trap('titre') })] }))

    history.pressButtonOf('FEAT-20')
    const text = shownText(history.panel)
    for (const label of ['titre', 'signataire', 'raison', 'sujet', 'auteur']) {
      assert.ok(text.includes(trap(label)), `« ${label} » absent ou altéré : ${text}`)
    }
    assert.equal(document.querySelectorAll('img, b, [onerror]').length, 0)
  })

  it('les en-têtes de colonne du tableau des autres commits sont centrés [FEAT-151 AC-21]', () => {
    const headers = [...open().history.panel.querySelectorAll('thead th')]

    assert.ok(headers.length > 0, 'aucun en-tête de colonne dans le panneau')
    assert.deepEqual(headers.filter((header) => !isCentered(header)).map((header) => header.textContent), [])
  })
})

describe('page of the overview: closing the panel of the history', () => {
  it('Échap, « Fermer » ou un second appui sur le bouton le ferment et rendent le focus au bouton [FEAT-151 AC-7]', () => {
    const EXAMPLES = {
      Échap: ({ document }) => pressKey(document, 'Escape'),
      'Échap, le focus hors du panneau': ({ document }) => {
        removeFocus(document)
        pressKey(document, 'Escape')
      },
      Fermer: ({ history }) => history.close(),
      'second appui': ({ history }) => history.pressButtonOf('FEAT-20'),
    }

    for (const [name, close] of Object.entries(EXAMPLES)) {
      const page = open()
      const button = page.history.buttonOf('FEAT-20')

      page.history.pressButtonOf('FEAT-20')
      close(page)
      assert.equal(page.history.isOpen(), false, name)
      assert.equal(expandedState(button), 'false', name)
      assert.ok(page.hasFocus(button), `focus après : ${name}`)
    }
  })

  it('fermé, il laisse Échap sans effet sur le focus [FEAT-151 AC-7]', () => {
    const { document, history, hasFocus } = open()
    const otherButton = history.buttonOf('FIX-21')

    history.pressButtonOf('FEAT-20')
    history.close()
    focusOn(otherButton)
    pressKey(document, 'Escape')
    assert.ok(hasFocus(otherButton))
  })

  it('suivre un lien, du panneau ou de la page, ou changer d’onglet le ferme sans rendre le focus au bouton [FEAT-151 AC-7]', () => {
    const { document, history, tabs, hasFocus } = open()
    const button = history.buttonOf('FEAT-20')
    const linkInPage = linkIn(tableReader(document, 'Identifiant').cell('FEAT-22', 'Titre'), 'FEAT-20')
    const linkInPanel = linkIn(history.panel, 'FIX-21')
    // In this order, the second link followed leads to the current address of the page.
    const EXAMPLES = [
      ['lien du panneau', () => followLink(linkInPanel)],
      ['même lien du panneau', () => followLink(linkInPanel)],
      ['lien de la page', () => followLink(linkInPage)],
      ['autre onglet', () => tabs.open('Relations')],
    ]

    for (const [name, act] of EXAMPLES) {
      history.pressButtonOf('FEAT-20')
      assert.equal(history.isOpen(), true, `avant : ${name}`)
      act()
      assert.equal(history.isOpen(), false, name)
      assert.equal(expandedState(button), 'false', name)
      assert.equal(hasFocus(button), false, `focus après : ${name}`)
    }
  })

  it('un clic hors du panneau le ferme sans rendre le focus au bouton ; un clic dedans le laisse ouvert [FEAT-151 AC-7]', () => {
    const { document, history, hasFocus } = open()
    const button = history.buttonOf('FEAT-20')
    const table = tableReader(document, 'Identifiant')
    const textInPanel = [...history.panel.querySelectorAll('li')].find((item) => item.textContent.includes('serveur arrêté'))
    const INSIDE = { texte: textInPanel, repli: history.panel.querySelector('summary') }
    const OUTSIDE = { texte: table.cell('FEAT-20', 'Titre'), 'bouton de tri': table.headers.get('Titre') }

    for (const [name, element] of Object.entries(OUTSIDE)) {
      history.pressButtonOf('FEAT-20')
      for (const [insideName, insideElement] of Object.entries(INSIDE)) {
        clickWithMouse(insideElement)
        assert.equal(history.isOpen(), true, `dans le panneau : ${insideName}`)
      }

      clickWithMouse(element)
      assert.equal(history.isOpen(), false, `hors du panneau : ${name}`)
      assert.equal(expandedState(button), 'false', name)
      assert.equal(hasFocus(button), false, `focus après : ${name}`)
    }
  })

  it('le retour à un autre onglet le ferme [FEAT-151 AC-7]', () => {
    const { document, history, tabs } = open()

    tabs.open('Relations')
    tabs.open('Chantiers')
    history.pressButtonOf('FEAT-20')
    goBack(document)
    assert.equal(history.isOpen(), false)
  })

  it('popup d’un identifiant ouverte, un premier Échap ne ferme qu’elle, le suivant ferme le panneau [FEAT-151 AC-7]', () => {
    const { document, history } = open()

    history.pressButtonOf('FEAT-20')
    const link = linkIn(history.panel, 'FIX-21')
    hover(link)
    assert.equal(popupContent(popupOf(link))?.Identifiant, 'FIX-21')

    pressKey(document, 'Escape')
    assert.equal(popupContent(popupOf(link)), null)
    assert.equal(history.isOpen(), true, 'panneau fermé avec la popup')

    pressKey(document, 'Escape')
    assert.equal(history.isOpen(), false)
  })
})
