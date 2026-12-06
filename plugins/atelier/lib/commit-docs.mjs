// Commit of the documents of a work item (FEAT-52): which remote the companion pushes to.
// Pure functions: no access to the disk or git.

// Remote to push the current branch to: the one the branch tracks, else `origin`, else the only
// remote; null when there is none, or when several remain and nothing tells which one to take.
export function pushRemote({ tracked, remotes }) {
  if (tracked && remotes.includes(tracked)) return tracked
  if (remotes.includes('origin')) return 'origin'
  return remotes.length === 1 ? remotes[0] : null
}
