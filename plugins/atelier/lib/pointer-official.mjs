// The official branch of a work item (ADR 0048): the branch of its unique self-declared version, or of
// the one that contains the others. Pure functions: the facts of git come in as data and as the two
// questions `contains` and `independent`, answered by lib/cli/pointer-official.mjs.

// A ref version is { name (short ref: `b` or `r/b`), local (a local branch, or HEAD for the current
// one), declared (its `branch:`), commit (its version commit, null when none), current }.

// Groups the ref versions by branch: a local ref `b` and the ref `<remote>/b` of the remote chosen by the
// rule of the remote (ADR 0028) form one branch. A remote ref of another remote, or any remote ref when
// no remote is chosen, belongs to no group.
// → [{ branch, local: version | null, remote: version | null }], in order of first appearance.
export function groupVersions(versions, remote) {
  const groups = new Map()
  const group = (branch) => {
    if (!groups.has(branch)) {
      groups.set(branch, { branch, local: null, remote: null })
    }
    return groups.get(branch)
  }
  for (const version of versions) {
    if (version.local) {
      group(version.name).local = version
    } else if (remote && version.name.startsWith(`${remote}/`)) {
      group(version.name.slice(remote.length + 1)).remote = version
    }
  }
  return [...groups.values()]
}

// Whether the commit of the versions of the group is needed: only a group that has a self-declared version
// counts in the rule, so only those cost a `git log`.
export function needsCommit(group) {
  return [group.local, group.remote].some((version) => version?.declared === group.branch)
}

// The version of a group, whichever of its two refs contains the other (the local one when they are equal):
// → { version, localBehind } or { diverged: true }. A version without commit contains nothing.
function groupVersion(group, contains) {
  const { local, remote } = group
  if (!local || !remote) {
    return { version: local ?? remote, localBehind: false }
  }
  if (local.commit && local.commit === remote.commit) {
    return { version: local, localBehind: false }
  }
  if (local.commit && remote.commit && contains(local.commit, remote.commit)) {
    return { version: local, localBehind: false }
  }
  if (local.commit && remote.commit && contains(remote.commit, local.commit)) {
    return { version: remote, localBehind: true }
  }
  // Without commit on one side (the current version, not committed yet): the local one decides.
  return local.commit && remote.commit ? { diverged: true } : { version: local, localBehind: false }
}

// The official branch from the `groups` (see groupVersions), the commit of the versions that need it set.
// `contains(a, b)`: whether commit `a` has commit `b` as an ancestor. `independent(commits)`: those of the
// commits that no other one contains (`git merge-base --independent`), called only when several distinct
// commits compete. → { kind, branch, ref, commit, candidates, localBehind, local }:
// - found: `branch` is the official branch, `ref` the ref (`b` or `r/b`) that holds its version, `commit` its
//   version commit (null when not committed), `localBehind` when `r/b` holds a version newer than `b`,
//   `local` whether the branch exists locally;
// - ambiguous: `candidates` are the branches of the versions that no other contains;
// - diverged: `branch` is the branch whose `b` and `r/b` versions do not contain each other;
// - unfound: no version declares its own branch.
export function officialBranch({ groups, contains, independent }) {
  const none = { branch: null, ref: null, commit: null, candidates: [], localBehind: false, local: false }
  const resolved = groups.map((group) => ({ group, ...(needsCommit(group) ? groupVersion(group, contains) : { version: group.local ?? group.remote, localBehind: false }) }))
  const diverged = resolved.find((entry) => entry.diverged)
  if (diverged) {
    return { ...none, kind: 'diverged', branch: diverged.group.branch }
  }
  const own = resolved.filter((entry) => entry.version.declared === entry.group.branch)
  if (own.length === 0) {
    return { ...none, kind: 'unfound' }
  }
  const found = (entry) => ({ ...none, kind: 'found', branch: entry.group.branch, ref: entry.version.name, commit: entry.version.commit, localBehind: entry.localBehind, local: Boolean(entry.group.local) })
  if (own.length === 1) {
    return found(own[0])
  }
  // A version without commit contains no other version and is contained by none.
  const committed = own.filter((entry) => entry.version.commit)
  if (committed.length < own.length) {
    return { ...none, kind: 'ambiguous', candidates: own.map((entry) => entry.group.branch) }
  }
  const tips = independent([...new Set(committed.map((entry) => entry.version.commit))])
  if (tips.length !== 1) {
    return { ...none, kind: 'ambiguous', candidates: committed.filter((entry) => tips.includes(entry.version.commit)).map((entry) => entry.group.branch) }
  }
  // Equal versions: the one of the current branch wins (a `move` not committed yet).
  const winners = committed.filter((entry) => entry.version.commit === tips[0])
  return found(winners.find((entry) => entry.version.current) ?? winners[0])
}
