import assert from 'node:assert/strict'
import { documentOf, isShown, shownText } from './helpers-overview-dom.mjs'
import { isReachedByTab } from './helpers-overview-nodes.mjs'
import { unfolded } from './helpers-overview-page.mjs'
import { followLink } from './helpers-overview-window.mjs'

// The tabs of the overview page as their reader uses them, each one found by its name: what is shown, and what
// a screen reader announces.

// `container`: what holds the bar of the tabs, the page or one of its sections.
export function tabsReader(document, container = document) {
  const bar = container.querySelector('[data-tabs]')
  assert.ok(bar, 'aucun bandeau d’onglets « data-tabs »')
  const tabs = new Map([...bar.querySelectorAll('a')].map((tab) => [tab.textContent.trim(), tab]))
  const names = [...tabs.keys()]

  function tab(name) {
    assert.ok(tabs.has(name), `onglet « ${name} » absent : ${names.join(' | ')}`)
    return tabs.get(name)
  }

  function sectionOf(name) {
    const section = document.getElementById(tab(name).hash.slice(1))
    assert.equal(section?.localName, 'section', `section de l’onglet « ${name} »`)
    return section
  }

  return {
    names,
    tab,
    sectionOf,
    open: (name) => followLink(tab(name)),
    // Of the sections of the tabs, those that are shown, by the name of their tab.
    shownSections: () => names.filter((name) => isShown(sectionOf(name))),
    selectedTabs: () => names.filter((name) => tab(name).getAttribute('aria-selected') === 'true'),
    tabsReachedByKey: () => names.filter((name) => isReachedByTab(tab(name))),
    focusedTab: () => names.find((name) => tab(name) === document.activeElement) ?? null,
  }
}

export const HALTED_TAB = 'Chantiers à l’arrêt'
export const UNATTACHED_TAB = 'Sans chantier'

// The two sub-tabs of « Incohérences », each one leading to a section inside that one.
export const problemTabsReader = (document) => tabsReader(document, tabsReader(document).sectionOf('Incohérences'))

// The sentence of the sub-tab « Sans chantier », for the window that the models have by default.
export const UNATTACHED = 'Commits des 90 derniers jours qui ne sont rattachés à aucun chantier.'

// What the sub-tab « Sans chantier » shows, without unfolding.
export const unattachedText = (html) => shownText(problemTabsReader(documentOf(unfolded(html))).sectionOf(UNATTACHED_TAB))

// Whether that sub-tab says, beside its sentence on the window, that there is nothing.
export const saysNothingUnattached = (html) => /\baucun/i.test(unattachedText(html).replace(UNATTACHED, ''))
