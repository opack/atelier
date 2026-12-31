// The official branch of a work item (ADR 0050): the branch of its unique self-declared version, or of
// the one that contains the others. Pure functions: the facts of git come in as data and as the two
// questions `contains` and `independent`, answered by lib/cli/pointer-official.mjs.

// A ref version is { name (short ref: `b` or `r/b`), local (a local branch, or HEAD for the current
// one), declared (its `branch:`), commit (its version commit, null when none), current, data (its header) }.

// Groups the ref versions by branch: a local ref `b` and the ref `<r>/b` form one branch when `r` is the
// remote of `b` (`remoteOf(b)`, by the rule of the remote, ADR 0028: the one `b` tracks, else origin, else the
// only remote; it never depends on which refs exist). A remote ref `r/b` whose `r` is not the remote of `b`
// belongs to no group. For a branch with no local ref, `remoteOf` gives the remote of the default branch.
// → [{ branch, local: version | null, remote: version | null }], in order of first appearance.
export function groupVersions(versions, remoteOf) {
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
      continue
    }
    // The remote name may itself hold a `/`: every split of the name is tried.
    for (let at = version.name.indexOf('/'); at > 0; at = version.name.indexOf('/', at + 1)) {
      const branch = version.name.slice(at + 1)
      if (branch && remoteOf(branch) === version.name.slice(0, at)) {
        group(branch).remote = version
        break
      }
    }
  }
  return [...groups.values()]
}

// The remote refs that carry a version but belong to no group (their remote is not the one of the rule of the
// remote): → [name], in order of appearance.
export function discardedRefs(versions, groups) {
  const kept = new Set(groups.map((group) => group.remote?.name).filter(Boolean))
  return versions.filter((version) => !version.local && !kept.has(version.name)).map((version) => version.name)
}

// Splits a short remote ref `r/b` into { ref, branch }: `r` is the longest known remote that prefixes it
// (a remote name may hold a `/`), else the first segment.
export function splitRemoteRef(ref, remotes = []) {
  const remote = remotes.filter((name) => ref.startsWith(`${name}/`)).sort((a, b) => b.length - a.length)[0] ?? ref.split('/')[0]
  return { ref, branch: ref.slice(remote.length + 1) }
}

// Whether the commit of the versions of the group is needed: only a group that has a self-declared version
// counts in the rule, so only those cost a `git log`.
export function needsCommit(group) {
  return [group.local, group.remote].some((version) => version?.declared === group.branch)
}

// The version of a group, whichever of its two refs contains the other (the local one when they are equal):
// → { version } or { diverged: true }. A version without commit contains nothing.
function groupVersion(group, contains) {
  const { local, remote } = group
  if (!local || !remote) {
    return { version: local ?? remote }
  }
  if (local.commit && local.commit === remote.commit) {
    return { version: local }
  }
  if (local.commit && remote.commit && contains(local.commit, remote.commit)) {
    return { version: local }
  }
  if (local.commit && remote.commit && contains(remote.commit, local.commit)) {
    return { version: remote }
  }
  // Without commit on one side (the current version, not committed yet): the local one decides.
  return local.commit && remote.commit ? { diverged: true } : { version: local }
}

// The official branch from the `groups` (see groupVersions), the commit of the versions that need it set.
// `contains(a, b)`: whether commit `a` has commit `b` as an ancestor. `independent(commits)`: those of the
// commits that no other one contains (`git merge-base --independent`), called only when several distinct
// commits compete. → { kind, branch, ref, commit, candidates, data, holders }:
// - found: `branch` is the official branch, `ref` the ref (`b` or `r/b`) that holds its version, `commit` its
//   version commit (null when not committed), `data` its header;
// - ambiguous: `candidates` are the branches of the versions that no other contains;
// - diverged: `branch` is the branch whose `b` and `r/b` versions do not contain each other;
// - unfound: no version declares its own branch;
// `holders` are the branches that carry a version of the work item, whatever the kind; `discarded` are the remote
// refs that carry one too but belong to no group (see discardedRefs). Whether the branch
// exists locally and is behind its remote one is a fact of git: the caller adds it.
// `closedHolders` are those of the holders where any kept ref (local or remote) carries a closed version
// (`isClosedVersion(version)`, given by the caller), once per branch, not only the resolved version.
export function officialBranch({ groups, contains, independent, discarded = [], isClosedVersion = () => false }) {
  const resolved = groups.map((group) => ({ group, ...(needsCommit(group) ? groupVersion(group, contains) : { version: group.local ?? group.remote }) }))
  const closedHolders = groups.filter((group) => [group.local, group.remote].some((version) => version && isClosedVersion(version))).map((group) => group.branch)
  const none = { branch: null, ref: null, commit: null, candidates: [], data: null, holders: groups.map((group) => group.branch), closedHolders, discarded }
  const diverged = resolved.find((entry) => entry.diverged)
  if (diverged) {
    return { ...none, kind: 'diverged', branch: diverged.group.branch }
  }
  const own = resolved.filter((entry) => entry.version.declared === entry.group.branch)
  if (own.length === 0) {
    return { ...none, kind: 'unfound' }
  }
  const found = (entry) => ({ ...none, kind: 'found', branch: entry.group.branch, ref: entry.version.name, commit: entry.version.commit, data: entry.version.data ?? null })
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

// The sentence that names the discarded remote refs (`discardedTracks`: [{ ref, branch, local }]) and the git command
// that makes a branch follow each of them; '' when there is none. Shared by `use` and `move`.
export function discardedCause(discarded) {
  if (!discarded.length) {
    return ''
  }
  return ` Refs écartées : ${discarded.map((track) => track.ref).join(', ')} (leur remote n’est pas celui que retient la règle du remote). Pour faire suivre la branche à la ref voulue, puis relancer la commande : ${discarded.map((track) => (track.local ? `git branch --set-upstream-to=${track.ref} ${track.branch}` : `git branch --track ${track.branch} ${track.ref}`)).join(' ou ')}.`
}

// The refusal of an id that only exists on discarded remote refs; `cause` comes from `discardedCause`.
export function discardedOnlyRefusal(id, cause) {
  return `${id} n’existe que sur des refs distantes écartées.${cause}`
}
