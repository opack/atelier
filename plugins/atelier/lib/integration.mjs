// The base of a work item, i.e. the branch its work starts from and is reviewed against: the base it
// declares (`branch_base`), what an ancestor EPIC gives (its `branch:` when it is delivered as a
// whole, `epic_delivery: whole`, else its own `branch_base`), or the base of the project (`branchBase`).
// Pure functions: no access to the disk, git or the environment.

import { shellArgument } from './common-shell.mjs'
import { DEFAULT_REMOTE } from './remote.mjs'
import { CLOSED_STATUSES, headerOf, parseRelations, unreadableOf } from './relations.mjs'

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

// The integration branch of the EPIC `id`, delivered as a whole, whose header declares `declared` (ADR 0084):
// { branch }, or { branch, reason, error } when it is unavailable. `official` is its official branch (see
// readOfficialBranch), `refusal` saying why an ambiguous or diverged one cannot be taken; null for a closed EPIC
// and for the displays, which take the branch declared.
export function epicBranchChoice(id, declared, official = null, refusal = null) {
  const unavailable = (reason, why) => ({ branch: official?.branch ?? (declared || null), reason, error: `base indisponible : ${why}` })
  if (official?.kind === 'found') {
    return { branch: official.branch }
  }
  if (official?.kind === 'ambiguous' || official?.kind === 'diverged') {
    return unavailable(official.kind, refusal)
  }
  if (!declared) {
    return unavailable('epic-branch-empty', `${id} est livré d’un bloc et son champ « branch » est vide : rattache-le à sa branche (/atelier:use ${id}).`)
  }
  if (official) {
    return unavailable('missing', `la branche d’intégration ${declared} de ${id} est introuvable : aucune branche connue ne porte une version de ${id} qui se déclare ; récupère-la (git fetch) ou pousse-la.`)
  }
  return { branch: declared }
}

// The integration branch of an EPIC as the versions already read declare it (see epicBranchChoice): what
// the displays and the hooks of each turn take.
export function declaredEpicBranch(id, entry) {
  return epicBranchChoice(id, headerOf(entry).branch)
}

// ---------- Declared base ----------

export const BRANCH_BASE_KEY = 'branchBase'

export const BRANCH_BASE_FIELD = 'branch_base'

// What git refuses in a branch name (git check-ref-format), a leading `-` included: it would be read as an option.
const FORBIDDEN_IN_BRANCH_NAME = [/^-/, /^HEAD$/, /\.\.|@\{|\/\//, /(^|\/)\./, /\.lock(\/|$)/, /^\/|[/.]$/, /[\x00-\x20\x7f~^:?*[\\]/]

function isBranchName(value) {
  return typeof value === 'string' && value !== '' && !FORBIDDEN_IN_BRANCH_NAME.some((forbidden) => forbidden.test(value))
}

// The base that `key` declares with `value`: { key, value, branch }, `branch` null when the value is not a
// branch name; null when the key is absent. An empty value is not an absent one.
export function declaredBase(key, value) {
  if (value === undefined) {
    return null
  }
  return { key, value, branch: isBranchName(value) ? value : null }
}

// The base a spec header declares for its work item (see declaredBase), or null: unlike a key of the
// configuration, an empty field, as templates leave it, declares none.
export function headerDeclaredBase(data) {
  return declaredBase(BRANCH_BASE_FIELD, data?.[BRANCH_BASE_FIELD] || undefined)
}

// Git reference of a declared base, never replaced by another one: `ref` is the branch as found on the remote
// `remoteName` (the local branch without remote), null when absent; `refusal` says why no remote is chosen.
// Returns { ref } or { error, reason: 'base-invalid' | 'remote-unchosen' | 'base-missing' }.
export function declaredRefChoice({ declared: { key, value, branch }, ref, remoteName, refusal }) {
  const unavailable = (reason, why) => ({ reason, error: `base indisponible : « ${key} » vaut ${JSON.stringify(value)}, ${why}.` })
  if (!branch) {
    return unavailable('base-invalid', 'qui n’est pas un nom de branche : corrige la valeur')
  }
  if (refusal) {
    return unavailable('remote-unchosen', `mais la branche ne peut pas être lue : ${refusal}`)
  }
  if (!ref) {
    // The branch is named in the fetch: a single-branch clone would not bring it back otherwise.
    return unavailable('base-missing', remoteName
      ? `branche absente des refs de ${remoteName} : pousse-la si elle n’y est pas, puis lance « git fetch ${remoteName} ${shellArgument(`+refs/heads/${branch}:refs/remotes/${remoteName}/${branch}`)} »`
      : 'branche introuvable dans ce dépôt, qui n’a pas de remote : crée-la')
  }
  return { ref }
}

// ---------- Base of a work item ----------

// Why the base of a work item falls back to the base of the project, by reason; `detail` (the cycle path)
// is optional.
const FALLBACK_REASONS = {
  'parent-not-found': (parent) => `le parent ${parent} est introuvable dans les branches du projet`,
  'parent-cycle': (parent, detail) => `cycle rel_parent ${detail ? `(${detail})` : `sur ${parent}`}`,
}

// Text of a `base-fallback` reason (`parent-not-found`, `parent-cycle`)
// for the parent at fault; throws on an unknown reason.
export function fallbackReasonText(reason, parent, detail = null) {
  const text = FALLBACK_REASONS[reason]
  if (!text) {
    throw new Error(`Unknown base-fallback reason: ${reason}`)
  }
  return text(parent, detail)
}

// Base made unavailable by the unreadable spec of `id` (the work item or one of its parents), `unreadable`
// being its cause (see unreadableCause): no branch, never that of another rule.
export function baseHiddenBy(id, unreadable) {
  return { branch: null, epic: null, warning: null, unreadableSpec: { id, unreadable } }
}

// The closest EPIC delivered as a whole among `parentId` and its ancestors, or null: under it, the base is
// its branch, whatever is declared in between.
export function wholeAncestor(index, parentId) {
  const visited = new Set()
  let current = parentId ?? null
  while (current && !visited.has(current)) {
    visited.add(current)
    const data = headerOf(index.get(current))
    if (hasIntegrationBranch(data)) {
      return current
    }
    current = parseRelations(data).parent[0] ?? null
  }
  return null
}

// What the ancestors of a work item give, following `rel_parent` from `parentId` (null without parent):
// { base } from the closest EPIC that fixes one (see workItemBase), or from an unreadable parent, which hides
// it; else { fallback: { reason, parent, detail } } when the chain is broken (see fallbackReasonText), else {}.
function baseOfAncestors(index, parentId, epicBranchOf) {
  const visited = new Set()
  let current = parentId ? String(parentId).toUpperCase() : null
  while (current) {
    if (visited.has(current)) {
      return { fallback: { reason: 'parent-cycle', parent: current, detail: [...visited, current].join(' → ') } }
    }
    visited.add(current)
    const entry = index.get(current)
    const data = headerOf(entry)
    if (!data) {
      return { fallback: { reason: 'parent-not-found', parent: current } }
    }
    // Judged before the type, which an unreadable header may well not give.
    const unreadable = unreadableOf(entry)
    if (unreadable) {
      return { base: baseHiddenBy(current, unreadable) }
    }
    if (isEpicHeader(data)) {
      if (hasIntegrationBranch(data)) {
        const { branch, reason, error } = epicBranchOf(current, entry)
        return { base: { branch, epic: current, warning: null, ...(error && { epicError: { reason, error } }) } }
      }
      const declared = headerDeclaredBase(data)
      if (declared) {
        return { base: baseDeclaredBy(declared) }
      }
    }
    current = parseRelations(data).parent[0] ?? null
  }
  return {}
}

const baseDeclaredBy = (declared) => ({ branch: declared.branch, epic: null, warning: null, declared })

// Base of a work item declaring `ownDeclared` (see headerDeclaredBase), whose parent is `parentId` (null
// without parent), the first that applies: its own declaration; what the closest ancestor EPIC that fixes
// a base gives (its integration branch, read by `epicBranchOf(id, entry)`, when it is delivered as a whole,
// else its declaration); the base of the project, `projectDeclared` (see declaredBase), else
// `defaultBranch` (null when unknown). An EPIC is not its own ancestor. An unreadable parent met on the way,
// whatever its type says, gives no branch, never that of the next rule. A parent missing from the index
// or a `rel_parent` cycle gives the base of the project and a warning. `index` comes from
// buildWorkItemIndex.
// Returns { branch, epic, warning, fallback, declared, epicError, unreadableSpec }: `epic` is the EPIC whose
// integration branch is the base, else null; `declared` (absent when the base is not a declared one) is the
// declaration that gives `branch`; `fallback` ({ reason, parent }, absent without fallback) says why the
// base of the project was taken: the reason (`parent-not-found`, `parent-cycle`) and the parent at fault;
// `epicError` ({ reason, error }, absent otherwise) says why the integration branch is unavailable (see
// epicBranchChoice); `unreadableSpec` (absent otherwise) says which unreadable spec makes the base
// unavailable (see baseHiddenBy).
export function workItemBase(index, parentId, defaultBranch, projectDeclared = null, ownDeclared = null, epicBranchOf = declaredEpicBranch) {
  if (ownDeclared) {
    return baseDeclaredBy(ownDeclared)
  }
  const { base, fallback } = baseOfAncestors(index, parentId, epicBranchOf)
  if (base) {
    return base
  }
  const takenFrom = projectDeclared ? `la base du projet (« ${projectDeclared.key} »)` : 'la branche par défaut'
  return {
    branch: projectDeclared ? projectDeclared.branch : defaultBranch ?? null,
    epic: null,
    warning: fallback ? `Base : ${fallbackReasonText(fallback.reason, fallback.parent, fallback.detail)} ; base prise sur ${takenFrom}.` : null,
    ...(fallback && { fallback: { reason: fallback.reason, parent: fallback.parent } }),
    ...(projectDeclared && { declared: projectDeclared }),
  }
}

// The base (see workItemBase) of the branch where a work item is delivered: its own, except under an EPIC delivered
// as a whole, which delivers its children with itself (ADR 0083). An unreadable EPIC on the way hides it; a base
// that still names an EPIC (`epic`) comes from a cycle of such EPICs, and says nothing of the delivery.
export function deliveryBaseOf(index, parentId, projectDeclared = null, ownDeclared = null) {
  const climbed = new Set()
  let parent = parentId
  let declared = ownDeclared
  let epic = wholeAncestor(index, parent)
  while (epic && !climbed.has(epic)) {
    climbed.add(epic)
    const unreadable = unreadableOf(index.get(epic))
    if (unreadable) {
      return baseHiddenBy(epic, unreadable)
    }
    const header = headerOf(index.get(epic))
    parent = parseRelations(header).parent[0] ?? null
    declared = headerDeclaredBase(header)
    epic = wholeAncestor(index, parent)
  }
  return workItemBase(index, parent, null, projectDeclared, declared)
}

// Action to take when the integration branch `branch` is unavailable (`reason`: 'missing' | 'diverged').
export function integrationAction(branch, reason, remoteName) {
  switch (reason) {
    case 'diverged':
      return `synchronise-la par une fusion, jamais un rebase (sur elle : git merge --no-edit ${shellArgument(`${remoteName}/${branch}`)}, puis git push)`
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
// branch of their EPIC (read by `epicBranchOf`, see workItemBase), not yet in the branch `baseBranch` of the
// work item that waits for them (local or remote-tracking): Map id → { branch, epic }. They reach it
// with the EPIC.
export function integrationDeliveries(index, ids, baseBranch = null, epicBranchOf = declaredEpicBranch) {
  const onBranch = (name, target) => name === target || name.endsWith(`/${target}`)
  const deliveries = new Map()
  for (const id of ids) {
    const entry = index.get(id)
    if (!entry || entry.here) continue
    const base = workItemBase(index, parseRelations(headerOf(entry)).parent[0] ?? null, null, null, null, epicBranchOf)
    if (!base.epic || base.epicError) {
      continue
    }
    const doneOn = (target) => entry.branches.some(({ branch, data }) => onBranch(branch, target) && data?.status === 'done')
    if (doneOn(base.branch) && !(baseBranch && doneOn(baseBranch))) {
      deliveries.set(id, { branch: base.branch, epic: base.epic })
    }
  }
  return deliveries
}

// Open EPICs with an integration branch, read from every branch of the index, by id: [{ id, branch,
// epicError }], `branch` and `epicError` as workItemBase gives them (`epicBranchOf`, see there).
// An EPIC is open when the version of its integration branch is neither done nor abandoned: the version
// on `chosenRefOf(branch)` (short ref the rule chose, null when none; the tree's when it is `currentBranch`), else the most recent version found
// on a branch of that name (local or remote-tracking), else the one of `currentBranch` or of the tree. The version kept must declare the integration branch.
export function openIntegrationEpics(index, { currentBranch, chosenRefOf, epicBranchOf = declaredEpicBranch }) {
  const epics = []
  for (const entry of index.values()) {
    const declared = [entry.here, ...entry.branches.map((version) => version.data)].filter((data) => hasIntegrationBranch(data))
    if (declared.length === 0) {
      continue
    }
    const { branch, reason, error } = epicBranchOf(entry.id, entry)
    const chosen = branch && !error ? chosenRefOf(branch) : null
    const named = entry.branches.filter((version) => version.branch === branch || version.branch.endsWith(`/${branch}`))
    const found = named.find((version) => version.branch === chosen)
      ?? [...named].sort((a, b) => (b.date ?? 0) - (a.date ?? 0))[0]
    // The index leaves out the current branch: when the rule chose it, its version is the one of the tree.
    const chosenHere = chosen && chosen === currentBranch ? entry.here : null
    const data = chosenHere ?? found?.data ?? (branch === currentBranch ? entry.here : null) ?? headerOf(entry)
    if (!hasIntegrationBranch(data)) continue
    if (!CLOSED_STATUSES.includes(data?.status || 'draft')) {
      epics.push({ id: entry.id, branch, ...(error && { epicError: { reason, error } }) })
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
