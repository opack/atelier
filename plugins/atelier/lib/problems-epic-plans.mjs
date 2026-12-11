// Cross check of the plans of the EPICs and the parents of their children, in codes (`atelier list
// --problems`, family `epicPlans`). Pure functions: no access to the disk, git or the environment.

import { specStatus } from './common.mjs'
import { workItemNumber } from './identifiers.mjs'
import { declaredName, shownVersions } from './list-versions.mjs'
import { isEpicHeader } from './integration.mjs'
import { CLOSED_STATUSES, parentsOf, parseRelations } from './relations.mjs'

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
    if (!isEpicHeader(data) || CLOSED_STATUSES.includes(specStatus({ data }))) {
      continue
    }
    const ref = planRefOf(epic)
    const lots = ref ? factsAt(index, epic, ref, currentBranch)?.lots : null
    if (!lots || lots.kind === 'no-section' || lots.kind === 'no-table' || lots.kind === 'no-column') {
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
