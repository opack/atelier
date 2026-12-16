// Reads of git for the official branch of a work item (rule in ../pointer-official.mjs, ADR 0050).

import { gitOutput, isAncestor, isAncestorOfHead } from './common.mjs'
import { remoteOfBranchFunction, remotesOf } from './remote.mjs'
import { discardedRefs, groupVersions, needsCommit, officialBranch, splitRemoteRef } from '../pointer-official.mjs'
import { isClosed } from '../pointer.mjs'
import { companionOfficialBranch } from '../pointer-companion.mjs'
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
    return { kind: 'unfound', branch: null, ref: null, commit: null, candidates: [], data: null, holders: [], closedHolders: [], discarded: [], discardedTracks: [], headHasVersion: false, local: false, localBehind: false, remoteRef: null, header: null }
  }
  const folderOf = (directory) => `${config.workItemsDir.replaceAll('\\', '/').replace(/\/$/, '')}/${directory}`
  const versions = entry.branches.map((version) => ({ name: version.branch, local: version.local, declared: version.data?.branch ?? '', directory: version.directory, commit: null, current: false, data: version.data ?? null }))
  if (entry.here) {
    versions.push({ name: current, local: true, declared: entry.here.branch ?? '', directory: entry.directory, commit: null, current: true, data: entry.here })
  }
  const remoteOf = remoteOfBranchFunction(projectRoot)
  const groups = groupVersions(versions, remoteOf)
  for (const group of groups.filter(needsCommit)) {
    for (const version of [group.local, group.remote].filter(Boolean)) {
      const ref = version.current ? 'HEAD' : version.local ? `refs/heads/${version.name}` : `refs/remotes/${version.name}`
      version.commit = version.directory ? versionCommit(projectRoot, ref, folderOf(version.directory)) : null
    }
  }
  const result = officialBranch({
    groups,
    discarded: discardedRefs(versions, groups),
    isClosedVersion: (version) => isClosed({ data: version.data ?? {} }),
    contains: (a, b) => isAncestor(projectRoot, b, a),
    independent: (commits) => gitOutput(projectRoot, ['merge-base', '--independent', ...commits])?.split('\n').filter(Boolean) ?? commits,
  })
  // Only when the official branch is the current one with its version on the remote ref alone: whether HEAD
  // already holds that version (then nothing is missing from the tree but the folder on disk).
  const headHasVersion = result.kind === 'found' && result.branch === current && result.ref !== current && Boolean(result.commit) && isAncestorOfHead(projectRoot, result.commit)
  const remotes = remotesOf(projectRoot)
  return { ...result, ...branchFacts(projectRoot, result.branch, remoteOf), headHasVersion, discardedTracks: result.discarded.map((ref) => splitRemoteRef(ref, remotes)).map((track) => ({ ...track, local: tipOf(projectRoot, `refs/heads/${track.branch}`) !== null })), header: headerOf(entry) }
}

// Tip commit of a full ref, null when the ref does not exist.
export const tipOf = (projectRoot, ref) => gitOutput(projectRoot, ['rev-parse', '--verify', '-q', `${ref}^{commit}`])

// Facts of git about branch `branch` (null: none): `local` (the local branch exists, with or without the work
// item), `remoteRef` (its short remote ref `r/b`, `r` being the remote of the rule, null when absent) and
// `localBehind` (the tip of `b` is an ancestor of the tip of `r/b` and differs from it: a lag on the branches,
// not on the work item versions).
function branchFacts(projectRoot, branch, remoteOf) {
  const none = { local: false, localBehind: false, remoteRef: null }
  if (!branch) {
    return none
  }
  const localTip = tipOf(projectRoot, `refs/heads/${branch}`)
  const remote = remoteOf(branch)
  const remoteTip = remote ? tipOf(projectRoot, `refs/remotes/${remote}/${branch}`) : null
  return {
    local: localTip !== null,
    remoteRef: remoteTip ? `${remote}/${branch}` : null,
    localBehind: Boolean(localTip && remoteTip && localTip !== remoteTip && isAncestor(projectRoot, localTip, remoteTip)),
  }
}

// Ancestry facts shared by `use --here` and `move`: `holds` (the `holder` ref, 'HEAD' or a commit, contains the
// official version `commit`) and `behind` (the holder is an ancestor of `upstream`, null when there is none).
export function ancestryFacts(projectRoot, commit, holder, upstream) {
  const holds = Boolean(holder && commit) && (holder === 'HEAD' ? isAncestorOfHead(projectRoot, commit) : isAncestor(projectRoot, commit, holder))
  return { holds, behind: Boolean(holder && upstream) && isAncestor(projectRoot, holder, upstream) }
}

// The official branch of a work item in a companion: its `header` (header data) says `branch:`, the facts of git are
// those of the project's repository. With `checkDivergence`, `b` and `r/b` that contain neither the other are
// reported as diverged (`move` needs the tip of `b`); `use` only switches to `b`.
export function readCompanionOfficial(projectRoot, header, { checkDivergence = false } = {}) {
  const declared = typeof header?.branch === 'string' ? header.branch : ''
  const remote = declared ? remoteOfBranchFunction(projectRoot)(declared) : null
  const localTip = declared ? tipOf(projectRoot, `refs/heads/${declared}`) : null
  const remoteTip = remote ? tipOf(projectRoot, `refs/remotes/${remote}/${declared}`) : null
  const both = Boolean(localTip && remoteTip && localTip !== remoteTip)
  const localBehind = both && isAncestor(projectRoot, localTip, remoteTip)
  const found = Boolean(localTip || remoteTip)
  const discardedTracks = declared && !found
    ? remotesOf(projectRoot).filter((name) => name !== remote && tipOf(projectRoot, `refs/remotes/${name}/${declared}`)).map((name) => ({ ref: `${name}/${declared}`, branch: declared, local: false }))
    : []
  return companionOfficialBranch({
    declared,
    header: header ?? null,
    localTip,
    remoteTip,
    remoteRef: remoteTip ? `${remote}/${declared}` : null,
    localBehind,
    diverged: checkDivergence && both && !localBehind && !isAncestor(projectRoot, remoteTip, localTip),
    discardedTracks,
  })
}
