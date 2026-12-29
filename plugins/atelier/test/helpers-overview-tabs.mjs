import assert from 'node:assert/strict'
import { isShown } from './helpers-overview-dom.mjs'
import { isReachedByTab } from './helpers-overview-nodes.mjs'
import { followLink } from './helpers-overview-window.mjs'

// The tabs of the overview page as their reader uses them, each one found by its name: what is shown, and what
// a screen reader announces.

export function tabsReader(document) {
  const bar = document.querySelector('[data-tabs]')
  assert.ok(bar, 'aucun bandeau d’onglets « data-tabs » dans la page')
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
    // Of the five sections, those that are shown, by the name of their tab.
    shownSections: () => names.filter((name) => isShown(sectionOf(name))),
    selectedTabs: () => names.filter((name) => tab(name).getAttribute('aria-selected') === 'true'),
    tabsReachedByKey: () => names.filter((name) => isReachedByTab(tab(name))),
    focusedTab: () => names.find((name) => tab(name) === document.activeElement) ?? null,
  }
}
