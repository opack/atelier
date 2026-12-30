// Section « Chantiers » of the page of the overview (FEAT-143): the single table of the work items and,
// above it, the work in progress and the warnings of the ready section. Pure: `e` (escaping), `link`
// (escaping, then linking the identifiers) and `reasonText` (the text of a code of unavailability) are
// given by the page, which avoids an import cycle; every datum of the model goes through `e` or `link`.
// No rule of state here: the model gives it. The `data-` attributes are read by `startTable`
// (overview-table-script.mjs).

import { workItemNumber } from './identifiers.mjs'
import { byNumber } from './list.mjs'
import { rowAnchor } from './overview-page-links.mjs'
import { DESCRIBED_BY_POPUP } from './overview-page-popup.mjs'
import { bulletList, identifier, identifiersCell, rowHtml, tableHtml } from './overview-page-table.mjs'
import { TEXTS, textOf } from './overview-page-texts.mjs'
import { countersHtml, FILTERS_STYLE, workItemsFilterBar } from './overview-page-work-items-filters.mjs'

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
  '.delivery{display:inline-block;width:max-content;max-width:14rem}',
  '.pill{display:inline-block;box-sizing:border-box;width:max-content;max-width:7rem;padding:0 .5rem;border-radius:1rem;background:var(--pill);color:var(--pill-text,inherit)}',
  FILTERS_STYLE,
].join('')

const CLOSED_STATES = ['done', 'delivered', 'abandoned']
// Groups of the default order: one per state, and the open EPICs between the drafts and the closed ones.
const GROUPS = ['in-progress', 'ready', 'blocked', 'signed', 'draft', 'open-epic', ...CLOSED_STATES]
// Order of the progress column: the steps of a work item, those of an EPIC, then the unreadable ones;
// within a step, the slice number (below `SLICE_SPAN`).
const STEP_ORDER = ['plan', 'tests', 'build', 'work-item-review', 'reviewed', 'epic-children', 'epic-close', 'epic-abandon', 'unreadable']
const SLICE_SPAN = 1000
// The columns of the table, in order (see `tableHtml`); their titles are `TEXTS.workItems.columns`.
const COLUMNS = [
  { key: 'id', cell: idCell },
  { key: 'title', cell: (item, { link }) => ({ html: link(item.title), searched: true }) },
  { key: 'epic', cell: (item, { link }) => ({ ...identifiersCell(item.parent, link), searched: true }) },
  { key: 'lot', cell: (item, { e }) => ({ html: e(item.lot ?? ''), sortValue: item.lot }) },
  { key: 'state', cell: (item, { e }) => ({ html: stateHtml(item, e), sortValue: GROUPS.indexOf(item.state) }) },
  { key: 'progress', cell: (item, { link }) => ({ html: link(progressText(item)), sortValue: progressRank(item) }) },
  { key: 'causes', cell: causesCell },
  { key: 'branch', cell: (item, { e }) => ({ html: e(branchText(item)), searched: true }) },
]

// Without a link: its identifier takes the focus, to open the popup.
function idCell(item, { e }) {
  const html = identifier(item.id, e, ` tabindex="0" ${DESCRIBED_BY_POPUP}`)

  return { html, sortValue: workItemNumber(item.id), searched: true }
}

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

// What git answered of an awaited delivery, in a companion (`delivery` is null in a project); '' when
// it tells nothing.
function deliveryDetail({ state, awaitingDelivery, delivery }) {
  if (state !== 'done' || !awaitingDelivery) {
    return ''
  }
  if (delivery?.code === 'not-proven') {
    return TEXTS.unprovenDelivery
  }
  if (delivery?.code === 'unverifiable') {
    return TEXTS.unverifiableDelivery(sentence(TEXTS.causes, delivery.cause))
  }
  return ''
}

// The pill of the state, with the detail of the delivery under it, too long to fit in the pill.
function stateHtml(item, e) {
  const detail = deliveryDetail(item)
  const pill = `<span class="pill">${e(detail ? TEXTS.states.done : stateText(item))}</span>`

  return detail ? `${pill} <br><span class="delivery">${e(detail)}</span>` : pill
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

function causesCell(item, { link }) {
  const causes = item.causes.map((cause) => link(sentence(TEXTS.causes, cause.cause, cause)))

  return { html: bulletList(causes), searched: true }
}

function row(item, writers) {
  const { e } = writers
  const filterValues = `data-filter-state="${e(item.state)}" data-filter-epic="${e(item.parent.join(' '))}" data-filter-type="${e(item.type)}"`
  const closed = isClosed(item) ? ' data-closed' : ''

  return rowHtml(item, COLUMNS, `id="${e(rowAnchor(item.id))}" class="state-${e(item.state)}" data-row ${filterValues}${closed}`, writers)
}

// The table with, above it, its counters and filters.
function table(model, writers) {
  const { e } = writers
  if (!model.workItems.length) {
    return `<p>${e(TEXTS.workItems.none)}</p>`
  }
  const rows = inDefaultOrder(model.workItems, model.ready).map((item) => row(item, writers))
  const controls = countersHtml(model.workItems, e) + workItemsFilterBar(model.workItems, e)

  return tableHtml({ columns: COLUMNS, titles: TEXTS.workItems.columns, rows, controls, noResult: TEXTS.workItems.noResult }, e)
}

// Warnings and work in progress of the ready section, or why it is unavailable.
function aboveTable(model, { e, link }, reasonText) {
  const unavailable = model.unavailable.find((entry) => entry.section === 'ready')
  if (unavailable) {
    return `<p>${e(TEXTS.readyUnavailable(reasonText(unavailable.reason)))}</p>`
  }
  const { wip, warnings } = model.ready

  const texts = warnings.map((warning) => link(sentence(TEXTS.warnings, warning.code, warning)))

  return `${bulletList(texts)}<p>${e(TEXTS.wip(wip.count, wip.limit, wip.reached))}</p>`
}

// The body of the section (after its heading). `model` is the model of the overview.
export function workItemsBody(model, { e, link, reasonText }) {
  const writers = { e, link }

  return aboveTable(model, writers, reasonText) + table(model, writers)
}
