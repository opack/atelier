// Reads of git and of the work items for the protected branches (rule in ../protected-branches.mjs).

import { protectedBranches, protectionOf } from '../protected-branches.mjs'
import { gitOutput } from './common.mjs'
import { defaultBranchOf, projectDeclaredBase } from './integration.mjs'
import { workItemIndex } from './relations.mjs'

// The protected branches of the project. Without atelier there (`config` null), only the default branch is one.
export function protectedBranchesOf(projectRoot, config, index = null) {
  return protectedBranches({
    index: config ? index ?? workItemIndex(projectRoot, config) : new Map(),
    defaultBranch: defaultBranchOf(projectRoot),
    projectBase: config ? projectDeclaredBase(config)?.branch : null,
  })
}

// Name of the branch that the local branch `branch` follows, on whatever remote, or null.
function upstreamOf(projectRoot, branch) {
  return gitOutput(projectRoot, ['config', '--get', `branch.${branch}.merge`])?.replace(/^refs\/heads\//, '') ?? null
}

// Why `branch` of the project is protected among `names` (see protectionOf), or null.
export function protectionAmong(projectRoot, branch, names) {
  return protectionOf(branch, upstreamOf(projectRoot, branch), names)
}

// Same among the protected branches of the project, for a caller that has not read them.
export function protectionOfBranch(projectRoot, config, branch, index = null) {
  return protectionAmong(projectRoot, branch, protectedBranchesOf(projectRoot, config, index))
}
