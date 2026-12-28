// Files committed by the work item and by its slice in progress, read from git.

import { readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { atelierRootOf, codeLogArguments, specStatus, projectDocumentPath, toProjectRelativePath, FIXED_NAMES } from '../common.mjs'
import { epicPlanProblems } from '../epic-lots.mjs'
import { isEpicHeader } from '../integration.mjs'
import { parseRelations } from '../relations.mjs'
import { checkPlanValues, commitsWithFilesOfLog, conductGaps, deliveredFiles, planProblems, sliceDocumentFiles, sliceIsDeclaredNoCode, sliceResumed, sliceState, withoutAtelierWrites, WORK_ITEM_REVIEW } from '../slices.mjs'
import { declaredSliceTdd } from '../tdd.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import { committedFileText, findProjectRoot, git, gitObjectExists, gitPaths, gitRaw, isAncestor, isAncestorOfHead, requireConfig } from './common.mjs'
import { defaultBaseRef, defaultBranchName, findWorkItemDirectory, requireActiveWorkItem } from './identifiers.mjs'
import { baseRefOf, integrationBranchOf, integrationRefsOf } from './integration.mjs'
import { requireWorkItemVocabulary } from './language.mjs'
import { updateSpec } from './spec.mjs'

// ---------- Code of the work item and of the slice ----------

// Current slice and number of slices, both null for a work item with a single slice, and the TDD declared for
// the slice (`slice_tdd`: 'yes' | 'no', or null).
export function slicePosition(workItem) {
  const { slice, sliceCount } = sliceState(workItem)
  return { slice, sliceCount, sliceTdd: declaredSliceTdd(workItem?.spec?.data.slice_tdd) }
}

// Files changed by the work item since `from` (see codeLogArguments in lib/common.mjs): the commits
// of the default branch brought by a merge do not count, only the resolution of the merge does.
// `fallbackDiffMerges` keeps the caller's former command without a ref to exclude. `baseRefs` are
// the refs of the integration branch of the work item's EPIC (see integrationRefsOf), whose commits
// brought by a merge do not count either. `to` ends the range for a past slice.
export function codeFilesSince(projectRoot, from, fallbackDiffMerges, baseRefs = [], to = 'HEAD') {
  return gitPaths(projectRoot, codeLogArguments({
    from,
    to,
    excludedRefs: refsToExclude(projectRoot, from, baseRefs),
    fallbackDiffMerges,
  }))
}

// Existing refs of the default branch (remote-tracking and local), and `baseRefs`, that hold none of
// the work item's commits since `from`. A ref holding one (current branch being the default branch,
// work item branch merged into it after `from`) would hide them. The first-parent chain from HEAD is
// the branch's own history, and ancestry is monotone along it: checking its oldest commit after
// `from` is enough.
export function refsToExclude(projectRoot, from, baseRefs) {
  const base = defaultBaseRef(projectRoot)
  const name = base && defaultBranchName(projectRoot, base)
  const candidates = [...new Set([...(base ? [base] : []), ...(name ? [`refs/heads/${name}`] : []), ...baseRefs])]
  if (!candidates.length) return []
  const oldest = git(projectRoot, ['rev-list', '--first-parent', '--reverse', `${from}..HEAD`]).split('\n')[0]
  if (!oldest) return []
  return candidates.filter((ref) => gitObjectExists(projectRoot, `${ref}^{commit}`) && !isAncestor(projectRoot, oldest, ref))
}

// Files delivered by the current slice, committed since its start: `slice_base`, or for the first
// slice the merge base with the work item's base (see baseRefOf: the default branch, or the
// integration branch of its EPIC); null (no check) without one. See withoutAtelierWrites and
// deliveredFiles for what counts; for a slice declared without code deliverable, the documents of the
// work item's folder count too (see sliceDocumentFiles).
// Throws when the integration branch cannot be resolved. `index` reuses an index of work items
// already built.
export function sliceDeliveredFiles(projectRoot, config, workItem, sliceBase, testDriven, index = null) {
  const integration = integrationBranchOf(projectRoot, config, workItem, index)
  const baseRef = sliceBase ? null : baseRefOf(projectRoot, integration)
  const base = sliceBase ?? (baseRef ? git(projectRoot, ['merge-base', baseRef, 'HEAD']) : null)
  if (!base) return null
  const workItemFolder = projectDocumentPath(projectRoot, config, workItem.directory)
  const commits = codeCommitsWithFilesSince(projectRoot, base, null, integrationRefsOf(integration))
  const parentPlans = parentPlanPaths(projectRoot, config, workItem)
  const kept = withoutAtelierWrites(commits, { workItemFolder, parentPlans, config })
  const delivered = deliveredFiles(kept.flat(), { workItemFolder, testDriven, config })
  if (!sliceIsDeclaredNoCode(config, workItem)) return delivered
  return [...new Set([...delivered, ...sliceDocumentFiles(commits.map(({ files }) => files), { workItemFolder, config })])]
}

// The `plan.md` of the parent EPIC declared by the work item (`rel_parent`), relative to the project
// root; empty without a parent that has a folder here, and in companion mode.
function parentPlanPaths(projectRoot, config, workItem) {
  return parseRelations(workItem.spec?.data).parent
    .map((id) => findWorkItemDirectory(projectRoot, config, id))
    .map((directory) => directory && projectDocumentPath(projectRoot, config, join(directory, FIXED_NAMES.plan)))
    .filter(Boolean)
}

// Same log as codeFilesSince, fallback included, commit by commit: { hash, parents, subject, files }.
export function codeCommitsWithFilesSince(projectRoot, from, fallbackDiffMerges, baseRefs = []) {
  const logArguments = codeLogArguments({ from, excludedRefs: refsToExclude(projectRoot, from, baseRefs), fallbackDiffMerges })
    .map((argument) => (argument === '--format=' ? '--format=%x01%H%x09%P%x09%s' : argument))
  return commitsWithFilesOfLog(gitRaw(projectRoot, logArguments))
}

// Whether the slice in progress is resumed (FEAT-77, see sliceResumed), for `status --json`: null
// outside a signed work item or for an EPIC. The spec is read in the repository of the documents at
// the start of the slice: the commit `slice_base` (in a companion, where `slice_base` is a commit of
// the code repository, the companion commit that wrote it into the spec), else the commit that added
// plan.md, else the creation of the spec (every entry counts). A start that cannot be read there
// (unknown commit, not an ancestor of HEAD, git error) makes the slice resumed.
export function resumedSliceFact(projectRoot, config, workItem) {
  const data = workItem?.spec?.data
  if (!data || specStatus(workItem.spec) !== 'signed' || isEpicHeader(data)) return null
  const atelierRoot = atelierRootOf(projectRoot, config)
  const specPath = join(workItem.directory, FIXED_NAMES.spec)
  const relativePath = (name) => toProjectRelativePath(atelierRoot, join(workItem.directory, name))
  try {
    const start = sliceStartCommit(atelierRoot, config, data, relativePath)
    if (start === '') return sliceResumed('', readFileSync(specPath, 'utf8'))
    if (!start || !isAncestorOfHead(atelierRoot, start)) return true
    return sliceResumed(committedFileText(atelierRoot, relativePath(FIXED_NAMES.spec), start) ?? '', readFileSync(specPath, 'utf8'))
  } catch {
    return true
  }
}

// The commit of the repository of the documents where the slice starts, '' for the creation of the
// spec, null when it cannot be found.
function sliceStartCommit(atelierRoot, config, data, relativePath) {
  const oldest = (gitArguments) => git(atelierRoot, gitArguments).split('\n').filter(Boolean).at(-1) ?? null
  if (data.slice_base) {
    if (config.mode !== 'companion') return data.slice_base
    return oldest(['log', '--format=%H', '-S', `slice_base: ${data.slice_base}`, '--', relativePath(FIXED_NAMES.spec)])
  }
  return oldest(['log', '--diff-filter=A', '--format=%H', '--', relativePath(FIXED_NAMES.plan)]) ?? ''
}

// ---------- check-plan ----------

// Checks the plan of the active work item (or the plan at `planPath`) against its spec before the
// plan is committed. Exit code: 0 without problems, 2 with problems, 1 when the plan is missing.
// On a plan without problems, writes into the spec the missing TDD and level of the current slice (see
// checkPlanValues) and shows where the values in force differ from the plan.
// The plan of an EPIC is checked on its « Lots » table (see epicPlanProblems), nothing is written.
export function commandCheckPlan([planPath]) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const ownPlan = join(workItem.directory, FIXED_NAMES.plan)
  const path = planPath ? resolve(process.cwd(), planPath) : ownPlan
  if (!statSync(path, { throwIfNoEntry: false })?.isFile()) {
    console.error(`Plan introuvable : ${planPath ?? FIXED_NAMES.plan}.`)
    process.exit(1)
  }
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, workItem)
  const withPlan = { ...workItem, plan: readFileSync(path, 'utf8') }
  const isEpic = (workItem.spec.data.type ?? '').toUpperCase() === 'EPIC'
  const problems = isEpic ? epicPlanProblems(withPlan.plan, vocabulary) : planProblems(withPlan)
  if (problems.length) {
    console.error(`Le plan de ${workItem.id} a des problèmes :\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
    process.exit(2)
  }
  // The lots of an EPIC have no TDD nor level: nothing to write.
  if (isEpic) {
    console.log('Plan sans problème.')
    return
  }
  // Only the work item's own plan decides the conduct of the slice: another file is checked, nothing more.
  if (path !== resolve(ownPlan)) {
    console.log(`Plan sans problème. Ce fichier n’est pas le ${FIXED_NAMES.plan} du chantier : rien n’est écrit dans la spec.`)
    return
  }
  const values = checkPlanValues(withPlan)
  const gaps = conductGaps(withPlan)
  if (Object.keys(values).length) {
    updateSpec(projectRoot, config, values)
  }
  console.log(['Plan sans problème.', ...writtenConduct(withPlan, values), ...gaps.map(gapLine)].join('\n'))
}

// Shown texts, in French whatever the language of the documents.
const shownScope = (slice) => (slice === WORK_ITEM_REVIEW ? 'la revue du chantier' : `la tranche ${slice}`)

// How each value of the conduct of a slice (header field `slice_<key>`) is named, shown and aligned.
const CONDUCT = {
  tdd: {
    label: VOCABULARY.plan.tdd,
    shown: (value) => ({ yes: VOCABULARY.plan.yes, no: VOCABULARY.plan.no })[value] ?? value,
    command: 'set-tdd',
  },
  supervision: { label: 'supervision', shown: (value) => value, command: 'set-supervision' },
}

// What `check-plan` says of the values it has written, nothing without one.
function writtenConduct(workItem, values) {
  const fields = Object.keys(values)
  if (!fields.length) {
    return []
  }
  const scope = shownScope(sliceState(workItem).slice ?? 1)
  const written = Object.entries(CONDUCT)
    .filter(([key]) => values[`slice_${key}`])
    .map(([key, { label, shown }]) => `${label} de ${scope} : ${shown(values[`slice_${key}`])}`)
  return [`Écrit dans la spec (${fields.join(', ')}) : ${written.join(', ')}. Commite la spec avec le plan.`]
}

// One gap between a value in force and the plan (see conductGaps), with the command that aligns it.
function gapLine({ key, slice, inForce, planned }) {
  const { label, shown, command } = CONDUCT[key]
  return `Écart au plan pour ${shownScope(slice)} : ${label} en vigueur « ${shown(inForce)} », le plan donne « ${shown(planned)} » ; pour l’aligner : atelier ${command} ${planned} <raison>.`
}
