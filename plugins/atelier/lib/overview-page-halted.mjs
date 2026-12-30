// The table of the halted work items, in a sub-tab of the section « Incohérences » of the page of the overview
// (FEAT-151). Pure: `e` (escaping) and `link` (escaping, then linking the identifiers) are given by the page,
// which avoids an import cycle; every datum of the model goes through one of them. The age is judged at display:
// the table holds every signed work item, which `markHalted` (overview-script.mjs) sorts out before `startTable`
// (overview-table-script.mjs) reads the `data-` attributes.

import { dayOf } from './overview-page-history.mjs'
import { columnFilterHtml, identifier, identifierRanks, rowHtml, tableHtml, titledChoices, workItemsAttribute } from './overview-page-table.mjs'
import { TEXTS } from './overview-page-texts.mjs'

// The columns of the table, in order (see `tableHtml`). A row is a signed work item of the model.
const COLUMNS = [
  { key: 'id', cell: ({ id }, { link }) => ({ html: identifier(id, link), sortValues: identifierRanks(id) }), sortKeys: ['id', 'number'], centered: true },
  { key: 'lastCommit', cell: lastCommitCell, centered: true },
  { key: 'halted', cell: haltedCell, centered: true },
]

// A work item whose branch is not found (`code`) has no last commit.
function lastCommitCell({ code, lastCommitAt }, { e }) {
  if (code) {
    return { html: '', sortValue: null }
  }
  return { html: `<span class="date">${e(dayOf(lastCommitAt))}</span>`, sortValue: Date.parse(lastCommitAt) }
}

// The script writes the age; the older the last commit, the longer the halt.
function haltedCell({ code, lastCommitAt }, { e }) {
  if (code) {
    return { html: e(TEXTS.problems.notFound), sortValue: null }
  }
  return { html: '<span data-halted-mark></span>', sortValue: -Date.parse(lastCommitAt) }
}

function row(signed, titles, writers) {
  const { e } = writers
  const staleId = signed.code ? '' : ` data-stale-id="${e(signed.id)}"`
  const workItem = workItemsAttribute([[signed.id, titles.get(signed.id)]], e)

  return rowHtml(signed, COLUMNS, `data-row${staleId} ${workItem}`, writers)
}

// The field of the header « Chantier »; a choice that may leave the page names its work item.
function headerField(stale, titles, e) {
  const dated = new Set(stale.filter((signed) => !signed.code).map(({ id }) => id))
  const choices = titledChoices(new Map(stale.map(({ id }) => [id, titles.get(id)])))
  const marked = choices.map(([id, title]) => [id, title, dated.has(id) ? ` data-stale-choice="${e(id)}"` : ''])

  return columnFilterHtml({ key: 'halted', kind: 'workItem', label: TEXTS.problems.haltedColumns.id, choices: marked }, e)
}

function table(stale, workItems, writers) {
  const { e } = writers
  const ownTitles = new Map(workItems.map((item) => [item.id, item.title]))
  const titles = new Map(stale.map(({ id }) => [id, ownTitles.get(id) ?? '']))
  const rows = stale.map((signed) => row(signed, titles, writers))
  const extras = { id: headerField(stale, titles, e) }
  const { haltedColumns, noHaltedResult } = TEXTS.problems

  const html = tableHtml({ columns: COLUMNS, titles: haltedColumns, rows, controls: '', extras, headerFields: true, noResult: noHaltedResult }, e)

  return `<div data-halted-table>${html}</div>`
}

// The sentence of what the table shows, then the table; « Aucun chantier à l’arrêt » takes its place when no work
// item is signed, or, at display, when they all advance. `model` is the model of the overview.
export function haltedHtml({ problems, workItems }, writers) {
  const { e } = writers
  const { stale, staleDays } = problems
  const sentence = `<p>${e(TEXTS.problems.halted(staleDays))}</p>`
  const none = `<p data-halted-none${stale.length ? ' hidden' : ''}>${e(TEXTS.problems.noHalted)}</p>`

  return sentence + none + (stale.length ? table(stale, workItems, writers) : '')
}
