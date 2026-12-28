// Section « Suites ouvertes » of the page of the overview (FEAT-143): the table of the follow-ups. Pure:
// `e` (escaping) and `link` (escaping, then linking the identifiers) are given by the page, which avoids an
// import cycle; every datum of the model goes through one of them. The `data-` attributes are read by
// `startTable` (overview-table-script.mjs).

import { rowAnchor } from './overview-page-links.mjs'
import { bulletList, filterBarHtml, identifier, identifierChoices, identifierRanks, identifiersCell, rowHtml, tableHtml } from './overview-page-table.mjs'
import { TEXTS, textOf } from './overview-page-texts.mjs'
import { GROUPS } from './overview-page-work-items.mjs'
import { followUpReference } from './relations.mjs'

// The text takes the largest part of the width. The date of closing sits under its origin. "Ouverte" is the
// one state that no work item has: its color is given here.
export const FOLLOW_UPS_STYLE = [
  'th[data-column=text]{width:55%}',
  '.closed-at{display:block}',
  '.state-open{--pill:#ffd0a8}',
].join('')

// Above any follow-up number, so that the work item comes first in the rank of a reference.
const FOLLOW_UP_SPAN = 1000
// Order of the states when sorted: the open ones, then the order of the table of the work items.
const STATE_ORDER = ['open', ...GROUPS]

// The columns of the table, in order (see `tableHtml`). A row is a follow-up with what `withOrigins` adds.
const COLUMNS = [
  { key: 'id', cell: (followUp, { e }) => ({ html: identifier(followUp.id, e), sortValues: referenceRanks(followUp.id), searched: true }), sortKeys: ['number', 'id'] },
  { key: 'origin', cell: originCell, sortKeys: ['number', 'id', 'closed'] },
  { key: 'epic', cell: (followUp, { link }) => ({ ...identifiersCell(followUp.epics, link), tieValue: followUp.lot }) },
  { key: 'text', cell: (followUp, { link }) => ({ html: link(followUp.text), searched: true }) },
  { key: 'state', cell: stateCell },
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

// The origin and, under it, the date of its closing.
function originCell({ origin, closedAt }, { e, link }) {
  const time = Date.parse(closedAt)
  const closing = closedAt ? TEXTS.followUps.closedAt(closedAt) : TEXTS.followUps.dateUnknown

  return {
    html: `${identifier(origin, link)} <span class="date closed-at">${e(closing)}</span>`,
    sortValues: { ...identifierRanks(origin), closed: Number.isNaN(time) ? null : time },
  }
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
  const attributes = `id="${e(rowAnchor(followUp.id))}" data-row data-origin="${e(followUp.origin)}" data-origin-title="${e(followUp.originTitle)}" data-filter-epic="${e(followUp.epics.join(' '))}" data-filter-state="${e(followUp.state)}"`

  return rowHtml(followUp, COLUMNS, attributes, writers)
}

// The field of the origin proposes the origins present, by number, each with its title; the lists, the EPICs
// present, by number, and the states present.
function filterControls(followUps) {
  const titles = TEXTS.followUps.columns
  const originTitles = new Map(followUps.map((followUp) => [followUp.origin, followUp.originTitle]))
  const origins = identifierChoices([...originTitles.keys()]).map(([id]) => [id, originTitles.get(id)])
  const presentStates = new Set(followUps.map((followUp) => followUp.state))
  const states = Object.entries(TEXTS.followUps.states).filter(([state]) => presentStates.has(state))

  return {
    originField: { label: titles.origin, choices: origins },
    lists: [
      { key: 'epic', label: titles.epic, choices: identifierChoices(followUps.flatMap((followUp) => followUp.epics)) },
      { key: 'state', label: titles.state, choices: states },
    ],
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
  const controls = filterBarHtml(filterControls(followUps), e)

  return tableHtml({ columns: COLUMNS, titles: TEXTS.followUps.columns, rows, controls, noResult: TEXTS.followUps.noResult }, e)
}

// The whole section: its heading gives the number of follow-ups.
export function followUpsSection(model, { e, link }) {
  const count = model.followUps.length
  const body = count ? table(model, { e, link }) : `<p>${e(TEXTS.followUps.none)}</p>`

  return `<section><h2>${e(TEXTS.followUps.title(count))}</h2>${body}</section>`
}
