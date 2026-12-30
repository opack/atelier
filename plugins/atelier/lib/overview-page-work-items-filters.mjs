// Controls of the table of the work items of the page of the overview (FEAT-143): the counters of the favorites,
// by state and by type, the filter bar and the fields of the headers. Pure: `e` escapes, given by the page. The
// `data-` attributes are read by `startTable` (overview-table-script.mjs), which activates the controls.

import { WORK_ITEM_TYPES } from './common.mjs'
import { columnFilterHtml, countersHtml, epicField, filterBarHtml, titledChoices } from './overview-page-table.mjs'
import { TEXTS } from './overview-page-texts.mjs'

// The counter of the favorites, then one by state, in the order of the states, and one by type present. No
// favorite is known before the script reads them. A state counts all its work items, which choosing it shows; a
// type, only `shownAtOpening`, the closed ones being hidden.
function workItemsCounters(workItems, shownAtOpening, e) {
  const types = WORK_ITEM_TYPES.filter((type) => workItems.some((item) => item.type === type))
  const favoritesTitle = TEXTS.workItems.columns.favorite
  const favorites = { key: 'favorite', label: favoritesTitle, choices: [['yes', favoritesTitle]], values: [], starred: true }
  const states = {
    key: 'state',
    label: TEXTS.workItems.columns.state,
    choices: Object.entries(TEXTS.states),
    values: workItems.map((item) => item.state),
    colors: 'state',
  }
  const byType = {
    key: 'type',
    label: TEXTS.workItems.typeFilter,
    choices: types.map((type) => [type, type]),
    values: shownAtOpening.map((item) => item.type),
  }

  return `<div class="counter-row">${countersHtml(favorites, e)}${countersHtml(states, e)}</div>${countersHtml(byType, e)}`
}

export function workItemsControls(workItems, shownAtOpening, e) {
  return workItemsCounters(workItems, shownAtOpening, e) + filterBarHtml({}, e)
}

// The fields of the headers, by column key, written with their filter button. `titles`: those of the work
// items by identifier.
export function workItemsHeaderFields(workItems, titles, e) {
  const itemField = { key: 'work-item', kind: 'workItem', label: TEXTS.workItems.itemField, choices: titledChoices(titles) }
  const epics = workItems.flatMap((item) => item.parent)

  return {
    id: columnFilterHtml(itemField, e),
    epic: columnFilterHtml(epicField('work-item-epic', epics, titles, TEXTS.workItems.columns.epic), e),
  }
}
