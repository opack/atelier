// Review of a work item: code that counts, whether the recorded review still covers it, set-reviewed.
// Pure functions: no access to the disk, git or the environment.

import { matchesAny, specStatus, DEFAULT_CONFIG, FIXED_NAMES } from './common.mjs'
import { LOCAL_SETTINGS, nonCodePaths } from './common-code-paths.mjs'
import { buildCommitSubject } from './conventions.mjs'
import { workItemVocabulary } from './language.mjs'
import { parseReviewPoints, reviewPointProblems } from './review-points.mjs'
import { noLaterSectionRefusal, reviewSectionRefusal } from './review-sections.mjs'
import { ERASED_TEST_TRACES, reviewTraceRefusal } from './review-traces.mjs'
import { needsPlan, planSlices, sliceState, strictestPlannedLevel, WORK_ITEM_REVIEW } from './slices.mjs'
import { testDrivenPhase } from './tdd.mjs'

// ---------- Review ----------

// Files that count as code for the review: everything outside the free paths, the work item
// documents and the atelier state. `.claude/**` is not free here, so that checks and hooks
// cannot be weakened after the review, whatever the free path patterns, except the local settings
// of Claude Code in companion mode (written by `atelier companion`). Tests count as code.
// `atelier repo-state` uses the same rule for `project.uncommittedCode` (review §1).
export function reviewCodeFiles(files, config) {
  const ignoredPaths = nonCodePaths(config)
  const kept = config.mode === 'companion' ? (file) => !matchesAny(file, [LOCAL_SETTINGS], config.ignoreCase) : () => true
  return files.filter((file) => (matchesAny(file, ['.claude/**'], config.ignoreCase) && kept(file)) || !matchesAny(file, ignoredPaths, config.ignoreCase))
}

// Why the review recorded in the spec no longer covers the work item, as a list (empty when it is
// current). `facts` = { reviewedCommit, gitError, found, isAncestor, codeFilesSince,
// amendmentsChanged, specCommit (commit the spec is compared with; companion commit in companion mode) },
// read from git by the command.
export function reviewProblems(facts) {
  const { reviewedCommit, gitError, found, isAncestor, codeFilesSince = [], amendmentsChanged, specCommit } = facts
  if (!reviewedCommit) {
    return ['Aucune revue enregistrée (reviewed_commit absent).']
  }
  const commit = reviewedCommit.slice(0, 7)
  if (gitError) {
    return [`Revue obsolète : impossible d’évaluer le commit revu ${commit} (${gitError}).`]
  }
  if (!found) {
    return [`Revue obsolète : le commit revu ${commit} est introuvable (rebase ?).`]
  }
  if (!isAncestor) {
    return [`Revue obsolète : le commit revu ${commit} n’est plus un ancêtre de HEAD (rebase ?).`]
  }
  const problems = []
  if (codeFilesSince.length) {
    problems.push(`Revue obsolète : du code a été commité depuis le commit revu ${commit} (${codeFilesSince.join(', ')}).`)
  }
  if (amendmentsChanged) {
    problems.push(`Revue obsolète : la spec a été amendée depuis le commit revu ${(specCommit || reviewedCommit).slice(0, 7)}.`)
  }
  return problems
}

// 'none' (no review recorded), 'current' or 'stale'.
export function reviewState(facts) {
  if (!facts.reviewedCommit) {
    return 'none'
  }
  return reviewProblems(facts).length ? 'stale' : 'current'
}

// Why the plan does not allow to move on from a validated slice review, or null: the next slice must
// declare a TDD and a level; entering the review of the whole work item, whose level is the strictest
// of the plan, every slice must declare a level.
function nextConductRefusal(workItem) {
  const { model, slice, sliceCount } = sliceState(workItem)
  if (model !== 'sliced' || slice === WORK_ITEM_REVIEW) {
    return null
  }
  const slices = planSlices(workItem.plan, workItemVocabulary(workItem.spec.data))
  if (slice < sliceCount) {
    const next = slices.find((entry) => entry.number === slice + 1)
    if (next?.tdd && next.supervision) {
      return null
    }
    return `le plan ne déclare pas un TDD et une supervision valides pour la tranche ${slice + 1}. Corrige le plan, puis relance atelier check-plan.`
  }
  const faulty = slices.filter((entry) => !entry.supervision).map((entry) => `tranche ${entry.number}`)
  if (!faulty.length) {
    return null
  }
  return `le plan ne déclare pas une supervision valide pour la ${faulty.join(', la ')}. Corrige le plan, puis relance atelier check-plan.`
}

// Why `atelier set-reviewed` is refused, or null. `context` = { workItem, uncommittedCode (code
// files changed and not committed), specUncommitted, changedTests (frozen tests changed since
// tests_commit) }. The points of `workItem.reviewText` (working copy of review.md) must all be treated.
// `sliceBaseIsAncestor` is false when `slice_base` is no longer an ancestor of HEAD;
// `sliceDeliveredFiles` are the files delivered since the start of the current slice (see
// withoutAtelierWrites and deliveredFiles), or null when the review is not that of a slice of a work
// item with several slices; `testDriven` is the effective TDD of the slice (see effectiveTdd): its
// tests do not count as delivered, and the overfit-checker trace is required (reviewTraceRefusal);
// `declaredNoCode` tells that the plan declares the slice without code deliverable (the refusal as
// empty then names that declaration). review.md must hold a section of the scope under review, with no
// malformed review title (reviewSectionRefusal); `laterSection` is false when a review of the work
// item is recorded and no section reviews a later commit (see laterSectionCandidates), null when the
// check does not apply.
export function setReviewedRefusal({ workItem, uncommittedCode, specUncommitted, changedTests, sliceBaseIsAncestor = null, sliceDeliveredFiles = null, testDriven = false, declaredNoCode = false, laterSection = null }) {
  if (specStatus(workItem?.spec) !== 'signed') {
    return `la spec de ${workItem?.id ?? 'ce chantier'} n’est pas signée.`
  }
  if (needsPlan(workItem)) {
    return `le plan de ${workItem.id} n’est pas accepté : aucune revue ne s’enregistre avant. Conçois-le avec /atelier:plan.`
  }
  if (uncommittedCode.length) {
    return `du code n’est pas commité (${uncommittedCode.join(', ')}). La revue porte sur un commit : commite d’abord.`
  }
  if (specUncommitted) {
    return 'la spec a des changements non commités. Commite-la d’abord.'
  }
  const vocabulary = workItemVocabulary(workItem.spec.data)
  const phase = testDrivenPhase(workItem)
  if (phase === 'writing-tests') {
    return 'les tests ne sont pas figés (/atelier:write-tests).'
  }
  if (phase === 'implementing' && changedTests.length) {
    return `des tests ont changé depuis leur gel (${changedTests.join(', ')}).`
  }
  const traceRefusal = reviewTraceRefusal(workItem, testDriven)
  if (traceRefusal) {
    return traceRefusal
  }
  if (sliceBaseIsAncestor === false) {
    return `le début de la tranche (slice_base : ${workItem.spec.data.slice_base}) n’est plus un ancêtre de HEAD (rebase, historique réécrit). Seul l’utilisateur peut corriger slice_base dans l’en-tête de la spec.`
  }
  if (sliceDeliveredFiles && !sliceDeliveredFiles.length) {
    const tests = testDriven ? ' Les tests ne comptent pas.' : ''
    if (declaredNoCode) {
      return `tranche vide : la tranche est déclarée « ${vocabulary.plan.noCode} », mais aucun document du dossier du chantier (hors ${FIXED_NAMES.spec} et ${FIXED_NAMES.review}) n’a été commité depuis le début de la tranche dans un commit qui ne touche ni l’un ni l’autre. Commite le livrable de la tranche avant de la faire valider.`
    }
    return `tranche vide : rien n’a été commité hors du dossier du chantier depuis le début de la tranche. La fermeture d’une suite et le plan de l’EPIC parent ne comptent pas.${tests} Implémente-la (/atelier:build) avant de la faire valider.`
  }
  const sectionRefusal = reviewSectionRefusal(workItem)
  if (sectionRefusal) {
    return sectionRefusal
  }
  if (laterSection === false) {
    return noLaterSectionRefusal(workItem)
  }
  const pointProblems = reviewPointProblems(parseReviewPoints(workItem.reviewText, vocabulary), {}, vocabulary)
  if (pointProblems.length) {
    return `${FIXED_NAMES.review} a des points sans traitement ou mal formés :\n${pointProblems.map((problem) => `- ${problem}`).join('\n')}`
  }
  return nextConductRefusal(workItem)
}

// What `atelier set-reviewed` writes at `head` (full hash), and what it says. A validated slice
// review moves to the next slice, or to the review of the whole work item after the last one;
// the review of the whole work item, or of a work item with a single slice, records
// `reviewed_commit`. The commit subject it suggests follows `commitFormat` (valid template, or null); in a companion, `atelier commit-docs` is suggested instead.
export function setReviewedUpdate(workItem, head, commitFormat = DEFAULT_CONFIG.commitFormat, companion = false) {
  const { model, slice, sliceCount } = sliceState(workItem)
  const commitHint = (label) => {
    const description = `review ${label}`.trimEnd()
    // In a companion, the CLI builds the subject itself, whatever the commitFormat of the client.
    if (companion) {
      return `Commite la spec et ${FIXED_NAMES.review} : atelier commit-docs ${workItem.id} '${description}' <chemin de la spec> <chemin de ${FIXED_NAMES.review}>`
    }
    const built = buildCommitSubject(commitFormat, { prefix: FIXED_NAMES.commitPrefix, scope: FIXED_NAMES.commitScope, id: workItem.id, description })
    return `Commite la spec et ${FIXED_NAMES.review} : ${built.value ?? description}`
  }
  if (model === 'sliced' && slice !== WORK_ITEM_REVIEW) {
    const slices = planSlices(workItem.plan, workItemVocabulary(workItem.spec.data))
    if (slice < sliceCount) {
      // The plan declares the conduct of the next slice (see nextConductRefusal).
      const { tdd, supervision } = slices.find((entry) => entry.number === slice + 1)
      const nextStep = tdd === 'yes'
        ? 'écrire ses tests : /atelier:write-tests'
        : 'l’implémenter (sans TDD pour cette tranche) : /atelier:build'
      return {
        values: { slice: String(slice + 1), slice_base: head, tests_commit: '', slice_tdd: tdd, slice_supervision: supervision, ...ERASED_TEST_TRACES },
        message: `Tranche ${slice} validée. Tranche ${slice + 1}/${sliceCount} : ${nextStep}. ${commitHint(slice)}`,
      }
    }
    return {
      values: { slice: WORK_ITEM_REVIEW, last_slice: String(slice), slice_base: head, slice_tdd: '', slice_supervision: strictestPlannedLevel(slices) ?? '', ...ERASED_TEST_TRACES },
      message: `Tranche ${slice} validée, c’était la dernière. Revue du chantier : faire relire l’ensemble : /atelier:review. ${commitHint(slice)}`,
    }
  }
  const firstOfCycle = model === 'single' && !String(workItem.spec.data.slice ?? '').trim()
  return {
    values: { reviewed_commit: head, ...(firstOfCycle ? { slice: '1' } : {}) },
    message: `Revue enregistrée au commit ${head}. ${commitHint(slice === WORK_ITEM_REVIEW ? workItemVocabulary(workItem.spec.data).review.scopes.workItem : '').trimEnd()}`,
  }
}
