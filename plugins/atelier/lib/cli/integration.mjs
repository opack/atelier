// Base of a work item read from the project (`atelier base --json`, base shown by status), its net diff (`netDiffOf`),
// and the filter dropping files of a SPIKE reverted to the base after its review (`withoutSpikeRevertedFiles`).

import { isSpikeWorkItemReviewed, withoutRevertedToBase } from '../close.mjs'
import { workItemBase, integrationRefChoice, mergeBaseMissingMessage, openIntegrationEpics } from '../integration.mjs'
import { parseRelations } from '../relations.mjs'
import { findProjectRoot, git, gitObjectExists, gitOutput, gitPaths, isAncestor, requireConfig } from './common.mjs'
import { activeWorkItem, currentBranch, defaultBaseRef, defaultBranchName, referenceBranchRef } from './identifiers.mjs'
import { defaultBranchRemote, defaultBranchUnknownDetail, remoteOfBranch } from './remote.mjs'
import { remoteRefusalMessage } from '../remote.mjs'
import { shortRefName } from '../common.mjs'
import { workItemIndex } from './relations.mjs'

// ---------- Base of a work item ----------

// { mergeBase } of `ref` and HEAD, or { error: { reason: 'merge-base-missing', message } } when they have no common
// ancestor (git merge-base exits 1 without a message). Any other failure of git is thrown.
export function mergeBaseOf(projectRoot, ref) {
  try {
    return { mergeBase: git(projectRoot, ['merge-base', ref, 'HEAD']) }
  } catch (error) {
    if (error.status === 1 && !error.stderr?.toString().trim()) {
      const shallow = gitOutput(projectRoot, ['rev-parse', '--is-shallow-repository']) === 'true'
      return { error: { reason: 'merge-base-missing', message: mergeBaseMissingMessage(shortRefName(ref), shallow) } }
    }
    throw error
  }
}

// Short name of the default branch, or null when unknown.
export function defaultBranchOf(projectRoot) {
  const base = defaultBaseRef(projectRoot)
  return base ? defaultBranchName(projectRoot, base) : null
}

// Base of a work item whose parent is `parentId` (see workItemBase). The index of work items is only
// built for a work item with a parent; `index` reuses one already built.
export function baseOfParent(projectRoot, config, parentId, index = null) {
  const defaultBranch = defaultBranchOf(projectRoot)
  if (!parentId) {
    return { branch: defaultBranch, epic: null, warning: null }
  }
  return workItemBase(index ?? workItemIndex(projectRoot, config), parentId, defaultBranch)
}

// Base of the active work item, from the parent declared in its spec.
export function workItemBaseOf(projectRoot, config, workItem, index = null) {
  return baseOfParent(projectRoot, config, parseRelations(workItem?.spec?.data).parent[0] ?? null, index)
}

// Existing refs of the integration branch `branch`: { local, remote, remoteName }, each ref full or
// null. It is read on its own remote (the one it tracks, see remoteOfBranch), whatever the current branch.
function integrationRefs(projectRoot, branch) {
  const existing = (ref) => (gitObjectExists(projectRoot, `${ref}^{commit}`) ? ref : null)
  const { remote: remoteName, remotes } = remoteOfBranch(projectRoot, branch)
  // Several remotes without a choice: the branch is not read on an arbitrary one (see baseRefChoiceOf).
  const refusal = remoteName === null && remotes.length > 0 ? remoteRefusalMessage(remotes, 'branch', branch) : null
  return {
    refusal,
    local: existing(`refs/heads/${branch}`),
    remote: remoteName ? existing(`refs/remotes/${remoteName}/${branch}`) : null,
    remoteName,
  }
}

// The integration branch imposed on the work item by an ancestor EPIC, with its existing refs:
// { branch, local, remote } (each ref full, or null); null when the work item's base is the default
// branch. Computed once per command and passed to baseRefOf and integrationRefsOf.
export function integrationBranchOf(projectRoot, config, workItem, index = null) {
  return integrationOfBase(projectRoot, workItemBaseOf(projectRoot, config, workItem, index))
}

// Same, from a base already computed by workItemBaseOf (which also carries its warning).
export function integrationOfBase(projectRoot, base) {
  return base.epic ? { branch: base.branch, ...integrationRefs(projectRoot, base.branch) } : null
}

// Git ref the work item's work is compared with: the default base ref (see defaultBaseRef) without
// `integration`, otherwise the ref of the integration branch chosen by integrationRefChoice. Throws
// when the integration branch has diverged from its remote or is missing: falling back to the
// default branch would count the work of the other children of the EPIC.
export function baseRefOf(projectRoot, integration) {
  const choice = baseRefChoiceOf(projectRoot, integration)
  if (choice.error) {
    throw new Error(choice.error)
  }
  return choice.ref
}

// Same choice without throwing: { ref } (null when the default branch is unknown), or
// { error, reason } with reason 'missing' or 'diverged' (see integrationRefChoice), or 'remote-unchosen'
// when several remotes remain without a choice.
export function baseRefChoiceOf(projectRoot, integration) {
  if (!integration) {
    return { ref: defaultBaseRef(projectRoot) }
  }
  const { branch, local, remote, remoteName, refusal } = integration
  if (refusal) {
    return { error: `la branche d’intégration ${branch} ne peut pas être lue : ${refusal}.`, reason: 'remote-unchosen' }
  }
  const both = Boolean(local && remote)
  const choice = integrationRefChoice({
    branch,
    remoteName,
    local: Boolean(local),
    remote: Boolean(remote),
    localInRemote: both && isAncestor(projectRoot, local, remote),
    remoteInLocal: both && isAncestor(projectRoot, remote, local),
  })
  if (choice.error) {
    return choice
  }
  return { ref: choice.ref === 'local' ? local : remote }
}

// Existing refs of the integration branch (see integrationBranchOf), [] without one: commits
// reachable from them are the EPIC's and the other children's, not the work item's.
export function integrationRefsOf(integration) {
  return integration ? [integration.local, integration.remote].filter(Boolean) : []
}

// Net delivery of a work item: { base (full hash of the merge base with the base ref, recomputed at
// each call, so a merge of the default branch into the branch adds nothing), atHead (true when the
// base is HEAD itself: no commit of its own), files (changed from the base to HEAD, renames split) },
// or { error } when the base cannot be found or the integration branch has diverged from its remote.
export function netDiffOf(projectRoot, config, workItem, index = null) {
  try {
    const ref = baseRefOf(projectRoot, integrationBranchOf(projectRoot, config, workItem, index))
    if (!ref) {
      return { error: `base introuvable (${defaultBranchUnknownDetail(projectRoot)}).` }
    }
    const base = git(projectRoot, ['merge-base', ref, 'HEAD'])
    const head = git(projectRoot, ['rev-parse', 'HEAD'])
    return { base, atHead: base === head, files: gitPaths(projectRoot, ['diff', '--name-only', '--no-renames', '-z', base, 'HEAD']) }
  } catch (error) {
    return { error: `base introuvable ou inutilisable (${error.message.trim().split('\n')[0]}).` }
  }
}

// Committed `files` of a SPIKE without those brought back to the base (see withoutRevertedToBase),
// once its work item review is recorded. Unchanged before, for another type of work item, when the
// base cannot be found (never an error) or is HEAD (no diff to compare with).
export function withoutSpikeRevertedFiles(projectRoot, config, workItem, files, index = null) {
  if (!isSpikeWorkItemReviewed(workItem) || files.length === 0) {
    return files
  }
  const net = netDiffOf(projectRoot, config, workItem, index)
  return withoutRevertedToBase(workItem, files, net.error || net.atHead ? null : net.files)
}

// ---------- `atelier base` ----------

// { branch, remote, ref, error } of the integration branch `integration` (see integrationBranchOf), ref
// short (`fork/epic/EPIC-1-x`, `epic/EPIC-1-x`), null with `error` { reason, message } when unavailable.
function integrationReport(projectRoot, integration) {
  const choice = baseRefChoiceOf(projectRoot, integration)
  const { branch, remoteName } = integration
  return choice.error
    ? { branch, remote: remoteName, ref: null, error: { reason: choice.reason, message: choice.error } }
    : { branch, remote: remoteName, ref: shortRefName(choice.ref), error: null }
}

// Same for the default branch: ref read on its remote (see referenceBranchRef), or the reason it is unknown.
function defaultBranchReport(projectRoot) {
  const ref = referenceBranchRef(projectRoot)
  const branch = defaultBranchOf(projectRoot)
  const remote = defaultBranchRemote(projectRoot).remote
  return ref
    ? { branch, remote, ref, error: null }
    : { branch, remote, ref: null, error: { reason: 'default-branch-unknown', message: `branche par défaut inconnue (${defaultBranchUnknownDetail(projectRoot)})${remote ? `. Lance \`git fetch ${remote}\` puis \`git remote set-head ${remote} --auto\`` : ''}` } }
}

const BASE_USAGE = 'Usage : atelier base --json [--parent <ID> | --no-parent] (sans option : base du chantier actif ; --parent <ID> : base d’un chantier à ouvrir sous l’EPIC <ID> ; --no-parent : sans parent)'

// `atelier base --json`: the bases and starting points the skills read (see test/integration-base.test.mjs).
function commandBaseJson(options) {
  const position = options.indexOf('--parent')
  const given = position >= 0 ? options[position + 1] : null
  const noParent = options.includes('--no-parent')
  if ((position >= 0 && (!given || given.startsWith('-'))) || (position >= 0 && noParent)) {
    console.error(BASE_USAGE)
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const active = position < 0 && !noParent ? activeWorkItem(projectRoot, config).workItem : null
  if (position < 0 && !noParent && !active?.spec) {
    console.error(`Aucun chantier actif. ${BASE_USAGE}`)
    process.exit(1)
  }
  const index = workItemIndex(projectRoot, config)
  const parent = active ? parseRelations(active.spec.data).parent[0] ?? null : given?.toUpperCase() ?? null
  const { branch, epic, warning } = baseOfParent(projectRoot, config, parent, index)
  const integration = epic ? integrationOfBase(projectRoot, { branch, epic }) : null
  let base = integration ? integrationReport(projectRoot, integration) : defaultBranchReport(projectRoot)
  let mergeBase = null
  if (base.ref) {
    // No common ancestor with HEAD: the ref is of no use as a base, the message names it.
    const found = mergeBaseOf(projectRoot, base.ref)
    if (found.error) {
      base = { ...base, ref: null, error: found.error }
    } else {
      mergeBase = found.mergeBase
    }
  }
  const reports = new Map()
  const reportOf = (name) => {
    if (!reports.has(name)) reports.set(name, integrationReport(projectRoot, { branch: name, ...integrationRefs(projectRoot, name) }))
    return reports.get(name)
  }
  const epics = openIntegrationEpics(index, { currentBranch: currentBranch(projectRoot), chosenRefOf: (name) => reportOf(name).ref })
    .map(({ id, branch: name }) => ({ id, ...reportOf(name) }))
  console.log(JSON.stringify({ parent, epic, warning, base, mergeBase, defaultBranch: defaultBranchReport(projectRoot), epics }, null, 2))
}

export function commandBase(options) {
  // Only --json, --parent <ID> and --no-parent exist, and --json is mandatory: anything else is refused.
  const known = options.filter((option, i) => ['--json', '--parent', '--no-parent'].includes(option) || options[i - 1] === '--parent')
  if (known.length !== options.length || !options.includes('--json')) {
    console.error(BASE_USAGE)
    process.exit(1)
  }
  commandBaseJson(options)
}
