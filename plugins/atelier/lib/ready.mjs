// State of each work item, and from it the ready and blocked work items (`atelier list --ready`):
// which signed work items not started can start, why the others cannot, and the drafts with what
// they wait for. The base of each candidate (the branch where its dependencies must be done) is given
// by the caller as data, `baseOf`.
// Pure functions: no access to the disk, git or the environment.

import { FIXED_NAMES } from './common.mjs'
import { NOT_STARTED_LABELS, byNumber, formatList, listEntry, workItemSteps } from './list.mjs'
import { fallbackReasonText, integrationAction } from './integration.mjs'
import { shownVersions } from './list-versions.mjs'
import { CLOSED_STATUSES, knownLinks, parentsOf, projectIndex, statusHere } from './relations.mjs'

// Why a dependency is not delivered in the projected index (see readyAnalysis), or null when it is.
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

// The index projected on each ref asked for (see projectIndex), each projection built once.
function projectionsOf(index, currentBranch) {
  const projections = new Map()
  return (ref) => {
    if (!projections.has(ref)) {
      projections.set(ref, projectIndex(index, { ref, currentBranch }))
    }
    return projections.get(ref)
  }
}

// Whether a work item ({ id, parent, header }) is `done` in the branch where it is delivered, a ref given by
// `deliveryRefOf`; null when that ref is (the branch is unknown or gone): neither delivered nor awaited.
export function deliveryJudge(index, currentBranch, deliveryRefOf) {
  const projectedOn = projectionsOf(index, currentBranch)
  return (workItem) => {
    const ref = deliveryRefOf(workItem)
    return ref === null ? null : statusHere(projectedOn(ref).get(workItem.id)) === 'done'
  }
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

// Whether a signed work item has started. An unreadable one is not judged: it has started when it has
// a plan. An EPIC has started once it has a child (`parents`: the identifiers named as parent), its
// plan does not count. Another one has started once it no longer waits for its plan.
function hasStarted(version, step, parents) {
  if (step === 'unreadable') {
    return version.files.includes(FIXED_NAMES.plan)
  }
  if (version.data.type === 'EPIC') {
    return parents.has(version.id)
  }
  return step !== 'plan'
}

// { state, causes } of a work item. `delivered`: done in the branch where it is delivered, which prevails
// on the shown version. `causesOf()` gives the blocking causes, or null when the base is unknown; it is asked
// only for a draft and for a signed work item not started.
function stateOf({ status, step, delivered, started, causesOf }) {
  if (delivered) {
    return { state: 'delivered', causes: [] }
  }
  if (CLOSED_STATUSES.includes(status)) {
    return { state: status, causes: [] }
  }
  if (status !== 'signed') {
    return { state: 'draft', causes: causesOf() ?? [] }
  }
  if (started) {
    return { state: 'in-progress', causes: [] }
  }

  // An unreadable work item is not judged.
  const causes = step === 'unreadable' ? null : causesOf()
  if (!causes) {
    return { state: 'signed', causes: [] }
  }
  return { state: causes.length ? 'blocked' : 'ready', causes }
}

// The states of all the work items, and the report of those not started and of the work in progress:
// { states, report }. `states`: Map id → { state, causes }, EPIC included. `report`: { ready, blocked,
// drafts, wip, warnings }, EPIC excluded (a warning may still name one).
// - `index`: index of the known work items (buildWorkItemIndex) and `currentBranch`;
// - `baseOf({ id, parent, header })` (parent: the one that fixes the base, or null; header: that of
//   the shown version): { ref } (a branch of the index, or `currentBranch` for its committed version),
//   { unavailable: { branch, reason } }, or null when the base is unknown (a signed candidate is then
//   `signed`, neither ready nor blocked, a draft has no cause);
// - `deliveryRefOf({ id, parent, header })`: the branch (a ref as for `baseOf`) where a `done` work item is
//   delivered, whatever its shown version says; null when unknown or gone. Without it, `referenceBranch` for
//   all: that of a project, null when unknown and for a companion;
// - `config`: the raw `wipLimit` and `epicPriority` of the project (validated here, an invalid value is
//   ignored and gives a warning);
// - `warnings`: those already collected by the caller, completed and passed on to the report.
export function readyAnalysis(index, { currentBranch, baseOf, referenceBranch = null, deliveryRefOf = () => referenceBranch, config = {}, warnings = [] }) {
  const shown = shownVersions(index, currentBranch)
  const byId = new Map(shown.map((version) => [version.id, version]))
  const wipLimit = validWipLimit(config.wipLimit, warnings)
  const epicRanks = epicPriorityRanks(config.epicPriority, byId, warnings)
  const steps = workItemSteps(shown)

  const projectedOn = projectionsOf(index, currentBranch)
  const isDeliveredThere = deliveryJudge(index, currentBranch, deliveryRefOf)
  const causesOn = (id, base) => base.unavailable
    ? [{ cause: 'base-unavailable', branch: base.unavailable.branch, reason: base.unavailable.reason }]
    : knownLinks(index, id, 'dependsOn').map((dependency) => causeOf(dependency, projectedOn(base.ref), byId, currentBranch)).filter(Boolean)
  const idsNamedAsParent = new Set(shown.flatMap((version) => parentsOf(index, version.id, listEntry(version).parent)))

  const states = new Map()
  let inProgressCount = 0
  const ready = []
  const blocked = []
  const drafts = []

  for (const version of shown) {
    const { id, type, title, status, parent: own } = listEntry(version)
    const { step } = steps.get(id)

    const workItem = { id, parent: parentsOf(index, id, own)[0] ?? null, header: version.data }
    const causesOf = () => {
      const base = baseOf(workItem)
      return base ? causesOn(id, base) : null
    }
    const started = hasStarted(version, step, idsNamedAsParent)
    const { state, causes } = stateOf({ status, step, delivered: isDeliveredThere(workItem) === true, started, causesOf })
    states.set(id, { state, causes })

    if (type === 'EPIC') {
      continue
    }

    const item = { id, type, title, status, step, location: version.location, parent: own }
    if (state === 'in-progress') {
      inProgressCount++
    } else if (state === 'draft') {
      drafts.push({ ...item, causes })
    } else if (state === 'blocked') {
      blocked.push({ ...item, causes })
    } else if (state === 'ready') {
      ready.push(item)
    }
  }

  const rankOf = (item) => epicRank(index, item, epicRanks)
  const sorted = (items) => items.sort((a, b) => rankOf(a) - rankOf(b) || byNumber(a, b))

  const report = {
    ready: sorted(ready),
    blocked: sorted(blocked),
    drafts: sorted(drafts),
    wip: { limit: wipLimit, count: inProgressCount, reached: wipLimit !== null && inProgressCount >= wipLimit },
    warnings,
  }

  return { states, report }
}

// The report alone (same arguments as readyAnalysis).
export function readyReport(index, options) {
  return readyAnalysis(index, options).report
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
      return `${cause.dependency} : pas close (statut : ${cause.status})`
    case 'not-in-base': {
      const places = []
      if (cause.branches.length) {
        places.push(`done sur ${cause.branches.join(', ')}`)
      }
      if (cause.uncommitted) {
        places.push('done sur le disque, pas commitée')
      }
      return `${cause.dependency} : close mais pas dans la branche de base (${places.join(' ; ')})`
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
// `baseUnavailable`: a work item was not judged for want of its base, which the report does not say.
export function formatReady({ ready, blocked, drafts, wip, warnings = [] }, remotes = {}, baseUnavailable = false) {
  const sections = []
  const line = wipLine(wip)
  if (line) {
    sections.push([line])
  }
  if (!ready.length && !blocked.length && !drafts.length) {
    // Without a base nothing was judged: do not claim there is nothing to judge.
    const nothingListed = baseUnavailable ? 'Aucun chantier jugé : base indisponible.' : 'Aucun chantier non commencé.'
    const noReference = warnings.some((warning) => warning.code === 'no-reference-branch')
    sections.push([noReference ? 'Aucun chantier jugé : branche de référence introuvable.' : nothingListed])
  } else {
    const [readyLines, blockedLines, draftLines] = sectionsLines([ready, blocked, drafts], remotes)
    sections.push(ready.length ? ['Prêts', ...readyLines] : ['Prêts : aucun'])
    sections.push(blocked.length ? ['Bloqués', ...blockedLines] : ['Bloqués : aucun'])
    sections.push(drafts.length ? ['Brouillons', ...draftLines] : ['Brouillons : aucun'])
    if (baseUnavailable) {
      sections.push(['Des chantiers ne sont pas jugés : base indisponible.'])
    }
  }
  return sections.map((lines) => lines.join('\n')).join('\n\n')
}
