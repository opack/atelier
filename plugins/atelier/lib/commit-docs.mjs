// Commit of the documents of a work item (FEAT-52): which remote the companion pushes to.
// Pure functions: no access to the disk or git.

import { remoteChoice } from './remote.mjs'

// Remote to push the current branch to (rule of the remote, ADR 0028); null when there is none, or when
// several remain and nothing tells which one to take.
export function pushRemote(choice) {
  return remoteChoice(choice).remote
}
