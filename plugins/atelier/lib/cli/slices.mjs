// Files committed by the work item and by its slice in progress, read from git.

import { readFileSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { codeLogArguments, toProjectRelativePath, FIXED_NAMES } from '../common.mjs'
import { checkPlanValues, deliveredFiles, planProblems, sliceDeclaredNoCode, sliceDocumentFiles, sliceState } from '../slices.mjs'
import { declaredSliceTdd } from '../tdd.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import { findProjectRoot, git, gitObjectExists, gitPaths, gitRaw, isAncestor, requireConfig } from './common.mjs'
import { defaultBaseRef, defaultBranchName, requireActiveWorkItem } from './identifiers.mjs'
import { baseRefOf, integrationBranchOf, integrationRefsOf } from './integration.mjs'
import { updateSpec } from './spec.mjs'

// ---------- Code of the work item and of the slice ----------

// Current slice and number of slices, both null outside the slice cycle, and the TDD declared for
// the slice (`slice_tdd`: 'yes' | 'no', or null).
export function slicePosition(workItem) {
  const { slice, sliceCount } = sliceState(workItem)
  return { slice, sliceCount, sliceTdd: declaredSliceTdd(workItem?.spec?.data.slice_tdd) }
}

// Files changed by the work item since `from` (see codeLogArguments in lib/common.mjs): the commits
// of the default branch brought by a merge do not count, only the resolution of the merge does.
// `fallbackDiffMerges` keeps the caller's former command without a ref to exclude. `baseRefs` are
// the refs of the integration branch of the work item's EPIC (see integrationRefsOf), whose commits
// brought by a merge do not count either.
export function codeFilesSince(projectRoot, from, fallbackDiffMerges, baseRefs = []) {
  return gitPaths(projectRoot, codeLogArguments({
    from,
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
// integration branch of its EPIC); null (no check) without one. See deliveredFiles for what counts.
// Throws when the integration branch cannot be resolved. `index` reuses an index of work items
// already built.
export function sliceDeliveredFiles(projectRoot, config, workItem, sliceBase, testDriven, index = null) {
  const integration = integrationBranchOf(projectRoot, config, workItem, index)
  const baseRef = sliceBase ? null : baseRefOf(projectRoot, integration)
  const base = sliceBase ?? (baseRef ? git(projectRoot, ['merge-base', baseRef, 'HEAD']) : null)
  if (!base) return null
  const workItemFolder = toProjectRelativePath(projectRoot, workItem.directory)
  const baseRefs = integrationRefsOf(integration)
  if (!sliceIsDeclaredNoCode(config, workItem)) {
    return deliveredFiles(codeFilesSince(projectRoot, base, null, baseRefs), { workItemFolder, testDriven, config })
  }
  const commits = codeCommitsSince(projectRoot, base, baseRefs)
  const delivered = deliveredFiles(commits.flat(), { workItemFolder, testDriven, config })
  return [...new Set([...delivered, ...sliceDocumentFiles(commits, { workItemFolder, config })])]
}

// Same log as codeFilesSince (without fallback), its files grouped by commit: one list per commit.
// Each commit starts with the byte 0x01 (`%x01`), never part of a path.
const COMMIT_MARK = '\x01'

function codeCommitsSince(projectRoot, from, baseRefs) {
  const logArguments = codeLogArguments({ from, excludedRefs: refsToExclude(projectRoot, from, baseRefs) })
    .map((argument) => (argument === '--format=' ? '--format=%x01' : argument))
  const commits = []
  for (const token of gitRaw(projectRoot, logArguments).split('\0')) {
    const path = token.replace(/^\n+/, '')
    if (path === COMMIT_MARK) {
      commits.push([])
    } else if (path && commits.length) {
      commits.at(-1).push(path)
    }
  }
  return commits
}

// Whether the current slice is declared without code deliverable in the plan of the working copy.
// Ignored in a companion, where the work item's folder is not in the code repository.
export function sliceIsDeclaredNoCode(config, workItem) {
  const { model, slice } = sliceState(workItem)
  return config.mode !== 'companion' && model === 'sliced' && slice !== 'chantier' && sliceDeclaredNoCode(workItem.plan, slice)
}

// ---------- check-plan ----------

// Checks the plan of the active work item (or the plan at `planPath`) against its spec before the
// plan is committed. Exit code: 0 without problems, 2 with problems, 1 when the plan is missing.
// On a plan without problems, writes the TDD of slice 1 into the spec (see checkPlanValues).
export function commandCheckPlan([planPath]) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  if ((workItem.spec.data.type ?? '').toUpperCase() === 'EPIC') {
    console.log(`${workItem.id} est un EPIC : ses lots n’ont pas de TDD, le plan n’est pas contrôlé.`)
    return
  }
  const ownPlan = join(workItem.directory, FIXED_NAMES.plan)
  const path = planPath ? resolve(process.cwd(), planPath) : ownPlan
  if (!statSync(path, { throwIfNoEntry: false })?.isFile()) {
    console.error(`Plan introuvable : ${planPath ?? FIXED_NAMES.plan}.`)
    process.exit(1)
  }
  const withPlan = { ...workItem, plan: readFileSync(path, 'utf8') }
  const problems = planProblems(withPlan)
  if (problems.length) {
    console.error(`Le plan de ${workItem.id} a des problèmes :\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
    process.exit(2)
  }
  // Only the work item's own plan decides the TDD of slice 1: another file is checked, nothing more.
  if (path !== resolve(ownPlan)) {
    console.log(`Plan sans problème. Ce fichier n’est pas le ${FIXED_NAMES.plan} du chantier : slice_tdd n’est pas écrit.`)
    return
  }
  const values = checkPlanValues(withPlan)
  if (values.slice_tdd) {
    updateSpec(projectRoot, config, values)
    console.log(`Plan sans problème. TDD de la tranche 1 : ${values.slice_tdd === 'yes' ? VOCABULARY.plan.yes : VOCABULARY.plan.no} (slice_tdd écrit dans la spec). Commite la spec avec le plan.`)
    return
  }
  console.log('Plan sans problème.')
}
