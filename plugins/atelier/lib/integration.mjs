// EPIC with an integration branch (`epic_delivery: whole`): the option in the spec header and
// the base of a work item, i.e. the branch its work starts from and is reviewed against.
// Pure functions: no access to the disk, git or the environment.

import { DEFAULT_REMOTE } from './remote.mjs'
import { CLOSED_STATUSES, headerOf, parseRelations } from './relations.mjs'

// ---------- Integration branch ----------

export const EPIC_DELIVERY_FIELD = 'epic_delivery'

export const EPIC_DELIVERY_VALUES = ['whole', 'by_lot']

export function isEpicHeader(data) {
  return (data?.type ?? '').toUpperCase() === 'EPIC'
}

// Whether the header declares the option; an absent or empty value means `by_lot`.
export function hasIntegrationBranch(data) {
  return isEpicHeader(data) && data?.[EPIC_DELIVERY_FIELD] === 'whole'
}

// Whether the work item `id` has the option in the header of the current tree, otherwise of the
// first branch (as workItemBase judges the parents of the children), not in the version shown.
export function hasIntegrationBranchHere(index, id) {
  return hasIntegrationBranch(headerOf(index.get(id)))
}

// { key, value } when an EPIC gives the option a value atelier does not know, else null: read as `by_lot`,
// it would silently change how the EPIC is delivered. On another type nothing reads the option.
export function epicDeliveryProblem(data) {
  const value = data?.[EPIC_DELIVERY_FIELD]
  if (!isEpicHeader(data) || !value || EPIC_DELIVERY_VALUES.includes(value)) {
    return null
  }
  return { key: EPIC_DELIVERY_FIELD, value }
}

// Problems of the option in a spec header, as a list.
export function integrationOptionProblems(data) {
  const value = data?.[EPIC_DELIVERY_FIELD]
  if (value === undefined || value === null || value === '') {
    return []
  }
  if (!isEpicHeader(data)) {
    return [`En-tête : « ${EPIC_DELIVERY_FIELD} » ne concerne qu’un EPIC (type : ${data?.type || '?'}) ; retire-le.`]
  }
  if (epicDeliveryProblem(data)) {
    return [`En-tête : « ${EPIC_DELIVERY_FIELD} » doit valoir whole ou by_lot (valeur : « ${value} »).`]
  }
  return []
}

// Integration branch of an EPIC, from the name of its directory.
export function integrationBranchName(directory) {
  return `epic/${directory}`
}

// Why the base of a work item falls back to the default branch, by reason; `detail` (the cycle path)
// is optional.
const FALLBACK_REASONS = {
  'parent-not-found': (parent) => `le parent ${parent} est introuvable dans les branches du projet`,
  'parent-cycle': (parent, detail) => `cycle rel_parent ${detail ? `(${detail})` : `sur ${parent}`}`,
  'epic-directory-not-found': (parent) => `dossier de l’EPIC ${parent} introuvable`,
}

// Text of a `base-fallback` reason (`parent-not-found`, `parent-cycle`, `epic-directory-not-found`)
// for the parent at fault; throws on an unknown reason.
export function fallbackReasonText(reason, parent, detail = null) {
  const text = FALLBACK_REASONS[reason]
  if (!text) {
    throw new Error(`Unknown base-fallback reason: ${reason}`)
  }
  return text(parent, detail)
}

// Base of a work item whose parent is `parentId` (null without parent): the integration branch of
// the closest ancestor EPIC declaring the option, following `rel_parent` from the parent; otherwise
// `defaultBranch` (null when unknown). An EPIC is not its own ancestor: its base is that of its
// parent. A parent missing from the index or a `rel_parent` cycle gives the default branch and a
// warning. `index` comes from buildWorkItemIndex. Returns { branch, epic, warning, fallback }, where
// `fallback` ({ reason, parent }, absent without fallback) says why the default branch was taken: the
// reason (`parent-not-found`, `parent-cycle`, `epic-directory-not-found`) and the parent at fault.
export function workItemBase(index, parentId, defaultBranch) {
  const fallback = (reason = null, parent = null, detail = null) => ({
    branch: defaultBranch ?? null,
    epic: null,
    warning: reason && `Base : ${fallbackReasonText(reason, parent, detail)} ; base prise sur la branche par défaut.`,
    ...(reason && { fallback: { reason, parent } }),
  })
  const visited = new Set()
  let current = parentId ? String(parentId).toUpperCase() : null
  while (current) {
    if (visited.has(current)) {
      return fallback('parent-cycle', current, [...visited, current].join(' → '))
    }
    visited.add(current)
    const entry = index.get(current)
    const data = headerOf(entry)
    if (!data) {
      return fallback('parent-not-found', current)
    }
    if (hasIntegrationBranch(data)) {
      if (!entry.directory) {
        return fallback('epic-directory-not-found', current)
      }
      return { branch: integrationBranchName(entry.directory), epic: current, warning: null }
    }
    current = parseRelations(data).parent[0] ?? null
  }
  return fallback()
}

// Action to take when the integration branch `branch` is unavailable (`reason`: 'missing' | 'diverged').
export function integrationAction(branch, reason, remoteName) {
  switch (reason) {
    case 'diverged':
      return `synchronise-la par une fusion, jamais un rebase (sur elle : git merge --no-edit ${remoteName}/${branch}, puis git push)`
    case 'missing':
      return 'récupère-la (git fetch) ou pousse-la'
    default:
      throw new Error(`Unknown integration branch reason: ${reason}`)
  }
}

// Git reference to use for the integration branch `branch`, from what git says about its local
// branch and its remote-tracking branch (`local`, `remote`: whether each exists; `localInRemote`,
// `remoteInLocal`: whether one contains the other). The more advanced one when one contains the
// other; never the default branch. Returns { ref: 'local' | 'remote' } or { error, reason: 'missing' | 'diverged' }.
export function integrationRefChoice({ branch, local, remote, localInRemote = false, remoteInLocal = false, remoteName = DEFAULT_REMOTE }) {
  if (!local && !remote) {
    return { reason: 'missing', error: `la branche d’intégration ${branch} est introuvable, ni locale ni distante : ${integrationAction(branch, 'missing')}.` }
  }
  if (!local || (remote && localInRemote)) {
    return { ref: 'remote' }
  }
  if (!remote || remoteInLocal) {
    return { ref: 'local' }
  }
  return { reason: 'diverged', error: `la branche d’intégration ${branch} et sa branche distante ont divergé : ${integrationAction(branch, 'diverged', remoteName)} avant de continuer.` }
}

// Dependencies among `ids` that are not in the current tree and are `done` only in the integration
// branch of their EPIC, not yet in the default branch `defaultBranch` (local or remote-tracking):
// Map id → { branch, epic }. They reach the default branch with the EPIC.
export function integrationDeliveries(index, ids, defaultBranch = null) {
  const onBranch = (name, target) => name === target || name.endsWith(`/${target}`)
  const deliveries = new Map()
  for (const id of ids) {
    const entry = index.get(id)
    if (!entry || entry.here) continue
    const base = workItemBase(index, parseRelations(headerOf(entry)).parent[0] ?? null, null)
    if (!base.epic) continue
    const doneOn = (target) => entry.branches.some(({ branch, data }) => onBranch(branch, target) && data?.status === 'done')
    if (doneOn(base.branch) && !(defaultBranch && doneOn(defaultBranch))) {
      deliveries.set(id, { branch: base.branch, epic: base.epic })
    }
  }
  return deliveries
}

// Open EPICs with an integration branch, read from every branch of the index: [{ id, branch }] by id.
// An EPIC is open when the version of its integration branch is neither done nor abandoned: the version
// on `chosenRefOf(branch)` (short ref the rule chose, null when none; the tree's when it is `currentBranch`), else the most recent version found
// on a branch of that name (local or remote-tracking), else the one of `currentBranch` or of the tree. The version kept must declare the integration branch.
export function openIntegrationEpics(index, { currentBranch, chosenRefOf }) {
  const epics = []
  for (const entry of index.values()) {
    const declared = [entry.here, ...entry.branches.map((version) => version.data)].filter((data) => hasIntegrationBranch(data))
    if (declared.length === 0 || !entry.directory) continue
    const branch = integrationBranchName(entry.directory)
    const chosen = chosenRefOf(branch)
    const named = entry.branches.filter((version) => version.branch === branch || version.branch.endsWith(`/${branch}`))
    const found = named.find((version) => version.branch === chosen)
      ?? [...named].sort((a, b) => (b.date ?? 0) - (a.date ?? 0))[0]
    // The index leaves out the current branch: when the rule chose it, its version is the one of the tree.
    const chosenHere = chosen && chosen === currentBranch ? entry.here : null
    const data = chosenHere ?? found?.data ?? (branch === currentBranch ? entry.here : null) ?? headerOf(entry)
    if (!hasIntegrationBranch(data)) continue
    if (!CLOSED_STATUSES.includes(data?.status || 'draft')) {
      epics.push({ id: entry.id, branch })
    }
  }
  return epics.sort((a, b) => a.id.localeCompare(b.id))
}

// Message when HEAD has no common ancestor with the base `ref` (`shallow`: a shallow clone, whose history
// may only be incomplete).
export function mergeBaseMissingMessage(ref, shallow = false) {
  const advice = shallow ? ' Le clone est superficiel : « git fetch --unshallow » récupère l’historique complet.' : ''
  return `HEAD n’a aucun ancêtre commun avec la base ${ref} : elle ne peut pas servir de base.${advice}`
}
