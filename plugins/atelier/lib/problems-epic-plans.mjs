// Cross check of the plans of the EPICs and the parents of their children, in codes (`atelier list
// --problems`, family `epicPlans`). Pure functions: no access to the disk, git or the environment.

import { specStatus } from './common.mjs'
import { compareWorkItemIds } from './identifiers.mjs'
import { declaredName, shownVersions } from './list-versions.mjs'
import { declaredEpicBranch, declaredRefChoice, hasIntegrationBranchHere, headerDeclaredBase, isEpicHeader, workItemBase } from './integration.mjs'
import { CLOSED_STATUSES, headerOf, parentsOf, parseRelations } from './relations.mjs'
import { remoteRefusalMessage } from './remote.mjs'

// Facts of the version of the work item `id` in the tree of `ref` (a branch of the index, or
// `currentBranch` for its committed version), or null.
export function factsAt(index, id, ref, currentBranch) {
  if (ref === currentBranch) {
    return index.heads?.get(id)?.facts ?? null
  }
  return index.get(id)?.branches.find((branch) => branch.branch === ref)?.facts ?? null
}

// The workItems cited by the plan of the EPIC `id` in the version carried by `branchName` (the
// branch a child declares): the local and the remote ref of that branch, the committed version when
// it is the current branch.
function citedOnBranch(index, id, branchName, currentBranch) {
  const facts = [
    ...(index.get(id)?.branches ?? []).filter((branch) => declaredName(branch) === branchName).map((branch) => branch.facts),
    ...(branchName === currentBranch ? [index.heads?.get(id)?.facts] : []),
  ]
  return new Set(facts.flatMap((entry) => (entry?.lots?.kind === 'ok' ? entry.lots.lots.flatMap((lot) => lot.workItems) : [])))
}

// The kinds of `lots` where the plan has no table of lots to check.
const UNCHECKED_PLAN_KINDS = ['no-section', 'no-table', 'no-column']

// Whether the header `data` is the one of an EPIC not closed.
const isOpenEpic = (data) => isEpicHeader(data) && !CLOSED_STATUSES.includes(specStatus({ data }))

const byEpicThenWorkItem = (a, b) =>
  compareWorkItemIds(a.epic, b.epic) || compareWorkItemIds(a.workItem ?? '', b.workItem ?? '') || a.code.localeCompare(b.code)

// Inconsistencies between the plan of each EPIC not closed (shown version) and its children, as
// entries { epic, code, ... } sorted by EPIC, work item (number, then identifier), then code:
// - 'invalid-plan' (`problems`, as lotsOfPlan gives them): nothing else for that EPIC;
// - 'unknown-work-item' (`workItem`, `orders`): cited, known nowhere;
// - 'other-parent' (`workItem`, `orders`, `parents`): cited, its parents are not this EPIC;
// - 'cited-twice' (`workItem`, `orders`): cited twice or more;
// - 'not-in-plan' (`workItem`): its parents name this EPIC, the plan of the base does not cite it,
//   nor the plan of the EPIC in the version of the branch of the work item.
// The plan is read in the version of the ref `planRefOf(epicId)` gives; null, or no version of the
// EPIC there, or a plan not checked (no section, table or column): the EPIC is not checked.
export function epicChildProblems(index, { currentBranch, planRefOf }) {
  const shown = shownVersions(index, currentBranch)
  const problems = []
  for (const { id: epic, data } of shown) {
    if (!isOpenEpic(data)) {
      continue
    }
    const ref = planRefOf(epic)
    const lots = ref ? factsAt(index, epic, ref, currentBranch)?.lots : null
    if (!lots || UNCHECKED_PLAN_KINDS.includes(lots.kind)) {
      continue
    }
    if (lots.kind === 'invalid') {
      problems.push({ epic, code: 'invalid-plan', problems: lots.problems })
      continue
    }
    const orders = new Map()
    for (const lot of lots.lots) {
      for (const workItem of lot.workItems) {
        orders.set(workItem, [...(orders.get(workItem) ?? []), lot.order])
      }
    }
    for (const [workItem, cited] of orders) {
      const sorted = [...cited].sort((a, b) => a - b)
      const entry = index.get(workItem)
      if (!entry && !index.heads?.has(workItem)) {
        problems.push({ epic, code: 'unknown-work-item', workItem, orders: sorted })
      } else {
        const own = shown.find((version) => version.id === workItem)
        const parents = parentsOf(index, workItem, own ? parseRelations(own.data).parent : [])
        if (!parents.includes(epic)) {
          problems.push({ epic, code: 'other-parent', workItem, orders: sorted, parents })
        }
      }
      if (sorted.length > 1) {
        problems.push({ epic, code: 'cited-twice', workItem, orders: sorted })
      }
    }
    for (const child of shown) {
      if (orders.has(child.id) || !parentsOf(index, child.id, parseRelations(child.data).parent).includes(epic)) {
        continue
      }
      if (!child.data?.branch || !citedOnBranch(index, epic, child.data.branch, currentBranch).has(child.id)) {
        problems.push({ epic, code: 'not-in-plan', workItem: child.id })
      }
    }
  }
  return problems.sort(byEpicThenWorkItem)
}

// The function giving, for an EPIC id, the ref where its plan is read (see epicChildProblems):
// - in a companion, the current branch;
// - for an EPIC not closed with an integration branch, the ref `integrationRefOf(name)` chooses for
//   the branch it declares (ADR 0083): { ref }, or anything else when unavailable, then null (not read,
//   never another branch);
// - for the others, closed ones included, their own base: the ref `declaredRefOf(declared)` gives for the
//   base they declare, their EPIC ancestor or the project (`projectDeclared`), null when missing or hidden
//   by an unreadable spec; without a declared one, the reference branch (`referenceBranch`, null when unknown).
// Never the branch a plain EPIC names in `branch:`. `integrationRefOf` is called only for an EPIC not closed
// with an integration branch.
export function epicPlanRefs(index, { currentBranch, companion, referenceBranch, integrationRefOf = () => null, projectDeclared = null, declaredRefOf = () => null }) {
  const integration = integrationEpics(index, currentBranch, companion)
  return (epicId) => {
    if (companion) {
      return currentBranch
    }
    if (integration.has(epicId)) {
      const name = integration.get(epicId)
      return name ? integrationRefOf(name)?.ref ?? null : null
    }
    const { declared, unreadableSpec } = ownBaseOf(index, epicId, projectDeclared)
    if (unreadableSpec) {
      return null
    }
    return declared ? declaredRefOf(declared) : referenceBranch
  }
}

// The base of the EPIC `id` (see workItemBase), from its header as for the parents of the children.
function ownBaseOf(index, id, projectDeclared) {
  const header = headerOf(index.get(id))
  return workItemBase(index, parseRelations(header).parent[0] ?? null, null, projectDeclared, headerDeclaredBase(header))
}

// The EPICs not closed that have an integration branch, the option being judged as workItemBase
// judges the parents of the children (the header of the current tree, otherwise of the first branch,
// not the version shown): Map of the id to the name of the integration branch, null when it declares
// none. Empty in a companion.
function integrationEpics(index, currentBranch, companion) {
  return new Map(shownVersions(index, currentBranch)
    .filter(({ id, data }) => !companion && isOpenEpic(data) && hasIntegrationBranchHere(index, id))
    .map(({ id }) => [id, declaredEpicBranch(id, index.get(id)).branch]))
}

// The EPICs not closed, without integration branch, whose shown version has a plan that is checked (a table of
// lots, valid or not), each with its own base (see workItemBase). Empty in a companion.
function epicsCheckedInTheirBase(index, { currentBranch, companion, projectDeclared }) {
  if (companion) {
    return []
  }
  const integration = integrationEpics(index, currentBranch, companion)
  return shownVersions(index, currentBranch)
    .filter(({ id, data, lots }) => isOpenEpic(data) && !integration.has(id) && Boolean(lots) && !UNCHECKED_PLAN_KINDS.includes(lots.kind))
    .map(({ id }) => ({ id, ...ownBaseOf(index, id, projectDeclared) }))
}

// Whether the reference branch being unknown (`referenceBranch` null, outside a companion) leaves unchecked the
// plan of at least one EPIC without a declared base.
export function plansSkippedForWantOfReference(index, { currentBranch, companion, referenceBranch, projectDeclared = null }) {
  return !referenceBranch && epicsCheckedInTheirBase(index, { currentBranch, companion, projectDeclared }).some(({ declared }) => !declared)
}

// The `epic-base-unavailable` warnings, one for each EPIC whose plan is left unchecked for want of the base it
// takes (`declaredRefOf` gives no ref for it), saying why as declaredRefChoice judges it, from the remote
// `defaultRemote` (see remoteChoice).
export function epicBaseWarnings(index, { currentBranch, companion, projectDeclared = null, declaredRefOf = () => null, defaultRemote: { remote = null, remotes = [] } = {} }) {
  const refusal = remote === null && remotes.length > 0 ? remoteRefusalMessage(remotes, 'default') : null
  return epicsCheckedInTheirBase(index, { currentBranch, companion, projectDeclared })
    .filter(({ declared }) => declared && !declaredRefOf(declared))
    .map(({ id, declared }) => {
      const { key, value } = declared
      const { reason } = declaredRefChoice({ declared, ref: null, remoteName: remote, refusal })
      return { code: 'epic-base-unavailable', epic: id, key, value, reason, remote, ...(reason === 'remote-unchosen' && { remotes }) }
    })
}

// The message of an `epic-base-unavailable` warning, from its fields only.
export function epicBaseWarningText({ epic, key, value, reason, remote, remotes }) {
  const declared = { key, value, branch: reason === 'base-invalid' ? null : value }
  const refusal = reason === 'remote-unchosen' ? remoteRefusalMessage(remotes, 'default') : null
  return `Attention : plan de ${epic} non vérifié : ${declaredRefChoice({ declared, ref: null, remoteName: remote, refusal }).error}`
}

// ---------- Text ----------

export const EPIC_PLAN_TEXTS = {
  title: 'Plans d’EPIC',
  invalidPlan: 'plan invalide',
}

const distinct = (orders) => [...new Set(orders)]
// The lots cited, with their article: « le lot 2 », « les lots 1, 3 ».
const lotsLabel = (orders) => {
  const shown = distinct(orders)
  return shown.length > 1 ? `les lots ${shown.join(', ')}` : `le lot ${shown[0]}`
}
const timesLabel = (count) => (count === 2 ? 'deux fois' : `${count} fois`)

const LOT_PROBLEM_TEXTS = {
  'several-tables': () => 'plusieurs tableaux dans la section des lots',
  'empty-table': () => 'tableau des lots sans ligne',
  'invalid-order': () => 'ordre qui n’est pas un entier positif',
  'duplicate-order': () => 'ordre en double',
  'cell-count': () => 'nombre de cellules différent de celui de l’en-tête',
  'malformed-cell': () => 'cellule des chantiers mal formée',
}

// The label of a problem of an invalid plan: a problem of the whole table (several or empty tables) reads « plan », one of a lot without order
// « lot sans ordre », the others « lot <order> ».
const WHOLE_PLAN_CODES = ['several-tables', 'empty-table']
function lotLabel({ code, order }) {
  if (order !== null) {
    return `lot ${order}`
  }
  return WHOLE_PLAN_CODES.includes(code) ? 'plan' : 'lot sans ordre'
}

// The sentence of a problem of an invalid plan ({ code, order, workItems }).
function lotProblemText({ code, order, workItems }) {
  const text = Object.hasOwn(LOT_PROBLEM_TEXTS, code) ? LOT_PROBLEM_TEXTS[code]() : code
  return `${lotLabel({ code, order })} : ${text}${workItems.length ? ` (${workItems.join(', ')})` : ''}`
}

// The text of an inconsistency of family 4 (a line of `list --problems` and an item of the page).
export function formatEpicPlanProblem(problem) {
  const { epic, workItem, orders } = problem
  switch (problem.code) {
    case 'invalid-plan':
      return `${epic} : ${EPIC_PLAN_TEXTS.invalidPlan} (${problem.problems.map(lotProblemText).join(' ; ')})`
    case 'unknown-work-item':
      return `${epic} : ${workItem} cité par ${lotsLabel(orders)}, chantier inconnu`
    case 'other-parent':
      return `${epic} : ${workItem} cité par ${lotsLabel(orders)}, mais ${problem.parents.length ? `son parent est ${problem.parents.join(', ')}` : 'il n’a pas de parent'}`
    case 'cited-twice':
      return distinct(orders).length > 1
        ? `${epic} : ${workItem} cité par plusieurs lots (${distinct(orders).join(', ')})`
        : `${epic} : ${workItem} cité ${timesLabel(orders.length)} dans ${lotsLabel(orders)}`
    case 'not-in-plan':
      return `${epic} : ${workItem} absent du plan`
    default:
      return `${epic} : ${problem.code}`
  }
}
