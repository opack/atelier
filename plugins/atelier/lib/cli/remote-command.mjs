// `atelier remote --json` (ADR 0028, 0026): what the skills read instead of asking git themselves.

import { pushPlan } from '../remote.mjs'
import { repositoryKeys } from './companion-roots.mjs'
import { findProjectRoot, gitOutput, resolveConfig } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { baseProblemOf, defaultBranchOf, projectDeclaredBase } from './integration.mjs'
import { workItemIndex } from './relations.mjs'
import { protectedBranchesOf, protectionOfBranch } from './protected-branches.mjs'
import { defaultBranchRemote, defaultBranchUnknownDetail, remoteOfBranch, remotesOf } from './remote.mjs'

// What the skills read about a repository (`atelier remote --json`): its remotes, the remote of the rule
// for its current branch, whether a remote can register a companion, the branch and the push to run.
function remoteReport(root, companion, pushLimits = {}) {
  const remotes = remotesOf(root)
  const head = currentBranch(root)
  const branch = head && head !== 'HEAD' ? head : null
  const { remote } = remoteOfBranch(root, branch, remotes)
  const tracksRemote = branch && remote !== null && gitOutput(root, ['config', '--get', `branch.${branch}.remote`]) === remote
  const merge = tracksRemote ? gitOutput(root, ['config', '--get', `branch.${branch}.merge`]) : null
  const push = pushPlan({
    branch,
    remotes,
    remote,
    companion,
    // The default branch only matters to a project push.
    defaultBranch: companion ? null : defaultBranchOf(root),
    defaultBranchDetail: companion ? null : defaultBranchUnknownDetail(root),
    defaultRemote: companion ? null : defaultBranchRemote(root).remote,
    trackedMerge: merge ? merge.replace(/^refs\/heads\//, '') : null,
    ...pushLimits,
  })
  return { remotes, remote, usable: repositoryKeys(root).length > 0, branch, push }
}

// What the push of the project must know of the branches it may not push to (see pushPlan).
function projectPushLimits(projectRoot, config, index) {
  const projectBase = config ? projectDeclaredBase(config) : null
  return {
    protectedBranches: protectedBranchesOf(projectRoot, config, index),
    projectBaseReadable: Boolean(projectBase) && !baseProblemOf(projectRoot, config, { declared: projectBase }),
  }
}

// The project: its report, and `protected`, whether its current branch, or the one it follows, is protected
// (false in detached HEAD), whatever the remotes allow to push.
function projectReport(projectRoot, config) {
  const index = config ? workItemIndex(projectRoot, config) : null
  const report = remoteReport(projectRoot, false, projectPushLimits(projectRoot, config, index))
  const { branch } = report
  return { ...report, protected: Boolean(branch && protectionOfBranch(projectRoot, config, branch, index)) }
}

// `atelier remote --json`: the project and, in companion mode, the companion.
export function commandRemote(rest) {
  if (!rest.includes('--json')) {
    console.error('Usage : atelier remote --json')
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const { roots, config } = resolveConfig(projectRoot)
  const companionRoot = roots.mode === 'companion' && !roots.problem ? roots.atelierRoot : null
  console.log(JSON.stringify({
    project: projectReport(projectRoot, config),
    companion: companionRoot ? remoteReport(companionRoot, true) : null,
  }, null, 2))
}
