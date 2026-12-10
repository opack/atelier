// Inconsistencies among the work items, in codes (`atelier list --problems`). Pure functions: no
// access to the disk, git or the environment.

import { specStatus } from './common.mjs'
import { workItemNumber } from './identifiers.mjs'
import { carriesCurrentBranch, carryingBranches, declaredName, shownVersions } from './list-versions.mjs'
import { byNumber } from './list.mjs'
import { isStale } from './overview-script.mjs'
import { hasIntegrationBranch, isEpicHeader } from './integration.mjs'
import { CLOSED_STATUSES, parentsOf, parseRelations } from './relations.mjs'

// Days without activity after which a work item is stale: the default threshold, replaced by `staleDays` of the configuration.
export const STALE_DAYS = 14

// The `problems` section of the overview model (and of `atelier list --problems --json`): the
// families of inconsistencies, in codes. The families `bypasses` and `epicPlans` are computed by
// later slices and stay empty until then. `refs` (see staleProblems), `staleDays` and `warnings`
// (see staleDaysOf) are given by the caller, with `generatedAt` (ISO 8601).
export function problemsSection(index, { currentBranch, companion, refs, staleDays, warnings, generatedAt }) {
  return {
    duplicates: duplicateProblems(index, { currentBranch, companion }),
    stale: staleProblems(index, { currentBranch, refs, staleDays, generatedAt }),
    bypasses: [],
    epicPlans: [],
    staleDays,
    warnings,
  }
}

// The threshold of the configuration (`staleDays`): { staleDays, warnings }. Absent: the default;
// not a strictly positive integer: the default and an `invalid-stale-days` warning with the value.
export function staleDaysOf(config) {
  const value = config?.staleDays
  if (value === undefined) {
    return { staleDays: STALE_DAYS, warnings: [] }
  }
  if (Number.isInteger(value) && value > 0) {
    return { staleDays: value, warnings: [] }
  }
  return { staleDays: STALE_DAYS, warnings: [{ code: 'invalid-stale-days', value }] }
}

// Stale work items, sorted by number then identifier: each started work item (signed, not closed,
// in the version shown by `atelier list`) is judged as
// - { id, lastCommitAt (ISO 8601), stale }: the most recent last commit of the local ref and the
//   remote ref of its branch; stale when more than `staleDays` days older than `generatedAt`;
// - { id, code: 'branch-not-found' }: no ref for its branch, or an empty `branch:`.
// An EPIC is judged on its started direct children that are not EPICs (and on its own branch when
// it has an integration branch); without any date, it is not reported.
// `refs`: the refs of the repository holding the branches, the current branch included:
// [{ branch (short name), local, date (unix time of the last commit) }].
export function staleProblems(index, { currentBranch, refs, staleDays, generatedAt }) {
  const dates = new Map()
  for (const ref of refs) {
    const name = declaredName(ref)
    const { date } = ref
    dates.set(name, Math.max(dates.get(name) ?? 0, date))
  }
  const dateOf = (branch) => (branch && dates.has(branch) ? dates.get(branch) : null)
  const started = shownVersions(index, currentBranch).filter((version) => specStatus({ data: version.data }) === 'signed')
  const startedById = new Map(started.map((version) => [version.id, version]))
  const judged = (id, date) => ({ id, lastCommitAt: new Date(date * 1000).toISOString(), stale: isStale(new Date(date * 1000).toISOString(), generatedAt, staleDays) })
  const problems = []
  for (const { id, data } of started) {
    if (!isEpicHeader(data)) {
      const date = dateOf(data.branch)
      problems.push(date === null ? { id, code: 'branch-not-found' } : judged(id, date))
      continue
    }
    const childDates = started
      .filter((child) => !isEpicHeader(child.data) && parentsOf(index, child.id, parseRelations(child.data).parent).includes(id))
      .map((child) => dateOf(child.data.branch))
    if (hasIntegrationBranch(data)) {
      childDates.push(dateOf(data.branch))
    }
    const known = childDates.filter((date) => date !== null)
    if (known.length) {
      problems.push(judged(id, Math.max(...known)))
    }
  }
  return problems.sort(byNumber)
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
  ].sort((a, b) => (a.number ?? workItemNumber(a.id)) - (b.number ?? workItemNumber(b.id)) || (a.id ?? '').localeCompare(b.id ?? ''))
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
  const workItemsByNumber = new Map()
  for (const entry of index.values()) {
    const number = workItemNumber(entry.id)
    const versions = [...treesOf(entry)].flatMap(([location, directories]) => directories.map((directory) => ({ location, directory })))
    workItemsByNumber.set(number, [...(workItemsByNumber.get(number) ?? []), { id: entry.id, versions }])
  }
  return [...workItemsByNumber]
    .filter(([, workItems]) => workItems.length > 1)
    .map(([number, workItems]) => ({ kind: 'number', number, workItems: workItems.sort((a, b) => a.id.localeCompare(b.id)) }))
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
  return `- ${problem.id} : porté par plusieurs branches (${problem.branches.join(', ')})`
}

function formatStale(problem) {
  return problem.code ? `- ${problem.id} : branche introuvable` : `- ${problem.id} : dernier commit le ${problem.lastCommitAt.slice(0, 10)}`
}

// The texts of the warnings of the `problems` section, by code: the only place where they are
// written (the overview page takes them from here).
export const PROBLEMS_WARNING_TEXTS = {
  'invalid-stale-days': (warning) => `Attention : staleDays ${JSON.stringify(warning.value)} ignoré : un entier strictement positif est attendu.`,
}

// The message of a warning of the `problems` section; an unknown code is shown as written.
export function problemsWarningMessage(warning) {
  return Object.hasOwn(PROBLEMS_WARNING_TEXTS, warning.code) ? PROBLEMS_WARNING_TEXTS[warning.code](warning) : warning.code
}

// The text of `atelier list --problems`: one block per non-empty family, or a single line saying
// there is no inconsistency. The warnings are not part of it (the command writes them on the error output).
export function formatProblems(section) {
  const blocks = []
  if (section.duplicates.length) {
    blocks.push(['Doublons :', ...section.duplicates.map(formatDuplicate)].join('\n'))
  }
  const halted = section.stale.filter((problem) => !problem.code && problem.stale)
  if (halted.length) {
    blocks.push([`À l’arrêt (plus de ${section.staleDays} jours sans commit) :`, ...halted.map(formatStale)].join('\n'))
  }
  const notFound = section.stale.filter((problem) => problem.code)
  if (notFound.length) {
    blocks.push(['Branche introuvable :', ...notFound.map(formatStale)].join('\n'))
  }
  return blocks.length ? blocks.join('\n\n') : 'Aucune incohérence trouvée.'
}

// The line of `atelier list` that points to `--problems`, or null without duplicates.
export function duplicatesPointer(duplicates) {
  return duplicates.length
    ? 'Attention : des doublons existent entre les chantiers ; détail : atelier list --problems'
    : null
}
