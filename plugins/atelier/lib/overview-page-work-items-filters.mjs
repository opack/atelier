// Controls above the table of the work items of the page of the overview (FEAT-143): the counters by
// state, the filter bar and the number of rows shown. Pure: `e` escapes, given by the page. The `data-`
// attributes are read by `startTable` (overview-table-script.mjs), which activates the controls: without
// it, the counters are disabled and the filter bar is hidden.

import { WORK_ITEM_TYPES } from './common.mjs'
import { compareWorkItemIds } from './identifiers.mjs'
import { TEXTS } from './overview-page-texts.mjs'

export const FILTERS_STYLE = [
  '[data-counters],[data-filters]{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem;margin:.5rem 0}',
  '.counter{font:inherit;border:1px solid #888;border-radius:1rem;padding:.1rem .6rem;background:var(--pill);color:var(--pill-text,inherit);cursor:pointer}',
  '.counter:disabled{cursor:default}',
  // A count of zero looks inactive; without the script, the other disabled counters keep their color.
  '.counter[data-count="0"]{background:transparent;color:#595959;border-style:dashed}',
  'button[aria-pressed=true]{box-shadow:0 0 0 3px #222;font-weight:bold}',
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

// The list of the filter `key`: a first choice that filters nothing, then the `choices` [value, text].
function filterList(key, choices, e) {
  const options = [['', TEXTS.filters.all], ...choices].map(([value, text]) => `<option value="${e(value)}">${e(text)}</option>`)

  return `<label>${e(TEXTS.filters[key])} <select data-filter="${key}">${options.join('')}</select></label>`
}

export function filterBarHtml(workItems, e) {
  const epics = [...new Set(workItems.flatMap((item) => item.parent))].sort(compareWorkItemIds)
  const types = WORK_ITEM_TYPES.filter((type) => workItems.some((item) => item.type === type))

  const controls = [
    filterList('state', Object.entries(TEXTS.states), e),
    filterList('epic', epics.map((epic) => [epic, epic]), e),
    filterList('type', types.map((type) => [type, type]), e),
    `<label>${e(TEXTS.filters.search)} <input type="search" data-search></label>`,
    `<button type="button" data-show-closed aria-pressed="false">${e(TEXTS.filters.showClosed)}</button>`,
    `<button type="button" data-reset>${e(TEXTS.filters.reset)}</button>`,
  ]
  return `<div data-filters hidden>${controls.join('')}</div>`
}

// The number of rows shown out of `total`, announced when the script changes it; all are shown without it.
export function resultHtml(total, e) {
  return `<p aria-live="polite" aria-atomic="true">${e(TEXTS.filters.shown)} <span data-shown>${total}</span> ${e(TEXTS.filters.outOf(total))}</p>`
}

export function noResultHtml(e) {
  return `<p data-no-result hidden>${e(TEXTS.filters.noResult)}</p>`
}
