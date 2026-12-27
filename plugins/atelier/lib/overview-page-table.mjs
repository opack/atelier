// What the tables of the overview page share (FEAT-143): the cells, the headers, the filter bar and the
// lines around them. Pure: `e` (escaping) and `link` (escaping, then linking the identifiers) are given by
// the page. The `data-` attributes are read by `startTable` (overview-table-script.mjs), which activates the
// controls: without it, the headers are disabled and the filter bar is hidden.

import { compareWorkItemIds, workItemNumber } from './identifiers.mjs'
import { TEXTS } from './overview-page-texts.mjs'

export const TABLE_STYLE = [
  '.identifier,.date{white-space:nowrap}',
  'td ul{margin:0;padding-left:1rem}',
  '[data-filters]{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem;margin:.5rem 0}',
  // The buttons of the headers look like their text. The arrow of the sort follows aria-sort; its place
  // is kept beside the label, so that sorting does not change the width of a column.
  'th button{font:inherit;color:inherit;text-align:left;white-space:nowrap;background:none;border:0;padding:0;cursor:pointer}',
  'th button:disabled{color:inherit;cursor:default}',
  'th button::after{content:"";display:inline-block;margin-left:.35em;vertical-align:middle;border-inline:.3em solid transparent}',
  'th[aria-sort=ascending] button::after{border-bottom:.45em solid}',
  'th[aria-sort=descending] button::after{border-top:.45em solid}',
  // The row that a link leads to stays clear of the edge of the window, and is highlighted for a while:
  // `startTable` gives it the class. The highlight fades out, at once when the reader asks for less motion.
  'tbody tr{scroll-margin-top:3rem}',
  '.reached{animation:atelier-reached 1.5s}',
  '@keyframes atelier-reached{0%,60%{background:#ffd54a}}',
  '@media (prefers-reduced-motion:reduce){.reached{animation-timing-function:step-end}}',
].join('')

// An identifier never breaks at its hyphen in a narrow column. `write`: `e`, or `link` to link it.
export function identifier(id, write, attributes = '') {
  return `<span class="identifier"${attributes}>${write(id)}</span>`
}

// The `<ul>` of `items`, each already escaped; nothing without one. The space keeps their words apart in
// the searched text.
export function bulletList(items) {
  return items.length ? `<ul>${items.map((item) => `<li>${item}</li>`).join(' ')}</ul>` : ''
}

// The cell of the identifiers `ids`, sorted by the number of the first one.
export function identifiersCell(ids, link) {
  const [first] = ids
  const html = ids.map((id) => identifier(id, link)).join(', ')

  return { html, sortValue: first ? workItemNumber(first) : null }
}

// The choices of a filter list made of identifiers: each one once, sorted by number.
export function identifierChoices(ids) {
  return [...new Set(ids)].sort(compareWorkItemIds).map((id) => [id, id])
}

// `sortValue`: the rank by which a cell is sorted when its text does not give its order; null when empty.
function cellHtml({ html, sortValue, searched = false }) {
  const sortAttribute = sortValue === undefined ? '' : ` data-sort-value="${sortValue ?? ''}"`
  const searchedAttribute = searched ? ' data-searched' : ''

  return `<td${sortAttribute}${searchedAttribute}>${html}</td>`
}

// The row of `item`, one cell by column; `attributes`: those of the row, already escaped.
export function rowHtml(item, columns, attributes, writers) {
  const cells = columns.map((column) => cellHtml(column.cell(item, writers)))

  return `<tr ${attributes}>${cells.join('')}</tr>`
}

// The header of a column: its sort button, inactive until the script runs.
function headerHtml(key, title, e) {
  return `<th scope="col" aria-sort="none" data-column="${key}"><button type="button" disabled>${e(title)}</button></th>`
}

// The number of rows shown out of `total`, announced when the script changes it; all are shown without it.
function resultHtml(total, e) {
  return `<p aria-live="polite" aria-atomic="true">${e(TEXTS.filters.shown)} <span data-shown>${total}</span> ${e(TEXTS.filters.outOf(total))}</p>`
}

// A table with, above it, its controls and the number of rows shown. `columns`: in order, { key, cell },
// `cell` giving the content of a cell (see `cellHtml`); `titles`: the title of each column by key.
export function tableHtml({ columns, titles, rows, controls, noResult }, e) {
  const heads = columns.map(({ key }) => headerHtml(key, titles[key], e))
  const table = `<table><thead><tr>${heads.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`

  return `<div data-table>${controls}${resultHtml(rows.length, e)}${table}<p data-no-result hidden>${e(noResult)}</p></div>`
}

// The list of the filter `key`: a first choice that filters nothing, then the `choices` [value, text].
function filterList({ key, label, choices }, e) {
  const options = [['', TEXTS.filters.all], ...choices].map(([value, text]) => `<option value="${e(value)}">${e(text)}</option>`)

  return `<label>${e(label)} <select data-filter="${key}">${options.join('')}</select></label>`
}

// The filter bar: the `lists` { key, label, choices }, the search, the `buttons` of the table (HTML), then
// the reset.
export function filterBarHtml({ lists, buttons = [] }, e) {
  const controls = [
    ...lists.map((list) => filterList(list, e)),
    `<label>${e(TEXTS.filters.search)} <input type="search" data-search></label>`,
    ...buttons,
    `<button type="button" data-reset>${e(TEXTS.filters.reset)}</button>`,
  ]
  return `<div data-filters hidden>${controls.join('')}</div>`
}
