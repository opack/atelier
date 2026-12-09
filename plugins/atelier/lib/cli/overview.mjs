// overview command: the model of the overview of the work items (`atelier overview --json`).

import { shownVersions } from '../list-versions.mjs'
import { overviewModel } from '../overview.mjs'
import { atelierRootOf } from '../common.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { readWorkItemIndex, warnDuplicates } from './relations.mjs'
import { readyOfIndex } from './ready.mjs'

const USAGE = 'Usage : atelier overview --json'

export function commandOverview(argumentList) {
  if (argumentList.length !== 1 || argumentList[0] !== '--json') {
    const [first] = argumentList
    console.error(`${first === undefined ? 'Option manquante.' : `Argument refusé : ${first}.`}\n${USAGE}`)
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const branch = currentBranch(atelierRootOf(projectRoot, config))
  // One construction of the index, shared by all the sections.
  const { index, refs } = readWorkItemIndex(projectRoot, config, branch)
  warnDuplicates(index)
  const { report, referenceBranch } = readyOfIndex(projectRoot, config, branch, index, refs)
  const model = overviewModel({
    index,
    versions: shownVersions(index, branch),
    ready: report,
    referenceBranch,
    currentBranch: branch,
    mode: config.mode === 'companion' ? 'companion' : 'project',
    generatedAt: new Date().toISOString(),
  })
  console.log(JSON.stringify(model, null, 2))
}
