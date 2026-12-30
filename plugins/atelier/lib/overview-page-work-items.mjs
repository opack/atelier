// Section « Chantiers » of the page of the overview (FEAT-143): the single table of the work items and,
// above it, the limit of the work in progress and the warnings of the ready section. Pure: `e` (escaping), `link`
// (escaping, then linking the identifiers) and `reasonText` (the text of a code of unavailability) are
// given by the page, which avoids an import cycle; every datum of the model goes through `e` or `link`.
// No rule of state here: the model gives it. The `data-` attributes are read by `startTable`
// (overview-table-script.mjs) and `startHistoryPanel` (overview-history-script.mjs).

import { byNumber } from './list.mjs'
import { dayOf, HISTORY_PAGE_TEXTS, HISTORY_PANEL_ID, latestActionDate } from './overview-page-history.mjs'
import { rowAnchor } from './overview-page-links.mjs'
import { DESCRIBED_BY_POPUP } from './overview-page-popup.mjs'
import { bulletList, identifier, identifierRanks, identifiersCell, rowHtml, tableHtml, workItemsAttribute } from './overview-page-table.mjs'
import { TEXTS, textOf } from './overview-page-texts.mjs'
import { workItemsControls } from './overview-page-work-items-filters.mjs'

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
  '.pill{display:inline-block;box-sizing:border-box;width:max-content;max-width:7rem;padding:0 .5rem;border-radius:1rem;background:var(--pill);color:var(--pill-text,inherit)}',
].join('')

const CLOSED_STATES = ['done', 'delivered', 'abandoned']
// Groups of the default order: one per state, and the open EPICs between the drafts and the closed ones.
export const GROUPS = ['in-progress', 'ready', 'blocked', 'signed', 'draft', 'open-epic', ...CLOSED_STATES]
// Order of the progress column: the steps of a work item, those of an EPIC, then the unreadable ones;
// within a step, the slice number (below `SLICE_SPAN`).
const STEP_ORDER = ['plan', 'tests', 'build', 'work-item-review', 'reviewed', 'epic-children', 'epic-close', 'epic-abandon', 'unreadable']
const SLICE_SPAN = 1000
// The columns of the table, in order (see `tableHtml`); their titles are `TEXTS.workItems.columns`.
const COLUMNS = [
  { key: 'id', cell: idCell, sortKeys: ['number', 'id'], centered: true },
  { key: 'title', cell: (item, { link }) => ({ html: link(item.title), searched: true }) },
  { key: 'epic', cell: (item, { link }) => ({ ...identifiersCell(item.parent, link), tieValue: item.lot, searched: true }), centered: true },
  { key: 'lot', cell: (item, { e }) => ({ html: e(item.lot ?? ''), sortValue: item.lot }), centered: true },
  { key: 'state', cell: (item, { e }) => ({ html: `<span class="pill">${e(stateText(item))}</span>`, sortValue: GROUPS.indexOf(item.state) }), centered: true },
  // Without the script, the history cannot be opened: the column stays hidden.
  { key: 'history', cell: historyCell, attributes: ' data-history-column hidden' },
  { key: 'progress', cell: (item, { link }) => ({ html: link(progressText(item)), sortValue: progressRank(item) }) },
  { key: 'causes', cell: causesCell },
  { key: 'branch', cell: (item, { e }) => ({ html: e(branchText(item)), searched: true }) },
]

// Without a link: its identifier takes the focus, to open the popup.
function idCell(item, { e }) {
  const html = identifier(item.id, e, ` tabindex="0" ${DESCRIBED_BY_POPUP}`)

  return { html, sortValues: identifierRanks(item.id), searched: true }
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

  const workItem = workItemsAttribute([[item.id, item.title]], e)
  const attributes = `id="${e(rowAnchor(item.id))}" class="state-${e(item.state)}" data-row ${workItem} ${filterValues}${closed}`

  return rowHtml(item, COLUMNS, attributes, writers)
}

// The button that opens the history of the work item, dated by its last action; nothing without one.
function historyCell({ id, lastActionAt }, { e }) {
  if (!lastActionAt) {
    return { html: '', sortValue: null }
  }
  const day = dayOf(lastActionAt)
  const attributes = `data-history="${e(id)}" aria-controls="${HISTORY_PANEL_ID}" aria-expanded="false" aria-label="${e(HISTORY_PAGE_TEXTS.openButton(id, day))}"`

  return { html: `<button type="button" class="date" ${attributes}>${e(day)}</button>`, sortValue: Date.parse(lastActionAt) }
}

// The work items of the model, each with the date of its last action in the window, when it has one.
function withLastAction({ workItems, history }) {
  const datesById = new Map(history.workItems.map((activity) => [activity.id, latestActionDate(activity)]))

  return workItems.map((item) => ({ ...item, lastActionAt: datesById.get(item.id) }))
}

// The table with, above it, its counters and filters.
function table(model, writers) {
  const { e } = writers
  if (!model.workItems.length) {
    return `<p>${e(TEXTS.workItems.none)}</p>`
  }
  const rows = inDefaultOrder(withLastAction(model), model.ready).map((item) => row(item, writers))
  const shownAtOpening = model.workItems.filter((item) => !isClosed(item))
  const controls = workItemsControls(model.workItems, shownAtOpening, e)

  return tableHtml({ columns: COLUMNS, titles: TEXTS.workItems.columns, rows, controls, noResult: TEXTS.workItems.noResult }, e)
}

// Warnings and limit of the work in progress of the ready section, or why it is unavailable.
function aboveTable(model, { e, link }, reasonText) {
  const unavailable = model.unavailable.find((entry) => entry.section === 'ready')
  if (unavailable) {
    return `<p>${e(TEXTS.readyUnavailable(reasonText(unavailable.reason)))}</p>`
  }
  const { wip, warnings } = model.ready

  const texts = warnings.map((warning) => link(sentence(TEXTS.warnings, warning.code, warning)))

  // Without a limit to report, the counters of the table give the work in progress.
  const inProgress = wip.limit === null ? '' : `<p>${e(TEXTS.wip(wip.count, wip.limit, wip.reached))}</p>`

  return bulletList(texts) + inProgress
}

// The body of the section (after its heading). `model` is the model of the overview.
export function workItemsBody(model, { e, link, reasonText }) {
  const writers = { e, link }

  return aboveTable(model, writers, reasonText) + table(model, writers)
}
