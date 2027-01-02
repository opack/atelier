// Review facts read from git, the review summary of status, and the set-reviewed command.

import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, toProjectRelativePath, FIXED_NAMES } from '../common.mjs'
import { resolveTemplate } from '../conventions.mjs'
import { anyCandidateIn, laterSectionCandidates } from '../review-sections.mjs'
import { reviewCodeFiles, reviewProblems, reviewState, setReviewedRefusal, setReviewedUpdate } from '../review.mjs'
import { sliceIsDeclaredNoCode, sliceState, WORK_ITEM_REVIEW } from '../slices.mjs'
import { amendmentsDiffer } from '../spec.mjs'
import { effectiveTdd, testDrivenPhase } from '../tdd.mjs'
import {
  workItemFilePath,
  committedFileText,
  findProjectRoot,
  git,
  gitObjectExists,
  isAncestorOfHead,
  requireConfig,
  samePath,
  uncommittedFiles,
} from './common.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'
import { workItemIndex, needsIndex } from './relations.mjs'
import { namedBaseOf, workItemBaseRefs, withoutSpikeRevertedFiles } from './integration.mjs'
import { codeFilesSince, sliceDeliveredFiles } from './slices.mjs'
import { requireReadablePlan, requireWorkItemVocabulary } from './language.mjs'
import { updateSpec } from './spec.mjs'
import { testFilesChangedSince } from './tdd.mjs'
import { withoutVersionBumps } from './version-bump.mjs'

// ---------- Review facts and set-reviewed ----------

// What git says about the review recorded in the spec (see reviewProblems in lib/review.mjs).
// Any git error makes the review stale rather than failing. Code brought by a merge of the base of the
// work item (read by `readBase`: namedBaseOf, or shownBaseOf for a display) does not count, only the
// resolution of the merge does. For a SPIKE whose work item review is recorded, files brought back to the base are
// excluded too (see withoutSpikeRevertedFiles), as are those changed only by commits that bump the
// version (see withoutVersionBumps). `index` reuses an index of work items already built.
export function reviewFacts(projectRoot, config, workItem, index = null, readBase = namedBaseOf) {
  const reviewedCommit = workItem?.spec?.data.reviewed_commit || null
  if (!reviewedCommit) {
    return { reviewedCommit }
  }
  try {
    if (!gitObjectExists(projectRoot, `${reviewedCommit}^{commit}`)) {
      return { reviewedCommit, found: false }
    }
    const ancestry = spawnSync('git', ['merge-base', '--is-ancestor', reviewedCommit, 'HEAD'], { cwd: projectRoot, encoding: 'utf8' })
    if (ancestry.status === 1) {
      return { reviewedCommit, found: true, isAncestor: false }
    }
    if (ancestry.status !== 0) {
      throw new Error(ancestry.error?.message || ancestry.stderr?.trim() || 'git merge-base')
    }
    const baseRefs = workItemBaseRefs(projectRoot, readBase(projectRoot, config, workItem, index))
    const filesSince = withoutSpikeRevertedFiles(
      projectRoot,
      config,
      workItem,
      codeFilesSince(projectRoot, reviewedCommit, 'first-parent', baseRefs),
      index,
      readBase,
    )
    // The spec is read in the repository of the documents, at the commit recorded for it in a companion.
    const atelierRoot = atelierRootOf(projectRoot, config)
    const specPath = toProjectRelativePath(atelierRoot, join(workItem.directory, FIXED_NAMES.spec))
    const specCommit = config.mode === 'companion' ? workItem.spec.data.reviewed_companion_commit || null : reviewedCommit
    const reviewedSpec = specCommit === null ? null : committedFileText(atelierRoot, specPath, specCommit)
    return {
      reviewedCommit,
      found: true,
      isAncestor: true,
      codeFilesSince: withoutVersionBumps(projectRoot, config, reviewedCommit, baseRefs, [...new Set(reviewCodeFiles(filesSince, config))]),
      specCommit,
      amendmentsChanged: reviewedSpec === null || amendmentsDiffer(readFileSync(join(workItem.directory, FIXED_NAMES.spec), 'utf8'), reviewedSpec),
    }
  } catch (error) {
    return { reviewedCommit, gitError: error.message }
  }
}

// State of the review, as shown by `status` and the session start reminder.
export function reviewSummary(projectRoot, config, workItem, index = null, readBase = namedBaseOf) {
  const facts = reviewFacts(projectRoot, config, workItem, index, readBase)
  const state = reviewState(facts)
  return {
    reviewedCommit: facts.reviewedCommit,
    reviewState: state,
    reviewProblems: state === 'stale' ? reviewProblems(facts) : [],
  }
}

// Whether a section of the scope under review reviews a commit later than the recorded
// `reviewed_commit`: one of the commits after it up to HEAD (all of HEAD's history when it is not
// in the repository). Null when the check does not apply (see laterSectionCandidates), decided
// before any git. A `git rev-parse --verify`, then one `git rev-list`; any git error counts as no
// later section.
function laterSectionOf(projectRoot, workItem, head) {
  const candidates = laterSectionCandidates(workItem, head)
  if (candidates === null) {
    return null
  }
  if (!candidates.length) {
    return false
  }
  const reviewed = workItem.spec.data.reviewed_commit
  try {
    const range = gitObjectExists(projectRoot, `${reviewed}^{commit}`) ? `${reviewed}..HEAD` : 'HEAD'
    return anyCandidateIn(candidates, git(projectRoot, ['rev-list', range]).split('\n'))
  } catch {
    return false
  }
}

// Records the reviewed commit (full hash of HEAD) once every point of review.md is treated.
export function commandSetReviewed() {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  requireWorkItemVocabulary(projectRoot, config, workItem)
  requireReadablePlan(projectRoot, config, workItem)
  const commitFormat = resolveTemplate(config, 'commitFormat')
  if (commitFormat.error) {
    console.error(commitFormat.error)
    process.exit(1)
  }
  const head = git(projectRoot, ['rev-parse', 'HEAD'])
  const uncommitted = uncommittedFiles(projectRoot)
  const atelierRoot = atelierRootOf(projectRoot, config)
  const specPath = workItemFilePath(atelierRoot, workItem, FIXED_NAMES.spec)
  const { model, slice } = sliceState(workItem)
  const sliceBase = workItem.spec.data.slice_base || null
  const sliceBaseIsAncestor = model === 'sliced' && sliceBase ? isAncestorOfHead(projectRoot, sliceBase) : null
  const index = needsIndex(workItem) ? workItemIndex(projectRoot, config) : null
  const testDriven = effectiveTdd(workItem) === 'yes'
  let deliveredFiles = null
  try {
    deliveredFiles = model === 'sliced' && slice !== WORK_ITEM_REVIEW && sliceBaseIsAncestor !== false
      // Counted since the start of the slice (tests excluded in TDD), not since the freeze of the tests.
      ? sliceDeliveredFiles(projectRoot, config, workItem, sliceBase, testDriven, index)
      : null
  } catch (error) {
    console.error(`Revue non enregistrée : ${error.message}`)
    process.exit(2)
  }
  const refusal = setReviewedRefusal({
    workItem,
    laterSection: laterSectionOf(projectRoot, workItem, head),
    sliceBaseIsAncestor,
    sliceDeliveredFiles: deliveredFiles,
    testDriven,
    declaredNoCode: sliceIsDeclaredNoCode(config, workItem),
    uncommittedCode: reviewCodeFiles(uncommitted, config),
    specUncommitted: uncommittedFiles(atelierRoot).some((file) => samePath(config, file, specPath)),
    changedTests: testDrivenPhase(workItem) === 'implementing'
      ? testFilesChangedSince(projectRoot, config, workItem.spec.data.tests_commit, workItem, index)
      : [],
  })
  if (refusal) {
    console.error(`Revue non enregistrée : ${refusal}`)
    process.exit(2)
  }
  const { values, message } = setReviewedUpdate(workItem, head, commitFormat.template, config.mode === 'companion')
  // In a companion, the commit of the documents at the time of the review is recorded next to it.
  const companionValues = config.mode === 'companion' && values.reviewed_commit ? { reviewed_companion_commit: git(atelierRoot, ['rev-parse', 'HEAD']) } : {}
  updateSpec(projectRoot, config, { ...values, ...companionValues })
  console.log(message)
}
