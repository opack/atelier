// Section « Suites ouvertes » of the page of the overview (FEAT-143): the table of the follow-ups. Pure:
// `e` (escaping) and `link` (escaping, then linking the identifiers) are given by the page, which avoids an
// import cycle; every datum of the model goes through one of them. The `data-` attributes are read by
// `startTable` (overview-table-script.mjs).

import { rowAnchor } from './overview-page-links.mjs'
import { bulletList, citedField, columnFilterHtml, countersHtml, filterBarHtml, identifier, identifierRanks, identifiersCell, namedAttribute, namedItems, rowHtml, tableHtml, titledChoices } from './overview-page-table.mjs'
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
  { key: 'id', cell: referenceCell, sortKeys: ['id', 'number'], centered: true },
  { key: 'epic', cell: (followUp, { link }) => ({ ...identifiersCell(followUp.epics, link), tieValue: followUp.lot }), centered: true },
  { key: 'text', cell: (followUp, { link }) => ({ html: link(followUp.text), searched: true }) },
  { key: 'state', cell: stateCell, centered: true },
  { key: 'by', cell: citersCell, sortKeys: ['id', 'number'], centered: true },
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

// The state, in a pill as the table of the work items shows it, with the same colors.
function stateCell({ state }, { e }) {
  const text = textOf(TEXTS.followUps.states, state) ?? state

  return { html: `<span class="pill state-${e(state)}">${e(text)}</span>`, sortValue: STATE_ORDER.indexOf(state) }
}

const citersOf = ({ by }) => by.map((citer) => citer.id)

// The work items that resume the follow-up, sorted by the first one; a list when there are several.
function citersCell({ by }, { link }) {
  const citers = by.map((citer) => identifier(citer.id, link))
  const html = citers.length > 1 ? bulletList(citers) : citers.join('')
  const sortValues = by.length ? identifierRanks(by[0].id) : { number: null, id: null }

  return { html, sortValues }
}

function row(followUp, titles, writers) {
  const { e } = writers
  const named = { workItem: [[followUp.origin, followUp.originTitle]], epic: namedItems(followUp.epics, titles), citer: namedItems(citersOf(followUp), titles) }
  const attributes = `id="${e(rowAnchor(followUp.id))}" class="state-${e(followUp.state)}" data-row ${namedAttribute(named, e)} data-filter-state="${e(followUp.state)}"`

  return rowHtml(followUp, COLUMNS, attributes, writers)
}

// One counter by state present, in the order of the states.
function stateCounters(followUps, e) {
  const values = followUps.map((followUp) => followUp.state)
  const choices = Object.entries(TEXTS.followUps.states).filter(([state]) => values.includes(state))

  return countersHtml({ key: 'state', label: TEXTS.followUps.columns.state, choices, values, colors: 'state' }, e)
}

// The fields of the headers, by column key: that of the origin proposes the origins present, by number, each
// with its title; « EPIC », the EPICs of the rows; « Traitée par », the work items that resume one.
function headerFields(followUps, titles, e) {
  const originTitles = new Map(followUps.map((followUp) => [followUp.origin, followUp.originTitle]))
  const originField = { key: 'origin', kind: 'workItem', label: TEXTS.followUps.originField, choices: titledChoices(originTitles) }
  const epics = followUps.flatMap((followUp) => followUp.epics)
  const epicField = { key: 'origin-epic', kind: 'epic', label: TEXTS.followUps.columns.epic }
  const citers = followUps.flatMap(citersOf)
  const citerField = { key: 'origin-citer', kind: 'citer', label: TEXTS.followUps.columns.by }

  return {
    id: columnFilterHtml(originField, e),
    epic: columnFilterHtml(citedField(epicField, epics, titles), e),
    by: columnFilterHtml(citedField(citerField, citers, titles), e),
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
  const titles = new Map(model.workItems.map((item) => [item.id, item.title]))
  const rows = followUps.map((followUp) => row(followUp, titles, writers))
  const controls = stateCounters(followUps, e) + filterBarHtml({}, e)
  const extras = headerFields(followUps, titles, e)

  return tableHtml({ columns: COLUMNS, titles: TEXTS.followUps.columns, rows, controls, extras, headerFields: true, noResult: TEXTS.followUps.noResult }, e)
}

// The content of the section: its heading gives the number of follow-ups.
export function followUpsContent(model, { e, link }) {
  const count = model.followUps.length
  const body = count ? table(model, { e, link }) : `<p>${e(TEXTS.followUps.none)}</p>`

  return `<h2>${e(TEXTS.followUps.title(count))}</h2>${body}`
}
