// branches command: the verdict on the local branches, in reading. Reads git (reference branch, which is the
// base of the project, work items in the branch where each one is delivered, worktrees, containment, remote
// branches, merge commit and content); the rules are in ../branches.mjs.

import { spawnSync } from 'node:child_process'
import { atelierRootOf, parseWorktrees, shortRefName } from '../common.mjs'
import {
  branchEntries,
  branchInputs,
  branchesResult,
  deletionFlag,
  deletionResult,
  deletionTargets,
  formatBranches,
  formatDeletion,
  gitErrorLine,
  needsDelivery,
  needsUpstreamDelivery,
  parseLocalBranches,
  unavailableText,
  unusableBaseText,
  workItemsWhereDelivered,
} from '../branches.mjs'
import { shownVersions } from '../list-versions.mjs'
import { findProjectRoot, gitObjectExists, gitRaw, requireConfig } from './common.mjs'
import { currentBranch, referenceBranchRef } from './identifiers.mjs'
import { baseRefChoiceOf, defaultBranchOf, namedBaseFrom, projectDeclaredBase } from './integration.mjs'
import { contentDeliveries, mergeCommits } from './merge-commit.mjs'
import { protectedBranchesOf } from './protected-branches.mjs'
import { declaredResolver, deliveryRefs } from './ready.mjs'
import { readWorkItemIndex } from './relations.mjs'
import { defaultBranchRemote, defaultBranchUnknownDetail } from './remote.mjs'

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

function unavailable(options, reason, text) {
  if (options.json) {
    console.log(JSON.stringify(branchesResult({ unavailable: { reason, text } }), null, 2))
  } else {
    console.error(text)
  }
  process.exit(1)
}

// The reference branch, that of the base of the project: { reference }, or { problem } (the explanation) when it
// cannot be used.
function referenceOfProject(projectRoot, config) {
  const declared = projectDeclaredBase(config)
  if (declared) {
    const { ref, error } = baseRefChoiceOf(projectRoot, namedBaseFrom(projectRoot, config, { declared }))
    return error ? { problem: unusableBaseText(error) } : { reference: shortRefName(ref) }
  }
  const reference = referenceBranchRef(projectRoot)
  return reference ? { reference } : { problem: unavailableText('no-reference', defaultBranchUnknownDetail(projectRoot)) }
}

// The work items of the index, each read in the branch where it is delivered (see workItemsWhereDelivered).
function readWorkItems(projectRoot, config, { index, refs }, reference, current) {
  const deliveryRefOf = deliveryRefs(index, {
    projectDeclared: projectDeclaredBase(config),
    defaultRef: reference,
    declaredRefOf: declaredResolver(projectRoot, new Set(refs), current),
  })
  return workItemsWhereDelivered(index, shownVersions(index, current), { currentBranch: current, reference, deliveryRefOf })
}

// Proofs of the branches `judged`, all delivered in `deliveryBranch`: { deliveries, upstreamDeliveries }, Maps
// name → delivery of the branch, and of its remote branch when it may prove it (ADR 0029).
function proofsIn(projectRoot, config, deliveryBranch, judged) {
  const commits = mergeCommits(projectRoot, config, deliveryBranch, [...new Set(judged.map(({ candidates }) => candidates[0]))])
  const mergeCommitOf = ({ candidates }) => commits.get(candidates[0]) ?? null
  const historyCache = new Map()
  const deliveries = contentDeliveries(projectRoot, deliveryBranch, judged.map((input) => ({ name: input.name, commit: mergeCommitOf(input) })), historyCache)
  // Second grouped pass: the same comparison applied to the remote branches.
  const behind = judged.filter((input) => needsUpstreamDelivery(input, deliveries))
  const upstreamDeliveries = contentDeliveries(projectRoot, deliveryBranch, behind.map((input) => ({ name: input.name, commit: mergeCommitOf(input), ref: input.upstreamRef })), historyCache)
  return { deliveries, upstreamDeliveries }
}

// Proofs of the branches `judged`, each searched in the branch where its work item is delivered (ADR 0082), in the
// shape of proofsIn.
function proofsByDeliveryBranch(projectRoot, config, judged) {
  const proofs = [...Map.groupBy(judged, ({ deliveryBranch }) => deliveryBranch)]
    .map(([deliveryBranch, group]) => proofsIn(projectRoot, config, deliveryBranch, group))
  return {
    deliveries: new Map(proofs.flatMap((proof) => [...proof.deliveries])),
    upstreamDeliveries: new Map(proofs.flatMap((proof) => [...proof.upstreamDeliveries])),
  }
}

// Facts of the local branches, judged: the result of the command. Git calls, independent of the number
// of branches: the work item index (constant), the local branches, the worktrees, the branches contained
// in the reference, the remotes, the existence of the reference as a remote ref and the default branch, then, for
// each branch where work items are delivered, the merge commits and the content comparisons (see
// merge-commit.mjs), only for the branches that need them.
function readResult(projectRoot, config, reference, current) {
  const workItems = readWorkItemIndex(projectRoot, config, current)
  const referenceItems = readWorkItems(projectRoot, config, workItems, reference, current)
  const locals = parseLocalBranches(gitRaw(projectRoot, ['for-each-ref', '--format=%(refname)%00%(upstream:short)%00%(upstream:track)%00%(upstream)', 'refs/heads']))
  const worktrees = parseWorktrees(gitRaw(projectRoot, ['worktree', 'list', '--porcelain', '-z']))
  const contained = gitRaw(projectRoot, ['for-each-ref', `--merged=${reference}`, '--format=%(refname)', 'refs/heads']).split('\n').filter(Boolean).map(shortRefName)
  // The remote of the reference branch is that of the rule (ADR 0028), when the reference is a remote ref.
  const remote = gitObjectExists(projectRoot, `refs/remotes/${reference}^{commit}`) ? defaultBranchRemote(projectRoot).remote : null
  const context = {
    reference,
    defaultBranch: defaultBranchOf(projectRoot),
    currentBranch: current,
    protectedBranches: protectedBranchesOf(projectRoot, config, workItems.index),
  }
  const inputs = branchInputs({ locals, worktrees, referenceItems, contained })
  const judged = inputs.filter((input) => needsDelivery(input, context))
  const { deliveries, upstreamDeliveries } = proofsByDeliveryBranch(projectRoot, config, judged)
  return branchesResult({
    referenceBranch: reference,
    remote,
    prunableWorktrees: worktrees.filter(({ prunable }) => prunable).map(({ path }) => path),
    branches: branchEntries(inputs, deliveries, context, upstreamDeliveries),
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
    unavailable(options, 'companion', unavailableText('companion'))
  }
  const { reference, problem } = referenceOfProject(projectRoot, config)
  if (problem) {
    unavailable(options, 'no-reference', problem)
  }
  const current = currentBranch(atelierRootOf(projectRoot, config))
  if (!current) {
    console.error('Branche courante sans commit : fais un premier commit avant de lancer cette commande.')
    process.exit(1)
  }
  const result = readResult(projectRoot, config, reference, current)
  if (options.delete) {
    deleteBranches(projectRoot, result, options)
    return
  }
  console.log(options.json ? JSON.stringify(result, null, 2) : formatBranches(result))
}

// Deletes the branches judged deletable (or the named ones: deletable, or deletable by hand), judged
// just now. A refused name stops everything (exit 1); a deletion that git refuses is reported for
// its branch and does not stop the others (exit 1 at the end).
function deleteBranches(projectRoot, result, options) {
  const { targets, refused } = deletionTargets(result.branches, options.names)
  const outcomes = new Map()
  if (refused.length === 0) {
    // Every flag is computed before the first deletion: an unknown reason throws with nothing deleted.
    const flags = new Map(targets.map((judgment) => [judgment.name, deletionFlag(judgment)]))
    for (const judgment of targets) {
      const commit = spawnSync('git', ['rev-parse', '--verify', '--quiet', '--short', `refs/heads/${judgment.name}`], { cwd: projectRoot, encoding: 'utf8' }).stdout?.trim()
      const run = spawnSync('git', ['branch', flags.get(judgment.name), '--', judgment.name], { cwd: projectRoot, encoding: 'utf8' })
      outcomes.set(judgment.name, run.status === 0
        ? { deleted: true, error: null, commit: commit || null }
        : { deleted: false, error: gitErrorLine(run.stderr) || `git a échoué (code ${run.status})`, commit: null })
    }
  }
  const final = deletionResult(result, outcomes, refused)
  console.log(options.json ? JSON.stringify(final, null, 2) : formatDeletion(final))
  if (refused.length > 0 || [...outcomes.values()].some(({ deleted }) => !deleted)) process.exitCode = 1
}
