// `atelier remote --json` (ADR 0028, 0026): what the skills read instead of asking git themselves.

import { pushPlan } from '../remote.mjs'
import { repositoryKeys } from './companion-roots.mjs'
import { findProjectRoot, gitOutput, resolveConfig } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { defaultBranchOf } from './integration.mjs'
import { defaultBranchRemote, defaultBranchUnknownDetail, remoteOfBranch, remotesOf } from './remote.mjs'

// What the skills read about a repository (`atelier remote --json`): its remotes, the remote of the rule
// for its current branch, whether a remote can register a companion, the branch and the push to run.
function remoteReport(root, companion) {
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
  })
  return { remotes, remote, usable: repositoryKeys(root).length > 0, branch, push }
}

// `atelier remote --json`: the project and, in companion mode, the companion.
export function commandRemote(rest) {
  if (!rest.includes('--json')) {
    console.error('Usage : atelier remote --json')
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const { roots } = resolveConfig(projectRoot)
  const companionRoot = roots.mode === 'companion' && !roots.problem ? roots.atelierRoot : null
  console.log(JSON.stringify({
    project: remoteReport(projectRoot, false),
    companion: companionRoot ? remoteReport(companionRoot, true) : null,
  }, null, 2))
}
