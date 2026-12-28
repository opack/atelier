// Controls above the table of the work items of the page of the overview (FEAT-143): the counters by
// state and the filter bar. Pure: `e` escapes, given by the page. The `data-` attributes are read by
// `startTable` (overview-table-script.mjs), which activates the controls: without it, the counters are
// disabled and the filter bar is hidden.

import { WORK_ITEM_TYPES } from './common.mjs'
import { filterBarHtml, identifierChoices } from './overview-page-table.mjs'
import { TEXTS } from './overview-page-texts.mjs'

export const FILTERS_STYLE = [
  '[data-counters]{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem;margin:.5rem 0}',
  '.counter{font:inherit;border:1px solid #888;border-radius:1rem;padding:.1rem .6rem;background:var(--pill);color:var(--pill-text,inherit);cursor:pointer}',
  '.counter:disabled{cursor:default}',
  // A count of zero looks inactive; without the script, the other disabled counters keep their color.
  '.counter[data-count="0"]{background:transparent;color:#595959;border-style:dashed}',
  // The counters and the buttons of the filter bar, not the sort keys of the headers.
  '[data-counters] button[aria-pressed=true],[data-filters] button[aria-pressed=true]{box-shadow:0 0 0 3px #222;font-weight:bold}',
].join('')

// The button of a state, inactive until the script runs.
function counterHtml({ state, label, count }, e) {
  const attributes = `class="counter state-${e(state)}" data-counter="state" value="${e(state)}" data-count="${count}"`

  return `<button type="button" ${attributes} aria-pressed="false" disabled>${e(label)} <span>${count}</span></button>`
}

// One button per state, in the order of the states, with the number of work items in it, whatever the filters.
export function countersHtml(workItems, e) {
  const counters = Object.entries(TEXTS.states).map(([state, label]) => {
    const count = workItems.filter((item) => item.state === state).length
    return counterHtml({ state, label, count }, e)
  })

  return `<div data-counters>${counters.join('')}</div>`
}

export function workItemsFilterBar(workItems, e) {
  const epics = identifierChoices(workItems.flatMap((item) => item.parent))
  const types = WORK_ITEM_TYPES.filter((type) => workItems.some((item) => item.type === type))

  const lists = [
    { key: 'state', label: TEXTS.workItems.columns.state, choices: Object.entries(TEXTS.states) },
    { key: 'epic', label: TEXTS.workItems.columns.epic, choices: epics },
    { key: 'type', label: TEXTS.workItems.typeFilter, choices: types.map((type) => [type, type]) },
  ]
  const showClosed = `<button type="button" data-show-closed aria-pressed="false">${e(TEXTS.workItems.showClosed)}</button>`

  return filterBarHtml({ lists, buttons: [showClosed] }, e)
}
