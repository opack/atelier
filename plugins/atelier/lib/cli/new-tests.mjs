// new-tests command: the starting point of the new tests of the active work item, as JSON.

import { testsStartOf } from '../new-tests.mjs'
import { parseAmendments } from '../spec.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import { findProjectRoot, git, gitObjectExists, isAncestor, requireConfig } from './common.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'
import { baseRefChoiceOf, integrationBranchOf } from './integration.mjs'

class StartError extends Error {
  constructor(reason, message) {
    super(message)
    this.reason = reason
  }
}

const START_LABELS = {
  reopening: `le commit « ${VOCABULARY.amendmentEntries.leftFreeze} » de la réouverture`,
  slice_base: 'le début de la tranche (slice_base)',
  'merge-base': 'le merge-base avec la base de revue',
}

// Full hash of the commit `name`, or a start-missing error.
function resolveCommit(projectRoot, name, what) {
  if (!gitObjectExists(projectRoot, `${name}^{commit}`)) {
    throw new StartError('start-missing', `${what} (${name}) est introuvable dans le dépôt.`)
  }
  return git(projectRoot, ['rev-parse', `${name}^{commit}`])
}

// { commit, origin } of the new tests of `workItem`, or throws a StartError.
function testsStartOfWorkItem(projectRoot, config, workItem) {
  const choice = baseRefChoiceOf(projectRoot, integrationBranchOf(projectRoot, config, workItem))
  if (choice.error) {
    throw new StartError(choice.reason === 'diverged' ? 'integration-diverged' : 'integration-missing', choice.error)
  }
  if (!choice.ref) {
    throw new StartError('default-branch-unknown', 'branche par défaut introuvable (ni origin/HEAD, ni origin/main, ni origin/master, ni main, ni master).')
  }
  const mergeBase = git(projectRoot, ['merge-base', choice.ref, 'HEAD'])
  const start = testsStartOf({
    amendments: parseAmendments(workItem.spec.body ?? '').entries,
    sliceBase: workItem.spec.data.slice_base || null,
    mergeBase,
  })
  if (!start.commit) {
    throw new StartError('start-missing', `la réouverture en cours n’indique pas de hash « ${VOCABULARY.amendmentEntries.leftFreeze} » lisible.`)
  }
  const commit = resolveCommit(projectRoot, start.commit, START_LABELS[start.origin])
  if (start.origin !== 'merge-base' && !isAncestor(projectRoot, commit, 'HEAD')) {
    throw new StartError('start-not-ancestor', `le point de départ ${commit} n’est plus un ancêtre de HEAD (rebase, historique réécrit).`)
  }
  return { commit, origin: start.origin }
}

export function commandNewTests() {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  try {
    console.log(JSON.stringify({ testsStart: testsStartOfWorkItem(projectRoot, config, workItem), tests: [], wholeFiles: [] }))
  } catch (error) {
    console.log(JSON.stringify({ error: { reason: error.reason ?? 'git', message: error.message.trim().split('\n')[0] } }))
    process.exitCode = 2
  }
}
