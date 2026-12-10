// Inconsistencies among the work items, in codes (`atelier list --problems`). Pure functions: no
// access to the disk, git or the environment.

import { specStatus } from './common.mjs'
import { workItemNumber } from './identifiers.mjs'
import { carriesCurrentBranch, carryingBranches, declaredName, shownVersions } from './list-versions.mjs'
import { CLOSED_STATUSES } from './relations.mjs'

// Days without activity after which a work item is stale (the fixed threshold of the section).
export const STALE_DAYS = 14

// The `problems` section of the overview model (and of `atelier list --problems --json`): the
// families of inconsistencies, in codes. The families `stale`, `bypasses` and `epicPlans` are
// computed by later slices and stay empty until then.
export function problemsSection(index, { currentBranch, companion }) {
  return {
    duplicates: duplicateProblems(index, { currentBranch, companion }),
    stale: [],
    bypasses: [],
    epicPlans: [],
    staleDays: STALE_DAYS,
    warnings: [],
  }
}

// Duplicates among the work items of the index:
// - { kind: 'same-tree', id, directories, locations }: an identifier carried by several directories
//   of one tree, one entry per identifier and set of directories; `locations` lists the trees where
//   it occurs (null: the current tree, else the branch as listed in the index);
// - { kind: 'number', number, workItems: [{ id, versions: [{ location, directory }] }] }: one number
//   under several prefixes, wherever they are;
// - { kind: 'branch', id, branches }: a work item not closed (shown version) whose versions on
//   several branches each declare the branch carrying them; none in a companion.
// `index` is the raw index of buildWorkItemIndex, never a projected one (`projectIndex`): the
// duplicates of the current tree would disappear.
export function duplicateProblems(index, { currentBranch, companion }) {
  return [
    ...sameTreeDuplicates(index),
    ...numberDuplicates(index),
    ...(companion ? [] : branchDuplicates(index, currentBranch)),
  ]
}

// The directories of an entry per tree: [location, directories] (null: current tree).
function treesOf(entry) {
  const trees = new Map()
  if (entry.hereDirectories.length) {
    trees.set(null, [...entry.hereDirectories])
  }
  for (const { branch, directory } of entry.branches) {
    if (directory) {
      trees.set(branch, [...(trees.get(branch) ?? []), directory])
    }
  }
  return trees
}

function sameTreeDuplicates(index) {
  const problems = new Map()
  for (const entry of index.values()) {
    for (const [location, found] of treesOf(entry)) {
      const directories = [...new Set(found)].sort()
      if (directories.length < 2) {
        continue
      }
      const key = JSON.stringify([entry.id, directories])
      if (!problems.has(key)) {
        problems.set(key, { kind: 'same-tree', id: entry.id, directories, locations: [] })
      }
      problems.get(key).locations.push(location)
    }
  }
  return [...problems.values()]
}

function numberDuplicates(index) {
  const byNumber = new Map()
  for (const entry of index.values()) {
    const number = workItemNumber(entry.id)
    const versions = [...treesOf(entry)].flatMap(([location, directories]) => directories.map((directory) => ({ location, directory })))
    byNumber.set(number, [...(byNumber.get(number) ?? []), { id: entry.id, versions }])
  }
  return [...byNumber]
    .filter(([, workItems]) => workItems.length > 1)
    .map(([number, workItems]) => ({ kind: 'number', number, workItems }))
}

function branchDuplicates(index, currentBranch) {
  const shown = new Map(shownVersions(index, currentBranch).map((version) => [version.id, version]))
  const problems = []
  for (const entry of index.values()) {
    const version = shown.get(entry.id)
    if (!version || CLOSED_STATUSES.includes(specStatus({ data: version.data }))) {
      continue
    }
    const branches = new Set(carryingBranches(entry).map(declaredName))
    if (carriesCurrentBranch(entry, currentBranch)) {
      branches.add(currentBranch)
    }
    if (branches.size > 1) {
      problems.push({ kind: 'branch', id: entry.id, branches: [...branches] })
    }
  }
  return problems
}

// ---------- Text ----------

const place = (location) => location ?? 'arbre courant'

// The versions of a work item grouped by directory, in order of first appearance.
function formatVersions(versions) {
  const byDirectory = new Map()
  for (const { location, directory } of versions) {
    byDirectory.set(directory, [...(byDirectory.get(directory) ?? []), place(location)])
  }
  return [...byDirectory].map(([directory, places]) => `${directory} : ${places.join(', ')}`).join(' ; ')
}

function formatDuplicate(problem) {
  if (problem.kind === 'same-tree') {
    return `- ${problem.id} : plusieurs dossiers (${problem.directories.join(', ')}) dans ${problem.locations.map(place).join(', ')}`
  }
  if (problem.kind === 'number') {
    const workItems = problem.workItems.map(({ id, versions }) => `${id} (${formatVersions(versions)})`)
    return `- numéro ${problem.number} partagé par ${workItems.join(', ')}`
  }
  return `- ${problem.id} : portée par plusieurs branches (${problem.branches.join(', ')})`
}

// The text of `atelier list --problems`: one block per non-empty family, or a single line saying
// there is no inconsistency.
export function formatProblems(section) {
  const blocks = []
  if (section.duplicates.length) {
    blocks.push(['Doublons :', ...section.duplicates.map(formatDuplicate)].join('\n'))
  }
  return blocks.length ? blocks.join('\n\n') : 'Aucune incohérence trouvée.'
}

// The line of `atelier list` that points to `--problems`, or null without duplicates.
export function duplicatesPointer(section) {
  return section.duplicates.length
    ? 'Attention : des doublons existent entre les chantiers ; détail : atelier list --problems'
    : null
}
