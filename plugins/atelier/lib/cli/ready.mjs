// list --ready command: the ready and blocked work items, judged in the tree of the base branch.
// Reads git (reference branch, index); the rules are in ../ready.mjs.

import { atelierRootOf } from '../common.mjs'
import { formatReady, readyReport } from '../ready.mjs'
import { currentBranch, referenceBranchRef } from './identifiers.mjs'
import { workItemIndex } from './relations.mjs'

// The base of every work item, for now: the branch of the companion, else the reference branch
// (null when unknown). The current branch is read in its committed tree, never on disk.
function baseRef(projectRoot, config, branch) {
  return config.mode === 'companion' ? branch : referenceBranchRef(projectRoot)
}

export function commandReady(projectRoot, config, options) {
  const branch = currentBranch(atelierRootOf(projectRoot, config))
  if (!branch) {
    console.error('Branche courante sans commit : fais un premier commit avant de lancer atelier list --ready.')
    process.exit(1)
  }
  const index = workItemIndex(projectRoot, config, branch)
  const ref = baseRef(projectRoot, config, branch)
  const warnings = []
  if (!ref) {
    warnings.push({ code: 'no-reference-branch' })
    console.error('Attention : la branche de référence est introuvable (ni origin/HEAD, ni origin/main, ni origin/master, ni main, ni master) : les chantiers qui en dépendent ne sont pas jugés.')
  }
  const wipLimit = Number.isInteger(config.wipLimit) && config.wipLimit > 0 ? config.wipLimit : null
  const report = readyReport(index, { currentBranch: branch, baseOf: () => (ref ? { ref } : null), wipLimit, warnings })
  console.log(options.json ? JSON.stringify(report, null, 2) : formatReady(report))
}
