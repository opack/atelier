// Ready and blocked work items (`atelier list --ready`): which signed work items not started can
// start, why the others cannot, and the drafts with what they wait for. The base of each candidate
// (the branch where its dependencies must be done) is given by the caller as data, `baseOf`.
// Pure functions: no access to the disk, git or the environment.

import { FIXED_NAMES } from './common.mjs'
import { NOT_STARTED_LABELS, byNumber, formatList, listEntry, workItemSteps } from './list.mjs'
import { fallbackReasonText, integrationAction } from './integration.mjs'
import { shownVersions } from './list-versions.mjs'
import { CLOSED_STATUSES, knownLinks, parentsOf, projectIndex, statusHere } from './relations.mjs'

// Why a dependency is not delivered in the projected index (see readyReport), or null when it is.
function causeOf(dependency, projected, shown, currentBranch) {
  const entry = projected.get(dependency)
  if (!entry) {
    return { cause: 'not-found', dependency }
  }
  if (statusHere(entry) === 'done') {
    return null
  }
  const shownStatus = shown.get(dependency)?.data.status ?? entry.branches[0]?.data.status ?? 'draft'
  if (shownStatus === 'abandoned') {
    return { cause: 'abandoned', dependency, status: 'abandoned' }
  }
  const done = entry.branches.filter((branch) => (branch.data.status ?? 'draft') === 'done')
  if (done.length) {
    const committed = done.filter((branch) => !branch.uncommitted)
    const onDisk = done.some((branch) => branch.uncommitted)
    const branches = [...new Set(committed.map((branch) => branch.branch))]
    const uncommitted = onDisk && !committed.some((branch) => branch.branch === currentBranch)
    return { cause: 'not-in-base', dependency, status: 'done', branches, uncommitted }
  }
  return { cause: 'not-done', dependency, status: shownStatus }
}

// Valid `wipLimit` (positive integer) or null; a declared invalid value adds an `invalid-wip-limit` warning.
function validWipLimit(value, warnings) {
  if (value === undefined) {
    return null
  }
  if (Number.isInteger(value) && value > 0) {
    return value
  }
  warnings.push({ code: 'invalid-wip-limit', value })
  return null
}

// Rank of each EPIC of `epicPriority` (identifiers in upper case; a duplicate keeps its first rank).
// An invalid list is ignored whole (`invalid-epic-priority`); an identifier unknown to the index or
// not an EPIC is skipped (`unknown-epic`).
function epicPriorityRanks(value, byId, warnings) {
  const ranks = new Map()
  if (value === undefined) {
    return ranks
  }
  if (!Array.isArray(value) || !value.every((entry) => typeof entry === 'string')) {
    warnings.push({ code: 'invalid-epic-priority', value })
    return ranks
  }
  value.forEach((entry, position) => {
    const id = entry.toUpperCase()
    if (byId.get(id)?.data.type !== 'EPIC') {
      warnings.push({ code: 'unknown-epic', id: entry })
    } else if (!ranks.has(id)) {
      ranks.set(id, position)
    }
  })
  return ranks
}

// Rank of the first listed EPIC found going up the `parent` links from the work item (its own parents
// first); Infinity when none is listed. Stops on a cycle.
function epicRank(index, { id, parent }, ranks) {
  if (!ranks.size) {
    return Infinity
  }
  const seen = new Set([id])
  let current = parentsOf(index, id, parent)[0] ?? null
  while (current && !seen.has(current)) {
    if (ranks.has(current)) {
      return ranks.get(current)
    }
    seen.add(current)
    current = knownLinks(index, current, 'parent')[0] ?? null
  }
  return Infinity
}

// Report of the work items not started and of the work in progress: { ready, blocked, drafts, wip,
// warnings }, EPIC excluded.
// - `index`: index of the known work items (buildWorkItemIndex) and `currentBranch`;
// - `baseOf({ id, parent })` (parent: the one that fixes the base, or null): { ref } (a branch of
//   the index, or `currentBranch` for its committed version), { unavailable: { branch, reason } },
//   or null when the base is unknown (a signed candidate is then judged neither ready nor blocked,
//   a draft has no cause);
// - `referenceBranch`: the branch of a project (a ref as for `baseOf`) where a `done` work item is
//   delivered, whatever its shown version says; null when unknown, and for a companion;
// - `config`: the raw `wipLimit` and `epicPriority` of the project (validated here, an invalid value is
//   ignored and gives a warning);
// - `warnings`: those already collected by the caller, completed and passed on to the report.
export function readyReport(index, { currentBranch, baseOf, referenceBranch = null, config = {}, warnings = [] }) {
  const shown = shownVersions(index, currentBranch)
  const byId = new Map(shown.map((version) => [version.id, version]))
  const wipLimit = validWipLimit(config.wipLimit, warnings)
  const epicRanks = epicPriorityRanks(config.epicPriority, byId, warnings)
  const steps = workItemSteps(shown)
  const projections = new Map()
  const projectedOn = (ref) => {
    if (!projections.has(ref)) {
      projections.set(ref, projectIndex(index, { ref, currentBranch }))
    }
    return projections.get(ref)
  }
  const delivered = (id) => referenceBranch !== null && statusHere(projectedOn(referenceBranch).get(id)) === 'done'
  const causesOn = (id, base) => base.unavailable
    ? [{ cause: 'base-unavailable', branch: base.unavailable.branch, reason: base.unavailable.reason }]
    : knownLinks(index, id, 'dependsOn').map((dependency) => causeOf(dependency, projectedOn(base.ref), byId, currentBranch)).filter(Boolean)
  let count = 0
  const ready = []
  const blocked = []
  const drafts = []
  for (const version of shown) {
    const { id, type, title, status, parent: own } = listEntry(version)
    if (type === 'EPIC' || CLOSED_STATUSES.includes(status) || delivered(id)) {
      continue
    }
    const { step } = steps.get(id)
    const signed = status === 'signed'
    // Started: a signed work item that no longer waits for its plan. An unreadable one is not judged:
    // it is started when it has a plan, and only signed without it.
    if (signed && step !== 'plan') {
      if (step !== 'unreadable' || version.files.includes(FIXED_NAMES.plan)) {
        count++
      }
      continue
    }
    const item = { id, type, title, status, step, location: version.location, parent: own }
    const base = baseOf({ id, parent: parentsOf(index, id, own)[0] ?? null })
    const causes = base ? causesOn(id, base) : null
    if (!signed) {
      drafts.push({ ...item, causes: causes ?? [] })
    } else if (causes?.length) {
      blocked.push({ ...item, causes })
    } else if (causes) {
      ready.push(item)
    }
  }
  const rankOf = (item) => epicRank(index, item, epicRanks)
  const sorted = (items) => items.sort((a, b) => rankOf(a) - rankOf(b) || byNumber(a, b))
  return {
    ready: sorted(ready),
    blocked: sorted(blocked),
    drafts: sorted(drafts),
    wip: { limit: wipLimit, count, reached: wipLimit !== null && count >= wipLimit },
    warnings,
  }
}

// ---------- Output ----------

// Message of a `base-fallback` warning ({ id, reason, parent }): the base of the work item falls back to the reference branch.
export function baseFallbackMessage({ id, reason, parent }) {
  return `Attention : base de ${id} prise sur la branche de référence : ${fallbackReasonText(reason, parent)}.`
}

// Codes of the warnings on the configuration.
export const CONFIG_WARNING_CODES = new Set(['invalid-wip-limit', 'invalid-epic-priority', 'unknown-epic'])

// Message of a warning on the configuration (`invalid-wip-limit`, `invalid-epic-priority`, `unknown-epic`).
export function configWarningMessage(warning) {
  switch (warning.code) {
    case 'invalid-wip-limit':
      return `Attention : wipLimit ${JSON.stringify(warning.value)} ignoré : un entier strictement positif est attendu.`
    case 'invalid-epic-priority':
      return `Attention : epicPriority ${JSON.stringify(warning.value)} ignoré : une liste d’identifiants d’EPIC est attendue.`
    case 'unknown-epic':
      return `Attention : epicPriority : ${warning.id} est inconnu ou n’est pas un EPIC, ignoré.`
    default:
      throw new Error(`Unknown configuration warning: ${warning.code}`)
  }
}

const wipLine = ({ limit, count, reached }) => (limit === null ? null : `Travaux en cours : ${count} / ${limit}${reached ? ' (limite atteinte)' : ''}`)

function causeLine(cause, remotes) {
  switch (cause.cause) {
    case 'abandoned':
      return `${cause.dependency} : abandonnée`
    case 'not-found':
      return `${cause.dependency} : introuvable`
    case 'not-done':
      return `${cause.dependency} : pas livrée (statut : ${cause.status})`
    case 'not-in-base': {
      const places = []
      if (cause.branches.length) {
        places.push(`done sur ${cause.branches.join(', ')}`)
      }
      if (cause.uncommitted) {
        places.push('done sur le disque, pas commitée')
      }
      return `${cause.dependency} : livrée mais pas dans la branche de base (${places.join(' ; ')})`
    }
    case 'base-unavailable':
      switch (cause.reason) {
        case 'diverged':
          return `base indisponible : la branche d’intégration ${cause.branch} a divergé de sa branche distante ; ${integrationAction(cause.branch, 'diverged', remotes[cause.branch])}`
        case 'missing':
          return `base indisponible : la branche d’intégration ${cause.branch} est introuvable ; ${integrationAction(cause.branch, 'missing')}`
        default:
          throw new Error(`Unknown base-unavailable reason: ${cause.reason}`)
      }
    default:
      throw new Error(`Unknown cause: ${cause.cause}`)
  }
}

// Lines of each section: the work items in the columns of `atelier list` (one formatting for all, so
// the columns line up across sections), then the causes under each.
function sectionsLines(sections, remotes) {
  const items = sections.flat()
  const rows = formatList(items.map((item) => ({ ...item, stepLabel: NOT_STARTED_LABELS[item.step] ?? 'illisible', parent: item.parent.join(', ') }))).split('\n')
  let position = 0
  return sections.map((section) => section.flatMap((item) => [rows[position++], ...(item.causes ?? []).map((cause) => `  ${causeLine(cause, remotes)}`)]))
}

// Text of the report: the work in progress (when a limit is declared), then the ready work items,
// the blocked ones and the drafts; an empty section takes one line, no work item not started takes one line.
// `remotes`: remote read for each integration branch (branch → remote), for the action of a diverged one.
export function formatReady({ ready, blocked, drafts, wip, warnings = [] }, remotes = {}) {
  const sections = []
  const line = wipLine(wip)
  if (line) {
    sections.push([line])
  }
  if (!ready.length && !blocked.length && !drafts.length) {
    // Without a reference branch nothing was judged: do not claim there is nothing to judge.
    const unjudged = warnings.some((warning) => warning.code === 'no-reference-branch')
    sections.push([unjudged ? 'Aucun chantier jugé : branche de référence introuvable.' : 'Aucun chantier non commencé.'])
  } else {
    const [readyLines, blockedLines, draftLines] = sectionsLines([ready, blocked, drafts], remotes)
    sections.push(ready.length ? ['Prêts', ...readyLines] : ['Prêts : aucun'])
    sections.push(blocked.length ? ['Bloqués', ...blockedLines] : ['Bloqués : aucun'])
    sections.push(drafts.length ? ['Brouillons', ...draftLines] : ['Brouillons : aucun'])
  }
  return sections.map((lines) => lines.join('\n')).join('\n\n')
}
