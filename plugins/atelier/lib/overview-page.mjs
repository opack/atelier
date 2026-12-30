// Page of the overview (FEAT-87): renders an overview model as one self-contained HTML document.
// Pure: no reading of git, of the disk or of the environment. Every displayed text comes from
// `TEXTS` (overview-page-texts.mjs); every datum of the model goes through `escapeHtml`, which `linkWriter`
// (overview-page-links.mjs) follows with the links in the texts; the model itself is embedded by
// `embedJson`. One executable script (the modules `lib/*-script.mjs`, ADR 0034), no external resource.

import { graphLayout } from './overview-graph.mjs'
import * as choicesScript from './overview-choices-script.mjs'
import * as columnFiltersScript from './overview-column-filters-script.mjs'
import * as favoritesScript from './overview-favorites-script.mjs'
import * as historyScript from './overview-history-script.mjs'
import * as popupScript from './overview-popup-script.mjs'
import * as rowsScript from './overview-rows-script.mjs'
import * as script from './overview-script.mjs'
import * as tableScript from './overview-table-script.mjs'
import * as tabsScript from './overview-tabs-script.mjs'
import { FOLLOW_UPS_STYLE, followUpsContent } from './overview-page-follow-ups.mjs'
import { haltedHtml } from './overview-page-halted.mjs'
import { HISTORY_STYLE, historyNotesHtml, historyPanelHtml } from './overview-page-history.mjs'
import { linkWriter } from './overview-page-links.mjs'
import { POPUP_STYLE, popupHtml } from './overview-page-popup.mjs'
import { problemsBody } from './overview-page-problems.mjs'
import { RELATIONS_STYLE, relationsTableHtml } from './overview-page-relations.mjs'
import { TABLE_STYLE } from './overview-page-table.mjs'
import { TEXTS, textOf } from './overview-page-texts.mjs'
import { unattachedHistoryHtml } from './overview-page-unattached.mjs'
import { WORK_ITEMS_STYLE, workItemsBody } from './overview-page-work-items.mjs'

export { TEXTS, textOf }

// Text of `value` for HTML text and for attributes written between double quotes.
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`)
}

// JSON of `value` safe inside `<script type="application/json">`: `<`, `>`, `&`, U+2028 and U+2029 as \uXXXX.
export function embedJson(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (character) => `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`)
}

const e = escapeHtml
const pad = (number) => String(number).padStart(2, '0')

// "YYYY-MM-DD HH:MM UTC" by the UTC accessors, whatever the zone of the machine.
function utcDate(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return String(iso)
  }
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())} UTC`
}

function workItemsContent(model, writers) {
  const sectionWriters = { ...writers, utcDate, reasonText: unavailableReason }

  return `<h2>${e(TEXTS.sections.workItems)}</h2>${historyNotesHtml(model, sectionWriters)}${workItemsBody(model, sectionWriters)}`
}

// The inconsistencies without a table, then a sub-tab for each of the two tables.
function problemsContent(model, writers) {
  const subSections = [
    { anchor: 'halted', title: TEXTS.problems.haltedTab, html: haltedHtml(model, writers) },
    { anchor: 'unattached', title: TEXTS.problems.unattachedTab, html: unattachedHistoryHtml(model, writers) },
  ]
  const panels = subSections.map(({ anchor, html }) => `<section id="${sectionId(anchor)}">${html}</section>`)
  const subTabs = tabsBar(subSections, TEXTS.problems.subTabs, ' class="sub-tabs"')

  return `<h2>${e(TEXTS.sections.problems)}</h2>${problemsBody(model.problems, writers)}${subTabs}${panels.join('')}`
}

const NODE = { width: 140, height: 44, gapX: 30, gapY: 50, margin: 10, legendRow: 18 }
// Dash of the line of each relation code (also drawn in the legend).
const DASHES = { parent: '', 'depends-on': '6 3', origin: '2 3', replaces: '10 3 2 3' }
const dashOf = (code) => (Object.hasOwn(DASHES, code) ? DASHES[code] : '')
// Light background of a known node by status (the status stays written); neutral for an unknown one.
const STATUS_FILLS = { draft: '#fff3c4', signed: '#cfe8ff', done: '#cdeccf', abandoned: '#e3e3e3' }
const NEUTRAL_FILL = '#fff'
const fillOf = (status) => (Object.hasOwn(STATUS_FILLS, status) ? STATUS_FILLS[status] : NEUTRAL_FILL)
const ARROW_ID = 'atelier-arrow'
const GRAPH_ID = 'atelier-graph'
const RELATIONS_ID = 'atelier-relations'
// Forced colors keep the fills of a graph: the texts of its legend, on the ground of the page, take its color.
// Those of its nodes stay on their light fill.
const GRAPH_STYLE = `@media (forced-colors:active){#${GRAPH_ID}>text{fill:CanvasText}}`
const line = (x1, y1, x2, y2, code) => `<line class="relation-${e(code)}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="1.5"${dashOf(code) ? ` stroke-dasharray="${dashOf(code)}"` : ''} marker-end="url(#${ARROW_ID}-${e(code)})"/>`
// An arrowhead per relation: a marker does not take the color of its line in every browser.
const arrowMarker = (code) => `<marker id="${ARROW_ID}-${e(code)}" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path class="relation-${e(code)}" d="M0 0L10 5L0 10z"/></marker>`
// Point where the segment from the center of `from` to the center of `to` leaves the rectangle of `to` (its border, so the arrow stays above the node).
function borderPoint(cx, cy, tx, ty) {
  const dx = tx - cx
  const dy = ty - cy
  if (dx === 0 && dy === 0) {
    return [tx, ty]
  }
  const t = Math.min(dx === 0 ? Infinity : NODE.width / 2 / Math.abs(dx), dy === 0 ? Infinity : NODE.height / 2 / Math.abs(dy))
  return [tx - dx * t, ty - dy * t]
}

// The SVG of `layout` (nodes with their identifier and their status in text, one line per relation, legend).
function graphSvg(layout, model) {
  const status = new Map(model.workItems.map((item) => [item.id, item.status]))
  const x = (node) => NODE.margin + node.column * (NODE.width + NODE.gapX)
  const y = (node) => NODE.margin + node.rank * (NODE.height + NODE.gapY)
  const place = new Map(layout.nodes.map((node) => [node.id, node]))
  const columns = Math.max(...layout.nodes.map((node) => node.column)) + 1
  const ranks = Math.max(...layout.nodes.map((node) => node.rank)) + 1
  const codes = Object.keys(TEXTS.relations)
  // A code without words has its arrowhead too.
  const arrowCodes = new Set([...codes, ...layout.edges.map((edge) => edge.relation)])
  const legendTop = NODE.margin * 2 + ranks * NODE.height + (ranks - 1) * NODE.gapY
  const width = Math.max(NODE.margin * 2 + columns * NODE.width + (columns - 1) * NODE.gapX, 260)
  const height = legendTop + codes.length * NODE.legendRow + NODE.margin
  const lines = layout.edges.map((edge) => {
    const from = place.get(edge.source)
    const to = place.get(edge.target)
    const [cx, cy, tx, ty] = [x(from) + NODE.width / 2, y(from) + NODE.height / 2, x(to) + NODE.width / 2, y(to) + NODE.height / 2]
    const [ex, ey] = borderPoint(cx, cy, tx, ty)
    return line(cx, cy, Math.round(ex * 10) / 10, Math.round(ey * 10) / 10, edge.relation)
  })
  const nodes = layout.nodes.map((node) => {
    const caption = node.known ? status.get(node.id) : TEXTS.graphNotFound
    return `<g><rect x="${x(node)}" y="${y(node)}" width="${NODE.width}" height="${NODE.height}" fill="${node.known ? fillOf(status.get(node.id)) : '#eee'}" stroke="#444"${node.known ? '' : ' stroke-dasharray="4 2"'}/><text x="${x(node) + 6}" y="${y(node) + 18}" font-size="13">${e(node.id)}</text><text x="${x(node) + 6}" y="${y(node) + 35}" font-size="11">${e(caption)}</text></g>`
  })
  const legend = codes.map((code, row) => {
    const top = legendTop + row * NODE.legendRow
    return `${line(NODE.margin, top + 8, NODE.margin + 40, top + 8, code)}<text x="${NODE.margin + 48}" y="${top + 12}" font-size="12">${e(TEXTS.relations[code])}</text>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" id="${GRAPH_ID}" role="img" aria-describedby="${RELATIONS_ID}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${e(TEXTS.graphTitle)}</title><defs>${[...arrowCodes].map(arrowMarker).join('')}</defs>${lines.join('')}${nodes.join('')}${legend.join('')}</svg>`
}

function relationsContent(model, { link }) {
  const heading = `<h2>${e(TEXTS.sections.relations)}</h2>`
  const layout = graphLayout(model)
  if (!layout.edges.length) {
    return `${heading}<p>${e(TEXTS.noRelations)}</p>`
  }
  const table = relationsTableHtml(layout, model, { e, link }, RELATIONS_ID)

  return `${heading}${table}${graphSvg(layout, model)}<p>${e(TEXTS.graphTableWins)}</p>`
}

// What the page says of itself: when and from what it was written.
function aboutContent(model) {
  const texts = TEXTS.about
  const facts = [
    [texts.generatedAt, utcDate(model.generatedAt)],
    [texts.mode, textOf(texts.modes, model.mode) ?? model.mode],
    [texts.referenceBranch, model.referenceBranch ?? texts.noReferenceBranch],
  ]
  const rows = facts.map(([heading, value]) => `<tr><th scope="row">${e(heading)}</th><td>${e(value)}</td></tr>`)

  return `<h2>${e(TEXTS.sections.about)}</h2><table><tbody>${rows.join('')}</tbody></table>`
}

// Sections drawn by the page, in order, each one opened by its tab; an unavailable one is drawn in its own
// place. `anchor` ends the ids of the section and of its tab.
const SECTIONS = [
  { key: 'workItems', anchor: 'work-items', content: workItemsContent },
  { key: 'followUps', anchor: 'follow-ups', content: followUpsContent },
  { key: 'problems', anchor: 'problems', content: problemsContent },
  { key: 'relations', anchor: 'relations', content: relationsContent },
  { key: 'about', anchor: 'about', content: aboutContent },
]
// Parts of the model that may be unavailable and that a section says in its own place.
const KNOWN_PARTS = [...SECTIONS.map(({ key }) => key), 'ready']

const sectionId = (anchor) => `atelier-section-${anchor}`

const unavailableReason = (reason) => textOf(TEXTS.unavailableReasons, reason) ?? reason

function unavailableContent({ section, reason }) {
  return `<h2>${e(TEXTS.sections[section])}</h2><p>${e(TEXTS.sectionUnavailable(unavailableReason(reason)))}</p>`
}

function sectionHtml({ key, anchor, content }, model, writers) {
  const entry = model.unavailable.find((candidate) => candidate.section === key)

  return `<section id="${sectionId(anchor)}">${entry ? unavailableContent(entry) : content(model, writers)}</section>`
}

// A bar of tabs: links to the sections of `entries` { anchor, title }, which `startTabs` turns into tabs.
// `label` names the bar; `attributes`: its own, already written.
function tabsBar(entries, label, attributes = '') {
  const links = entries.map(({ anchor, title }) => `<a id="atelier-tab-${anchor}" href="#${sectionId(anchor)}">${e(title)}</a>`)

  return `<nav${attributes} data-tabs aria-label="${e(label)}">${links.join('')}</nav>`
}

// Entries the page does not know: listed after the sections.
function unknownUnavailable(entries) {
  const unknown = entries.filter((entry) => !KNOWN_PARTS.includes(entry.section))
  if (!unknown.length) {
    return ''
  }
  return `<section><ul>${unknown.map((entry) => `<li>${e(TEXTS.unavailable(entry.section, unavailableReason(entry.reason)))}</li>`).join('')}</ul></section>`
}

// Outcomes of the fetch after which the page may miss what the remote holds.
const NOT_FETCHED = ['failed', 'timeout', 'remote-unchosen']

// Said above the sections, whatever the open tab; nothing when the remote was fetched.
function incompleteWarning(model) {
  return NOT_FETCHED.includes(model.fetch.outcome) ? `<p><strong>${e(TEXTS.notFetched)}</strong></p>` : ''
}

// The bar of the tabs, of a known height, stays at the top of the window, however the page scrolls; what is
// brought to the screen (by a link or by the focus) or laid beside the page stays under it. The open tab is
// bold and underlined, not only colored.
const TABS_STYLE = [
  ':root{--tabs-height:3rem;scroll-padding-top:calc(var(--tabs-height) + 1rem)}',
  'body{padding-top:var(--tabs-height)}',
  'body>[data-tabs]{position:fixed;top:0;left:0;right:0;z-index:2;box-sizing:border-box;height:var(--tabs-height);display:flex;gap:.25rem;align-items:center;overflow-x:auto;padding:0 1.5rem;background:#fff;border-bottom:1px solid #888;white-space:nowrap}',
  'body>[data-tabs] a{color:inherit;padding:.25rem .75rem;border:1px solid transparent}',
  'body>[data-tabs] a[aria-selected=true]{font-weight:bold;text-decoration:none;border-color:#888;box-shadow:inset 0 -3px #222}',
  // The sub-tabs, quieter: joined boxes, the open one on a grey ground, bold, with a thick line under it.
  '.sub-tabs{display:flex;margin:.75rem 0 0}',
  '.sub-tabs a{color:#333;padding:.2rem .75rem;border:1px solid #888;margin-right:-1px}',
  '.sub-tabs a[role=tab]{text-decoration:none}',
  '.sub-tabs a[aria-selected=true]{font-weight:bold;color:#111;background:#eee;border-bottom:3px solid #222;padding-bottom:calc(.2rem - 2px)}',
  '[data-tabs] a:focus-visible{outline:2px solid #0b57d0;outline-offset:-2px}',
  // The sentence of a sub-section reads as the subtitle of its tab, right under it.
  'section section>p:first-child{font-style:italic;color:#444;margin:.35rem 0 1rem}',
  // A sub-section that the address leads to leaves its bar in sight.
  'section section{scroll-margin-top:3.5rem}',
].join('')

const STYLE = 'body{font-family:system-ui,sans-serif;margin:0 1.5rem 1.5rem;line-height:1.4}table{border-collapse:collapse;margin:.5rem 0}th,td{border:1px solid #888;padding:.25rem .5rem;text-align:left;vertical-align:top}th{background:#e4e9f0}summary{cursor:pointer;margin:.5rem 0}button:focus-visible{outline:2px solid #0b57d0;outline-offset:2px}[hidden]{display:none !important}'

// The one executable script: the functions of the embedded modules as written there, then the code that
// starts the panel of the history and the tabs, judges the age at the display date and marks the halted items
// by `textContent` (no datum of the model in it), then starts the favorites, the tables, their fields and the
// popup.
function pageScript() {
  // The object that gives to a function of the page the functions that `module` exports.
  const helpersOf = (module) => `{ ${Object.keys(module).join(', ')} }`
  const functions = [script, rowsScript, tableScript, choicesScript, columnFiltersScript, favoritesScript, popupScript, historyScript, tabsScript].flatMap((module) => Object.values(module)).map((fn) => String(fn)).join('\n')
  const run = `
(function () {
  // Before the popup: Escape closes the panel only when the popup is not open.
  startHistoryPanel(document)
  // Before the tables: a row that a link leads to is brought to the screen once its section is shown.
  startTabs(document)
  var model = JSON.parse(document.getElementById('atelier-overview').textContent)
  // Before the tables, which count the rows left, and the popup, which watches their identifiers.
  var halted = haltedWorkItems(model.problems.stale, model.problems.staleDays, new Date().toISOString())
  markHalted(document, halted, ${JSON.stringify({ before: TEXTS.problems.haltedBefore, after: TEXTS.problems.haltedAfter, afterOne: TEXTS.problems.haltedAfterOne })})
  // Before the tables, which read the stars in their rows.
  startFavorites(document)
  // Before the lists of the fields: Escape closes a frame only when its list is closed.
  startColumnFilters(document)
  var rowHelpers = ${helpersOf(rowsScript)}
  document.querySelectorAll('[data-table]').forEach(function (element) { startTable(element, rowHelpers) })
  startChoices(document, rowHelpers)

  var popupHelpers = ${helpersOf(popupScript)}
  startPopup(document, model.relations, popupHelpers)
})()`
  return `${functions}\n${run}`
}

// The page of `model` (contract of types/overview.d.ts), as one HTML document. `documentsBase`: the address
// of the root of the repository of the documents, seen from where the page is written.
export function renderOverviewPage(model, { documentsBase = '' } = {}) {
  const writers = { e, link: linkWriter(model, e), documentsBase }
  const sections = SECTIONS.map((section) => sectionHtml(section, model, writers))
  sections.push(unknownUnavailable(model.unavailable))
  return `<!DOCTYPE html>
<html lang="${e(TEXTS.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(TEXTS.title)}</title><style>${STYLE}${TABS_STYLE}${TABLE_STYLE}${WORK_ITEMS_STYLE}${FOLLOW_UPS_STYLE}${RELATIONS_STYLE}${GRAPH_STYLE}${HISTORY_STYLE}${POPUP_STYLE}</style></head>
<body>
${tabsBar(SECTIONS.map(({ key, anchor }) => ({ anchor, title: TEXTS.sections[key] })), TEXTS.tabs)}
<main>${incompleteWarning(model)}${sections.join('')}</main>
${historyPanelHtml(model, writers)}
${popupHtml(e)}
<script type="application/json" id="atelier-overview">${embedJson(model)}</script>
<script>${pageScript()}</script>
</body></html>
`
}
