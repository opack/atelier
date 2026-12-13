// Cross check of the plans of the EPICs and the parents of their children, in codes (`atelier list
// --problems`, family `epicPlans`). Pure functions: no access to the disk, git or the environment.

import { specStatus } from './common.mjs'
import { workItemNumber } from './identifiers.mjs'
import { declaredName, shownVersions } from './list-versions.mjs'
import { hasIntegrationBranch, integrationBranchName, isEpicHeader } from './integration.mjs'
import { CLOSED_STATUSES, headerOf, parentsOf, parseRelations } from './relations.mjs'

// Facts of the version of the work item `id` in the tree of `ref` (a branch of the index, or
// `currentBranch` for its committed version), or null.
function factsAt(index, id, ref, currentBranch) {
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
  workItemNumber(a.epic) - workItemNumber(b.epic) || a.epic.localeCompare(b.epic)
  || workItemNumber(a.workItem ?? '') - workItemNumber(b.workItem ?? '') || (a.workItem ?? '').localeCompare(b.workItem ?? '')
  || a.code.localeCompare(b.code)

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

// The function giving, for an EPIC id, the ref where its plan is read (see epicChildProblems): for an
// EPIC with an integration branch, the ref `integrationRefOf(name)` chooses for `epic/<directory>`
// (ADR 0041; { ref } or anything else when unavailable, then null: not checked, never the reference
// branch); for the others the reference branch (`referenceBranch`, null when unknown); in a companion,
// the current branch. Never the branch a plain EPIC names in `branch:`, nor the one an EPIC with an
// integration branch declares. `integrationRefOf` is called only for an EPIC with an integration branch.
export function epicPlanRefs(index, { currentBranch, companion, referenceBranch, integrationRefOf }) {
  const integration = integrationEpics(index, currentBranch, companion)
  return (epicId) => {
    if (companion) {
      return currentBranch
    }
    return integration.has(epicId) ? integrationRefOf(integration.get(epicId))?.ref ?? null : referenceBranch
  }
}

// The EPICs with an integration branch, judged as workItemBase judges the parents of the children
// (the header of the current tree, otherwise of the first branch, not the version shown): Map of the
// id to the name of the integration branch. Empty in a companion.
function integrationEpics(index, currentBranch, companion) {
  return new Map(shownVersions(index, currentBranch)
    .filter(({ id }) => !companion && hasIntegrationBranch(headerOf(index.get(id))))
    .map(({ id }) => [id, integrationBranchName(index.get(id)?.directory)]))
}

// Whether the reference branch being unknown (`referenceBranch` null, outside a companion) leaves
// unchecked the plan of at least one EPIC not closed, without integration branch, whose shown
// version has a plan that would have been checked (a table of lots, valid or not).
export function plansSkippedForWantOfReference(index, { currentBranch, companion, referenceBranch }) {
  if (companion || referenceBranch) {
    return false
  }
  const integration = integrationEpics(index, currentBranch, companion)
  return shownVersions(index, currentBranch).some(({ id, data, lots }) =>
    isOpenEpic(data) && !integration.has(id)
    && Boolean(lots) && !UNCHECKED_PLAN_KINDS.includes(lots.kind))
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
