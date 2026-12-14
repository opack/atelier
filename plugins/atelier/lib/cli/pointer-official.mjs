// Reads of git for the official branch of a work item (rule in ../pointer-official.mjs, ADR 0048).

import { gitOutput, isAncestor } from './common.mjs'
import { defaultBranchRemote } from './remote.mjs'
import { groupVersions, needsCommit, officialBranch } from '../pointer-official.mjs'
import { headerOf } from '../relations.mjs'
import { readWorkItemIndex } from './relations.mjs'

// Last commit of `ref` that touches the work item folder, null when none. The pathspec is written with `/`.
function versionCommit(projectRoot, ref, folder) {
  return gitOutput(projectRoot, ['log', '-1', '--format=%H', ref, '--', folder]) || null
}

// The official branch of work item `id` seen from the current branch `current`: the result of officialBranch
// plus `header`, the header of the work item as seen on a branch (null when `id` exists nowhere).
// Versions of other branches come from the index (one pass over every branch), the version of the current
// branch from the disk (its `branch:`) and from the last commit of HEAD that touches its folder.
export function readOfficialBranch(projectRoot, config, id, current) {
  const { index } = readWorkItemIndex(projectRoot, config, current)
  const entry = index.get(id)
  if (!entry) {
    return { kind: 'unfound', branch: null, ref: null, commit: null, candidates: [], localBehind: false, local: false, header: null }
  }
  const folderOf = (directory) => `${config.workItemsDir.replaceAll('\\', '/').replace(/\/$/, '')}/${directory}`
  const versions = entry.branches.map((version) => ({ name: version.branch, local: version.local, declared: version.data?.branch ?? '', directory: version.directory, commit: null, current: false }))
  if (entry.here) {
    versions.push({ name: current, local: true, declared: entry.here.branch ?? '', directory: entry.directory, commit: null, current: true })
  }
  const remote = defaultBranchRemote(projectRoot).remote
  const groups = groupVersions(versions, remote)
  for (const group of groups.filter(needsCommit)) {
    for (const version of [group.local, group.remote].filter(Boolean)) {
      const ref = version.current ? 'HEAD' : version.local ? `refs/heads/${version.name}` : `refs/remotes/${version.name}`
      version.commit = version.directory ? versionCommit(projectRoot, ref, folderOf(version.directory)) : null
    }
  }
  const result = officialBranch({
    groups,
    contains: (a, b) => isAncestor(projectRoot, b, a),
    independent: (commits) => gitOutput(projectRoot, ['merge-base', '--independent', ...commits])?.split('\n').filter(Boolean) ?? commits,
  })
  return { ...result, header: headerOf(entry) }
}
