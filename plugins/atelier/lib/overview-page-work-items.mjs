// Section « Chantiers » of the page of the overview (FEAT-143): the single table of the work items and,
// above it, the work in progress and the warnings of the ready section. Pure: `escape` and `reasonText`
// (the text of a code of unavailability) are given by the page, which avoids an import cycle. Every
// datum of the model goes through `escape`. No rule of state here: the model gives it. The `data-`
// attributes are read by `startTable` (overview-table-script.mjs).

import { workItemNumber } from './identifiers.mjs'
import { byNumber } from './list.mjs'
import { TEXTS, textOf } from './overview-page-texts.mjs'
import { countersHtml, filterBarHtml, FILTERS_STYLE, noResultHtml, resultHtml } from './overview-page-work-items-filters.mjs'

// Row and pill colors of each state, then the rules applying them: ready and blocked stand out, the
// closed ones are grey.
export const WORK_ITEMS_STYLE = [
  '.state-ready{--row:#e3f5e5;--pill:#1b6e2e;--pill-text:#fff}',
  '.state-blocked{--row:#fde5e3;--pill:#b3261e;--pill-text:#fff}',
  '.state-in-progress{--row:#eef4fd;--pill:#c9dcfa}',
  '.state-signed{--row:#f5f1fc;--pill:#ddd1f5}',
  '.state-draft{--row:#fffae6;--pill:#ffe999}',
  '.state-done,.state-delivered,.state-abandoned{--row:#f2f2f2;--pill:#dcdcdc;color:#4d4d4d}',
  'tr[class]{background:var(--row)}',
  '.pill{display:inline-block;padding:0 .5rem;border-radius:1rem;background:var(--pill);color:var(--pill-text,inherit);white-space:nowrap}',
  '.identifier{white-space:nowrap}',
  'td ul{margin:0;padding-left:1rem}',
  // The buttons of the headers look like their text. The arrow of the sort follows aria-sort; its place
  // is kept beside the label, so that sorting does not change the width of a column.
  'th button{font:inherit;color:inherit;text-align:left;white-space:nowrap;background:none;border:0;padding:0;cursor:pointer}',
  'th button:disabled{color:inherit;cursor:default}',
  'th button::after{content:"";display:inline-block;margin-left:.35em;vertical-align:middle;border-inline:.3em solid transparent}',
  'th[aria-sort=ascending] button::after{border-bottom:.45em solid}',
  'th[aria-sort=descending] button::after{border-top:.45em solid}',
  FILTERS_STYLE,
].join('')

const CLOSED_STATES = ['done', 'delivered', 'abandoned']
// Groups of the default order: one per state, and the open EPICs between the drafts and the closed ones.
const GROUPS = ['in-progress', 'ready', 'blocked', 'signed', 'draft', 'open-epic', ...CLOSED_STATES]
// Order of the progress column: the steps of a work item, those of an EPIC, then the unreadable ones;
// within a step, the slice number (below `SLICE_SPAN`).
const STEP_ORDER = ['plan', 'tests', 'build', 'work-item-review', 'reviewed', 'epic-children', 'epic-close', 'epic-abandon', 'unreadable']
const SLICE_SPAN = 1000
// The columns of the table, in order: the key of their title in `TEXTS.columns` and the content of their
// cell (see `cellHtml`).
const COLUMNS = [
  { key: 'id', cell: (item, e) => ({ html: identifier(item.id, e), sortValue: workItemNumber(item.id), searched: true }) },
  { key: 'title', cell: (item, e) => ({ html: e(item.title), searched: true }) },
  { key: 'epic', cell: epicCell },
  { key: 'lot', cell: (item, e) => ({ html: e(item.lot ?? ''), sortValue: item.lot }) },
  { key: 'state', cell: (item, e) => ({ html: `<span class="pill">${e(stateText(item))}</span>`, sortValue: GROUPS.indexOf(item.state) }) },
  { key: 'progress', cell: (item, e) => ({ html: e(progressText(item)), sortValue: progressRank(item) }) },
  { key: 'causes', cell: causesCell },
  { key: 'branch', cell: (item, e) => ({ html: e(branchText(item)), searched: true }) },
]

function groupRank(item) {
  const openEpic = item.type === 'EPIC' && !CLOSED_STATES.includes(item.state)
  return GROUPS.indexOf(openEpic ? 'open-epic' : item.state)
}

// The ready, blocked and draft work items keep the order of the lists of the ready section (priority
// of the EPICs); the others, absent from them, are sorted by number.
function inDefaultOrder(workItems, { ready, blocked, drafts }) {
  const listed = new Map([...ready, ...blocked, ...drafts].map(({ id }, position) => [id, position]))
  const listPosition = (item) => listed.get(item.id) ?? listed.size

  return [...workItems].sort((a, b) => groupRank(a) - groupRank(b) || listPosition(a) - listPosition(b) || byNumber(a, b))
}

const stepLabel = (step) => textOf(TEXTS.steps, step) ?? step

function stateText(item) {
  if (item.state === 'done' && item.awaitingDelivery) {
    return TEXTS.awaitingDelivery
  }
  return textOf(TEXTS.states, item.state) ?? item.state
}

// Step and slice of a work item in progress; the mention of an unreadable one, whatever its state.
function progressText(item) {
  if (item.unreadable) {
    return TEXTS.unreadableStep(stepLabel(item.step), item.unreadable.key, item.unreadable.value)
  }
  if (item.state !== 'in-progress') {
    return ''
  }
  const slice = item.slice ? TEXTS.slice(item.slice.current, item.slice.count) : ''

  return [stepLabel(item.step), slice].filter(Boolean).join(', ')
}

function progressRank(item) {
  if (!progressText(item)) {
    return null
  }
  const step = item.unreadable ? 'unreadable' : item.step

  return STEP_ORDER.indexOf(step) * SLICE_SPAN + (item.slice?.current ?? 0)
}

// Closed for the table: hidden by default. A work item that awaits its delivery is not.
function isClosed(item) {
  return CLOSED_STATES.includes(item.state) && !(item.state === 'done' && item.awaitingDelivery)
}

function branchText({ branch, location }) {
  const shownIn = location ? TEXTS.shownIn(location) : ''

  return [branch, shownIn].filter(Boolean).join(' ')
}

// The sentence of `code` in a dictionary of `TEXTS`, written from `datum` when it speaks of it; the
// code itself when it is unknown.
function sentence(dictionary, code, datum) {
  const text = textOf(dictionary, code) ?? code
  return typeof text === 'function' ? text(datum) : text
}

// The `<ul>` of `texts`, escaped here; nothing without one. The space keeps their words apart in the
// searched text.
function bulletList(texts, e) {
  return texts.length ? `<ul>${texts.map((text) => `<li>${e(text)}</li>`).join(' ')}</ul>` : ''
}

// An identifier never breaks at its hyphen in a narrow column.
function identifier(id, e) {
  return `<span class="identifier">${e(id)}</span>`
}

// The parents of a work item, sorted by the number of the first one.
function epicCell(item, e) {
  const [firstParent] = item.parent
  const html = item.parent.map((id) => identifier(id, e)).join(', ')

  return { html, sortValue: firstParent ? workItemNumber(firstParent) : null, searched: true }
}

function causesCell(item, e) {
  const causes = item.causes.map((cause) => sentence(TEXTS.causes, cause.cause, cause))

  return { html: bulletList(causes, e), searched: true }
}

// `sortValue`: the rank by which a cell is sorted when its text does not give its order; null when empty.
function cellHtml({ html, sortValue, searched = false }) {
  const sortAttribute = sortValue === undefined ? '' : ` data-sort-value="${sortValue ?? ''}"`
  const searchedAttribute = searched ? ' data-searched' : ''

  return `<td${sortAttribute}${searchedAttribute}>${html}</td>`
}

function row(item, e) {
  const cells = COLUMNS.map((column) => cellHtml(column.cell(item, e)))
  const filterValues = `data-filter-state="${e(item.state)}" data-filter-epic="${e(item.parent.join(' '))}" data-filter-type="${e(item.type)}"`
  const closed = isClosed(item) ? ' data-closed' : ''

  return `<tr class="state-${e(item.state)}" data-row ${filterValues}${closed}>${cells.join('')}</tr>`
}

// The header of a column: its sort button, inactive until the script runs.
function header({ key }, e) {
  return `<th scope="col" aria-sort="none" data-column="${key}"><button type="button" disabled>${e(TEXTS.columns[key])}</button></th>`
}

// The table with, above it, its counters and filters.
function table(model, e) {
  if (!model.workItems.length) {
    return `<p>${e(TEXTS.noWorkItems)}</p>`
  }
  const heads = COLUMNS.map((column) => header(column, e))
  const rows = inDefaultOrder(model.workItems, model.ready).map((item) => row(item, e))
  const controls = countersHtml(model.workItems, e) + filterBarHtml(model.workItems, e) + resultHtml(rows.length, e)

  return `<div data-table>${controls}<table><thead><tr>${heads.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>${noResultHtml(e)}</div>`
}

// Warnings and work in progress of the ready section, or why it is unavailable.
function aboveTable(model, e, reasonText) {
  const unavailable = model.unavailable.find((entry) => entry.section === 'ready')
  if (unavailable) {
    return `<p>${e(TEXTS.readyUnavailable(reasonText(unavailable.reason)))}</p>`
  }
  const { wip, warnings } = model.ready

  const texts = warnings.map((warning) => sentence(TEXTS.warnings, warning.code, warning))

  return `${bulletList(texts, e)}<p>${e(TEXTS.wip(wip.count, wip.limit, wip.reached))}</p>`
}

// The body of the section (after its heading). `model` is the model of the overview.
export function workItemsBody(model, { escape, reasonText }) {
  return aboveTable(model, escape, reasonText) + table(model, escape)
}
