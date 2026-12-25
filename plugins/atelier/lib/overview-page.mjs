// Page of the overview (FEAT-87): renders an overview model as one self-contained HTML document.
// Pure: no reading of git, of the disk or of the environment. Every displayed text comes from
// `TEXTS`; every datum of the model goes through `escapeHtml`; the model itself is embedded by
// `embedJson`. One executable script (the module of `overview-script.mjs`, ADR 0034), no external resource.

import { graphLayout } from './overview-graph.mjs'
import * as script from './overview-script.mjs'
import { HISTORY_PAGE_TEXTS, historyBody } from './overview-page-history.mjs'
import { PROBLEMS_PAGE_TEXTS, problemsBody } from './overview-page-problems.mjs'
import { PROBLEMS_WARNING_TEXTS } from './problems.mjs'

// A setting value as the CLI writes it (a string between quotes, anything else as JSON); a string stays as written.
const json = (value) => (typeof value === 'string' ? `"${value}"` : JSON.stringify(value))

// Every text shown by the page (to translate as one block; the sections « Incohérences » and « Historique » are
// `problems` and `history`, kept in overview-page-problems.mjs and overview-page-history.mjs). A function takes the datum it speaks of.
export const TEXTS = {
  title: 'Vue d’ensemble',
  lang: 'fr',
  generatedAt: (date) => `Généré le ${date}`,
  mode: { project: 'Mode : projet', companion: 'Mode : compagnon' },
  referenceBranch: (branch) => `Branche de référence : ${branch}`,
  noReferenceBranch: 'Aucune branche de référence',
  notFetched: 'Le remote n’a pas été récupéré : cette page est peut-être incomplète.',
  steps: {
    draft: 'brouillon',
    plan: 'à planifier',
    tests: 'tests d’abord',
    build: 'implémentation',
    reviewed: 'revue enregistrée',
    'work-item-review': 'revue du chantier',
    done: 'clos',
    abandoned: 'abandonné',
    'epic-children': 'en attente de ses enfants',
    'epic-close': 'enfants clos : à clôturer',
    'epic-abandon': 'enfants clos, aucun livré : à abandonner',
    unreadable: 'illisible',
  },
  unreadableStep: (label, key, value) => `${label} (${key} : « ${value} »)`,
  fallbackReasons: {
    'parent-not-found': (parent) => `le parent ${parent} est introuvable dans les branches du projet`,
    'parent-cycle': (parent) => `cycle rel_parent sur ${parent}`,
    'epic-directory-not-found': (parent) => `dossier de l’EPIC ${parent} introuvable`,
  },
  baseUnavailable: {
    diverged: (branch) => `base indisponible : la branche d’intégration ${branch} a divergé de sa branche distante ; synchronise-la par une fusion de sa branche distante, jamais un rebase (sur elle : git merge --no-edit <remote>/${branch}, puis git push ; atelier list --ready nomme le remote)`,
    missing: (branch) => `base indisponible : la branche d’intégration ${branch} est introuvable ; récupère-la (git fetch) ou pousse-la`,
  },
  causes: {
    'not-found': (cause) => `${cause.dependency} : introuvable`,
    abandoned: (cause) => `${cause.dependency} : abandonnée`,
    'not-done': (cause) => `${cause.dependency} : pas livrée (statut : ${cause.status})`,
    'not-in-base': (cause) => {
      const places = []
      if (cause.branches.length) {
        places.push(`done sur ${cause.branches.join(', ')}`)
      }
      if (cause.uncommitted) {
        places.push('done sur le disque, pas commitée')
      }
      return `${cause.dependency} : livrée mais pas dans la branche de base (${places.join(' ; ')})`
    },
    'base-unavailable': (cause) => {
      const text = textOf(TEXTS.baseUnavailable, cause.reason)
      return text ? text(cause.branch) : `base indisponible : branche d’intégration ${cause.branch}`
    },
  },
  warnings: {
    'no-reference-branch': 'Branche de référence introuvable : les chantiers dont la base est la branche par défaut ne sont pas jugés.',
    'base-fallback': (warning) => `Attention : base de ${warning.id} prise sur la branche de référence : ${(textOf(TEXTS.fallbackReasons, warning.reason) ?? (() => warning.reason))(warning.parent)}.`,
    'invalid-wip-limit': (warning) => `Attention : wipLimit ${json(warning.value)} ignoré : un entier strictement positif est attendu.`,
    'invalid-epic-priority': (warning) => `Attention : epicPriority ${json(warning.value)} ignoré : une liste d’identifiants d’EPIC est attendue.`,
    // These entries cover the contract (FEAT-87 AC-5: one text per code of the *Warning types); the page shows the warnings of `problems` by problemsWarningMessage.
    'invalid-stale-days': PROBLEMS_WARNING_TEXTS['invalid-stale-days'],
    'worktree-other-volume': PROBLEMS_WARNING_TEXTS['worktree-other-volume'],
    'unknown-epic': (warning) => `Attention : epicPriority : ${warning.id} est inconnu ou n’est pas un EPIC, ignoré.`,
  },
  relations: { parent: 'a pour parent', 'depends-on': 'dépend de', origin: 'a pour origine', replaces: 'remplace' },
  followUp: (followUp) => `suite ${followUp}`,
  noRelations: 'Aucune relation à montrer',
  graphTitle: 'Graphe des relations entre chantiers',
  graphNotFound: 'introuvable',
  graphListWins: 'La liste ci-dessus fait foi : des traits peuvent passer sous un nœud.',
  problems: PROBLEMS_PAGE_TEXTS,
  history: HISTORY_PAGE_TEXTS,
  sections: { workItems: 'Chantiers', ready: 'Prêts et bloqués', followUps: 'Suites ouvertes', problems: 'Incohérences', history: 'Historique', relations: 'Relations' },
  // Reasons of unavailability by code; an unknown code is shown as written.
  unavailableReasons: { 'no-reference-branch': 'branche de référence introuvable' },
  unavailable: (section, reason) => `Section non disponible : ${section} (${reason})`,
  sectionUnavailable: (reason) => `Section non disponible : ${reason}`,
  openTitle: 'Ouverts',
  noWorkItems: 'Aucun chantier',
  noOpenWorkItems: 'Aucun chantier ouvert',
  closedSummary: (count, awaiting) => `Clos : ${count}${awaiting ? `, dont ${awaiting} en attente de livraison` : ''}`,
  awaitingDelivery: 'Clos (en attente de livraison)',
  here: 'ici',
  slice: (current, count) => `${current}/${count}${current > count ? ' (absente du plan)' : ''}`,
  columns: { id: 'Identifiant', type: 'Type', title: 'Titre', status: 'Statut de la spec', step: 'Étape', slice: 'Tranche', branch: 'Branche', location: 'Emplacement', delivery: 'Livraison', parent: 'Parent', causes: 'Causes' },
  readyTitle: 'Prêts',
  blockedTitle: 'Bloqués',
  noReady: 'Aucun chantier prêt',
  noBlocked: 'Aucun chantier bloqué',
  noneToJudge: 'Aucun chantier non commencé',
  noneJudged: 'Aucun chantier jugé : branche de référence introuvable.',
  noFollowUps: 'Aucune suite ouverte.',
  followUpStates: { open: 'ouverte', 'in-progress': 'en cours' },
  followUpClosedAt: (date) => `origine close le ${date}`,
  followUpDateUnknown: 'date inconnue',
  followUpItem: (id, text, state, date) => `${id} : ${text} (${state} ; ${date})`,
  followUpsTitle: (count) => `${TEXTS.sections.followUps} (${count})`,
  followUpCitedBy: (citers) => `citée par ${citers}`,
  followUpCiter: (id, branches) => `${id} (${branches})`,
  referenceBranchOnly: 'branche de référence',
  wip: (count, limit, reached) => `Travaux en cours : ${count}${limit === null ? '' : `, limite ${limit}${reached ? ' (limite atteinte)' : ''}`}`,
}

// Text of `code` in a dictionary of `TEXTS`: an own entry only, never one of the prototype.
export const textOf = (dictionary, code) => (Object.hasOwn(dictionary, code) ? dictionary[code] : undefined)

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

const stepLabel = (step) => textOf(TEXTS.steps, step) ?? step
const cell = (html) => `<td>${html}</td>`
const table = (heads, rows) => `<table><thead><tr>${heads.map((head) => `<th scope="col">${e(head)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`

function sliceText(slice) {
  return slice ? TEXTS.slice(slice.current, slice.count) : ''
}

function workItemStep(item) {
  return item.unreadable ? TEXTS.unreadableStep(stepLabel(item.step), item.unreadable.key, item.unreadable.value) : stepLabel(item.step)
}

function workItemRow(item, { delivery }) {
  const cells = [
    item.id,
    item.type,
    item.title,
    item.status,
    workItemStep(item),
    sliceText(item.slice),
    item.branch ?? '',
    item.location ?? TEXTS.here,
  ]
  if (delivery) {
    cells.push(item.awaitingDelivery ? TEXTS.awaitingDelivery : '')
  }
  return `<tr>${cells.map((text) => cell(e(text))).join('')}</tr>`
}

function workItemHeads(delivery) {
  const { columns } = TEXTS
  return [columns.id, columns.type, columns.title, columns.status, columns.step, columns.slice, columns.branch, columns.location, ...(delivery ? [columns.delivery] : [])]
}

function workItemsSection(model) {
  const heading = `<h2>${e(TEXTS.sections.workItems)}</h2>`
  if (!model.workItems.length) {
    return `<section>${heading}<p>${e(TEXTS.noWorkItems)}</p></section>`
  }
  const open = model.workItems.filter((item) => !item.closed)
  const closed = model.workItems.filter((item) => item.closed)
  const parts = [heading]
  if (open.length) {
    parts.push(`<h3>${e(TEXTS.openTitle)}</h3>`, table(workItemHeads(false), open.map((item) => workItemRow(item, { delivery: false }))))
  } else {
    parts.push(`<p>${e(TEXTS.noOpenWorkItems)}</p>`)
  }
  if (closed.length) {
    const awaiting = closed.filter((item) => item.awaitingDelivery).length
    parts.push(`<details><summary>${e(TEXTS.closedSummary(closed.length, awaiting))}</summary>${table(workItemHeads(true), closed.map((item) => workItemRow(item, { delivery: true })))}</details>`)
  }
  return `<section>${parts.join('')}</section>`
}

function causeText(cause) {
  const text = textOf(TEXTS.causes, cause.cause)
  return typeof text === 'function' ? text(cause) : (text ?? cause.cause)
}

function warningText(warning) {
  const text = textOf(TEXTS.warnings, warning.code)
  return typeof text === 'function' ? text(warning) : (text ?? warning.code)
}

function readyRow(item) {
  const causes = item.causes ? `<ul>${item.causes.map((cause) => `<li>${e(causeText(cause))}</li>`).join('')}</ul>` : ''
  const cells = [item.id, item.type, item.title, item.status, stepLabel(item.step), item.location ?? TEXTS.here].map((text) => cell(e(text)))
  cells.push(cell(e(item.parent.join(', '))))
  cells.push(...(item.causes ? [cell(causes)] : []))
  return `<tr>${cells.join('')}</tr>`
}

function readyTable(items) {
  const { columns } = TEXTS
  const blocked = items.some((item) => item.causes)
  const heads = [columns.id, columns.type, columns.title, columns.status, columns.step, columns.location, columns.parent, ...(blocked ? [columns.causes] : [])]
  return table(heads, items.map(readyRow))
}

function readySection(model) {
  const { ready, blocked, wip, warnings } = model.ready
  const parts = [`<h2>${e(TEXTS.sections.ready)}</h2>`]
  if (warnings.length) {
    parts.push(`<ul>${warnings.map((warning) => `<li>${e(warningText(warning))}</li>`).join('')}</ul>`)
  }
  parts.push(`<p>${e(TEXTS.wip(wip.count, wip.limit, wip.reached))}</p>`)
  if (!ready.length && !blocked.length) {
    const unjudged = warnings.some((warning) => warning.code === 'no-reference-branch')
    parts.push(`<p>${e(unjudged ? TEXTS.noneJudged : TEXTS.noneToJudge)}</p>`)
  } else {
    parts.push(`<h3>${e(TEXTS.readyTitle)}</h3>`, ready.length ? readyTable(ready) : `<p>${e(TEXTS.noReady)}</p>`)
    parts.push(`<h3>${e(TEXTS.blockedTitle)}</h3>`, blocked.length ? readyTable(blocked) : `<p>${e(TEXTS.noBlocked)}</p>`)
  }
  return `<section>${parts.join('')}</section>`
}

function followUpItem(followUp) {
  const state = textOf(TEXTS.followUpStates, followUp.state) ?? followUp.state
  const date = followUp.closedAt ? TEXTS.followUpClosedAt(followUp.closedAt) : TEXTS.followUpDateUnknown
  const head = TEXTS.followUpItem(followUp.id, followUp.text, state, date)
  if (followUp.state !== 'in-progress' || !followUp.by.length) {
    return `<li>${e(head)}</li>`
  }
  const citers = followUp.by.map((citer) => TEXTS.followUpCiter(citer.id, citer.branches.length ? citer.branches.join(', ') : TEXTS.referenceBranchOnly))
  return `<li>${e(head)}<ul>${citers.map((citer) => `<li>${e(TEXTS.followUpCitedBy(citer))}</li>`).join('')}</ul></li>`
}

function followUpsSection(model) {
  const count = model.followUps.length
  const heading = `<h2>${e(TEXTS.followUpsTitle(count))}</h2>`
  if (!count) {
    return `<section>${heading}<p>${e(TEXTS.noFollowUps)}</p></section>`
  }
  return `<section>${heading}<ul>${model.followUps.map(followUpItem).join('')}</ul></section>`
}

function problemsSection(model) {
  return `<section><h2>${e(TEXTS.sections.problems)}</h2>${problemsBody(model.problems, e)}</section>`
}

function historySection(model) {
  return `<section><h2>${e(TEXTS.sections.history)}</h2>${historyBody(model, { escape: e, utcDate, reasonText: unavailableReason })}</section>`
}

const relationWords = (code) => textOf(TEXTS.relations, code) ?? code

function relationLine(relation, missing) {
  const notFound = missing.has(relation.target) ? ` (${TEXTS.graphNotFound})` : ''
  const followUp = relation.followUp ? ` (${TEXTS.followUp(relation.followUp)})` : ''
  return `<li>${e(`${relation.source} ${relationWords(relation.relation)} ${relation.target}${notFound}${followUp}`)}</li>`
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
const line = (x1, y1, x2, y2, code) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#444" stroke-width="1.5"${dashOf(code) ? ` stroke-dasharray="${dashOf(code)}"` : ''} marker-end="url(#${ARROW_ID})"/>`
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
  return `<svg xmlns="http://www.w3.org/2000/svg" id="${GRAPH_ID}" role="img" aria-describedby="${RELATIONS_ID}" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${e(TEXTS.graphTitle)}</title><defs><marker id="${ARROW_ID}" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z" fill="#444"/></marker></defs>${lines.join('')}${nodes.join('')}${legend.join('')}</svg>`
}

function relationsSection(model) {
  const heading = `<h2>${e(TEXTS.sections.relations)}</h2>`
  const layout = graphLayout(model)
  if (!layout.edges.length) {
    return `<section>${heading}<p>${e(TEXTS.noRelations)}</p></section>`
  }
  const missing = new Set(layout.nodes.filter((node) => !node.known).map((node) => node.id))
  return `<section>${heading}<ul id="${RELATIONS_ID}">${layout.edges.map((relation) => relationLine(relation, missing)).join('')}</ul>${graphSvg(layout, model)}<p>${e(TEXTS.graphListWins)}</p></section>`
}

// Sections drawn by the page, in order; an unavailable one is drawn in its own place.
const SECTIONS = ['workItems', 'ready', 'followUps', 'problems', 'history', 'relations']

const unavailableReason = (reason) => textOf(TEXTS.unavailableReasons, reason) ?? reason

function unavailableSection(entry) {
  return `<section><h2>${e(TEXTS.sections[entry.section])}</h2><p>${e(TEXTS.sectionUnavailable(unavailableReason(entry.reason)))}</p></section>`
}

// Entries whose section the page does not draw: listed after the sections.
function unknownUnavailable(entries) {
  const unknown = entries.filter((entry) => !SECTIONS.includes(entry.section))
  if (!unknown.length) {
    return ''
  }
  return `<section><ul>${unknown.map((entry) => `<li>${e(TEXTS.unavailable(entry.section, unavailableReason(entry.reason)))}</li>`).join('')}</ul></section>`
}

// Outcomes of the fetch after which the page may miss what the remote holds.
const NOT_FETCHED = ['failed', 'timeout', 'remote-unchosen']

function header(model) {
  const reference = model.referenceBranch === null ? TEXTS.noReferenceBranch : TEXTS.referenceBranch(model.referenceBranch)
  return `<header><h1>${e(TEXTS.title)}</h1><p>${e(TEXTS.generatedAt(utcDate(model.generatedAt)))}</p><p>${e(textOf(TEXTS.mode, model.mode) ?? model.mode)}</p><p>${e(reference)}</p>${NOT_FETCHED.includes(model.fetch.outcome) ? `<p><strong>${e(TEXTS.notFetched)}</strong></p>` : ''}</header>`
}

const STYLE = 'body{font-family:system-ui,sans-serif;margin:1.5rem;line-height:1.4}table{border-collapse:collapse;margin:.5rem 0}th,td{border:1px solid #888;padding:.25rem .5rem;text-align:left;vertical-align:top}summary{cursor:pointer;margin:.5rem 0}'

// The one executable script: the functions of `overview-script.mjs` as written there, then the code that
// judges the age at the display date and marks the halted items by `textContent` (no datum of the model in it).
function pageScript() {
  const functions = Object.values(script).map((fn) => String(fn)).join('\n')
  const run = `
(function () {
  var node = document.getElementById('atelier-overview')
  if (!node) { return }
  var problems = JSON.parse(node.textContent).problems
  var halted = haltedWorkItems(problems.stale, problems.staleDays, new Date().toISOString())
  markHalted(document, halted, { before: ${JSON.stringify(TEXTS.problems.haltedBefore)}, after: ${JSON.stringify(TEXTS.problems.haltedAfter)} })
})()`
  return `${functions}\n${run}`
}

// The page of `model` (contract of types/overview.d.ts), as one HTML document.
export function renderOverviewPage(model) {
  const drawn = {
    workItems: workItemsSection,
    relations: relationsSection,
    ready: readySection,
    followUps: followUpsSection,
    problems: problemsSection,
    history: historySection,
  }
  const sections = SECTIONS.map((section) => {
    const entry = model.unavailable.find((candidate) => candidate.section === section)
    return entry ? unavailableSection(entry) : drawn[section](model)
  })
  sections.push(unknownUnavailable(model.unavailable))
  return `<!DOCTYPE html>
<html lang="${e(TEXTS.lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(TEXTS.title)}</title><style>${STYLE}</style></head>
<body>
<main>${header(model)}${sections.join('')}</main>
<script type="application/json" id="atelier-overview">${embedJson(model)}</script>
<script>${pageScript()}</script>
</body></html>
`
}
