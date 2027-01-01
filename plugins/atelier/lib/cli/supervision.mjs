// `atelier set-supervision <level> [reason]`: the level in force of the slice in progress, or of the review
// of the whole work item.

import { FIXED_NAMES } from '../common.mjs'
import { currentSlice, WORK_ITEM_REVIEW } from '../slices.mjs'
import { conductChangeRefusal, supervisionEntryTitle, SUPERVISION_LEVELS } from '../supervision.mjs'
import { findProjectRoot, requireConfig, today } from './common.mjs'
import { addConductEntry } from './decisions-log.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'
import { requireReadablePlan, requireWorkItemVocabulary } from './language.mjs'
import { shownScope } from './slices.mjs'
import { updateSpec } from './spec.mjs'

export function commandSetSupervision([level, ...reasonWords]) {
  if (!SUPERVISION_LEVELS.includes(level)) {
    console.error(`Usage : atelier set-supervision <${SUPERVISION_LEVELS.join('|')}> [raison]`)
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, workItem)
  requireReadablePlan(projectRoot, config, workItem)
  const refusal = conductChangeRefusal(workItem)
  if (refusal) {
    console.error(`Supervision refusée : ${refusal}`)
    process.exit(2)
  }
  const slice = currentSlice(workItem)
  const scope = shownScope(slice)
  const inForce = workItem.spec.data.slice_supervision
  if (inForce === level) {
    console.log(`La supervision de ${scope} est déjà « ${level} » : rien n’est écrit.`)
    return
  }
  updateSpec(projectRoot, config, { slice_supervision: level })
  const title = supervisionEntryTitle(slice === WORK_ITEM_REVIEW ? null : slice, inForce, level, vocabulary)
  addConductEntry(workItem, { date: today(), title, reason: reasonWords.join(' ').trim() }, vocabulary)
  console.log(`Supervision de ${scope} : ${level}. Commite la spec et ${FIXED_NAMES.decisions}.`)
}
