// Section « Chantiers » of the page of the overview (FEAT-143): the single table of the work items and,
// above it, the work in progress and the warnings of the ready section. Pure: `escape` and `reasonText`
// (the text of a code of unavailability) are given by the page, which avoids an import cycle. Every
// datum of the model goes through `escape`. No rule of state here: the model gives it.

import { byNumber } from './list.mjs'
import { TEXTS, textOf } from './overview-page-texts.mjs'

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
].join('')

const CLOSED_STATES = ['done', 'delivered', 'abandoned']
// Groups of the default order: one per state, and the open EPICs between the drafts and the closed ones.
const GROUPS = ['in-progress', 'ready', 'blocked', 'signed', 'draft', 'open-epic', ...CLOSED_STATES]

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

// The `<ul>` of `texts`, escaped here; nothing without one.
function bulletList(texts, e) {
  return texts.length ? `<ul>${texts.map((text) => `<li>${e(text)}</li>`).join('')}</ul>` : ''
}

// An identifier never breaks at its hyphen in a narrow column.
function identifier(id, e) {
  return `<span class="identifier">${e(id)}</span>`
}

function row(item, e) {
  const causes = item.causes.map((cause) => sentence(TEXTS.causes, cause.cause, cause))
  const cells = [
    identifier(item.id, e),
    e(item.title),
    item.parent.map((id) => identifier(id, e)).join(', '),
    e(item.lot ?? ''),
    `<span class="pill">${e(stateText(item))}</span>`,
    e(progressText(item)),
    bulletList(causes, e),
    e(branchText(item)),
  ]
  return `<tr class="state-${e(item.state)}">${cells.map((html) => `<td>${html}</td>`).join('')}</tr>`
}

function table(model, e) {
  if (!model.workItems.length) {
    return `<p>${e(TEXTS.noWorkItems)}</p>`
  }
  const heads = TEXTS.columns.map((head) => `<th scope="col">${e(head)}</th>`)
  const rows = inDefaultOrder(model.workItems, model.ready).map((item) => row(item, e))

  return `<table><thead><tr>${heads.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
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
