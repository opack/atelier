// Reads of git for the rule of the remote (ADR 0028, rule in ../remote.mjs): the remotes, the remote
// a branch tracks, the refs that may designate the default branch.

import { defaultBranchCandidates, fetchFailure, fetchPlan, remoteChoice, remoteRefusalMessage } from '../remote.mjs'
import { shortRefName } from '../common.mjs'
import { gitOutput, remoteEnv, runGit } from './common.mjs'

// The remotes are read once per repository root and per call of `main` (ADR 0033: emptied by clearRemoteCache
// at the start of each call): no command of the CLI changes them.
const remotesByRoot = new Map()

export function clearRemoteCache() {
  remotesByRoot.clear()
}

// Names of the remotes of the repository.
export function remotesOf(projectRoot) {
  if (!remotesByRoot.has(projectRoot)) remotesByRoot.set(projectRoot, (gitOutput(projectRoot, ['remote']) ?? '').split('\n').filter(Boolean))
  return remotesByRoot.get(projectRoot)
}

// Remote chosen for `branch` (see remoteChoice): the one it tracks in local config. `remotes` reuses a list already read.
export function remoteOfBranch(projectRoot, branch, remotes = remotesOf(projectRoot)) {
  const tracked = branch ? gitOutput(projectRoot, ['config', '--get', `branch.${branch}.remote`]) : null
  return remoteChoice({ tracked, remotes })
}

// Remote chosen for any branch, from the tracking of every local branch read in one call of git:
// → (branch) => remote name or null (see remoteChoice). A branch without tracking gets the remote of the default branch.
export function remoteOfBranchFunction(projectRoot) {
  const remotes = remotesOf(projectRoot)
  const tracking = new Map()
  for (const line of (gitOutput(projectRoot, ['config', '--get-regexp', '^branch\\..*\\.remote$']) ?? '').split('\n').filter(Boolean)) {
    const match = line.match(/^branch\.(.*)\.remote (.*)$/)
    if (match) tracking.set(match[1], match[2])
  }
  return (branch) => remoteChoice({ tracked: tracking.get(branch) ?? null, remotes }).remote
}

// Remote chosen for the default branch: tracking plays no part (see remoteChoice).
export function defaultBranchRemote(projectRoot) {
  return remoteChoice({ tracked: null, remotes: remotesOf(projectRoot) })
}

// Full refs that may designate the default branch, in order (see defaultBranchCandidates), and the
// remotes they were chosen among.
export function defaultBranchCandidatesOf(projectRoot) {
  const choice = defaultBranchRemote(projectRoot)
  return { candidates: defaultBranchCandidates(choice), remotes: choice.remotes }
}

// The candidates as shown to the user (`upstream/HEAD`, `upstream/main`…), or the refusal when several
// remotes remain without a choice: the end of a message "default branch unknown".
export function defaultBranchUnknownDetail(projectRoot) {
  const { candidates, remotes } = defaultBranchCandidatesOf(projectRoot)
  return candidates.length === 0 && remotes.length > 0
    ? remoteRefusalMessage(remotes, 'default')
    : `ni ${candidates.map(shortRefName).join(', ni ')}`
}

// Fetches the remote of the rule once, without prompt and within the limit of time: the remote of `branch`, or of the
// default branch when `branch` is null (see fetchPlan). → { outcome, message }: outcome is done, failed, timeout,
// no-remote or remote-unchosen; `message` the cause to cite (null when there is none).
export function fetchRemote(projectRoot, branch) {
  const remotes = remotesOf(projectRoot)
  const { remote } = branch ? remoteOfBranch(projectRoot, branch, remotes) : defaultBranchRemote(projectRoot)
  const plan = fetchPlan({ remote, remotes, branch })
  if (!plan.args) return { outcome: plan.reason, message: plan.message }
  const result = runGit(projectRoot, plan.args, { env: remoteEnv(projectRoot), timeout: plan.timeout })
  return result.status === 0 && !result.error ? { outcome: 'done', message: null } : fetchFailure(remote, result)
}
