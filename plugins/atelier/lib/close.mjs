// Closing a work item: why it cannot be closed yet, and why its status cannot change.
// Pure functions: no access to the disk, git or the environment.

import { adrCloseProblems } from './adr.mjs'
import { matchesAny, specStatus, FIXED_NAMES } from './common.mjs'
import { nonCodePaths } from './common-code-paths.mjs'
import { hasIntegrationBranch, integrationDeliveries } from './integration.mjs'
import { parseRelations, relationCloseProblems } from './relations.mjs'
import { parseReviewPoints, reviewPointProblems } from './review-points.mjs'
import { workItemVocabulary } from './language.mjs'
import { reviewProblems } from './review.mjs'
import { sliceLabel, sliceState, WORK_ITEM_REVIEW } from './slices.mjs'
import { testDrivenPhase } from './tdd.mjs'

// ---------- Close ----------

// An EPIC (no code) and a SPIKE without TDD (its code is never merged, the work item and its
// documents are) are closed without a review. A SPIKE in TDD follows the whole process, review
// included. An EPIC with an integration branch has a review of the whole assembly, like a work item
// with a single slice.
export function isReviewExempt(workItem) {
  const data = workItem?.spec?.data
  const type = (data?.type ?? '').toUpperCase()
  if (type === 'EPIC') {
    return !hasIntegrationBranch(data)
  }
  const { model } = sliceState(workItem)
  return model === 'none'
}

// Problems of the reviews of the children closed in the integration branch of an EPIC: each one
// subject to review must have its reviewed commit in the history of HEAD, which a rebase of the
// integration branch or a squash merge of the child breaks. `childReviews` = [{ id, reviewedCommit,
// inHistory }], children exempt from review left out.
export function childReviewProblems(childReviews) {
  return childReviews.flatMap(({ id, reviewedCommit, inHistory }) => {
    if (!reviewedCommit) {
      return [`Enfant ${id} done sans revue enregistrée (reviewed_commit absent) : il doit être revu avant sa fusion dans la branche d’intégration.`]
    }
    if (!inHistory) {
      return [`Enfant ${id} : son commit revu ${reviewedCommit.slice(0, 7)} n’est plus dans l’historique de cette branche (rebase de la branche d’intégration, ou enfant fusionné par squash) : rétablis l’historique (reflog, branche distante) et fusionne les enfants par un commit de fusion.`]
    }
    return []
  })
}

export function isSpike(workItem) {
  return (workItem?.spec?.data?.type ?? '').toUpperCase() === 'SPIKE'
}

// True for a SPIKE whose review of the whole work item is recorded: `reviewed_commit` present and the
// current slice is the work item review (`work-item`, or the single slice of a work item without
// several slices). Before that, files brought back to the base still count (frozen tests guard).
export function isSpikeWorkItemReviewed(workItem) {
  if (!isSpike(workItem) || !workItem?.spec?.data?.reviewed_commit) {
    return false
  }
  const { model, slice } = sliceState(workItem)
  return model === 'single' || (model === 'sliced' && slice === WORK_ITEM_REVIEW)
}

// Files left out when a SPIKE is given back to its base after the review of the work item (see
// isSpikeWorkItemReviewed): those that no longer differ from the base at HEAD (absent from
// `netFiles`, the net diff from the base). Without `netFiles` (base unknown), before that review, or
// for another type of work item, `files` is returned as is.
export function withoutRevertedToBase(workItem, files, netFiles) {
  if (!isSpikeWorkItemReviewed(workItem) || !netFiles) {
    return files
  }
  const kept = new Set(netFiles)
  return files.filter((file) => kept.has(file))
}

// Why a SPIKE cannot be delivered: it is merged, but only its documents (the work item folder and
// the ADR folder). `delivery` = { currentBranch, declaredBranch, otherDeclaring (ids of the other
// work items declaring the current branch), files (net diff from the base), base (full hash),
// atHead (the base is HEAD: no commit of its own), error (why the base or the diff is unknown, or
// null) }; `paths` = { workItemDirectory, adrDir, config }; in a companion (`config.mode`), the documents
// are not in the project: neither its folders nor the lack of commit of its own exempt or refuse anything.
// Code and tests are to be removed by a commit; the other files become a follow-up of the report.
export function spikeDeliveryProblems(delivery, { workItemDirectory, adrDir, config }) {
  const companion = config.mode === 'companion'
  const { currentBranch, declaredBranch, otherDeclaring = [], files = [], base = null, atHead = false, error = null } = delivery
  const short = base ? base.slice(0, 7) : base
  const own = 'un SPIKE se clôt sur sa propre branche'
  if (otherDeclaring.length) {
    return [`La branche ${currentBranch} est aussi celle de ${otherDeclaring.join(', ')} : ${own}, sinon le travail d’un autre chantier serait pris pour le sien.`]
  }
  if (declaredBranch && currentBranch !== declaredBranch) {
    return [`Branche courante ${currentBranch || '(aucune)'} au lieu de ${declaredBranch} : ${own}, sur la branche que déclare sa spec.`]
  }
  if (error) {
    return [`Base du SPIKE inutilisable : ${error}`]
  }
  // In a companion the documents live elsewhere: the project holds only code, the diff of the project may well be empty.
  if (atHead && !companion) {
    return [`Le SPIKE n’a aucun commit propre depuis la base ${short} (HEAD y est) : ${own}, sinon son diff net est vide et ne prouve rien.`]
  }
  // In a companion, no document of the work item is in the project: every file of its diff is judged.
  const inside = (file) => !companion && [workItemDirectory, adrDir].some((folder) => file.startsWith(`${folder}/`))
  const outside = files.filter((file) => !inside(file))
  const nonCode = nonCodePaths(config)
  const ignoreCase = Boolean(config.ignoreCase)
  const code = outside.filter((file) => !matchesAny(file, nonCode, ignoreCase))
  const others = outside.filter((file) => matchesAny(file, nonCode, ignoreCase))
  const problems = []
  if (code.length) {
    problems.push(`Le SPIKE ne livre que ses documents, mais son diff depuis la base ${short} contient du code et des tests à retirer par un commit avant la clôture (ramenés à la base) : ${code.join(', ')}.`)
  }
  if (others.length) {
    problems.push(`Fichiers hors du chantier et des ADR dans le diff depuis la base ${short} : ce qu’ils apportent devient une suite Fn du bilan, puis ils sont ramenés à la base (${others.join(', ')}).`)
  }
  return problems
}

// Close problems of the slice cycle: a slice still in progress, a slice added to the plan after
// the last slice review, or the review of the whole work item not recorded yet.
function sliceCloseProblems(workItem) {
  const { model, slice, sliceCount } = sliceState(workItem)
  if (model !== 'sliced') {
    return []
  }
  if (slice !== WORK_ITEM_REVIEW) {
    return [`${sliceLabel(slice, sliceCount)} en cours : la mener à terme et la faire valider (/atelier:review), jusqu’à la revue du chantier.`]
  }
  const problems = []
  const lastSlice = Number(workItem.spec.data.last_slice) || 0
  if (sliceCount > lastSlice) {
    problems.push(`Tranche ${sliceCount} du plan non revue (dernière tranche revue : ${lastSlice}) : elle a été ajoutée au plan après la dernière revue de tranche.`)
  }
  if (!workItem.spec.data.reviewed_commit) {
    problems.push('Revue du chantier non enregistrée : faire relire l’ensemble (/atelier:review).')
  }
  return problems
}

// Why the work item cannot be closed, as a list (empty when it can). `context` = { workItem,
// reviewFacts (see reviewProblems), uncommittedCode (code files changed and not committed),
// checksFailure (first failing check as { check }, or null), index (see buildWorkItemIndex, or
// null when the work item has no relation and is not an EPIC) }. A SPIKE without TDD (its code is never
// merged, the work item and its documents are) and an EPIC without integration branch (no code) skip
// everything related to the review; a SPIKE in TDD follows the whole process, review included.
// `uncommittedError` is the git error met while listing uncommitted files, if any.
// `reviewUncommitted` is true when review.md has uncommitted changes; the points of `workItem.reviewText`
// (working copy) must all be treated, a point postponed to a slice included.
// `spikeDelivery` = { delivery, paths } (see spikeDeliveryProblems), only for a SPIKE.
// `childReviews` (see childReviewProblems) only for an EPIC with an integration branch;
// `base` (see workItemBase) is that of the work item and `epicBranchOf` reads the branch of an EPIC (see
// there), both used with `index`; `defaultBranch` is the name of the default branch, or null when unknown.
// `adrFacts` (see adrCloseProblems) adds the problems of the ADRs, for any type of work item; null skips them.
export function closeProblems({ workItem, reviewFacts, uncommittedCode, uncommittedError, reviewUncommitted = false, checksFailure, index = null, childReviews = [], base = {}, epicBranchOf, defaultBranch = null, spikeDelivery = null, adrFacts = null }) {
  if (specStatus(workItem?.spec) !== 'signed') {
    return [`La spec de ${workItem?.id ?? 'ce chantier'} n’est pas signée (statut : ${specStatus(workItem?.spec)}).`]
  }
  const vocabulary = workItemVocabulary(workItem.spec.data)
  const adrProblems = adrFacts ? adrCloseProblems(adrFacts, vocabulary) : []
  const sliceProblems = sliceCloseProblems(workItem)
  const exempt = isReviewExempt(workItem)
  const problems = exempt || sliceProblems.length ? sliceProblems : reviewProblems(reviewFacts)
  if (!exempt) {
    if (reviewUncommitted) {
      problems.push(`${FIXED_NAMES.review} a des modifications non commitées : commite-le.`)
    }
    problems.push(...reviewPointProblems(parseReviewPoints(workItem.reviewText, vocabulary), { atClose: true }, vocabulary).map((problem) => `${FIXED_NAMES.review} : ${problem}`))
  }
  if (index) {
    const data = workItem.spec.data
    const relations = parseRelations(data)
    problems.push(...relationCloseProblems(workItem.id, data, index, {
      base,
      deliveries: integrationDeliveries(index, relations.dependsOn, base.declared ? base.branch : defaultBranch, epicBranchOf),
      ownBranch: hasIntegrationBranch(data),
    }))
  }
  problems.push(...childReviewProblems(childReviews))
  if (spikeDelivery) {
    problems.push(...spikeDeliveryProblems(spikeDelivery.delivery, spikeDelivery.paths))
  }
  if (uncommittedError) {
    problems.push(`Impossible de lister les fichiers non commités (${uncommittedError}).`)
  } else if (uncommittedCode.length) {
    problems.push(`Du code n’est pas commité (${uncommittedCode.join(', ')}).`)
  }
  if (testDrivenPhase(workItem) === 'writing-tests') {
    problems.push('Les tests ne sont pas figés (/atelier:write-tests).')
  }
  if (checksFailure) {
    problems.push(`Le contrôle « ${checksFailure.check.name} » échoue (${checksFailure.check.command}).`)
  }
  problems.push(...adrProblems)
  return problems
}

// Why `atelier set-status <status>` is refused for this work item, or null.
export function setStatusRefusal(workItem, status) {
  const current = specStatus(workItem?.spec)
  if (status === 'draft' && current !== 'draft') {
    return `la spec de ${workItem.id} est « ${current} » ; elle ne repasse pas en brouillon. Pour la modifier : /atelier:amend. Signée par erreur : abandonne ce chantier (atelier set-status abandoned) et ouvre-en un nouveau.`
  }
  return null
}
