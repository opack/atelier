// Section « Suites ouvertes » of the page of the overview (FEAT-143): the table of the follow-ups. Pure:
// `e` (escaping) and `link` (escaping, then linking the identifiers) are given by the page, which avoids an
// import cycle; every datum of the model goes through one of them. The `data-` attributes are read by
// `startTable` (overview-table-script.mjs).

import { rowAnchor } from './overview-page-links.mjs'
import { bulletList, countersHtml, filterBarHtml, identifier, identifierChoices, identifierRanks, identifiersCell, rowHtml, tableHtml, titledChoices, workItemsAttribute } from './overview-page-table.mjs'
import { TEXTS, textOf } from './overview-page-texts.mjs'
import { GROUPS } from './overview-page-work-items.mjs'
import { followUpReference } from './relations.mjs'

// The text takes the largest part of the width. A row and its pill take the colors of its state, those of
// the table of the work items; "Ouverte" is the one state that no work item has: its color is given here.
export const FOLLOW_UPS_STYLE = [
  'th[data-column=text]{width:55%}',
  '.state-open{--pill:#ffd0a8}',
].join('')

// Above any follow-up number, so that the work item comes first in the rank of a reference.
const FOLLOW_UP_SPAN = 1000
// Order of the states when sorted: the open ones, then the order of the table of the work items.
const STATE_ORDER = ['open', ...GROUPS]

// The columns of the table, in order (see `tableHtml`). A row is a follow-up with what `withOrigins` adds.
const COLUMNS = [
  { key: 'id', cell: referenceCell, sortKeys: ['number', 'id'], centered: true },
  { key: 'epic', cell: (followUp, { link }) => ({ ...identifiersCell(followUp.epics, link), tieValue: followUp.lot }), centered: true },
  { key: 'text', cell: (followUp, { link }) => ({ html: link(followUp.text), searched: true }) },
  { key: 'state', cell: stateCell, centered: true },
  { key: 'created', cell: createdCell, centered: true },
]

// The ranks of a reference by sort key (see `identifierRanks`), F2 before F10.
function referenceRanks(id) {
  const reference = followUpReference(id)
  if (!reference) {
    return { number: null, id: null }
  }
  const [workItemId, followUpId] = reference
  const ranks = identifierRanks(workItemId)
  const rankOf = (workItemRank) => workItemRank * FOLLOW_UP_SPAN + Number(followUpId.slice(1))

  return { number: rankOf(ranks.number), id: rankOf(ranks.id) }
}

// The reference of the follow-up (`TEC-1/F2`), where the part of its work item leads to that one.
function referenceCell({ id }, { e, link }) {
  const slash = id.lastIndexOf('/')
  const html = identifier(id, () => link(id.slice(0, slash)) + e(id.slice(slash)))

  return { html, sortValues: referenceRanks(id), searched: true }
}

// A follow-up is born with the report of its work item: the date of its closing.
function createdCell({ closedAt }, { e }) {
  const time = Date.parse(closedAt)

  return { html: `<span class="date">${e(closedAt || TEXTS.followUps.dateUnknown)}</span>`, sortValue: Number.isNaN(time) ? null : time }
}

// A state as the table of the work items shows it, with the same colors.
function pill(state, e) {
  return `<span class="pill state-${e(state)}">${e(textOf(TEXTS.followUps.states, state) ?? state)}</span>`
}

// The state, then the work item that resumes the follow-up; with several, a list where each has its state.
function stateCell({ state, by }, { e, link }) {
  const citers = by.length > 1
    ? bulletList(by.map((citer) => `${identifier(citer.id, link)} ${pill(citer.state, e)}`))
    : by.map((citer) => identifier(citer.id, link)).join('')

  return { html: `${pill(state, e)} ${citers}`, sortValue: STATE_ORDER.indexOf(state) }
}

function row(followUp, writers) {
  const { e } = writers
  const workItem = workItemsAttribute([[followUp.origin, followUp.originTitle]], e)
  const attributes = `id="${e(rowAnchor(followUp.id))}" class="state-${e(followUp.state)}" data-row ${workItem} data-filter-epic="${e(followUp.epics.join(' '))}" data-filter-state="${e(followUp.state)}"`

  return rowHtml(followUp, COLUMNS, attributes, writers)
}

// One counter by state present, in the order of the states.
function stateCounters(followUps, e) {
  const values = followUps.map((followUp) => followUp.state)
  const choices = Object.entries(TEXTS.followUps.states).filter(([state]) => values.includes(state))

  return countersHtml({ key: 'state', label: TEXTS.followUps.columns.state, choices, values, colors: 'state' }, e)
}

// The field of the origin proposes the origins present, by number, each with its title; the list, the EPICs
// present, by number.
function filterControls(followUps) {
  const originTitles = new Map(followUps.map((followUp) => [followUp.origin, followUp.originTitle]))
  const epics = identifierChoices(followUps.flatMap((followUp) => followUp.epics))

  return {
    workItemField: { key: 'origin', label: TEXTS.followUps.originField, choices: titledChoices(originTitles) },
    lists: [{ key: 'epic', label: TEXTS.followUps.columns.epic, choices: epics }],
  }
}

// The follow-ups of the model, each with what its origin gives: `epics`, its parents, its `lot` and
// `originTitle`; none, null and '' when it is not in the model.
function withOrigins({ followUps, workItems }) {
  const itemsById = new Map(workItems.map((item) => [item.id, item]))

  return followUps.map((followUp) => {
    const origin = itemsById.get(followUp.origin)
    return { ...followUp, epics: origin?.parent ?? [], lot: origin?.lot ?? null, originTitle: origin?.title ?? '' }
  })
}

function table(model, writers) {
  const { e } = writers
  const followUps = withOrigins(model)
  const rows = followUps.map((followUp) => row(followUp, writers))
  const controls = stateCounters(followUps, e) + filterBarHtml(filterControls(followUps), e)

  return tableHtml({ columns: COLUMNS, titles: TEXTS.followUps.columns, rows, controls, noResult: TEXTS.followUps.noResult }, e)
}

// The content of the section: its heading gives the number of follow-ups.
export function followUpsContent(model, { e, link }) {
  const count = model.followUps.length
  const body = count ? table(model, { e, link }) : `<p>${e(TEXTS.followUps.none)}</p>`

  return `<h2>${e(TEXTS.followUps.title(count))}</h2>${body}`
}
