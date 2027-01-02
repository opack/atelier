// The fetch of the remote on the path where `use` or `move` does not find a work item or its official branch (ADR 0052):
// decide, fetch once, read the facts of git again, decide again.

import { clearBaseRefCache } from './identifiers.mjs'
import { gitOutput } from './common.mjs'
import { fetchRemote } from './remote.mjs'

// `decide(fetched)` reads the facts of git and rules (see decideUse); it is called with `null` first. When the decision
// asks for the fetch ({ fetch: { branch } }), the remote of the rule is fetched once (never the companion, whose CLI
// only reads the working tree: ADR 0018), the cache of the base ref is emptied, and `decide` is called again with the
// outcome, which never asks again. → the final decision.
export function decideWithFetch(projectRoot, decide) {
  const first = decide(null)
  if (!first.fetch) {
    return first
  }
  const fetched = fetchRemote(projectRoot, first.fetch.branch)
  clearBaseRefCache()
  return decide(fetched)
}

// Whether the repository is a shallow clone, whose history may be cut (see shallowAdvice).
export function isShallow(projectRoot) {
  return gitOutput(projectRoot, ['rev-parse', '--is-shallow-repository']) === 'true'
}
