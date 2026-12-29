// The table of the relations of the page of the overview (FEAT-151), in the section « Relations », above the
// graph. Pure: `e` (escaping) and `link` (escaping, then linking the identifiers) are given by the page,
// which avoids an import cycle; every datum of the model goes through one of them. The `data-` attributes are
// read by `startTable` (overview-table-script.mjs).

import { filterBarHtml, identifier, identifierRanks, rowHtml, tableHtml, titledChoices, workItemsAttribute } from './overview-page-table.mjs'
import { TEXTS, textOf } from './overview-page-texts.mjs'

// The columns of the table, in order (see `tableHtml`). A row is a relation with what `relationRows` adds.
const COLUMNS = [
  { key: 'source', cell: ({ source }, { link }) => workItemCell(source, identifier(source, link)), sortKeys: ['number', 'id'] },
  { key: 'relation', cell: ({ words }, { e }) => ({ html: e(words), searched: true }) },
  { key: 'target', cell: targetCell, sortKeys: ['number', 'id'] },
]

function workItemCell(id, html) {
  return { html, sortValues: identifierRanks(id), searched: true }
}

// The linked work item, then what is said of it: not found, and the follow-up it was born from.
function targetCell({ target, missing, followUp }, { e, link }) {
  const notFound = missing ? ` (${TEXTS.graphNotFound})` : ''
  const born = followUp ? ` (${TEXTS.followUp(followUp)})` : ''

  return workItemCell(target, identifier(target, link) + e(notFound + born))
}

// The shown relations of `layout` (see `graphLayout`), each with its words and whether its target is not found.
function relationRows({ nodes, edges }) {
  const unknown = new Set(nodes.filter((node) => !node.known).map((node) => node.id))

  return edges.map((edge) => ({ ...edge, words: textOf(TEXTS.relations, edge.relation) ?? edge.relation, missing: unknown.has(edge.target) }))
}

function row(relation, titles, writers) {
  const { e } = writers
  const workItems = [relation.source, relation.target].map((id) => [id, titles.get(id)])
  const attributes = `data-row ${workItemsAttribute(workItems, e)} data-filter-relation="${e(relation.relation)}"`

  return rowHtml(relation, COLUMNS, attributes, writers)
}

// The field proposes the work items of the relations shown; the list, the relations present.
function filterControls(relations, titles) {
  const labels = TEXTS.relationsTable.columns
  const named = relations.flatMap(({ source, target }) => [source, target])
  const present = new Map(relations.map(({ relation, words }) => [relation, words]))

  return {
    workItemField: { key: 'relation', label: labels.source, choices: titledChoices(new Map(named.map((id) => [id, titles.get(id)]))) },
    lists: [{ key: 'relation', label: labels.relation, choices: [...present] }],
  }
}

// The table of the relations of `layout`, under the `id` by which the graph refers to it. `model` is the
// model of the overview.
export function relationsTableHtml(layout, model, writers, id) {
  const { e } = writers
  const relations = relationRows(layout)
  const ownTitles = new Map(model.workItems.map((item) => [item.id, item.title]))
  // A work item that is not found has no title.
  const titles = new Map(layout.nodes.map((node) => [node.id, ownTitles.get(node.id) ?? '']))
  const rows = relations.map((relation) => row(relation, titles, writers))
  const controls = filterBarHtml(filterControls(relations, titles), e)
  const { columns, noResult } = TEXTS.relationsTable

  return tableHtml({ columns: COLUMNS, titles: columns, rows, controls, noResult, id }, e)
}
