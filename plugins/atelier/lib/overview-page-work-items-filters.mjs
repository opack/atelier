// Controls of the table of the work items of the page of the overview (FEAT-143): the counters of the favorites,
// by state and by type, the filter bar and the fields of the headers. Pure: `e` escapes, given by the page. The
// `data-` attributes are read by `startTable` (overview-table-script.mjs), which activates the controls.

import { WORK_ITEM_TYPES } from './common.mjs'
import { citedField, columnFilterHtml, countersHtml, filterBarHtml } from './overview-page-table.mjs'
import { TEXTS } from './overview-page-texts.mjs'

export const CLOSED_STATES = ['done', 'delivered', 'abandoned']
// The value of the filter of the states that « Ouverts » asks for.
const OPEN_FILTER_VALUE = 'open'

// Closed for the table: left out of « Ouverts ». A work item that awaits its delivery is not.
function isClosed(item) {
  return CLOSED_STATES.includes(item.state) && !(item.state === 'done' && item.awaitingDelivery)
}

// The values of the filter of the states that the row of a work item has.
export const stateValues = (item) => (isClosed(item) ? [item.state] : [item.state, OPEN_FILTER_VALUE])

// The counter of the favorites, then « Ouverts » and one by state, in the order of the states, and one by type
// present, then the filter bar. No favorite is known before the script reads them. A state counts all its work
// items, which choosing it shows; a type, only those of « Ouverts ».
export function workItemsControls(workItems, e) {
  const types = WORK_ITEM_TYPES.filter((type) => workItems.some((item) => item.type === type))
  const favoritesTitle = TEXTS.workItems.columns.favorite
  const favorites = { key: 'favorite', label: favoritesTitle, choices: [['yes', favoritesTitle]], values: [], starred: true }
  const openStates = Object.keys(TEXTS.states).filter((state) => !CLOSED_STATES.includes(state))
  const states = {
    key: 'state',
    label: TEXTS.workItems.columns.state,
    opening: { choice: [OPEN_FILTER_VALUE, TEXTS.workItems.openFilter], label: TEXTS.workItems.openGroup, gathers: openStates },
    choices: Object.entries(TEXTS.states),
    values: workItems.flatMap(stateValues),
    colors: 'state',
  }
  const byType = {
    key: 'type',
    label: TEXTS.workItems.typeFilter,
    choices: types.map((type) => [type, type]),
    values: workItems.filter((item) => !isClosed(item)).map((item) => item.type),
  }

  return `<div class="counter-row">${countersHtml(favorites, e)}${countersHtml(states, e)}</div>${countersHtml(byType, e)}${filterBarHtml(e)}`
}

// The work items that the causes of a work item cite; a cause may name a branch only.
export const citedByCauses = ({ causes }) => causes.flatMap(({ dependency }) => dependency ?? [])

// The fields of the headers, by column key, written with their filter button. `titles`: those of the work
// items by identifier.
export function workItemsHeaderFields(workItems, titles, e) {
  const itemField = { key: 'work-item', kind: 'workItem', label: TEXTS.workItems.itemField }
  const ids = workItems.map((item) => item.id)
  const epics = workItems.flatMap((item) => item.parent)
  const epicField = { key: 'work-item-epic', kind: 'epic', label: TEXTS.workItems.columns.epic }
  const causes = workItems.flatMap(citedByCauses)
  const causeField = { key: 'work-item-cause', kind: 'cause', label: TEXTS.workItems.columns.causes }

  return {
    id: columnFilterHtml(citedField(itemField, ids, titles), e),
    epic: columnFilterHtml(citedField(epicField, epics, titles), e),
    causes: columnFilterHtml(citedField(causeField, causes, titles), e),
  }
}
