// Closing commands: close-check and set-status.

import { existsSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'

import { ADR_CREATION_RECIPE, adrCloseProblems } from '../adr.mjs'
import { closeProblems, isReviewExempt, isSpike, setStatusRefusal, spikeDeliveryProblems } from '../close.mjs'
import { reportCloseProblems } from '../follow-ups.mjs'
import { hasIntegrationBranch } from '../integration.mjs'
import { atelierRootOf, projectDocumentPath, toProjectRelativePath, FIXED_NAMES } from '../common.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import { childrenOf, openChildren } from '../relations.mjs'
import { reviewCodeFiles } from '../review.mjs'
import { unreadableCause } from '../work-item-facts.mjs'
import { currentTreePaths } from './adr-inventory.mjs'
import { runChecksOnce } from './checks.mjs'
import { workItemFilePath, findProjectRoot, gitObjectExists, isAncestorOfHead, requireConfig, samePath, today, uncommittedFiles } from './common.mjs'
import { currentBranch, requireActiveWorkItem } from './identifiers.mjs'
import { baseRefChoiceOf, defaultBranchOf, namedBaseFrom, netDiffOf, officialEpicBranches, workItemBaseOf } from './integration.mjs'
import { readSpecHeaders } from './pointer.mjs'
import { workItemIndex, isEpic, needsIndex, specFileOf } from './relations.mjs'
import { reviewFacts } from './review.mjs'
import { requireReadablePlan, requireWorkItemVocabulary, shownDocumentFile, warnUnreadable } from './language.mjs'
import { updateSpec } from './spec.mjs'
import { requireUserName } from './user.mjs'
import { versionKeyWarnings } from './version-bump.mjs'

// ---------- Close commands ----------

// Reviews of the children done in the current tree of an EPIC with an integration branch, those
// exempt from review left out (see childReviewProblems). The unreadable ones are reported on the
// standard error: their review is checked all the same, its trace being in the header.
function childReviewsOf(projectRoot, config, workItem, index) {
  if (!index || !hasIntegrationBranch(workItem.spec.data)) {
    return []
  }
  const done = childrenOf(index, workItem.id).filter((entry) => entry.here?.status === 'done')
  warnUnreadable(projectRoot, config, done.map((entry) => ({ id: entry.id, data: entry.here, unreadable: unreadableCause(entry.here, specFileOf(config, basename(entry.herePath))) })))
  return done
    .filter((entry) => !isReviewExempt({ spec: { data: entry.here } }))
    .map((entry) => {
      const reviewedCommit = entry.here.reviewed_commit || null
      const inHistory = Boolean(reviewedCommit) && gitObjectExists(projectRoot, `${reviewedCommit}^{commit}`) && isAncestorOfHead(projectRoot, reviewedCommit)
      return { id: entry.id, reviewedCommit, inHistory }
    })
}

// What a SPIKE delivers (see spikeDeliveryProblems), null for any other type.
function spikeDeliveryOf(projectRoot, config, workItem, index, readBase) {
  if (!isSpike(workItem)) {
    return null
  }
  const branch = currentBranch(projectRoot)
  const declaredBranch = workItem.spec.data.branch || null
  const otherDeclaring = readSpecHeaders(projectRoot, config)
    .filter((header) => header.id !== workItem.id && branch && header.data.branch === branch)
    .map((header) => header.id)
  return {
    delivery: { currentBranch: branch, declaredBranch, otherDeclaring, ...netDiffOf(projectRoot, config, workItem, index, readBase) },
    paths: { workItemDirectory: projectDocumentPath(projectRoot, config, workItem.directory), adrDir: config.adrDir, config },
  }
}

// Deterministic checks before closing (see closeProblems in lib/close.mjs). Runs the project checks.
function closeCheckProblems(projectRoot, config, workItem) {
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, workItem)
  requireReadablePlan(projectRoot, config, workItem)
  let uncommittedCode = []
  let uncommittedError = null
  let reviewUncommitted = false
  // review.md and the report live in the repository of the documents, the code in the code repository.
  const atelierRoot = atelierRootOf(projectRoot, config)
  const reviewPath = workItemFilePath(atelierRoot, workItem, FIXED_NAMES.review)
  try {
    uncommittedCode = reviewCodeFiles(uncommittedFiles(projectRoot), config)
    reviewUncommitted = uncommittedFiles(atelierRoot).some((file) => samePath(config, file, reviewPath))
  } catch (error) {
    uncommittedError = error.message
  }
  const index = needsIndex(workItem) ? workItemIndex(projectRoot, config) : null
  const reportPath = join(workItem.directory, FIXED_NAMES.report)
  // The working copy of the report, not its committed version.
  const reportProblems = reportCloseProblems(existsSync(reportPath) ? readFileSync(reportPath, 'utf8') : null, vocabulary)
    .map((problem) => `${FIXED_NAMES.report} : ${problem}`)
  const decisionsPath = join(workItem.directory, FIXED_NAMES.decisions)
  const adrFacts = {
    folder: toProjectRelativePath(atelierRoot, join(workItem.directory, FIXED_NAMES.adr)),
    paths: currentTreePaths(atelierRoot, config),
    decisionsText: existsSync(decisionsPath) ? readFileSync(decisionsPath, 'utf8') : null,
    config,
  }
  // One reading of the base, shared by the review, the delivery, the relations and the warning.
  const epicBranchOf = officialEpicBranches(projectRoot, config, index)
  const base = workItemBaseOf(projectRoot, config, workItem, index, () => epicBranchOf)
  const namedBase = namedBaseFrom(projectRoot, config, base)
  const readBase = () => namedBase
  // closeProblems integrates the ADR rule; adrCloseProblems is only called again to know whether ADRs are the only blockers.
  const spikeDelivery = spikeDeliveryOf(projectRoot, config, workItem, index, readBase)
  const problems = closeProblems({
    workItem,
    reviewFacts: reviewFacts(projectRoot, config, workItem, index, readBase),
    uncommittedCode,
    uncommittedError,
    reviewUncommitted,
    checksFailure: runChecksOnce(projectRoot, config).failure,
    index,
    childReviews: childReviewsOf(projectRoot, config, workItem, index),
    base,
    epicBranchOf,
    defaultBranch: index ? defaultBranchOf(projectRoot) : null,
    spikeDelivery,
    adrFacts,
  })
  const adrProblems = adrCloseProblems(adrFacts, vocabulary)
  // Only the delivery of a SPIKE is refused (code to remove): the review stands, closing again is enough.
  const deliveryProblems = spikeDelivery ? spikeDeliveryProblems(spikeDelivery.delivery, spikeDelivery.paths) : []
  const reviewKept = problems.length > 0 && problems.every((problem) => deliveryProblems.includes(problem))
  // An unavailable base may be the real cause of a refusal, a stale review for one: it is named, without refusing.
  const baseProblem = namedBase ? baseRefChoiceOf(projectRoot, namedBase).error : null
  // The refusal of a SPIKE already names it.
  const baseWarning = baseProblem && !problems.some((problem) => problem.includes(baseProblem)) ? baseProblem : null
  return { baseWarning, problems: [...problems, ...reportProblems], reportOnly: problems.length === 0, adrOnly: problems.length > 0 && problems.every((problem) => adrProblems.includes(problem)), reviewKept, hasReportProblems: reportProblems.length > 0 }
}

function formatCloseProblems(workItem, { problems, reportOnly, adrOnly, reviewKept, hasReportProblems }) {
  const adrTerm = VOCABULARY.adr.term
  const adrAfter = `Traite les ${adrTerm} signalés (/atelier:${FIXED_NAMES.adr} pour un ${adrTerm} proposé ; pour un ${adrTerm} en double ou un nom de fichier non reconnu, recrée l'${adrTerm} proposé du chantier selon la ${ADR_CREATION_RECIPE}, puis reporte-y le contenu de l'ancien sous le titre numéroté par la nouvelle création, mets à jour la ligne de portée de ${FIXED_NAMES.decisions} et les citations prévues, supprime l'ancien fichier et commite ce remplacement par atelier commit-docs ${workItem.id} 'renumber ${adrTerm} <ancien numéro>' avec l'ancien fichier, le nouveau et ${FIXED_NAMES.decisions} (il tient lieu du commit ${adrTerm} NNNN draft de la recette), puis pousse, comme la renumérotation de /atelier:close)${hasReportProblems ? ', corrige le bilan' : ''}, puis relance : atelier close-check`
  const after = reportOnly ? 'Corrige le bilan, puis relance : atelier close-check' : adrOnly ? adrAfter : isReviewExempt(workItem) || reviewKept ? 'Corrige, puis relance la clôture : /atelier:close' : 'Corrige, puis refais relire : /atelier:review'
  return `Clôture refusée :\n${problems.map((problem) => `- ${problem}`).join('\n')}\n${after}`
}

function warnUnavailableBase({ baseWarning }) {
  if (baseWarning) {
    console.error(baseWarning)
  }
}

export function commandCloseCheck() {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  requireUserName()
  const result = closeCheckProblems(projectRoot, config, workItem)
  // A warning, not a refusal: a SPIKE or an EPIC has no version to bump.
  for (const warning of versionKeyWarnings(projectRoot, config)) console.error(warning)
  warnUnavailableBase(result)
  if (result.problems.length) {
    console.error(formatCloseProblems(workItem, result))
    process.exitCode = 2
    return
  }
  console.log('Clôture possible : revue à jour, travail commité, bilan conforme, contrôles verts.')
}

export function commandSetStatus([status]) {
  // `signed` only through `atelier sign`, which checks the spec and records who signed.
  const allowedStatuses = ['draft', 'done', 'abandoned']
  if (!allowedStatuses.includes(status)) {
    console.error(`Statut attendu : ${allowedStatuses.join(', ')} (pour signer : atelier sign)`)
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const refusal = setStatusRefusal(workItem, status)
  if (refusal) {
    console.error(`Statut refusé : ${refusal}`)
    process.exit(2)
  }
  if (status === 'done') {
    // Before the checks, which write their green: a refusal leaves nothing behind.
    requireUserName()
    const result = closeCheckProblems(projectRoot, config, workItem)
    warnUnavailableBase(result)
    if (result.problems.length) {
      console.error(formatCloseProblems(workItem, result))
      process.exit(2)
    }
  }
  // Abandoning an EPIC does not cascade: its open children are only listed.
  const open = status === 'abandoned' && isEpic(workItem) ? openChildren(workItemIndex(projectRoot, config), workItem.id) : []
  const values = status === 'done' ? { status, done_at: today() } : { status }
  const { specPath } = updateSpec(projectRoot, config, values)
  console.log(shownDocumentFile(projectRoot, config, specPath))
  if (open.length) {
    const lines = open.map((child) => `- ${child.id} (${child.status ?? `sur ${child.branches.join(', ')}`})`)
    console.log(`Enfants encore ouverts de ${workItem.id}, à clore ou abandonner un par un :\n${lines.join('\n')}`)
  }
}
