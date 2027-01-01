// `atelier record-review <spec-critic|test-reviewer|overfit-checker> [--adr NNNN]`: writes the trace of a
// reviewer's pass in the spec header. Reads the disk.

import { noActiveWorkItemMessage } from '../pointer.mjs'
import { recordReviewRefusal, recordReviewValues, REVIEWERS } from '../review-traces.mjs'
import { proposedAdrNames } from './adr.mjs'
import { findProjectRoot, requireConfig, today } from './common.mjs'
import { activeWorkItem } from './identifiers.mjs'
import { requireReadablePlan, requireWorkItemVocabulary, shownDocumentFile } from './language.mjs'
import { updateSpec } from './spec.mjs'

const USAGE = `Usage : atelier record-review <${REVIEWERS.join('|')}> [--adr NNNN]`

function refuse(message) {
  console.error(message)
  process.exit(2)
}

export function commandRecordReview([reviewer, ...options]) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const { branch, workItem, candidates } = activeWorkItem(projectRoot, config)
  if (!workItem?.directory || !workItem.spec) {
    refuse(`Enregistrement refusé : ${noActiveWorkItemMessage(candidates, branch)}\n${USAGE}`)
  }
  let adr = null
  if (options.length) {
    if (options[0] !== '--adr' || options.length !== 2) {
      refuse(USAGE)
    }
    adr = options[1]
  }
  requireWorkItemVocabulary(projectRoot, config, workItem)
  requireReadablePlan(projectRoot, config, workItem)
  const refusal = recordReviewRefusal(workItem, reviewer, { adr, adrExists: adr !== null && /^\d{4}$/.test(adr) && proposedAdrNames(workItem, adr).length === 1 })
  if (refusal) {
    refuse(`Enregistrement refusé : ${refusal}\n${USAGE}`)
  }
  const values = recordReviewValues(workItem.spec.data, reviewer, { adr, date: today() })
  const { specPath } = updateSpec(projectRoot, config, values)
  const label = adr === null ? reviewer : `${reviewer} ${adr}`
  console.log(`Relecture enregistrée : ${label}. Commite la spec : atelier commit-docs ${workItem.id} 'review ${label}' "${shownDocumentFile(projectRoot, config, specPath)}"`)
}
