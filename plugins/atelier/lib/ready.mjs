// Ready and blocked work items (`atelier list --ready`): which work items not started can start, and
// why the others cannot. The base of each candidate (the branch where its dependencies must be
// done) is given by the caller as data, `baseOf`.
// Pure functions: no access to the disk, git or the environment.

import { NOT_STARTED_LABELS, formatList, workItemSteps } from './list.mjs'
import { shownVersions } from './list-versions.mjs'
import { parseRelations, projectIndex, statusHere } from './relations.mjs'

const NOT_STARTED_STEPS = Object.keys(NOT_STARTED_LABELS)

const number = (id) => Number(id.split('-')[1])

// Header of every known version of a work item: current tree, other branches, committed version of
// the current branch (the union of their links is what counts, ADR 0001).
function allHeaders(index, entry) {
  return [entry.here, ...entry.branches.map((branch) => branch.data), index.heads.get(entry.id)?.data].filter(Boolean)
}

function union(headers, relation) {
  return [...new Set(headers.flatMap((data) => parseRelations(data)[relation]))]
}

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
    return { cause: 'not-in-base', dependency, status: 'done', branches, uncommitted: onDisk && !committed.some((branch) => branch.branch === currentBranch) }
  }
  return { cause: 'not-done', dependency, status: shownStatus }
}

// Report of the ready and blocked work items: { ready, blocked, wip, warnings }.
// - `index`: index of the known work items (buildWorkItemIndex) and `currentBranch`;
// - `baseOf({ id, parent })` (parent: the one that fixes the base, or null): { ref } (a branch of
//   the index, or `currentBranch` for its committed version) or { unavailable: { branch, reason } };
// - `wipLimit` (positive integer or null) and `warnings`, passed on to the report.
export function readyReport(index, { currentBranch, baseOf, wipLimit = null, warnings = [] }) {
  const shown = shownVersions(index, currentBranch)
  const byId = new Map(shown.map((version) => [version.id, version]))
  const steps = workItemSteps(shown)
  const projections = new Map()
  const projectedOn = (ref) => {
    if (!projections.has(ref)) {
      projections.set(ref, projectIndex(index, { ref, currentBranch }))
    }
    return projections.get(ref)
  }
  const notStarted = shown.filter((version) => version.data.type !== 'EPIC' && NOT_STARTED_STEPS.includes(steps.get(version.id).step))
  const count = shown.filter((version) => version.data.type !== 'EPIC' && version.data.status === 'signed').length
  const ready = []
  const blocked = []
  for (const version of notStarted) {
    const headers = allHeaders(index, index.get(version.id))
    const own = parseRelations(version.data).parent
    const item = {
      id: version.id,
      type: version.data.type,
      title: version.data.title ?? '',
      status: version.data.status,
      step: steps.get(version.id).step,
      location: version.location,
      parent: own,
    }
    const base = baseOf({ id: version.id, parent: own[0] ?? union(headers, 'parent')[0] ?? null })
    const causes = base.unavailable
      ? [{ cause: 'base-unavailable', ...base.unavailable }]
      : union(headers, 'dependsOn').map((dependency) => causeOf(dependency, projectedOn(base.ref), byId, currentBranch)).filter(Boolean)
    if (causes.length) {
      blocked.push({ ...item, causes })
    } else {
      ready.push(item)
    }
  }
  const sorted = (items) => items.sort((a, b) => number(a.id) - number(b.id) || a.id.localeCompare(b.id))
  return {
    ready: sorted(ready),
    blocked: sorted(blocked),
    wip: { limit: wipLimit, count, reached: wipLimit !== null && count >= wipLimit },
    warnings,
  }
}

// ---------- Output ----------

const wipLine = ({ limit, count, reached }) => (limit === null ? null : `Travaux en cours : ${count} / ${limit}${reached ? ' (limite atteinte)' : ''}`)

function causeLine(cause) {
  switch (cause.cause) {
    case 'abandoned':
      return `${cause.dependency} : abandonnée`
    case 'not-found':
      return `${cause.dependency} : introuvable`
    case 'not-done':
      return `${cause.dependency} : pas livrée (statut : ${cause.status})`
    case 'not-in-base': {
      const places = [...(cause.branches.length ? [`done sur ${cause.branches.join(', ')}`] : []), ...(cause.uncommitted ? ['done sur le disque, pas commitée'] : [])]
      return `${cause.dependency} : livrée mais pas dans la branche de base (${places.join(' ; ')})`
    }
    case 'base-unavailable':
      switch (cause.reason) {
        case 'diverged':
          return `base indisponible : la branche d’intégration ${cause.branch} a divergé de sa branche distante ; synchronise-la par une fusion (git merge --no-edit origin/${cause.branch}, puis git push)`
        case 'missing':
          return `base indisponible : la branche d’intégration ${cause.branch} est introuvable ; récupère-la (git fetch) ou pousse-la`
        default:
          throw new Error(`Unknown base-unavailable reason: ${cause.reason}`)
      }
    default:
      throw new Error(`Unknown cause: ${cause.cause}`)
  }
}

// Lines of each section: the work items in the columns of `atelier list` (one formatting for all, so
// the columns line up across sections), then the causes under each.
function sectionsLines(...sections) {
  const items = sections.flat()
  const rows = formatList(items.map((item) => ({ ...item, stepLabel: NOT_STARTED_LABELS[item.step], parent: item.parent.join(', ') }))).split('\n')
  let position = 0
  return sections.map((section) => section.flatMap((item) => [rows[position++], ...(item.causes ?? []).map((cause) => `  ${causeLine(cause)}`)]))
}

// Text of the report: the work in progress (when a limit is declared), then the ready and the
// blocked work items; an empty section takes one line, no work item not started takes one line.
export function formatReady({ ready, blocked, wip }) {
  const sections = []
  const line = wipLine(wip)
  if (line) {
    sections.push([line])
  }
  if (!ready.length && !blocked.length) {
    sections.push(['Aucun chantier non commencé.'])
  } else {
    const [readyLines, blockedLines] = sectionsLines(ready, blocked)
    sections.push(ready.length ? ['Prêts', ...readyLines] : ['Prêts : aucun'])
    sections.push(blocked.length ? ['Bloqués', ...blockedLines] : ['Bloqués : aucun'])
  }
  return sections.map((lines) => lines.join('\n')).join('\n\n')
}
