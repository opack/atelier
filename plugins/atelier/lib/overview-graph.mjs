// Layout of the relations graph of the overview (FEAT-87). Pure: no reading of git or of the disk.
// A relation is shown when at least one of its ends is not closed (a target absent from the work
// items is not closed). The graph draws one node per work item linked by a shown relation.

// Relations whose target is drawn above its source.
const ABOVE = new Set(['parent', 'depends-on'])

// `{ nodes: [{ id, rank (0 at the top), column (0 at the left), known }], edges }` of `model`; `edges`
// are the shown relations, as in the model. A cycle does not fail: the edge that closes it is ignored.
export function graphLayout(model) {
  const byId = new Map(model.workItems.map((item) => [item.id, item]))
  const closed = (id) => byId.get(id)?.closed === true
  const edges = model.relations.filter((relation) => !(closed(relation.source) && closed(relation.target)))
  const linked = new Set(edges.flatMap((edge) => [edge.source, edge.target]))
  const ids = [...model.workItems.map((item) => item.id).filter((id) => linked.has(id)), ...[...linked].filter((id) => !byId.has(id))]

  const above = new Map(ids.map((id) => [id, []]))
  for (const edge of edges) {
    if (ABOVE.has(edge.relation)) {
      above.get(edge.source).push(edge.target)
    }
  }
  const ranks = new Map()
  const visiting = new Set()
  const rankOf = (id) => {
    if (ranks.has(id)) {
      return ranks.get(id)
    }
    visiting.add(id)
    let rank = 0
    for (const target of above.get(id)) {
      if (!visiting.has(target)) {
        rank = Math.max(rank, rankOf(target) + 1)
      }
    }
    visiting.delete(id)
    ranks.set(id, rank)
    return rank
  }
  const next = new Map()
  const nodes = ids.map((id) => {
    const rank = rankOf(id)
    const column = next.get(rank) ?? 0
    next.set(rank, column + 1)
    return { id, rank, column, known: byId.has(id) }
  })
  return { nodes, edges }
}
