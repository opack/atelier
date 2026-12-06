// Review point command: review-ids.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FIXED_NAMES } from '../common.mjs'
import { nextReviewIds } from '../review-points.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'

// ---------- Review point identifiers ----------

export function commandReviewIds(options) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const readText = (name) => {
    const filePath = join(workItem.directory, name)
    return existsSync(filePath) ? readFileSync(filePath, 'utf8') : null
  }
  const ids = nextReviewIds({ reviewText: workItem.reviewText, spec: readText(FIXED_NAMES.spec), decisions: readText(FIXED_NAMES.decisions) })
  if (options.includes('--json')) {
    console.log(JSON.stringify(ids, null, 2))
    return
  }
  const next = Object.entries(ids.next).map(([prefix, number]) => `${prefix}${number}`).join(', ')
  const open = ids.open.map(({ id, title, section }) => `- ${id}. ${title} (section « ${section} »)`)
  console.log(`Prochains identifiants : ${next}.`)
  console.log(open.length ? `Points de revue ouverts :\n${open.join('\n')}` : 'Aucun point de revue ouvert.')
}
