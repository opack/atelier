// `atelier record-review <spec-critic|test-reviewer|overfit-checker> [--adr NNNN]`: writes the trace of a
// reviewer's pass in the spec header. Reads the disk.

import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { FIXED_NAMES } from '../common.mjs'
import { isAdrFileName } from '../adr.mjs'
import { recordReviewRefusal, recordReviewValues, REVIEWERS } from '../review-traces.mjs'
import { findProjectRoot, requireConfig, today } from './common.mjs'
import { activeWorkItem } from './identifiers.mjs'
import { shownSpecPath, updateSpec } from './spec.mjs'

const USAGE = `Usage : atelier record-review <${REVIEWERS.join('|')}> [--adr NNNN]`

function refuse(message) {
  console.error(message)
  process.exit(2)
}

// Whether `number` is a proposed ADR at the root of the adr folder of the work item.
function isProposedAdr(workItem, number) {
  const folder = join(workItem.directory, FIXED_NAMES.adr)
  return /^\d{4}$/.test(number) && existsSync(folder)
    && readdirSync(folder, { withFileTypes: true }).some((entry) => entry.isFile() && isAdrFileName(entry.name) && entry.name.startsWith(`${number}-`))
}

export function commandRecordReview([reviewer, ...options]) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const { workItem } = activeWorkItem(projectRoot, config)
  if (!workItem?.directory || !workItem.spec) {
    refuse(`Enregistrement refusé : aucun chantier actif. ${USAGE}`)
  }
  let adr = null
  if (options.length) {
    if (options[0] !== '--adr' || options.length !== 2) {
      refuse(USAGE)
    }
    adr = options[1]
  }
  const refusal = recordReviewRefusal(workItem, reviewer, { adr, adrExists: adr !== null && isProposedAdr(workItem, adr) })
  if (refusal) {
    refuse(`Enregistrement refusé : ${refusal}\n${USAGE}`)
  }
  const values = recordReviewValues(workItem.spec.data, reviewer, { adr, date: today() })
  const { specPath } = updateSpec(projectRoot, config, values)
  const label = adr === null ? reviewer : `${reviewer} ${adr}`
  console.log(`Relecture enregistrée : ${label}. Commite la spec : atelier commit-docs ${workItem.id} 'relecture ${label}' "${shownSpecPath(projectRoot, config, specPath)}"`)
}
