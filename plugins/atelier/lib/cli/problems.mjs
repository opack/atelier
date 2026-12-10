// Inputs of the `problems` section read from the disk and git: the refs carrying the branches and
// the threshold of the configuration.

import { staleDaysOf } from '../problems.mjs'
import { readBranchRefs } from './relations.mjs'

// { refs, staleDays, warnings } for problemsSection. `branchRefs` are the refs already read with the
// index (those of the atelier root); in a companion the branches live in the project repository,
// which is read here.
export function problemsInputs(projectRoot, config, branchRefs) {
  return {
    refs: config.mode === 'companion' ? readBranchRefs(projectRoot) : branchRefs,
    ...staleDaysOf(config),
  }
}
