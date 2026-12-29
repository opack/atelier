// Review point command: review-ids.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FIXED_NAMES } from '../common.mjs'
import { nextReviewIds, parseReviewIdsArguments, parseReviewPoints, postponedPoints, resolveMaxReviewPasses } from '../review-points.mjs'
import { reviewValidation } from '../review-points-validation.mjs'
import { currentReviewScope } from '../review-sections.mjs'
import { resolveSupervision } from '../spec.mjs'
import { reviewSummary } from './review.mjs'
import { configFileLabel, requireReadablePlan, requireWorkItemVocabulary } from './language.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'

// ---------- Review point identifiers ----------

export function commandReviewIds(argumentList) {
  const { json, after, error } = parseReviewIdsArguments(argumentList)
  if (error) {
    console.error(error)
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, workItem)
  requireReadablePlan(projectRoot, config, workItem)
  const readText = (name) => {
    const filePath = join(workItem.directory, name)
    return existsSync(filePath) ? readFileSync(filePath, 'utf8') : null
  }
  const ids = nextReviewIds({ reviewText: workItem.reviewText, spec: readText(FIXED_NAMES.spec), decisions: readText(FIXED_NAMES.decisions), after }, vocabulary)
  const postponed = postponedPoints(parseReviewPoints(workItem.reviewText ?? '', vocabulary), currentReviewScope(workItem), vocabulary)
  if (json) {
    const configLabel = configFileLabel(projectRoot, config)
    const { supervision, problem } = resolveSupervision(workItem.spec.data, config, configLabel)
    const reviewState = workItem.spec?.data.reviewed_commit ? reviewSummary(projectRoot, config, workItem).reviewState : null
    const validation = reviewValidation({ workItem, supervision, supervisionProblem: problem, reviewState })
    const passLimit = resolveMaxReviewPasses(config, configLabel)
    console.log(JSON.stringify({ ...ids, postponed, ...validation, ...passLimit }, null, 2))
    return
  }
  const next = Object.entries(ids.next).map(([prefix, number]) => `${prefix}${number}`).join(', ')
  const open = ids.open.map(({ id, title, section }) => `- ${id}. ${title} (section « ${section} »)`)
  console.log(`Prochains identifiants : ${next}.`)
  console.log(open.length ? `Points de revue ouverts :\n${open.join('\n')}` : 'Aucun point de revue ouvert.')
  const resumed = postponed.map(({ id, title, section, slice }) => `- ${id}. ${title} (section « ${section} », reporté vers la tranche ${slice})`)
  console.log(resumed.length ? `Points reportés à reprendre :\n${resumed.join('\n')}` : 'Aucun point reporté à reprendre.')
}
