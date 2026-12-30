// Controls above the table of the work items of the page of the overview (FEAT-143): the counters by state
// and by type, and the filter bar. Pure: `e` escapes, given by the page. The `data-` attributes are read by
// `startTable` (overview-table-script.mjs), which activates the controls.

import { WORK_ITEM_TYPES } from './common.mjs'
import { countersHtml, filterBarHtml, identifierChoices, titledChoices } from './overview-page-table.mjs'
import { TEXTS } from './overview-page-texts.mjs'

// One counter by state, in the order of the states, and one by type present. A state counts all its work
// items, which choosing it shows; a type, only `shownAtOpening`, the closed ones being hidden.
function workItemsCounters(workItems, shownAtOpening, e) {
  const types = WORK_ITEM_TYPES.filter((type) => workItems.some((item) => item.type === type))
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

  return countersHtml(states, e) + countersHtml(byType, e)
}

function workItemsFilterBar(workItems, e) {
  const titles = new Map(workItems.map((item) => [item.id, item.title]))
  const epics = identifierChoices(workItems.flatMap((item) => item.parent))

  return filterBarHtml({
    workItemField: { key: 'work-item', label: TEXTS.workItems.itemField, choices: titledChoices(titles) },
    lists: [{ key: 'epic', label: TEXTS.workItems.columns.epic, choices: epics }],
  }, e)
}

export function workItemsControls(workItems, shownAtOpening, e) {
  return workItemsCounters(workItems, shownAtOpening, e) + workItemsFilterBar(workItems, e)
}
