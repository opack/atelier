// Page of the overview (FEAT-87): renders an overview model as one self-contained HTML document.
// Pure: no reading of git, of the disk or of the environment. Every displayed text comes from
// `TEXTS`; every datum of the model goes through `escapeHtml`; the model itself is embedded by
// `embedJson`. No script other than the embedded model, no external resource, no JavaScript.

const json = (value) => (typeof value === 'string' ? value : JSON.stringify(value))

// Every text shown by the page (to translate as one block). A function takes the datum it speaks of.
export const TEXTS = {
  title: 'Vue d’ensemble',
  lang: 'fr',
  generatedAt: (date) => `Généré le ${date}`,
  mode: { project: 'Mode : projet', companion: 'Mode : compagnon' },
  referenceBranch: (branch) => `Branche de référence : ${branch}`,
  noReferenceBranch: 'Aucune branche de référence',
  steps: {
    draft: 'brouillon',
    plan: 'à planifier',
    tests: 'tests d’abord',
    build: 'implémentation',
    reviewed: 'revue enregistrée',
    'chantier-review': 'revue du chantier',
    done: 'clos',
    abandoned: 'abandonné',
    'epic-children': 'en attente de ses enfants',
    'epic-close': 'enfants clos : à clôturer',
    'epic-abandon': 'enfants clos, aucun livré : à abandonner',
  },
  fallbackReasons: {
    'parent-not-found': (parent) => `le parent ${parent} est introuvable dans les branches du projet`,
    'parent-cycle': (parent) => `cycle rel_parent sur ${parent}`,
    'epic-directory-not-found': (parent) => `dossier de l’EPIC ${parent} introuvable`,
  },
  baseUnavailable: {
    diverged: (branch) => `base indisponible : la branche d’intégration ${branch} a divergé de sa branche distante ; synchronise-la par une fusion, jamais un rebase (sur elle : git merge --no-edit origin/${branch}, puis git push)`,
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
      const text = TEXTS.baseUnavailable[cause.reason]
      return text ? text(cause.branch) : `base indisponible : branche d’intégration ${cause.branch}`
    },
  },
  warnings: {
    'no-reference-branch': 'Branche de référence introuvable : les chantiers dont la base est la branche par défaut ne sont pas jugés.',
    'base-fallback': (warning) => `Attention : base de ${warning.id} prise sur la branche de référence : ${(TEXTS.fallbackReasons[warning.reason] ?? (() => warning.reason))(warning.parent)}.`,
    'invalid-wip-limit': (warning) => `Attention : wipLimit ${json(warning.value)} ignoré : un entier strictement positif est attendu.`,
    'invalid-epic-priority': (warning) => `Attention : epicPriority ${json(warning.value)} ignoré : une liste d’identifiants d’EPIC est attendue.`,
    'unknown-epic': (warning) => `Attention : epicPriority : ${warning.id} est inconnu ou n’est pas un EPIC, ignoré.`,
  },
  sections: { workItems: 'Chantiers', ready: 'Prêts et bloqués', relations: 'Relations' },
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
  wip: (count, limit, reached) => `Travaux en cours : ${count}${limit === null ? '' : `, limite ${limit}${reached ? ' (limite atteinte)' : ''}`}`,
}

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

const stepLabel = (step) => TEXTS.steps[step] ?? step
const cell = (html) => `<td>${html}</td>`
const table = (heads, rows) => `<table><thead><tr>${heads.map((head) => `<th scope="col">${e(head)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`

function sliceText(slice) {
  return slice ? TEXTS.slice(slice.current, slice.count) : ''
}

function workItemRow(item, { delivery }) {
  const cells = [
    item.id,
    item.type,
    item.title,
    item.status,
    stepLabel(item.step),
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
  const text = TEXTS.causes[cause.cause]
  return typeof text === 'function' ? text(cause) : (text ?? cause.cause)
}

function warningText(warning) {
  const text = TEXTS.warnings[warning.code]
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

// Sections drawn by the page, in order; an unavailable one is drawn in its own place.
const SECTIONS = ['workItems', 'relations', 'ready']

function unavailableSection(entry) {
  return `<section><h2>${e(TEXTS.sections[entry.section])}</h2><p>${e(TEXTS.sectionUnavailable(entry.reason))}</p></section>`
}

// Entries whose section the page does not draw: listed after the sections.
function unknownUnavailable(entries) {
  const unknown = entries.filter((entry) => !SECTIONS.includes(entry.section))
  if (!unknown.length) {
    return ''
  }
  return `<section><ul>${unknown.map((entry) => `<li>${e(TEXTS.unavailable(TEXTS.sections[entry.section] ?? entry.section, entry.reason))}</li>`).join('')}</ul></section>`
}

function header(model) {
  const reference = model.referenceBranch === null ? TEXTS.noReferenceBranch : TEXTS.referenceBranch(model.referenceBranch)
  return `<header><h1>${e(TEXTS.title)}</h1><p>${e(TEXTS.generatedAt(utcDate(model.generatedAt)))}</p><p>${e(TEXTS.mode[model.mode] ?? model.mode)}</p><p>${e(reference)}</p></header>`
}

const STYLE = 'body{font-family:system-ui,sans-serif;margin:1.5rem;line-height:1.4}table{border-collapse:collapse;margin:.5rem 0}th,td{border:1px solid #888;padding:.25rem .5rem;text-align:left;vertical-align:top}summary{cursor:pointer;margin:.5rem 0}'

// The page of `model` (contract of types/overview.d.ts), as one HTML document.
export function renderOverviewPage(model) {
  const drawn = {
    workItems: workItemsSection,
    // Slice 3 draws the relations section here.
    relations: () => '',
    ready: readySection,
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
</body></html>
`
}
