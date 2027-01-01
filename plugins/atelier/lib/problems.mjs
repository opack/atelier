// Inconsistencies among the work items, in codes (`atelier list --problems`). Pure functions: no
// access to the disk, git or the environment.

import { parseWorktrees, specStatus } from './common.mjs'
import { compareWorkItemIds, workItemNumber } from './identifiers.mjs'
import { carriesCurrentBranch, carryingBranches, declaredName, shownVersions } from './list-versions.mjs'
import { byNumber } from './list.mjs'
import { isStale } from './overview-script.mjs'
import { declaredRefChoice, hasIntegrationBranchHere, isEpicHeader } from './integration.mjs'
import { EPIC_PLAN_TEXTS, epicChildProblems, epicPlanRefs, formatEpicPlanProblem, plansSkippedForWantOfBase, plansSkippedForWantOfReference } from './problems-epic-plans.mjs'
import { remoteRefusalMessage } from './remote.mjs'
import { CLOSED_STATUSES, parentsOf, parseRelations } from './relations.mjs'

// Kept for the frozen tests of slice 4, which import parseWorktrees from this module.
export { parseWorktrees }

// Days without activity after which a work item is stale: the default threshold, replaced by `staleDays` of the configuration.
export const STALE_DAYS = 14

// The `problems` section of the overview model (and of `atelier list --problems --json`): the
// families of inconsistencies, in codes. `refs` (see staleProblems), `worktrees` (see bypassProblems),
// `staleDays` (see staleDaysOf) and `warnings` (those of staleDaysOf and modelWorktrees) are given by the caller, with `generatedAt` (ISO 8601)
// and `referenceBranch` (null when unknown), `integrationRefOf`, `projectDeclared` and `declaredRefOf`,
// where the plans of the EPICs are read (see epicPlanRefs), and `defaultRemote` (see remoteChoice), which says
// why a declared base is not read.
export function problemsSection(index, { currentBranch, companion, refs, worktrees = [], staleDays, warnings, generatedAt, referenceBranch = null, integrationRefOf, projectDeclared, declaredRefOf, defaultRemote }) {
  return {
    duplicates: duplicateProblems(index, { currentBranch, companion }),
    stale: staleProblems(index, { currentBranch, refs, staleDays, generatedAt }),
    bypasses: bypassProblems(index, { currentBranch, refs, worktrees }),
    epicPlans: epicChildProblems(index, { currentBranch, planRefOf: epicPlanRefs(index, { currentBranch, companion, referenceBranch, integrationRefOf, projectDeclared, declaredRefOf }) }),
    staleDays,
    warnings: [
      ...warnings,
      ...(plansSkippedForWantOfReference(index, { currentBranch, companion, referenceBranch, projectDeclared }) ? [{ code: 'no-reference-branch' }] : []),
      ...plansSkippedForWantOfBase(index, { currentBranch, companion, projectDeclared, declaredRefOf }).map((skipped) => epicBaseWarning(skipped, defaultRemote)),
    ],
  }
}

// The `epic-base-unavailable` warning of an EPIC whose plan is not read (see plansSkippedForWantOfBase): why
// its declared base gives no ref, as declaredRefChoice judges it.
function epicBaseWarning({ epic, declared }, { remote = null, remotes = [] } = {}) {
  const { key, value } = declared
  const refusal = remote === null && remotes.length > 0 ? remoteRefusalMessage(remotes, 'default') : null
  const { reason } = declaredRefChoice({ declared, ref: null, remoteName: remote, refusal })
  return { code: 'epic-base-unavailable', epic, key, value, reason, remote, ...(reason === 'remote-unchosen' && { remotes }) }
}

function epicBaseWarningText({ epic, key, value, reason, remote, remotes }) {
  const declared = { key, value, branch: reason === 'base-invalid' ? null : value }
  const refusal = reason === 'remote-unchosen' ? remoteRefusalMessage(remotes, 'default') : null
  return `Attention : plan de ${epic} non vérifié : ${declaredRefChoice({ declared, ref: null, remoteName: remote, refusal }).error}`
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

// Stale work items, sorted by number then identifier: each signed work item (not closed,
// in the version shown by `atelier list`) is judged as
// - { id, lastCommitAt (ISO 8601), stale }: the most recent last commit of the local ref and the
//   remote ref of its branch; stale when more than `staleDays` days older than `generatedAt`;
// - { id, code: 'branch-not-found' }: no ref for its branch, or an empty `branch:`.
// An EPIC is judged on its signed direct children that are not EPICs (and on its own branch when
// it has an integration branch, judged on the header of the current tree, otherwise of the first
// branch, as integrationEpics does; the date is that of the branch declared by the version shown);
// without any date, it is not reported.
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
  const signed = shownVersions(index, currentBranch).filter((version) => specStatus({ data: version.data }) === 'signed')
  const judged = (id, date) => ({ id, lastCommitAt: new Date(date * 1000).toISOString(), stale: isStale(new Date(date * 1000).toISOString(), generatedAt, staleDays) })
  const problems = []
  for (const { id, data } of signed) {
    if (!isEpicHeader(data)) {
      const date = dateOf(data.branch)
      problems.push(date === null ? { id, code: 'branch-not-found' } : judged(id, date))
      continue
    }
    const childDates = signed
      .filter((child) => !isEpicHeader(child.data) && parentsOf(index, child.id, parseRelations(child.data).parent).includes(id))
      .map((child) => dateOf(child.data.branch))
    if (hasIntegrationBranchHere(index, id)) {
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
  ].sort(compareDuplicates)
}

// By number then identifier; a `number` duplicate has no identifier and sorts on its number.
function compareDuplicates(a, b) {
  if (a.id !== undefined && b.id !== undefined) {
    return compareWorkItemIds(a.id, b.id)
  }
  return (a.number ?? workItemNumber(a.id)) - (b.number ?? workItemNumber(b.id)) || (a.id ?? '').localeCompare(b.id ?? '')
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

// The bypasses of the worktrees, in the order of `worktrees`. `worktrees`: [{ path (relative to the
// root of the documents repository), branch (checked out; null: detached HEAD), bypassText (text of
// its `.atelier/bypass.json`; null: no file) }], prunable worktrees left out by the caller. Each
// bypass is
// - { worktree, branch, reason, at, checkedOut, workItems, forgotten }: `workItems` are the work
//   items whose `branch:` (version shown by `atelier list`) names the branch of the bypass, sorted by number then identifier;
//   `forgotten` is null (active), 'branch-not-found' (no ref, local or remote, for its branch) or
//   'work-item-closed' (it has work items and all are done or abandoned);
// - { worktree, code: 'unreadable' }: the file is not a JSON object with `branch`, `reason` and `at`
//   as strings.
// `refs`: as for staleProblems.
export function bypassProblems(index, { currentBranch, refs, worktrees }) {
  const branches = new Set(refs.map(declaredName))
  const shown = shownVersions(index, currentBranch)
  const problems = []
  for (const { path, branch: checkedOut, bypassText } of worktrees) {
    if (bypassText === null || bypassText === undefined) {
      continue
    }
    const bypass = parseBypass(bypassText)
    if (!bypass) {
      problems.push({ worktree: path, code: 'unreadable' })
      continue
    }
    const { branch, reason, at } = bypass
    const named = shown.filter((version) => version.data.branch === branch)
    const workItems = named.map((version) => version.id).sort(compareWorkItemIds)
    const closed = named.length > 0 && named.every((version) => CLOSED_STATUSES.includes(specStatus({ data: version.data })))
    const forgotten = !branches.has(branch) ? 'branch-not-found' : closed ? 'work-item-closed' : null
    problems.push({ worktree: path, branch, reason, at, checkedOut, workItems, forgotten })
  }
  return problems
}

// The worktrees of the model: each `{ path (absolute), branch, bypassText }` of `listed` with its
// path relative to `root`, `/` separated (`.` for the root itself). A worktree no relative path
// reaches (another volume under Windows: `relative` gives an absolute path) is left out, the model
// never carrying an absolute path (ADR 0024), and a single `worktree-other-volume` warning (without
// path) says so. `pathApi` is the `node:path` API of the platform.
export function modelWorktrees(listed, root, pathApi) {
  const worktrees = []
  let skipped = false
  for (const { path, branch, bypassText } of listed) {
    const relative = pathApi.relative(root, path)
    if (pathApi.isAbsolute(relative)) {
      skipped = true
      continue
    }
    worktrees.push({ path: relative.split(pathApi.sep).join('/') || '.', branch, bypassText })
  }
  return { worktrees, warnings: skipped ? [{ code: 'worktree-other-volume' }] : [] }
}

// The content of a `bypass.json`: { branch, reason, at }, or null when it is not a JSON object
// carrying them as strings.
function parseBypass(text) {
  let value
  try {
    value = JSON.parse(text)
  } catch {
    return null
  }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return null
  }
  const { branch, reason, at } = value
  return [branch, reason, at].every((field) => typeof field === 'string') ? { branch, reason, at } : null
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

// The text of a duplicate (a line of `list --problems` and an item of the overview page).
export function formatDuplicate(problem) {
  if (problem.kind === 'same-tree') {
    return `${problem.id} : plusieurs dossiers (${problem.directories.join(', ')}) dans ${problem.locations.map(place).join(', ')}`
  }
  if (problem.kind === 'number') {
    const workItems = problem.workItems.map(({ id, versions }) => `${id} (${formatVersions(versions)})`)
    return `numéro ${problem.number} partagé par ${workItems.join(', ')}`
  }
  if (problem.kind !== 'branch') {
    return `${problem.id ?? problem.kind} : ${problem.kind}`
  }
  return `${problem.id} : porté par plusieurs branches (${problem.branches.join(', ')})`
}

// The phrases shared by `atelier list --problems` and the overview page: the single place where they are written.
export const PROBLEMS_SHARED_TEXTS = {
  none: 'Aucune incohérence trouvée.',
  notFound: 'branche introuvable',
  lastCommit: (date) => `dernier commit le ${date}`,
}

function formatStale(problem) {
  const texts = PROBLEMS_SHARED_TEXTS
  return problem.code ? `- ${problem.id} : ${texts.notFound}` : `- ${problem.id} : ${texts.lastCommit(problem.lastCommitAt.slice(0, 10))}`
}

// The texts of the warnings of the `problems` section, by code: the only place where they are
// written (the overview page takes them from here).
export const PROBLEMS_WARNING_TEXTS = {
  'invalid-stale-days': (warning) => `Attention : staleDays ${JSON.stringify(warning.value)} ignoré : un entier strictement positif est attendu.`,
  'invalid-history-days': (warning) => `Attention : historyDays ${JSON.stringify(warning.value)} ignoré : un entier strictement positif est attendu.`,
  'worktree-other-volume': () => 'Attention : un worktree sur un autre volume que la racine du dépôt des documents n’est pas examiné : son débrayage n’est pas signalé.',
  'no-reference-branch': () => 'Attention : branche de référence introuvable : les plans d’EPIC qui s’y lisent ne sont pas vérifiés.',
  'epic-base-unavailable': epicBaseWarningText,
}

// The message of a warning of the `problems` section; an unknown code is shown as written.
export function problemsWarningMessage(warning) {
  return Object.hasOwn(PROBLEMS_WARNING_TEXTS, warning.code) ? PROBLEMS_WARNING_TEXTS[warning.code](warning) : warning.code
}

const FORGOTTEN_TEXTS = {
  'branch-not-found': 'oublié : branche introuvable',
  'work-item-closed': 'oublié : chantier clos',
}

// A bypass, its worktree given by `absolute` (the absolute path of a path of the model); `bypassFile` gives
// the path of the bypass file of a worktree.
export function formatBypass(problem, absolute, bypassFile) {
  if (problem.code) {
    return `${bypassFile(problem.worktree)} : débrayage illisible`
  }
  const parts = [
    `branche ${problem.branch}`,
    `raison « ${problem.reason} »`,
    `depuis ${problem.at}`,
    problem.workItems.length ? problem.workItems.join(', ') : 'sans chantier',
  ]
  if (problem.checkedOut !== problem.branch) {
    parts.push(`branche extraite : ${problem.checkedOut ?? 'détachée'}`)
  }
  if (problem.forgotten) {
    parts.push(FORGOTTEN_TEXTS[problem.forgotten] ?? `oublié : ${problem.forgotten}`)
  }
  return `${absolute(problem.worktree)} : ${parts.join(', ')}`
}

// The text of `atelier list --problems`: one block per non-empty family, or a single line saying
// there is no inconsistency. The warnings are not part of it (the command writes them on the error output).
// `absolute` turns a path of the model (relative to the root of the documents repository) into the
// absolute path shown; `bypassFile` turns the path of a worktree into the path of its bypass file (the single
// definition is `bypassPath` of the CLI, which this pure module cannot import). Both are required.
export function formatProblems(section, { absolute, bypassFile }) {
  const blocks = []
  if (section.duplicates.length) {
    blocks.push(['Doublons :', ...section.duplicates.map((problem) => `- ${formatDuplicate(problem)}`)].join('\n'))
  }
  const halted = section.stale.filter((problem) => !problem.code && problem.stale)
  if (halted.length) {
    blocks.push([`À l’arrêt (plus de ${section.staleDays} jours sans commit) :`, ...halted.map(formatStale)].join('\n'))
  }
  const notFound = section.stale.filter((problem) => problem.code)
  if (notFound.length) {
    blocks.push(['Branche introuvable :', ...notFound.map(formatStale)].join('\n'))
  }
  if (section.bypasses.length) {
    blocks.push(['Débrayages :', ...section.bypasses.map((problem) => `- ${formatBypass(problem, absolute, bypassFile)}`)].join('\n'))
  }
  if (section.epicPlans.length) {
    blocks.push([`${EPIC_PLAN_TEXTS.title} :`, ...section.epicPlans.map((problem) => `- ${formatEpicPlanProblem(problem)}`)].join('\n'))
  }
  return blocks.length ? blocks.join('\n\n') : PROBLEMS_SHARED_TEXTS.none
}

// The line of `atelier list` that points to `--problems`, or null without duplicates.
export function duplicatesPointer(duplicates) {
  return duplicates.length
    ? 'Attention : des doublons existent entre les chantiers ; détail : atelier list --problems'
    : null
}
