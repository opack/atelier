import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { graphLayout } from '../lib/overview-graph.mjs'
import { renderOverviewPage, TEXTS } from '../lib/overview-page.mjs'
import { modelOf, sectionTitled, svgsOf, visibleText, workItemOf } from './helpers-overview-page.mjs'

// Relations in the page of the overview (FEAT-87 slice 3): the lines of the table of the relations and the SVG
// graph, drawn from a given model. `graphLayout(model)` gives what the graph draws: { nodes: [{ id,
// rank (0 at the top), column (0 at the left), known }], edges (the relations shown, as in the model) }.
// The table as its reader uses it: overview-page-relations.test.mjs.

const typesPath = fileURLToPath(new URL('../types/overview.d.ts', import.meta.url))

// The codes of the relations (union of `relation:` of OverviewRelation).
function relationCodes() {
  const union = readFileSync(typesPath, 'utf8').match(/^\s*relation:\s*([^\n]+)$/m)
  assert.ok(union, 'union des relations absente de types/overview.d.ts')
  return [...union[1].matchAll(/'([^']+)'/g)].map((match) => match[1])
}

const closedItem = (id, fields = {}) => workItemOf(id, { status: 'done', step: 'done', closed: true, ...fields })
const link = (source, relation, target, fields = {}) => ({ source, relation, target, ...fields, targetKnown: fields.targetKnown ?? true })

// Relations of the four kinds, an unknown target, a cycle of dependencies, work items without
// relation and a relation between two closed work items.
const RELATED = modelOf({
  workItems: [
    workItemOf('EPIC-1', { step: 'epic-children' }),
    workItemOf('FEAT-20', { parent: ['EPIC-1'], dependsOn: ['FEAT-21'], origin: ['FEAT-45/F1'], replaces: ['FEAT-99'] }),
    workItemOf('FEAT-21', { status: 'draft', step: 'draft' }),
    workItemOf('FEAT-22', { dependsOn: ['FEAT-23'] }),
    workItemOf('FEAT-23', { dependsOn: ['FEAT-22'] }),
    closedItem('FIX-30', { dependsOn: ['FIX-31'] }),
    closedItem('FIX-31'),
    closedItem('FEAT-45'),
    workItemOf('TEC-50'),
  ],
  relations: [
    link('FEAT-20', 'parent', 'EPIC-1'),
    link('FEAT-20', 'depends-on', 'FEAT-21'),
    link('FEAT-20', 'origin', 'FEAT-45', { followUp: 'F1' }),
    link('FEAT-20', 'replaces', 'FEAT-99', { targetKnown: false }),
    link('FEAT-22', 'depends-on', 'FEAT-23'),
    link('FEAT-23', 'depends-on', 'FEAT-22'),
    link('FIX-30', 'depends-on', 'FIX-31'),
  ],
})

const SHOWN = RELATED.relations.filter((relation) => relation.source !== 'FIX-30')
const NODE_IDS = ['EPIC-1', 'FEAT-20', 'FEAT-21', 'FEAT-22', 'FEAT-23', 'FEAT-45', 'FEAT-99']
const STATUS_OF = { 'EPIC-1': 'signed', 'FEAT-20': 'signed', 'FEAT-21': 'draft', 'FEAT-22': 'signed', 'FEAT-23': 'signed', 'FEAT-45': 'done' }

const relationsSection = (html) => sectionTitled(html, TEXTS.sections.relations)
const withoutSvg = (html) => html.replace(/<svg\b[\s\S]*?<\/svg>/gi, ' ')

// The lines of the table of the relations: the `<tr>` of its body.
const tableLines = (html) => {
  const [tableBody = ''] = withoutSvg(relationsSection(html)).match(/<tbody\b[\s\S]*?<\/tbody>/i) ?? []
  return (tableBody.match(/<tr\b[\s\S]*?<\/tr>/gi) ?? []).map(visibleText)
}

// The innermost `<g>` groups of `svg` (a node: its identifier and its status in text).
const innermostGroups = (svg) => [...svg.matchAll(/<g\b[^>]*>((?:(?!<g\b)[\s\S])*?)<\/g>/gi)].map((match) => visibleText(match[1]))

describe('relations in the page: lines of the table', () => {
  const html = renderOverviewPage(RELATED)

  it('un texte de TEXTS par code de relation du contrat [FEAT-87 AC-6]', () => {
    const codes = relationCodes()
    assert.deepEqual([...codes].sort(), ['depends-on', 'origin', 'parent', 'replaces'])
    for (const code of codes) {
      assert.equal(typeof TEXTS.relations[code], 'string', `pas de texte pour la relation ${code}`)
      assert.notEqual(TEXTS.relations[code].trim(), '', code)
    }
  })

  it('une ligne par relation dont un bout au moins n’est pas clos, avec source, relation en mots, cible et suite citée ; aucune entre deux clos [FEAT-87 AC-6]', () => {
    const lines = tableLines(html)
    assert.equal(lines.length, SHOWN.length, `lignes : ${lines.join(' | ')}`)
    SHOWN.forEach((relation, position) => {
      const line = lines[position]
      for (const expected of [relation.source, TEXTS.relations[relation.relation], relation.target, ...(relation.followUp ? [relation.followUp] : [])]) {
        assert.ok(line.includes(expected), `« ${expected} » absent de la ligne « ${line} »`)
      }
    })
    assert.ok(!lines.some((line) => line.includes('depends-on')), 'code de relation affiché au lieu de ses mots')
    assert.ok(!lines.some((line) => line.includes('FIX-30') || line.includes('FIX-31')), 'relation entre deux clos listée')
  })
})

describe('relations in the page: graph', () => {
  const html = renderOverviewPage(RELATED)
  const layout = graphLayout(RELATED)
  const rankOf = (id) => layout.nodes.find((node) => node.id === id).rank

  it('un nœud par chantier relié par une relation montrée, cible inconnue comprise et marquée inconnue, aucun pour un autre chantier ; un trait par relation montrée [FEAT-87 AC-6]', () => {
    assert.deepEqual(layout.nodes.map((node) => node.id).sort(), [...NODE_IDS].sort())
    assert.deepEqual(layout.nodes.filter((node) => !node.known).map((node) => node.id), ['FEAT-99'])
    assert.deepEqual(layout.edges, SHOWN)
  })

  it('un parent ou une dépendance sur un rang au-dessus de sa source hors cycle ; le cycle ne fait pas échouer la génération ; colonnes dans l’ordre des chantiers [FEAT-87 AC-6]', () => {
    for (const node of layout.nodes) {
      assert.ok(Number.isInteger(node.rank) && node.rank >= 0, `rang de ${node.id} : ${node.rank}`)
      assert.ok(Number.isInteger(node.column) && node.column >= 0, `colonne de ${node.id} : ${node.column}`)
    }
    assert.ok(rankOf('EPIC-1') < rankOf('FEAT-20'), 'le parent au-dessus de l’enfant')
    assert.ok(rankOf('FEAT-21') < rankOf('FEAT-20'), 'la dépendance au-dessus de celui qui en dépend')
    const places = layout.nodes.map((node) => `${node.rank}:${node.column}`)
    assert.equal(new Set(places).size, places.length, `deux nœuds à la même place : ${places.join(', ')}`)
    const order = RELATED.workItems.map((item) => item.id)
    const known = layout.nodes.filter((node) => node.known)
    for (const a of known) {
      for (const b of known) {
        if (a.rank === b.rank && order.indexOf(a.id) < order.indexOf(b.id)) {
          assert.ok(a.column < b.column, `${a.id} avant ${b.id} dans le rang ${a.rank}`)
        }
      }
    }
  })

  it('un SVG titré dans la section des relations, chaque nœud avec son identifiant et son statut en texte, la cible inconnue dite introuvable, une légende des relations [FEAT-87 AC-6]', () => {
    const svgs = svgsOf(relationsSection(html))
    assert.equal(svgs.length, 1, 'un seul SVG dans la section des relations')
    const [svg] = svgs
    const title = svg.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)
    assert.ok(title && visibleText(title[1]) !== '', 'SVG sans titre')
    const groups = innermostGroups(svg)
    for (const [id, status] of Object.entries(STATUS_OF)) {
      assert.ok(groups.some((group) => group.includes(id) && group.includes(status)), `nœud de ${id} sans son statut « ${status} »`)
    }
    assert.ok(groups.some((group) => group.includes('FEAT-99') && /introuvable/i.test(group)), 'cible inconnue non dite introuvable')
    const text = visibleText(svg)
    for (const id of ['TEC-50', 'FIX-30', 'FIX-31']) {
      assert.ok(!text.includes(id), `${id} dessiné sans relation montrée`)
    }
    for (const code of relationCodes()) {
      assert.ok(text.includes(TEXTS.relations[code]), `légende sans « ${TEXTS.relations[code]} »`)
    }
  })

  it('sans relation à montrer (aucune, ou seulement entre deux clos), la section le dit et ne contient pas de SVG [FEAT-87 AC-6]', () => {
    const none = modelOf({ workItems: [workItemOf('FEAT-20'), workItemOf('TEC-50')] })
    const closedOnly = modelOf({
      workItems: [workItemOf('FEAT-20'), closedItem('FIX-30', { dependsOn: ['FIX-31'] }), closedItem('FIX-31')],
      relations: [link('FIX-30', 'depends-on', 'FIX-31')],
    })
    for (const model of [none, closedOnly]) {
      const section = relationsSection(renderOverviewPage(model))
      assert.match(visibleText(section), /aucune relation/i)
      assert.equal(svgsOf(section).length, 0, 'SVG sans relation à montrer')
      assert.equal(tableLines(renderOverviewPage(model)).length, 0)
      assert.deepEqual(graphLayout(model), { nodes: [], edges: [] })
    }
  })
})

describe('relations in the page: lines of the graph and missing targets', () => {
  const html = renderOverviewPage(RELATED)
  const [svg] = svgsOf(relationsSection(html))
  // The style of a `<line>`: its dash, `solid` without one.
  const styleOf = (attributes) => attributes.match(/stroke-dasharray="([^"]*)"/)?.[1] ?? 'solid'
  const lineStyles = () => [...svg.matchAll(/<line\b([^>]*)\/?>/gi)].map((match) => styleOf(match[1]))
  // The style of each relation in the legend: the line drawn just before its words.
  const legendStyles = () => new Map([...svg.matchAll(/<line\b([^>]*)\/?>\s*<text\b[^>]*>([^<]*)<\/text>/gi)].map((match) => [visibleText(match[2]), styleOf(match[1])]))

  it('un trait par relation montrée et un par entrée de légende, un style de trait distinct par relation, chaque trait au style de sa relation dans la légende [FEAT-87 AC-6]', () => {
    const codes = relationCodes()
    const legend = legendStyles()
    const styleOfCode = new Map(codes.map((code) => [code, legend.get(TEXTS.relations[code])]))
    for (const [code, style] of styleOfCode) {
      assert.ok(style !== undefined, `légende sans trait pour « ${TEXTS.relations[code]} »`)
    }
    assert.equal(new Set(styleOfCode.values()).size, codes.length, `styles de la légende : ${JSON.stringify([...styleOfCode])}`)
    const styles = lineStyles()
    assert.equal(styles.length, SHOWN.length + codes.length, `traits : ${styles.join(', ')}`)
    for (const code of codes) {
      const expected = SHOWN.filter((relation) => relation.relation === code).length + 1
      const count = styles.filter((style) => style === styleOfCode.get(code)).length
      assert.equal(count, expected, `traits au style de « ${code} » : ${count}, attendu ${expected}`)
    }
  })

  it('chaque trait et son entrée de légende portent la classe de leur relation, qui les colore comme dans le tableau [FEAT-151 AC-52]', () => {
    const relationClassOf = (attributes) => attributes.match(/\bclass="(?:[^"]*\s)?(relation-[\w-]+)/)?.[1]
    // The drawn lines and those of the legend, whose styles tell the relations apart.
    const classedStyles = [...svg.matchAll(/<line\b([^>]*)\/?>/gi)].map((match) => `${relationClassOf(match[1])}, trait ${styleOf(match[1])}`)
    const expected = relationCodes().map((code) => `relation-${code}, trait ${legendStyles().get(TEXTS.relations[code])}`)

    assert.deepEqual([...new Set(classedStyles)].sort(), expected.sort())
  })

  it('le tableau des relations dit « (introuvable) » après une cible inconnue, et seulement après elle [FEAT-87 AC-6]', () => {
    const lines = tableLines(html)
    const missing = lines.filter((line) => line.includes('FEAT-99'))
    assert.equal(missing.length, 1, lines.join(' | '))
    assert.ok(missing[0].includes(`FEAT-99 (${TEXTS.graphNotFound})`), missing[0])
    assert.ok(!lines.filter((line) => !line.includes('FEAT-99')).some((line) => line.includes(TEXTS.graphNotFound)), lines.join(' | '))
  })
})
