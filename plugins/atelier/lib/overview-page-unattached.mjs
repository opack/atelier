// The table of what has no work item, in a sub-tab of the section « Incohérences » of the page of the overview
// (FEAT-151): the commits and the bypasses of the history that are attached to none. Pure: `e` (escaping) and
// `link` (escaping, then linking the identifiers) are given by the page, which avoids an import cycle; every
// datum of the model goes through one of them. The `data-` attributes are read by `startTable`
// (overview-table-script.mjs).

import { dayOf, HISTORY_PAGE_TEXTS } from './overview-page-history.mjs'
import { countersHtml, filterBarHtml, rowHtml, tableHtml } from './overview-page-table.mjs'
import { TEXTS } from './overview-page-texts.mjs'
import { readNumberRegistrySubject } from './registry.mjs'

// The columns of the table, in order (see `tableHtml`); only the date sorts it. A row is what `rowsOf` gives.
const COLUMNS = [
  { key: 'date', cell: dateCell, centered: true },
  { key: 'kind', cell: kindCell, unsorted: true, centered: true },
  { key: 'commit', cell: ({ hash }, { e }) => ({ html: e(hash.slice(0, 7)), searched: true }), unsorted: true, centered: true },
  { key: 'description', cell: ({ description }, { link }) => ({ html: link(description), searched: true }), unsorted: true },
  { key: 'author', cell: ({ author }, { e }) => ({ html: e(author), searched: true }), unsorted: true, centered: true },
]

function dateCell({ committedAt }, { e }) {
  return { html: `<span class="date">${e(dayOf(committedAt))}</span>`, sortValue: Date.parse(committedAt) }
}

function kindCell({ kind }, { e }) {
  return { html: `<span class="pill kind-${e(kind)}">${e(HISTORY_PAGE_TEXTS.kinds[kind])}</span>`, searched: true }
}

// A reservation is read as what it reserves, any other commit as its subject.
function commitDescription(subject) {
  const reservation = readNumberRegistrySubject(subject)

  return reservation ? HISTORY_PAGE_TEXTS.workItem(reservation.id, reservation.title) : subject
}

// The bypasses, described by their reasons, and the commits, the most recent first.
function rowsOf({ unattachedBypasses, unattachedCommits }) {
  const bypasses = unattachedBypasses.map(({ commit, reasons }) => ({ ...commit, kind: 'bypass', description: reasons.join(' ; ') }))
  const commits = unattachedCommits.map((commit) => ({ ...commit, description: commitDescription(commit.subject) }))

  return [...bypasses, ...commits].sort((a, b) => Date.parse(b.committedAt) - Date.parse(a.committedAt))
}

function row(unattached, writers) {
  return rowHtml(unattached, COLUMNS, `data-row data-filter-kind="${writers.e(unattached.kind)}"`, writers)
}

// One counter by type present, in the order of the types.
function kindCounters(rows, e) {
  const values = rows.map(({ kind }) => kind)
  const choices = Object.entries(HISTORY_PAGE_TEXTS.kinds).filter(([kind]) => values.includes(kind))

  return countersHtml({ key: 'kind', label: HISTORY_PAGE_TEXTS.unattachedColumns.kind, choices, values, colors: 'kind' }, e)
}

// The sentence of what the table shows, then the table; without a row, the sentence that says so. `model` is
// the model of the overview.
export function unattachedHistoryHtml(model, writers) {
  const { e } = writers
  const unattached = rowsOf(model.history)
  const sentence = `<p>${e(TEXTS.history.unattached(model.history.historyDays))}</p>`
  if (!unattached.length) {
    return `${sentence}<p>${e(TEXTS.history.nothingUnattached)}</p>`
  }
  const rows = unattached.map((one) => row(one, writers))
  const controls = kindCounters(unattached, e) + filterBarHtml({}, e)
  const table = tableHtml({ columns: COLUMNS, titles: TEXTS.history.unattachedColumns, rows, controls, noResult: TEXTS.history.noUnattached }, e)

  return sentence + table
}
