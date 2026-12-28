// Section « Suites ouvertes » of the page of the overview (FEAT-143): the table of the follow-ups. Pure:
// `e` (escaping) and `link` (escaping, then linking the identifiers) are given by the page, which avoids an
// import cycle; every datum of the model goes through one of them. The `data-` attributes are read by
// `startTable` (overview-table-script.mjs).

import { workItemNumber } from './identifiers.mjs'
import { rowAnchor } from './overview-page-links.mjs'
import { bulletList, filterBarHtml, identifier, identifierChoices, identifiersCell, rowHtml, tableHtml } from './overview-page-table.mjs'
import { TEXTS, textOf } from './overview-page-texts.mjs'
import { followUpReference } from './relations.mjs'

// The text takes the largest part of the width; the state keeps enough of it for the names of branches, so
// that the height of a row comes from its text.
// The state rule is tied to the text column, which only this table has: the work items also have a state one.
export const FOLLOW_UPS_STYLE = 'th[data-column=text]{width:45%}th[data-column=text]~th[data-column=state]{width:25%}'

// Below this number, the follow-ups of one work item are told apart in the rank of a reference.
const FOLLOW_UP_SPAN = 1000

const stateLabel = (state) => textOf(TEXTS.followUps.states, state) ?? state

// The columns of the table, in order (see `tableHtml`). A row is a follow-up with the parents of its origin.
const COLUMNS = [
  { key: 'id', cell: (followUp, { e }) => ({ html: identifier(followUp.id, e), sortValue: referenceRank(followUp.id), searched: true }) },
  { key: 'origin', cell: (followUp, { link }) => identifiersCell([followUp.origin], link) },
  { key: 'epic', cell: (followUp, { link }) => identifiersCell(followUp.epics, link) },
  { key: 'text', cell: (followUp, { link }) => ({ html: link(followUp.text), searched: true }) },
  { key: 'state', cell: stateCell },
  { key: 'closedAt', cell: closedAtCell },
]

// By the number of the work item, then by the number of the follow-up: F2 before F10.
function referenceRank(id) {
  const reference = followUpReference(id)
  if (!reference) {
    return null
  }
  const [workItemId, followUpId] = reference

  return workItemNumber(workItemId) * FOLLOW_UP_SPAN + Number(followUpId.slice(1))
}

// The state and, for a resumed follow-up, the work items that resume it with their branches.
function stateCell(followUp, { e, link }) {
  const items = followUp.by.map((citer) => {
    const branches = citer.branches.length ? citer.branches.join(', ') : TEXTS.followUps.referenceBranchOnly
    return TEXTS.followUps.citer(identifier(citer.id, link), e(branches))
  })

  return {
    html: `${e(stateLabel(followUp.state))} ${bulletList(items)}`,
    sortValue: Object.keys(TEXTS.followUps.states).indexOf(followUp.state),
  }
}

function closedAtCell({ closedAt }, { e }) {
  const time = Date.parse(closedAt)
  const date = closedAt || TEXTS.followUps.dateUnknown

  return { html: `<span class="date">${e(date)}</span>`, sortValue: Number.isNaN(time) ? null : time }
}

function row(followUp, writers) {
  const { e } = writers
  const attributes = `id="${e(rowAnchor(followUp.id))}" data-row data-filter-origin="${e(followUp.origin)}" data-filter-epic="${e(followUp.epics.join(' '))}" data-filter-state="${e(followUp.state)}"`

  return rowHtml(followUp, COLUMNS, attributes, writers)
}

// The lists of the filter bar: the origins and the EPICs present, by number, and the states present.
function filterLists(followUps) {
  const titles = TEXTS.followUps.columns
  const presentStates = new Set(followUps.map((followUp) => followUp.state))
  const states = Object.entries(TEXTS.followUps.states).filter(([state]) => presentStates.has(state))

  return [
    { key: 'origin', label: titles.origin, choices: identifierChoices(followUps.map((followUp) => followUp.origin)) },
    { key: 'epic', label: titles.epic, choices: identifierChoices(followUps.flatMap((followUp) => followUp.epics)) },
    { key: 'state', label: titles.state, choices: states },
  ]
}

// The follow-ups of the model, each with `epics`: the parents of its origin, none when it is not in the model.
function withEpics({ followUps, workItems }) {
  const parents = new Map(workItems.map((item) => [item.id, item.parent]))

  return followUps.map((followUp) => ({ ...followUp, epics: parents.get(followUp.origin) ?? [] }))
}

function table(model, writers) {
  const { e } = writers
  const followUps = withEpics(model)
  const rows = followUps.map((followUp) => row(followUp, writers))
  const controls = filterBarHtml({ lists: filterLists(followUps) }, e)

  return tableHtml({ columns: COLUMNS, titles: TEXTS.followUps.columns, rows, controls, noResult: TEXTS.followUps.noResult }, e)
}

// The whole section: its heading gives the number of follow-ups.
export function followUpsSection(model, { e, link }) {
  const count = model.followUps.length
  const body = count ? table(model, { e, link }) : `<p>${e(TEXTS.followUps.none)}</p>`

  return `<section><h2>${e(TEXTS.followUps.title(count))}</h2>${body}</section>`
}
