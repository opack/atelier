import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isShown, shownText } from './helpers-overview-dom.mjs'
import { activityOf, commitOf, historyModelOf } from './helpers-overview-history.mjs'
import { modelOf, NOT_FETCHED_WARNING, workItemOf } from './helpers-overview-page.mjs'
import { focusOn, pressKey } from './helpers-overview-popup.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'
import { HALTED_TAB, problemTabsReader, tabsReader, UNATTACHED_TAB } from './helpers-overview-tabs.mjs'
import { goBack, takeEffects } from './helpers-overview-window.mjs'

// The tabs of the page of the overview: one section shown at a time, chosen with the mouse, the keyboard or the
// address of the page, and the two sub-tabs of « Incohérences ». A link that opens the tab of a row:
// overview-page-follow-link.test.mjs. The bar that stays visible at the top of the window is checked in a browser.

const NAMES = ['Chantiers', 'Suites ouvertes', 'Incohérences', 'Relations', 'À propos']
const MODEL = modelOf({ workItems: [workItemOf('FEAT-20')] })

function open(options) {
  const document = openPage(MODEL, options)
  return { document, tabs: tabsReader(document) }
}

// Fails unless the section `name` is the only one shown, and its tab the only one selected.
function assertOpened(tabs, name, message = name) {
  assert.deepEqual(tabs.shownSections(), [name], `sections montrées (${message})`)
  assert.deepEqual(tabs.selectedTabs(), [name], `onglets sélectionnés (${message})`)
}

describe('page of the overview: choosing a tab', () => {
  it('cinq onglets, « Chantiers » ouvert quand l’adresse n’en désigne aucun [FEAT-151 AC-1]', () => {
    for (const hash of ['', '#atelier-FEAT-999']) {
      const { tabs } = open({ hash })

      assert.deepEqual(tabs.names, NAMES)
      assertOpened(tabs, 'Chantiers', `adresse « ${hash} »`)
    }
  })

  it('à la souris, chaque onglet ne montre que sa section, dont il amène le haut à l’écran [FEAT-151 AC-1]', () => {
    const { document, tabs } = open()

    for (const name of ['À propos', 'Relations', 'Incohérences', 'Suites ouvertes', 'Chantiers']) {
      takeEffects(document)
      tabs.open(name)
      assertOpened(tabs, name)
      assert.ok(takeEffects(document).scrolled.at(-1) === tabs.sectionOf(name), `section « ${name} » pas amenée à l’écran`)
    }
  })

  it('au clavier, les flèches passent d’un onglet à l’autre en boucle, Début et Fin vont au premier et au dernier ; l’onglet ouvert a le focus et la page ne défile pas [FEAT-151 AC-1]', () => {
    const { document, tabs } = open()
    const STEPS = [
      ['ArrowRight', 'Suites ouvertes'],
      ['ArrowRight', 'Incohérences'],
      ['ArrowLeft', 'Suites ouvertes'],
      ['End', 'À propos'],
      ['ArrowRight', 'Chantiers'],
      ['ArrowLeft', 'À propos'],
      ['Home', 'Chantiers'],
    ]

    focusOn(tabs.tab('Chantiers'))
    for (const [key, name] of STEPS) {
      const pageScrolls = pressKey(document, key)
      assertOpened(tabs, name, `${key} vers ${name}`)
      assert.equal(tabs.focusedTab(), name, `focus après ${key}`)
      assert.equal(pageScrolls, false, `défilement par ${key}`)
    }
  })

  it('Espace ouvre l’onglet qui a le focus, sans faire défiler la page [FEAT-151 AC-1]', () => {
    const { document, tabs } = open()

    // A screen reader gives the focus to a tab that the Tab key does not reach.
    tabs.tab('Incohérences').focus()
    const pageScrolls = pressKey(document, ' ')
    assertOpened(tabs, 'Incohérences')
    assert.equal(tabs.focusedTab(), 'Incohérences')
    assert.equal(pageScrolls, false)
  })

  it('l’onglet ouvert a le focus après un clic, un retour en arrière, ou une flèche qui mène à l’onglet déjà ouvert [FEAT-151 AC-1]', () => {
    const { document, tabs } = open()

    tabs.open('Incohérences')
    assert.equal(tabs.focusedTab(), 'Incohérences', 'focus après un clic')

    tabs.open('Relations')
    goBack(document)
    assert.equal(tabs.focusedTab(), 'Incohérences', 'focus après un retour en arrière')

    // A screen reader gives the focus to a tab that is not the open one.
    tabs.tab('Relations').focus()
    pressKey(document, 'ArrowLeft')
    assertOpened(tabs, 'Incohérences', 'flèche vers l’onglet déjà ouvert')
    assert.equal(tabs.focusedTab(), 'Incohérences', 'focus après une flèche vers l’onglet déjà ouvert')
  })

  it('chaque onglet est annoncé comme tel et relié à sa section ; la touche Tab n’atteint que celui qui est ouvert [FEAT-151 AC-1]', () => {
    const { tabs } = open()

    for (const name of NAMES) {
      const tab = tabs.tab(name)
      const section = tabs.sectionOf(name)
      assert.equal(tab.getAttribute('role'), 'tab', name)
      assert.ok(tab.closest('[role="tablist"]'), `onglet « ${name} » hors d’une liste d’onglets`)
      assert.equal(tab.getAttribute('aria-controls'), section.getAttribute('id'), name)
      assert.equal(section.getAttribute('role'), 'tabpanel', name)

      tabs.open(name)
      assert.deepEqual(tabs.tabsReachedByKey(), [name])
    }
  })
})

describe('page of the overview: the tab kept by the address', () => {
  it('recharger la page rouvre l’onglet choisi [FEAT-151 AC-4]', () => {
    for (const name of NAMES) {
      const { document, tabs } = open()
      tabs.open(name)

      const reloaded = open({ hash: document.defaultView.location.hash })
      assertOpened(reloaded.tabs, name)
    }
  })

  it('recharger la page rouvre l’onglet choisi au clavier [FEAT-151 AC-4]', () => {
    const STEPS = [
      ['Chantiers', 'ArrowRight', 'Suites ouvertes'],
      ['Chantiers', 'End', 'À propos'],
      ['Incohérences', ' ', 'Incohérences'],
    ]

    for (const [focusedName, key, openedName] of STEPS) {
      const { document, tabs } = open()
      tabs.tab(focusedName).focus()
      pressKey(document, key)

      const reloaded = open({ hash: document.defaultView.location.hash })
      assertOpened(reloaded.tabs, openedName, `touche « ${key} »`)
    }
  })

  it('le retour en arrière rouvre l’onglet précédent [FEAT-151 AC-4]', () => {
    const { document, tabs } = open()

    tabs.open('Incohérences')
    tabs.open('Relations')
    goBack(document)
    assertOpened(tabs, 'Incohérences', 'premier retour')
    goBack(document)
    assertOpened(tabs, 'Chantiers', 'retour à l’ouverture')
  })
})

describe('page of the overview: the sub-tabs of « Incohérences »', () => {
  const PROBLEMS = 'Incohérences'
  const SUB_TABS = [HALTED_TAB, UNATTACHED_TAB]

  function openProblems(options) {
    const { document, tabs } = open(options)
    return { document, tabs, subTabs: problemTabsReader(document) }
  }

  it('à l’ouverture de l’onglet, « Chantiers à l’arrêt » est choisi ; à la souris, chacun ne montre que sa partie, dans le même onglet [FEAT-151 AC-49]', () => {
    const { tabs, subTabs } = openProblems()
    assert.deepEqual(subTabs.names, SUB_TABS)

    tabs.open(PROBLEMS)
    assertOpened(subTabs, HALTED_TAB, 'à l’ouverture')
    for (const name of [UNATTACHED_TAB, HALTED_TAB]) {
      subTabs.open(name)
      assertOpened(subTabs, name)
      assertOpened(tabs, PROBLEMS, name)
    }
  })

  it('au clavier, les flèches, Début et Fin passent de l’un à l’autre, qui reçoit le focus ; Tab n’atteint que celui qui est ouvert [FEAT-151 AC-49]', () => {
    const { document, tabs, subTabs } = openProblems()
    const STEPS = [
      ['ArrowRight', UNATTACHED_TAB],
      ['ArrowRight', HALTED_TAB],
      ['ArrowLeft', UNATTACHED_TAB],
      ['Home', HALTED_TAB],
      ['End', UNATTACHED_TAB],
    ]

    tabs.open(PROBLEMS)
    focusOn(subTabs.tab(HALTED_TAB))
    for (const [key, name] of STEPS) {
      pressKey(document, key)
      assertOpened(subTabs, name, `${key} vers ${name}`)
      assertOpened(tabs, PROBLEMS, `${key} vers ${name}`)
      assert.equal(subTabs.focusedTab(), name, `focus après ${key}`)
      assert.deepEqual(subTabs.tabsReachedByKey(), [name], `Tab après ${key}`)
    }
  })

  it('chacun est annoncé comme un onglet relié à sa partie [FEAT-151 AC-49]', () => {
    const { subTabs } = openProblems()

    for (const name of SUB_TABS) {
      const subTab = subTabs.tab(name)
      const panel = subTabs.sectionOf(name)
      assert.equal(subTab.getAttribute('role'), 'tab', name)
      assert.ok(subTab.closest('[role="tablist"]'), `« ${name} » hors d’une liste d’onglets`)
      assert.equal(subTab.getAttribute('aria-controls'), panel.getAttribute('id'), name)
      assert.equal(panel.getAttribute('role'), 'tabpanel', name)
    }
  })

  it('recharger la page rouvre l’onglet et son sous-onglet, et le retour en arrière, le précédent [FEAT-151 AC-49]', () => {
    for (const name of SUB_TABS) {
      const { document, subTabs } = openProblems()
      subTabs.open(name)

      const reloaded = openProblems({ hash: document.defaultView.location.hash })
      assertOpened(reloaded.tabs, PROBLEMS, name)
      assertOpened(reloaded.subTabs, name)
    }

    const { document, tabs, subTabs } = openProblems()
    subTabs.open(UNATTACHED_TAB)
    tabs.open('Relations')
    goBack(document)
    assertOpened(tabs, PROBLEMS, 'retour')
    assertOpened(subTabs, UNATTACHED_TAB, 'retour')
  })

  it('sans le script, les deux parties se lisent à la suite, sans rien d’annoncé comme un onglet [FEAT-151 AC-49]', () => {
    const { subTabs } = openProblems({ withScript: false })

    assert.deepEqual(subTabs.shownSections(), SUB_TABS)
    assert.ok(SUB_TABS.every((name) => !subTabs.tab(name).hasAttribute('role')))
  })
})

describe('page of the overview: what the page says of itself', () => {
  const generatedModel = (fields) => ({ ...MODEL, generatedAt: '2026-12-09T08:15:00.000Z', ...fields })

  it('la date de génération de la page, son mode et sa branche de référence se lisent dans le tableau d’« À propos », qui ne montre rien d’autre, chacun nommé par un en-tête de ligne [FEAT-151 AC-24]', () => {
    const HEADINGS = [/génér/i, /^mode/i, /branche de référence/i]
    const DATE = /^2026-12-09 08:15 UTC$/
    const EXAMPLES = [
      { fields: {}, values: [DATE, /^projet$/i, /^origin\/main$/] },
      { fields: { mode: 'companion', referenceBranch: null }, values: [DATE, /^compagnon$/i, /^aucune/i] },
    ]

    for (const { fields, values } of EXAMPLES) {
      const tabs = tabsReader(openPage(generatedModel(fields)))
      const about = tabs.sectionOf('À propos')
      const rows = [...about.querySelectorAll('table tr')]
      assert.equal(rows.length, values.length, about.textContent)

      for (const [index, row] of rows.entries()) {
        const [heading, value, ...others] = [...row.querySelectorAll('th, td')]
        assert.deepEqual([heading.localName, heading.getAttribute('scope'), value.localName, others.length], ['th', 'row', 'td', 0])
        assert.match(heading.textContent, HEADINGS[index])
        assert.match(value.textContent, values[index])
      }

      tabs.open('À propos')
      assert.equal(shownText(about), rows.map(shownText).join(' '))
    }
  })

  it('aucun autre onglet ne montre la date de génération, le mode ni la branche de référence [FEAT-151 AC-24]', () => {
    const facts = ['2026-12-09 08:15', 'compagnon', 'origin/main']
    const document = openPage(generatedModel({ mode: 'companion' }))
    const tabs = tabsReader(document)

    for (const name of NAMES) {
      tabs.open(name)
      const pageText = shownText(document.querySelector('main'))
      assert.deepEqual(facts.filter((fact) => pageText.toLowerCase().includes(fact)), name === 'À propos' ? facts : [], name)
    }
  })

  it('aucun onglet ne montre de titre de section, même non disponible : l’onglet choisi le dit déjà [FEAT-151 AC-1, AC-24]', () => {
    const unavailable = [{ section: 'relations', reason: 'refs-unreadable' }]

    for (const fields of [{}, { unavailable }]) {
      const document = openPage(generatedModel(fields))
      const tabs = tabsReader(document)

      for (const name of NAMES) {
        tabs.open(name)
        const shownTitles = [...document.querySelectorAll('section h2')].filter(isShown).map((title) => title.textContent)
        assert.deepEqual(shownTitles, [], `onglet « ${name} »`)
      }
    }
  })

  it('remote pas récupéré : l’avertissement se lit une fois dans chaque onglet, avec ou sans le script ; récupéré, dans aucun [FEAT-151 AC-24]', () => {
    for (const withScript of [true, false]) {
      for (const [outcome, count] of [['failed', 1], ['done', 0]]) {
        const document = openPage(generatedModel({ fetch: { outcome } }), { withScript })
        const tabs = tabsReader(document)

        for (const name of NAMES) {
          tabs.open(name)
          const warnings = shownText(document.querySelector('main')).split(NOT_FETCHED_WARNING).length - 1
          assert.equal(warnings, count, `onglet « ${name} », récupération « ${outcome} », script : ${withScript}`)
        }
      }
    }
  })
})

describe('page of the overview: tabs of unavailable sections', () => {
  it('une section non disponible garde son onglet, qui montre la raison [FEAT-151 AC-5]', () => {
    const SECTIONS = { workItems: 'Chantiers', followUps: 'Suites ouvertes', problems: 'Incohérences', relations: 'Relations' }

    for (const [section, name] of Object.entries(SECTIONS)) {
      const tabs = tabsReader(openPage({ ...MODEL, unavailable: [{ section, reason: 'refs-unreadable' }] }))
      assert.deepEqual(tabs.names, NAMES)

      tabs.open(name)
      assertOpened(tabs, name)
      assert.match(shownText(tabs.sectionOf(name)), /non disponible.*refs-unreadable/)
    }
  })

  it('une partie non disponible que la page ne connaît pas reste dite, quel que soit l’onglet ouvert [FEAT-151 AC-5]', () => {
    const document = openPage({ ...MODEL, unavailable: [{ section: 'deliveries', reason: 'refs-unreadable' }] })
    const tabs = tabsReader(document)

    for (const name of NAMES) {
      tabs.open(name)
      assert.match(shownText(document.querySelector('main')), /deliveries.*refs-unreadable/, name)
    }
  })
})

describe('page of the overview: sections without the script', () => {
  it('les cinq sections sont montrées à la suite et chaque lien du bandeau, qui n’est pas annoncé comme un onglet, mène à la sienne [FEAT-151 AC-22]', () => {
    const { document, tabs } = open({ withScript: false })
    assert.deepEqual(tabs.names, NAMES)
    assert.deepEqual(tabs.shownSections(), NAMES)
    assert.equal(document.querySelectorAll('[role="tablist"], [role="tab"], [role="tabpanel"]').length, 0)

    for (const name of NAMES) {
      takeEffects(document)
      tabs.open(name)
      const { scrolled } = takeEffects(document)
      assert.ok(scrolled.length === 1 && scrolled[0] === tabs.sectionOf(name), `lien « ${name} »`)
      assert.ok(shownText(tabs.sectionOf(name)).startsWith(name), `titre de la section « ${name} »`)
    }
  })

  it('la colonne « Historique » n’est montrée que par le script, et le panneau est masqué à l’ouverture avec ou sans lui [FEAT-151 AC-22]', () => {
    const ids = ['FEAT-20', 'FEAT-21']
    const activity = activityOf('FEAT-20', { commits: [commitOf('2026-12-02T10:00:00.000Z')] })
    const model = historyModelOf({ workItems: [activity] }, { workItems: ids.map((id) => workItemOf(id)) })

    for (const withScript of [false, true]) {
      const document = openPage(model, { withScript })
      const table = tableReader(document, 'Identifiant')
      const column = [table.headers.get('Historique'), ...ids.map((id) => table.cell(id, 'Historique'))]

      assert.deepEqual(column.map(isShown), column.map(() => withScript), `script : ${withScript}`)
      assert.equal(isShown(document.getElementById('atelier-history')), false, `panneau, script : ${withScript}`)
    }
  })
})
