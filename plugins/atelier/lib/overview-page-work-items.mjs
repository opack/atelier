// Section « Chantiers » of the page of the overview (FEAT-143): the single table of the work items and,
// above it, the limit of the work in progress and the warnings of the ready section. Pure: `e` (escaping), `link`
// (escaping, then linking the identifiers) and `reasonText` (the text of a code of unavailability) are
// given by the page, which avoids an import cycle; every datum of the model goes through `e` or `link`.
// No rule of state here: the model gives it. The `data-` attributes are read by `startTable`
// (overview-table-script.mjs), `startHistoryPanel` (overview-history-script.mjs) and `startFavorites`
// (overview-favorites-script.mjs).

import { isKnownField } from './spec-fields.mjs'
import { byNumber } from './list.mjs'
import { dayOf, HISTORY_PAGE_TEXTS, HISTORY_PANEL_ID, historyWindowHtml, latestActionDate } from './overview-page-history.mjs'
import { rowAnchor, urlPathOf } from './overview-page-links.mjs'
import { DESCRIBED_BY_POPUP } from './overview-page-popup.mjs'
import { bulletList, identifier, identifierRanks, identifiersCell, namedAttribute, namedItems, rowHtml, tableHtml, titlesById } from './overview-page-table.mjs'
import { TEXTS, textOf } from './overview-page-texts.mjs'
import { citedByCauses, CLOSED_STATES, stateValues, workItemsControls, workItemsHeaderFields } from './overview-page-work-items-filters.mjs'

// Row and pill colors of each state, then the rules applying them: ready and blocked stand out, the
// closed ones are grey.
export const WORK_ITEMS_STYLE = [
  '.state-ready{--row:#e3f5e5;--pill:#1b6e2e;--pill-text:#fff;--badge:#00390f}',
  '.state-blocked{--row:#fde5e3;--pill:#b3261e;--pill-text:#fff;--badge:#660000}',
  '.state-in-progress{--row:#eef4fd;--pill:#c9dcfa}',
  '.state-signed{--row:#f5f1fc;--pill:#ddd1f5}',
  '.state-draft{--row:#fffae6;--pill:#ffe999}',
  '.state-done,.state-delivered,.state-abandoned{--row:#f2f2f2;--pill:#dcdcdc;color:#4d4d4d}',
  'tr[class]{background:var(--row)}',
  '.delivery{display:inline-block;width:max-content;max-width:14rem}',
  '.pill{display:inline-block;box-sizing:border-box;width:max-content;max-width:7rem;padding:0 .5rem;border-radius:1rem;background:var(--pill);color:var(--pill-text,inherit)}',
  // The star of a work item is drawn by its style: hollow and grey, then full once chosen, in the gold of
  // `TABLE_STYLE`. Its column is as narrow as it can be.
  'th[data-column=favorite],td:has(>.star){padding-inline:.25rem}',
  '.star{font-size:1.5rem;line-height:1;background:none;border:0;padding:0;cursor:pointer}',
  '.star:disabled{cursor:default}',
  '.star::before{content:"\\2606";color:#767676}',
  '.star[aria-pressed=true]::before{content:"\\2605"}',
  // The title of the column of the stars is a star; its text is kept, unseen.
  '.star-title>span{font-size:0}',
  '.star-title>span::before{content:"\\2605";font-size:1.25rem}',
  // Its column is narrow: the sort arrow touches the star, to stay within the cell.
  '.star-title[data-sort]::after{margin-left:0}',
  // The window of the history sits under the title of its column.
  '.window{display:block;white-space:nowrap;font-weight:normal;font-size:.85em}',
  '.cause+.cause{margin-top:.25rem}',
].join('')

// Groups of the default order: one per state, and the open EPICs between the drafts and the closed ones.
export const GROUPS = ['in-progress', 'ready', 'blocked', 'signed', 'draft', 'open-epic', ...CLOSED_STATES]
// Order of the progress column: the steps of a work item, those of an EPIC, then the unreadable ones;
// within a step, the slice number (below `SLICE_SPAN`).
const STEP_ORDER = ['plan', 'tests', 'build', 'work-item-review', 'reviewed', 'epic-children', 'epic-close', 'epic-abandon', 'plan-unreadable', 'unreadable']
const SLICE_SPAN = 1000
// The columns of the table, in order (see `tableHtml`); their titles are `TEXTS.workItems.columns`.
const COLUMNS = [
  { key: 'favorite', cell: favoriteCell, centered: true, starTitle: true },
  { key: 'id', cell: idCell, sortKeys: ['id', 'number'], centered: true },
  { key: 'title', cell: (item, { link }) => ({ html: link(item.title), searched: true }) },
  { key: 'epic', cell: (item, { link }) => ({ ...identifiersCell(item.parent, link), tieValue: item.lot, searched: true }), centered: true },
  { key: 'lot', cell: (item, { e }) => ({ html: e(item.lot ?? ''), sortValue: item.lot }), centered: true },
  { key: 'state', cell: (item, { e }) => ({ html: stateHtml(item, e), sortValue: GROUPS.indexOf(item.state) }), centered: true },
  // Without the script, the history cannot be opened: the column stays hidden.
  { key: 'history', cell: historyCell, centered: true, attributes: ' data-history-column hidden' },
  { key: 'progress', cell: (item, { link }) => ({ html: link(progressText(item)), sortValue: progressRank(item) }) },
  { key: 'causes', cell: causesCell, sortKeys: ['id', 'number'] },
  { key: 'branch', cell: branchCell },
  { key: 'documents', cell: documentsCell, unsorted: true, centered: true },
]

// The star of the work item, sorted as that of no favorite: the script, which knows them, says which ones are.
function favoriteCell({ id }, { e }) {
  return { html: `<button type="button" class="star" data-favorite="${e(id)}" aria-pressed="false" aria-label="${e(TEXTS.workItems.favorite(id))}" disabled></button>`, sortValue: 1 }
}

// Without a link, the identifier takes the focus, to open the popup.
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

function unreadableText({ step, unreadable: { key, value } }) {
  return isKnownField(key)
    ? TEXTS.unreadableStep(stepLabel(step), key, value)
    : TEXTS.unknownKeyStep(stepLabel(step), key)
}

// What git answered of an awaited delivery, in a companion (`delivery` is null in a project); '' when
// it tells nothing.
function deliveryDetail({ delivery }) {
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
    return unreadableText(item)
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

// The name of the branch, which tells on hover where the shown version was read when it is not in the current
// tree; without a name, that place is shown.
function branchCell({ branch, location }, { e }) {
  if (branch && location) {
    return { html: `<span title="${e(TEXTS.readFrom(location))}">${e(branch)}</span>`, searched: true }
  }
  const shownIn = location ? TEXTS.shownIn(location) : ''

  return { html: e(branch || shownIn), searched: true }
}

// The links to the review and to the report of the work item, those that exist. `documentsBase`: the address
// of the root of the repository of the documents, seen from the page.
function documentsCell({ documents }, { e, documentsBase }) {
  const links = Object.entries(TEXTS.documents)
    .filter(([key]) => documents[key])
    .map(([key, text]) => `<a href="${e(documentsBase + urlPathOf(documents[key]))}" target="_blank" rel="noopener">${e(text)}</a>`)

  return { html: links.join(' ') }
}

// The sentence of `code` in a dictionary of `TEXTS`, written from `datum` when it speaks of it; the
// code itself when it is unknown.
function sentence(dictionary, code, datum) {
  const text = textOf(dictionary, code) ?? code
  return typeof text === 'function' ? text(datum) : text
}

function causesCell(item, { link }) {
  const causes = item.causes.map((cause) => link(sentence(TEXTS.causes, cause.cause, cause)))

  // A line by cause; the space keeps their words apart in the searched text.
  const lines = causes.map((cause) => `<div class="cause">${cause}</div>`)

  // Sorted by the first work item that the causes cite.
  return { html: lines.join(' '), sortValues: identifierRanks(citedByCauses(item)[0]), searched: true }
}

function row(item, titles, writers) {
  const { e } = writers
  const filterValues = `data-filter-favorite="" data-filter-state="${e(stateValues(item).join(' '))}" data-filter-type="${e(item.type)}"`
  const named = { workItem: [[item.id, item.title]], epic: namedItems(item.parent, titles), cause: namedItems(citedByCauses(item), titles) }
  const attributes = `id="${e(rowAnchor(item.id))}" class="state-${e(item.state)}" data-row ${namedAttribute(named, e)} ${filterValues}`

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
  const titles = titlesById(model.workItems)
  const rows = inDefaultOrder(withLastAction(model), model.ready).map((item) => row(item, titles, writers))
  const controls = workItemsControls(model.workItems, e)
  const extras = { ...workItemsHeaderFields(model.workItems, titles, e), history: historyWindowHtml(model.history, writers) }

  return tableHtml({ columns: COLUMNS, titles: TEXTS.workItems.columns, rows, controls, extras, noResult: TEXTS.workItems.noResult }, e)
}

// Warnings and limit of the work in progress of the ready section, or why it is unavailable.
function aboveTable(model, { e, link, reasonText }) {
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
export function workItemsBody(model, writers) {
  return aboveTable(model, writers) + table(model, writers)
}
