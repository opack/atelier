// `atelier set-supervision <level> [reason]`: the level in force of the slice in progress, or of the review
// of the whole work item.

import { sliceState, WORK_ITEM_REVIEW } from '../slices.mjs'
import { conductChangeRefusal, supervisionEntryTitle, SUPERVISION_LEVELS } from '../supervision.mjs'
import { findProjectRoot, requireConfig, today } from './common.mjs'
import { addConductEntry } from './decisions-log.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'
import { requireWorkItemVocabulary } from './language.mjs'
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
  const refusal = conductChangeRefusal(workItem)
  if (refusal) {
    console.error(`Supervision refusée : ${refusal}`)
    process.exit(2)
  }
  const current = sliceState(workItem).slice ?? 1
  const scope = shownScope(current)
  const inForce = workItem.spec.data.slice_supervision
  if (inForce === level) {
    console.log(`La supervision de ${scope} est déjà « ${level} » : rien n’est écrit.`)
    return
  }
  updateSpec(projectRoot, config, { slice_supervision: level })
  const title = supervisionEntryTitle(current === WORK_ITEM_REVIEW ? null : current, inForce, level, vocabulary)
  addConductEntry(workItem, { date: today(), title, reason: reasonWords.join(' ').trim() }, vocabulary)
  console.log(`Supervision de ${scope} : ${level}.`)
}
