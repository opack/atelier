// What the tables of the overview page share (FEAT-143): the cells, the headers, the counters, the fields, the
// filter bar and the lines around them. Pure: `e` (escaping) and `link` (escaping, then linking the
// identifiers) are given by the page. The `data-` attributes are read by `startTable`
// (overview-table-script.mjs), which activates the controls: without it, the headers and the counters are
// disabled and the filter bar is hidden. The fields in the headers are opened by `startColumnFilters`
// (overview-column-filters-script.mjs).

import { WORK_ITEM_TYPES } from './common.mjs'
import { compareWorkItemIds, workItemNumber } from './identifiers.mjs'
import { TEXTS } from './overview-page-texts.mjs'

export const TABLE_STYLE = [
  '.identifier,.date{white-space:nowrap}',
  '.centered{text-align:center}',
  'td ul{margin:0;padding-left:1rem}',
  '.centered ul{padding:0;list-style-position:inside}',
  '[data-counters]{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem;margin:.5rem 0}',
  // Several groups on one row: the last one wraps inside what the others leave.
  '.counter-row{display:flex;align-items:flex-start;gap:1rem}',
  // A counter takes the color of its class, neutral without one; the chosen ones are ringed and bold.
  '.counter{display:inline-flex;align-items:center;gap:.5em;font:inherit;line-height:1.35;border:1px solid #888;border-radius:1rem;padding:.15rem .3rem .15rem .65rem;background:var(--pill,#eee);color:var(--pill-text,#111);cursor:pointer}',
  // Its number is a badge of its own, in a darker and more vivid shade of the color of the counter; a color
  // already dark gives its own shade in `--badge`. Its text box is trimmed to the digits, from their top to their
  // baseline, so that equal paddings center them whatever the font. The border, transparent, shows in forced
  // colors, which drop the backgrounds.
  '.counter [data-badge]{display:inline-block;box-sizing:border-box;min-width:1.6em;padding:.4em .35em;text-align:center;text-box:trim-both cap alphabetic;border:1px solid transparent;border-radius:1rem;font-size:.8em;font-weight:600;line-height:1}',
  '.counter [data-badge]{background:var(--badge,oklch(from var(--pill,#eee) calc(l - .13) calc(c * 1.8) h));color:var(--pill-text,#111)}',
  '.counter:disabled{cursor:default}',
  // A count of zero looks inactive, unless the counter is chosen; without the script, the other disabled
  // counters keep their color.
  '.counter[data-count="0"][aria-pressed=false]{background:transparent;color:#595959;border-style:dashed}',
  '.counter[data-count="0"][aria-pressed=false] [data-badge]{background:#e8e8e8;color:inherit}',
  '.counter[aria-pressed=true]{box-shadow:0 0 0 3px #222;font-weight:bold}',
  // The frame around the opening counter and those that it gathers, more marked when it is chosen. Its negative
  // margins, border included, leave its counters level with those outside it.
  '[data-gathering]{display:flex;flex-wrap:wrap;align-items:center;gap:inherit;border:1px solid #999;border-radius:1.3rem;padding:.3rem .4rem;margin:calc(-.3rem - 1px) 0}',
  '[data-gathering]:has([data-opening][aria-pressed=true]){background:#e9e9e9;border-color:#222}',
  '[data-filters]{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem 1rem;margin:.5rem 0}',
  // The star of a favorite, on their counter as on a row: gold, ringed by a darker line.
  '.gold-star,.star[aria-pressed=true]::before{color:#ffc400;-webkit-text-stroke:1px #8a6100}',
  // The line of the number of rows shown, with the buttons that clear, which look like links, on its baseline.
  '.result-line{display:flex;flex-wrap:wrap;align-items:baseline;gap:.25rem 1rem;margin:.75rem 0}',
  '.result-line p{margin:0}',
  '.clear-criteria{display:inline-flex;align-items:baseline;gap:.35em;font:inherit;line-height:inherit;padding:0;background:none;border:0;color:LinkText;text-decoration:underline;cursor:pointer}',
  // Their icons are drawn by their style: a funnel, or the arrow and the lines of a sort, each with a small
  // cross at its bottom right.
  '.clear-criteria::before{content:"";align-self:center;width:16px;height:16px;background:currentColor}',
  '[data-reset]::before{clip-path:path("M0 1H13L8 7.5V14L5 12V7.5ZM10 11L11 10L13 12L15 10L16 11L14 13L16 15L15 16L13 14L11 16L10 15L12 13Z")}',
  '[data-clear-sorts]::before{clip-path:path("M2.7 1H4.3V10H6.8L3.5 14.5L.2 10H2.7ZM8 2H16V3.8H8ZM8 6H13V7.8H8ZM10 11L11 10L13 12L15 10L16 11L14 13L16 15L15 16L13 14L11 16L10 15L12 13Z")}',
  // The list of a field opens under it, above the table, and scrolls when it is long.
  // Its arrow and its cross lie inside the field, on the right, where the typed text does not go.
  '.choices{position:relative;display:inline-flex}',
  '.choices input{width:14rem;padding-right:3rem}',
  '.choices button{position:absolute;right:1px;top:1px;bottom:1px;width:1.5rem;padding:0;background:none;border:0;cursor:pointer}',
  '.choices button[data-clear]{right:1.6rem;width:1.25rem;font-size:1.1rem;line-height:1}',
  '[role=listbox]{position:absolute;top:100%;left:0;z-index:1;margin:0;padding:0;list-style:none;width:max-content;max-width:min(28rem,90vw);max-height:16rem;overflow-y:auto}',
  '[role=listbox]{background:#fff;border:1px solid #555;box-shadow:0 2px 8px #0004}',
  '[role=option]{padding:.2rem .5rem;cursor:pointer}',
  '[role=option]:hover{background:#eef4fd}',
  '[role=option][aria-selected=true]{background:#0b57d0;color:#fff}',
  // The sort buttons of the headers look like their text. The arrow of the sort follows aria-sort; in a button
  // of a key, its place is kept beside the label, so that sorting does not change its width.
  'th button[data-sort]{font:inherit;color:inherit;text-align:left;white-space:nowrap;background:none;border:0;padding:0;cursor:pointer}',
  'th button[data-sort]:disabled{color:inherit;cursor:default}',
  'th button[data-sort]::after{content:"";display:inline-block;margin-left:.35em;vertical-align:middle;border-inline:.3em solid transparent}',
  // Where the title of a column is its sort button, the arrow takes no width: it lies beside the title, within the
  // padding of the cell, so that the title stays centered and no column is widened for it.
  'th>button[data-sort]{position:relative}',
  'th>button[data-sort]::after{position:absolute;left:100%;top:50%;transform:translateY(-50%);margin-left:1px;border-inline-width:.22em}',
  // Among several keys, the arrow is on the active one only.
  'th[aria-sort=ascending] button[data-sort]:not([aria-pressed=false])::after{border-bottom:.45em solid}',
  'th[aria-sort=descending] button[data-sort]:not([aria-pressed=false])::after{border-top:.45em solid}',
  // Several keys sit under the title of their column and look like buttons, as the filter button does.
  '.sort-keys{display:flex;gap:.25rem;margin-top:.2rem;font-weight:normal}',
  // Their cell gives them its padding: with three buttons, they would widen the table.
  'th:has(>.sort-keys){padding-inline:.25rem}',
  '.centered .sort-keys{justify-content:center}',
  '.sort-keys>button[data-sort],.filter-button{box-sizing:border-box;height:1.6rem;min-width:2.6rem;border:1px solid #888;border-radius:.25rem;padding:0 .25rem;background:#fff}',
  '.sort-keys>button[data-sort]::after{margin-left:.2em}',
  '.filter-button{display:inline-flex;align-items:center;justify-content:center;vertical-align:middle;color:inherit;cursor:pointer}',
  '.filter-button:disabled{cursor:default}',
  // Its funnel is drawn by its style.
  '.filter-button::before{content:"";width:.75rem;height:.75rem;background:currentColor;clip-path:polygon(0 0,100% 0,62% 45%,62% 100%,38% 82%,38% 45%)}',
  // A column that filters: the funnel and a thicker border turn blue, on a pale ground.
  '.filter-button[data-filtering]{color:#1558b0;border:2px solid #1558b0;background:#e3eefc}',
  // Forced colors drop the backgrounds and the shadows: the funnel keeps the color of the text of a button, and
  // the mark is a thick border, the outline being left to the focus.
  '@media (forced-colors:active){.filter-button::before,.clear-criteria::before{forced-color-adjust:none;background:ButtonText}.filter-button[data-filtering]{border:3px solid}}',
  // The frame of a field opens under its button, above the table.
  '.column-filter{display:inline-block;position:relative}',
  // Alone beside a title, the filter button sits under it, as beside sort keys.
  'th>.column-filter{display:block;width:max-content;margin:.2rem auto 0}',
  '.filter-frame{position:absolute;top:100%;left:0;z-index:1;margin-top:.25rem;padding:.5rem;font-weight:normal;text-align:left}',
  '.filter-frame label{white-space:nowrap}',
  // Near the right edge of the page, the frame of a column and its list open leftwards.
  ':is(th[data-column=causes],th[data-column=by],th[data-column=author]) :is(.filter-frame,[role=listbox]){left:auto;right:0}',
  '.filter-frame{color:#111;background:#fff;border:1px solid #555;box-shadow:0 2px 8px #0004}',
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

// The [identifier, title] of the work items or EPICs `ids`: `titles` gives the title by identifier; one that is
// not in the model has none.
export function namedItems(ids, titles) {
  return ids.map((id) => [id, titles.get(id) ?? ''])
}

// The attribute of a row that the fields read: `named` gives, by name of field, the [identifier, title] that the
// row lists under it.
export function namedAttribute(named, e) {
  return `data-named="${e(JSON.stringify(named))}"`
}

// The field { key, kind, label } that proposes each work item or EPIC of `ids` once, with its title.
export function citedField({ key, kind, label }, ids, titles) {
  return { key, kind, label, choices: titledChoices(new Map(namedItems(ids, titles))) }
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

// The header of a column that shows an icon for its title: the button keeps the title as its name, and its text,
// that the style replaces by the icon.
function iconSortButtonHtml(title, e) {
  return `<button type="button" data-sort="value" class="star-title" aria-label="${e(title)}" title="${e(title)}" disabled><span>${e(title)}</span></button>`
}

// A sort button, inactive until the script runs.
function sortButtonHtml(sortKey, text, e, attributes = '') {
  return `<button type="button" data-sort="${sortKey}"${attributes} disabled>${e(text)}</button>`
}

// The title of a column followed by one button for each of its `sortKeys`.
function sortKeysHtml(title, sortKeys, extra, e) {
  const buttons = sortKeys.map((sortKey) => sortButtonHtml(sortKey, TEXTS.sortKeys[sortKey], e, ' aria-pressed="false"'))

  return `${e(title)} <div class="sort-keys">${buttons.join('')}${extra}</div>`
}

// The title of a column as its sort button, followed by the buttons of its `sortKeys`, or alone when the
// column does not sort; then `extra`, already written.
function headerContent({ sortKeys, unsorted, starTitle }, title, extra, e) {
  if (unsorted) {
    return e(title)
  }
  if (starTitle) {
    return iconSortButtonHtml(title, e)
  }
  return sortKeys ? sortKeysHtml(title, sortKeys, extra, e) : `${sortButtonHtml('value', title, e)}${extra}`
}

function headerHtml(column, title, extra, e) {
  return `<th scope="col"${columnAttributes({ ...column, centered: true })} aria-sort="none" data-column="${column.key}">${headerContent(column, title, extra, e)}</th>`
}

// A button that clears, written hidden; `attributes`: its own, already written.
function clearButtonHtml(attributes, text, e) {
  return `<button type="button" class="clear-criteria" ${attributes} hidden>${e(text)}</button>`
}

// The number of rows shown out of `total`, announced when the script changes it; all are shown without it.
// Beside it, outside what is announced, the buttons that clear: what filters above the table, when it is
// `clearable`, then the sort and, with `headerFields`, the fields of the headers, which its hover text says.
function resultHtml(total, { clearable, headerFields }, e) {
  const count = `${e(TEXTS.filters.shown)} <span data-shown>${total}</span> ${e(TEXTS.filters.outOf)} <span data-total>${total}</span>`
  const hover = headerFields ? ` title="${e(TEXTS.filters.clearSortsAndFields)}"` : ''
  const buttons = [
    ...(clearable ? [clearButtonHtml('data-reset', TEXTS.filters.reset, e)] : []),
    clearButtonHtml(`data-clear-sorts${hover}`, TEXTS.filters.clearSorts, e),
  ]

  return `<div class="result-line"><p aria-live="polite" aria-atomic="true">${count}</p> ${buttons.join(' ')}</div>`
}

// A table with, above it, its controls and the number of rows shown. `columns`: in order,
// { key, cell, sortKeys?, unsorted?, centered?, attributes?, starTitle? }, `sortKeys` naming the keys of
// `TEXTS.sortKeys` that sort it, `starTitle` showing a star for its title, `cell` giving the content of a cell
// (see `cellHtml`); `titles`: the title of each column by key; `id`: that of the table, when something refers to
// it. `extras`: by column key, what follows the title in a header, already written; `headerFields`: whether
// some of them are fields.
export function tableHtml({ columns, titles, rows, controls, noResult, id, extras = {}, headerFields = false }, e) {
  const heads = columns.map((column) => headerHtml(column, titles[column.key], extras[column.key] ?? '', e))
  const table = `<table${id ? ` id="${id}"` : ''}><thead><tr>${heads.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`

  return `<div data-table>${controls}${resultHtml(rows.length, { clearable: controls !== '', headerFields }, e)}${table}<p data-no-result hidden>${e(noResult)}</p></div>`
}

// The counter of the choice [value, text] of the filter `key`, inactive until the script runs.
function counterHtml(key, [value, text], count, { colors, starred, opening }, e) {
  const color = colors ? ` ${colors}-${e(value)}` : ''
  const chosenAtOpening = opening ? ' data-opening' : ''
  const attributes = `class="counter${color}" data-counter="${key}" value="${e(value)}" data-count="${count}"${chosenAtOpening}`

  const star = starred ? '<span class="gold-star">★</span> ' : ''

  return `<button type="button" ${attributes} aria-pressed="false" disabled>${star}${e(text)} <span data-badge>${count}</span></button>`
}

// A group of counters that a screen reader names `label`; `attribute`: what the style and the script know it by.
function counterGroupHtml(attribute, label, content, e) {
  return `<div ${attribute} role="group" aria-label="${e(label)}">${content.join('')}</div>`
}

// The counters of the filter `key`, one by choice [value, text]. `values`: the value of each row that the
// opening would show if the counter of that value were chosen, from which it takes its number. `colors`: the
// prefix of the class that colors a counter; neutral without it. `starred`: a star before each text. `opening`:
// { choice, label, gathers }, a choice written first, neutral, that the script chooses when the page opens. It
// and the choices of the values `gathers` are in a group of their own, named `label`, where it and they replace
// each other.
export function countersHtml({ key, label, choices, values, colors, starred, opening }, e) {
  const countOf = ([choice]) => values.filter((value) => value === choice).length
  const counterOf = (choice, look) => counterHtml(key, choice, countOf(choice), look, e)
  const countersOf = (chosen) => chosen.map((choice) => counterOf(choice, { colors, starred }))
  if (!opening) {
    return counterGroupHtml('data-counters', label, countersOf(choices), e)
  }
  const isGathered = ([value]) => opening.gathers.includes(value)
  const gathering = [counterOf(opening.choice, { opening: true }), ...countersOf(choices.filter(isGathered))]
  const content = [counterGroupHtml('data-gathering', opening.label, gathering, e), ...countersOf(choices.filter((choice) => !isGathered(choice)))]

  return counterGroupHtml('data-counters', label, content, e)
}

// One choice of the list of a field: the identifier of a work item and its title, when it has one; `attributes`:
// its own, already written.
function choiceHtml(optionId, [id, title, attributes = ''], e) {
  const named = title ? ` · ${e(title)}` : ''

  return `<li role="option" id="${optionId}" aria-selected="false" data-choice="${e(id)}"${attributes}>${identifier(id, e)}${named}</li>`
}

// The field { key, kind, label, choices } of a work item, of an EPIC or of an author: it takes any text and proposes the
// `choices` [identifier, title, attributes?] in a list of the page, which `startChoices`
// (overview-choices-script.mjs) opens.
// `key` names that list; `kind` is the name under which the rows list what the text is compared to (see
// `namedAttribute`).
// The arrow is left out of the tab order: the down arrow key opens the list from the field.
function fieldHtml({ key, kind, label, choices }, e) {
  const listId = `atelier-${key}-choices`
  const field = `<input type="text" role="combobox" aria-controls="${listId}" aria-expanded="false" aria-autocomplete="list" autocomplete="off" data-work-item-field data-field="${kind}">`
  const arrow = `<button type="button" tabindex="-1" aria-controls="${listId}" aria-label="${e(TEXTS.filters.choices)}">▾</button>`
  const cross = `<button type="button" data-clear aria-label="${e(TEXTS.filters.clearField)}" hidden>×</button>`
  // The id of an option is made of its rank: a choice may hold spaces, which an id cannot.
  const options = choices.map((choice, rank) => choiceHtml(`${listId}-${rank}`, choice, e))
  const list = `<ul role="listbox" id="${listId}" aria-label="${e(label)}" hidden>${options.join('')}</ul>`

  return `<span class="choices" data-choices><label>${e(label)} ${field}</label>${cross}${arrow}${list}</span>`
}

// The filter button of a header and the frame, closed, that holds the field of its column.
export function columnFilterHtml(field, e) {
  const frameId = `atelier-${field.key}-filter`
  const name = TEXTS.filters.fieldButton(field.label)
  const attributes = `data-filter-button data-name="${e(name)}" aria-label="${e(name)}" aria-controls="${frameId}" aria-expanded="false"`
  const button = `<button type="button" class="filter-button" ${attributes} disabled></button>`

  return `<div class="column-filter" data-column-filter>${button}<div id="${frameId}" class="filter-frame" hidden>${fieldHtml(field, e)}</div></div>`
}

// The filter bar: the `field` when the table keeps one above it, then the search.
export function filterBarHtml({ field }, e) {
  const controls = [
    ...(field ? [fieldHtml(field, e)] : []),
    `<label>${e(TEXTS.filters.search)} <input type="search" data-search></label>`,
  ]
  return `<div data-filters hidden>${controls.join('')}</div>`
}
