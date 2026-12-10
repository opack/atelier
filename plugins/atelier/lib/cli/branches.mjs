// branches command: the verdict on the local branches, in reading. Reads git (reference branch, work
// items of its tree, worktrees, containment, remote branches, merge commit and content); the rules are
// in ../branches.mjs.

import { atelierRootOf, shortRefName } from '../common.mjs'
import {
  UNAVAILABLE_TEXTS,
  branchEntries,
  branchInputs,
  branchesResult,
  formatBranches,
  needsDelivery,
  parseLocalBranches,
  parseWorktrees,
  referenceStatus,
  remoteOfReference,
} from '../branches.mjs'
import { projectIndex } from '../relations.mjs'
import { findProjectRoot, gitObjectExists, gitRaw, requireConfig } from './common.mjs'
import { defaultBranchOf } from './integration.mjs'
import { currentBranch, referenceBranchRef } from './identifiers.mjs'
import { contentDeliveries, mergeCommits } from './merge-commit.mjs'
import { readWorkItemIndex } from './relations.mjs'

const USAGE = 'Usage : atelier branches [--json] [--delete [<branche>…]]'

function parseArguments(argumentList) {
  const options = { json: false, delete: false, names: [] }
  for (const argument of argumentList) {
    if (argument === '--json') options.json = true
    else if (argument === '--delete') options.delete = true
    else if (!argument.startsWith('-') && options.delete) options.names.push(argument)
    else return { error: `Argument inconnu : ${argument}\n${USAGE}` }
  }
  return options
}

function unavailable(options, reason) {
  const text = UNAVAILABLE_TEXTS[reason]
  if (options.json) {
    console.log(JSON.stringify(branchesResult({ unavailable: { reason, text } }), null, 2))
  } else {
    console.error(text)
  }
  process.exit(1)
}

// Facts of the local branches, judged: the result of the command. Git calls, independent of the number
// of branches: the work item index (constant), the local branches, the worktrees, the branches contained
// in the reference, the remotes and the existence of the reference as a remote ref, then the merge
// commits and the content comparisons (see merge-commit.mjs), only for the branches that need them.
function readResult(projectRoot, config, reference, current) {
  const { index } = readWorkItemIndex(projectRoot, config, current)
  const referenceItems = [...projectIndex(index, { ref: reference, currentBranch: current }).values()]
    .filter((entry) => entry.here)
    .map((entry) => ({ id: entry.id, branch: entry.here.branch, status: referenceStatus(entry.here) }))
  const locals = parseLocalBranches(gitRaw(projectRoot, ['for-each-ref', '--format=%(refname)%00%(upstream:short)%00%(upstream:track)', 'refs/heads']))
  const worktrees = parseWorktrees(gitRaw(projectRoot, ['worktree', 'list', '--porcelain']))
  const contained = gitRaw(projectRoot, ['for-each-ref', `--merged=${reference}`, '--format=%(refname)', 'refs/heads']).split('\n').filter(Boolean).map(shortRefName)
  const remotes = gitRaw(projectRoot, ['remote']).split('\n').filter(Boolean)
  const remote = remoteOfReference(reference, remotes, gitObjectExists(projectRoot, `refs/remotes/${reference}^{commit}`))
  const context = { reference, defaultBranch: defaultBranchOf(projectRoot), currentBranch: current }
  const inputs = branchInputs({ locals, worktrees, referenceItems, contained })
  const judged = inputs.filter((input) => needsDelivery(input, context))
  const commits = mergeCommits(projectRoot, config, reference, [...new Set(judged.map(({ candidates }) => candidates[0]))])
  const deliveries = contentDeliveries(projectRoot, reference, judged.map(({ name, candidates }) => ({ name, commit: commits.get(candidates[0]) ?? null })))
  return branchesResult({
    referenceBranch: reference,
    remote,
    prunableWorktrees: worktrees.filter(({ prunable }) => prunable).map(({ path }) => path),
    branches: branchEntries(inputs, deliveries, context),
  })
}

export function commandBranches(argumentList) {
  const options = parseArguments(argumentList)
  if (options.error) {
    console.error(options.error)
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  if (config.mode === 'companion') {
    unavailable(options, 'companion')
  }
  const reference = referenceBranchRef(projectRoot)
  if (!reference) {
    unavailable(options, 'no-reference')
  }
  const current = currentBranch(atelierRootOf(projectRoot, config))
  if (!current) {
    console.error('Branche courante sans commit : fais un premier commit avant de lancer cette commande.')
    process.exit(1)
  }
  if (options.delete) {
    console.error('--delete n’est pas encore disponible.')
    process.exit(1)
  }
  const result = readResult(projectRoot, config, reference, current)
  console.log(options.json ? JSON.stringify(result, null, 2) : formatBranches(result))
}
