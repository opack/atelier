// `atelier follow-ups`: open and in-progress follow-ups of the work items done in the current tree.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FIXED_NAMES } from '../common.mjs'
import { followUpJson, followUpLines, openFollowUps } from '../follow-ups.mjs'
import { followUpCiters, statusHere } from '../relations.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { workItemIndex } from './relations.mjs'

export function commandFollowUps(argumentList) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const index = workItemIndex(projectRoot, config)
  const origins = []
  for (const entry of index.values()) {
    if (statusHere(entry) === 'done' && entry.herePath) {
      const reportPath = join(entry.herePath, FIXED_NAMES.report)
      if (existsSync(reportPath)) {
        origins.push({ id: entry.id, doneAt: String(entry.here.done_at ?? ''), reportText: readFileSync(reportPath, 'utf8') })
      }
    }
  }
  const followUps = openFollowUps(origins, followUpCiters(index))
  if (argumentList.includes('--json')) {
    console.log(JSON.stringify(followUps.map(followUpJson), null, 2))
  } else if (!followUps.length) {
    console.log('Aucune suite ouverte.')
  } else {
    followUps.forEach((entry) => followUpLines(entry).forEach((line) => console.log(line)))
  }
}
