// The table of the relations of the page of the overview (FEAT-151), in the section « Relations », above the
// graph. Pure: `e` (escaping) and `link` (escaping, then linking the identifiers) are given by the page,
// which avoids an import cycle; every datum of the model goes through one of them. The `data-` attributes are
// read by `startTable` (overview-table-script.mjs).

import { citedField, columnFilterHtml, countersHtml, filterBarHtml, identifier, identifierRanks, namedAttribute, namedItems, rowHtml, tableHtml } from './overview-page-table.mjs'
import { TEXTS, textOf } from './overview-page-texts.mjs'

// One color per relation: that of its pills (`--pill`), of its rows (`--row`) and of its lines in the graph
// (`--line`, dark enough on white). A relation is always written too.
export const RELATIONS_STYLE = [
  '.relation-parent{--pill:#ddd0f7;--row:#f7f3fd;--line:#7a4fd0}',
  '.relation-depends-on{--pill:#ffd2ab;--row:#fff5ec;--line:#d9660a}',
  '.relation-origin{--pill:#b5e6e0;--row:#effaf8;--line:#0f8a7e}',
  '.relation-replaces{--pill:#f8c6dc;--row:#fdf1f6;--line:#c2317a}',
  '.pill[class*=relation-]{max-width:none}',
  'line[class]{stroke:var(--line,#444)}',
  'marker path[class]{fill:var(--line,#444)}',
].join('')

// The columns of the table, in order (see `tableHtml`). A row is a relation with what `relationRows` adds.
const COLUMNS = [
  { key: 'source', cell: ({ source }, { link }) => workItemCell(source, identifier(source, link)), sortKeys: ['id', 'number'], centered: true },
  { key: 'relation', cell: relationCell, centered: true },
  { key: 'target', cell: targetCell, sortKeys: ['id', 'number'], centered: true },
]

function workItemCell(id, html) {
  return { html, sortValues: identifierRanks(id), searched: true }
}

function relationCell({ relation, words }, { e }) {
  return { html: `<span class="pill relation-${e(relation)}">${e(words)}</span>`, searched: true }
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
  const named = {
    workItem: namedItems([relation.source, relation.target], titles),
    source: namedItems([relation.source], titles),
    target: namedItems([relation.target], titles),
  }
  const attributes = `class="relation-${e(relation.relation)}" data-row ${namedAttribute(named, e)} data-filter-relation="${e(relation.relation)}"`

  return rowHtml(relation, COLUMNS, attributes, writers)
}

const capitalized = (words) => words.charAt(0).toUpperCase() + words.slice(1)

// One counter by relation present.
function relationCounters(relations, e) {
  const present = new Map(relations.map(({ relation, words }) => [relation, capitalized(words)]))
  const values = relations.map(({ relation }) => relation)

  return countersHtml({ key: 'relation', label: TEXTS.relationsTable.columns.relation, choices: [...present], values, colors: 'relation' }, e)
}

// The field, above the table since it looks in two columns, proposes the work items of the relations shown.
function eitherField(relations, titles) {
  const ids = relations.flatMap(({ source, target }) => [source, target])

  return citedField({ key: 'relation', kind: 'workItem', label: TEXTS.relationsTable.eitherField }, ids, titles)
}

// The fields of the headers, by column key: each one proposes the work items of its column.
function headerFields(relations, titles, e) {
  const fieldOf = (column) => {
    const ids = relations.map((relation) => relation[column])
    const field = { key: `relation-${column}`, kind: column, label: TEXTS.relationsTable.columns[column] }
    return columnFilterHtml(citedField(field, ids, titles), e)
  }

  return { source: fieldOf('source'), target: fieldOf('target') }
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
  const controls = relationCounters(relations, e) + filterBarHtml({ field: eitherField(relations, titles) }, e)
  const extras = headerFields(relations, titles, e)
  const { columns, noResult } = TEXTS.relationsTable

  return tableHtml({ columns: COLUMNS, titles: columns, rows, controls, extras, headerFields: true, noResult, id }, e)
}
