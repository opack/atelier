// What the tables of the overview page share (FEAT-143): the cells, the headers, the counters, the filter bar
// and the lines around them. Pure: `e` (escaping) and `link` (escaping, then linking the identifiers) are given by
// the page. The `data-` attributes are read by `startTable` (overview-table-script.mjs), which activates the
// controls: without it, the headers and the counters are disabled and the filter bar is hidden.

import { WORK_ITEM_TYPES } from './common.mjs'
import { compareWorkItemIds, workItemNumber } from './identifiers.mjs'
import { TEXTS } from './overview-page-texts.mjs'

export const TABLE_STYLE = [
  '.identifier,.date{white-space:nowrap}',
  '.centered{text-align:center}',
  'td ul{margin:0;padding-left:1rem}',
  '.centered ul{padding:0;list-style-position:inside}',
  '[data-counters]{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem;margin:.5rem 0}',
  // A counter takes the color of its class, neutral without one; the chosen ones are ringed and bold.
  '.counter{font:inherit;border:1px solid #888;border-radius:1rem;padding:.1rem .6rem;background:var(--pill,#eee);color:var(--pill-text,#111);cursor:pointer}',
  '.counter:disabled{cursor:default}',
  // A count of zero looks inactive, unless the counter is chosen; without the script, the other disabled
  // counters keep their color.
  '.counter[data-count="0"][aria-pressed=false]{background:transparent;color:#595959;border-style:dashed}',
  '.counter[aria-pressed=true]{box-shadow:0 0 0 3px #222;font-weight:bold}',
  '[data-filters]{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem;margin:.5rem 0}',
  // The list of a field opens under it, above the table, and scrolls when it is long.
  // Its arrow lies inside the field, on the right, where the typed text does not go.
  '.choices{position:relative;display:inline-flex}',
  '.choices input{padding-right:1.75rem}',
  '.choices button{position:absolute;right:1px;top:1px;bottom:1px;width:1.5rem;padding:0;background:none;border:0;cursor:pointer}',
  '[role=listbox]{position:absolute;top:100%;left:0;z-index:1;margin:0;padding:0;list-style:none;width:max-content;max-width:min(28rem,90vw);max-height:16rem;overflow-y:auto}',
  '[role=listbox]{background:#fff;border:1px solid #555;box-shadow:0 2px 8px #0004}',
  '[role=option]{padding:.2rem .5rem;cursor:pointer}',
  '[role=option]:hover{background:#eef4fd}',
  '[role=option][aria-selected=true]{background:#0b57d0;color:#fff}',
  // The buttons of the headers look like their text. The arrow of the sort follows aria-sort; its place
  // is kept beside the label, so that sorting does not change the width of a column.
  'th button{font:inherit;color:inherit;text-align:left;white-space:nowrap;background:none;border:0;padding:0;cursor:pointer}',
  'th button:disabled{color:inherit;cursor:default}',
  'th button::after{content:"";display:inline-block;margin-left:.35em;vertical-align:middle;border-inline:.3em solid transparent}',
  // In a centered column, the same place on the other side keeps the title over its cells.
  '.centered>button::before{content:"";display:inline-block;margin-right:.35em;border-inline:.3em solid transparent}',
  // Among several keys, the arrow is on the active one only.
  'th[aria-sort=ascending] button:not([aria-pressed=false])::after{border-bottom:.45em solid}',
  'th[aria-sort=descending] button:not([aria-pressed=false])::after{border-top:.45em solid}',
  // Several keys sit under the title of their column and look like buttons.
  '.sort-keys{display:flex;gap:.25rem;margin-top:.2rem;font-weight:normal}',
  '.centered .sort-keys{justify-content:center}',
  '.sort-keys button{border:1px solid #888;border-radius:.25rem;padding:0 .25rem}',
  '.sort-keys button::after{margin-left:.2em}',
  // The row that a link leads to is highlighted for a while: `startTable` gives it the class. The highlight
  // fades out, at once when the reader asks for less motion.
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

const TYPES_IN_ORDER = [...WORK_ITEM_TYPES].sort()
// Above any work item number, so that the type comes first in a rank by identifier.
const TYPE_SPAN = 1e9

// The ranks of the identifier `id` by sort key: `number`, by its number; `id`, by its type in alphabetical
// order, then its number. Both null when `id` has no identifier form.
export function identifierRanks(id) {
  const number = workItemNumber(id)
  if (number === null) {
    return { number: null, id: null }
  }
  const type = TYPES_IN_ORDER.indexOf(id.split('-')[0].toUpperCase())

  return { number, id: type * TYPE_SPAN + number }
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

// The choices [identifier, title] of a field of a work item: `titles` gives the title by identifier; by number.
export function titledChoices(titles) {
  return identifierChoices([...titles.keys()]).map(([id]) => [id, titles.get(id)])
}

// The attribute of a row that the field of a work item reads: `workItems`, the [identifier, title] that the
// row names.
export function workItemsAttribute(workItems, e) {
  return `data-work-items="${e(JSON.stringify(workItems))}"`
}

// What the header and the cells of a column share; `attributes`: its own, already written.
const columnAttributes = ({ centered, attributes = '' }) => (centered ? ' class="centered"' : '') + attributes

// `sortValue`: the rank by which a cell is sorted when its text does not give its order, null when empty;
// `sortValues`: those ranks by key, for a column with several keys. `tieValue`: the rank that orders equal
// cells, ascending whatever the direction.
function cellHtml({ html, sortValue, sortValues, tieValue, searched = false }, column) {
  const ranks = sortValues ?? (sortValue === undefined ? {} : { value: sortValue })
  const sortAttributes = Object.entries(ranks).map(([key, rank]) => ` data-sort-${key}="${rank ?? ''}"`).join('')
  const tieAttribute = tieValue === undefined ? '' : ` data-tie-value="${tieValue ?? ''}"`
  const searchedAttribute = searched ? ' data-searched' : ''

  return `<td${columnAttributes(column)}${sortAttributes}${tieAttribute}${searchedAttribute}>${html}</td>`
}

// The row of `item`, one cell by column; `attributes`: those of the row, already escaped.
export function rowHtml(item, columns, attributes, writers) {
  const cells = columns.map((column) => cellHtml(column.cell(item, writers), column))

  return `<tr ${attributes}>${cells.join('')}</tr>`
}

// A sort button, inactive until the script runs.
function sortButtonHtml(sortKey, text, e, attributes = '') {
  return `<button type="button" data-sort="${sortKey}"${attributes} disabled>${e(text)}</button>`
}

// The title of a column followed by one button for each of its `sortKeys`.
function sortKeysHtml(title, sortKeys, e) {
  const buttons = sortKeys.map((sortKey) => sortButtonHtml(sortKey, TEXTS.sortKeys[sortKey], e, ' aria-pressed="false"'))

  return `${e(title)} <span class="sort-keys">${buttons.join('')}</span>`
}

// The title of a column as its sort button, followed by the buttons of its `sortKeys`, or alone when the
// column does not sort.
function headerContent({ sortKeys, unsorted }, title, e) {
  if (unsorted) {
    return e(title)
  }
  return sortKeys ? sortKeysHtml(title, sortKeys, e) : sortButtonHtml('value', title, e)
}

function headerHtml(column, title, e) {
  return `<th scope="col"${columnAttributes(column)} aria-sort="none" data-column="${column.key}">${headerContent(column, title, e)}</th>`
}

// The number of rows shown out of `total`, announced when the script changes it; all are shown without it.
function resultHtml(total, e) {
  return `<p aria-live="polite" aria-atomic="true">${e(TEXTS.filters.shown)} <span data-shown>${total}</span> ${e(TEXTS.filters.outOf(total))}</p>`
}

// A table with, above it, its controls and the number of rows shown. `columns`: in order,
// { key, cell, sortKeys?, unsorted?, centered?, attributes? }, `sortKeys` naming the keys of `TEXTS.sortKeys`
// that sort it, `cell` giving the content of a cell (see `cellHtml`); `titles`: the title of each column by key; `id`:
// that of the table, when something refers to it.
export function tableHtml({ columns, titles, rows, controls, noResult, id }, e) {
  const heads = columns.map((column) => headerHtml(column, titles[column.key], e))
  const table = `<table${id ? ` id="${id}"` : ''}><thead><tr>${heads.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`

  return `<div data-table>${controls}${resultHtml(rows.length, e)}${table}<p data-no-result hidden>${e(noResult)}</p></div>`
}

// The counter of the choice [value, text] of the filter `key`, inactive until the script runs.
function counterHtml(key, [value, text], count, colors, e) {
  const color = colors ? ` ${colors}-${e(value)}` : ''
  const attributes = `class="counter${color}" data-counter="${key}" value="${e(value)}" data-count="${count}"`

  return `<button type="button" ${attributes} aria-pressed="false" disabled>${e(text)} <span>${count}</span></button>`
}

// The counters of the filter `key`, one by choice [value, text]. `values`: the value of each row that the
// opening would show if the counter of that value were chosen, from which it takes its number. `colors`: the
// prefix of the class that colors a counter; neutral without it.
export function countersHtml({ key, label, choices, values, colors }, e) {
  const countOf = ([choice]) => values.filter((value) => value === choice).length
  const counters = choices.map((choice) => counterHtml(key, choice, countOf(choice), colors, e))

  return `<div data-counters role="group" aria-label="${e(label)}">${counters.join('')}</div>`
}

// The list of the filter `key`: a first choice that filters nothing, then the `choices` [value, text].
function filterList({ key, label, choices }, e) {
  const options = [['', TEXTS.filters.all], ...choices].map(([value, text]) => `<option value="${e(value)}">${e(text)}</option>`)

  return `<label>${e(label)} <select data-filter="${key}">${options.join('')}</select></label>`
}

// One choice of the list of a field: the identifier of a work item and its title.
function choiceHtml(listId, [id, title], e) {
  return `<li role="option" id="${listId}-${e(id)}" aria-selected="false" data-choice="${e(id)}">${identifier(id, e)} ${e(title)}</li>`
}

// The field of a work item: it takes any text and proposes the `choices` [identifier, title] in a list of
// the page, which `startChoices` (overview-choices-script.mjs) opens; `key` names that list. The arrow is
// left out of the tab order: the down arrow key opens the list from the field.
function workItemFieldHtml({ key, label, choices }, e) {
  const listId = `atelier-${key}-choices`
  const field = `<input type="text" role="combobox" aria-controls="${listId}" aria-expanded="false" aria-autocomplete="list" autocomplete="off" data-work-item-field>`
  const arrow = `<button type="button" tabindex="-1" aria-controls="${listId}" aria-label="${e(TEXTS.filters.choices)}">▾</button>`
  const list = `<ul role="listbox" id="${listId}" aria-label="${e(label)}" hidden>${choices.map((choice) => choiceHtml(listId, choice, e)).join('')}</ul>`

  return `<span class="choices" data-choices><label>${e(label)} ${field}</label>${arrow}${list}</span>`
}

// The filter bar: the field of a work item { key, label, choices } when the table has one, the `lists`
// { key, label, choices }, the search, then the reset.
export function filterBarHtml({ workItemField, lists = [] }, e) {
  const controls = [
    ...(workItemField ? [workItemFieldHtml(workItemField, e)] : []),
    ...lists.map((list) => filterList(list, e)),
    `<label>${e(TEXTS.filters.search)} <input type="search" data-search></label>`,
    `<button type="button" data-reset>${e(TEXTS.filters.reset)}</button>`,
  ]
  return `<div data-filters hidden>${controls.join('')}</div>`
}
