// Base of a work item read from the project (`atelier base --parent <ID>`, base shown by status), its net diff (`netDiffOf`),
// and the filter dropping files of a SPIKE reverted to the base after its review (`withoutSpikeRevertedFiles`).

import { isSpikeWorkItemReviewed, withoutRevertedToBase } from '../close.mjs'
import { workItemBase, integrationRefChoice } from '../integration.mjs'
import { parseRelations } from '../relations.mjs'
import { findProjectRoot, git, gitObjectExists, gitPaths, isAncestor, requireConfig } from './common.mjs'
import { defaultBaseRef, defaultBranchName } from './identifiers.mjs'
import { defaultBranchUnknownDetail, remoteOfBranch } from './remote.mjs'
import { remoteRefusalMessage } from '../remote.mjs'
import { workItemIndex } from './relations.mjs'

// ---------- Base of a work item ----------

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

export function commandBase(options) {
  const position = options.indexOf('--parent')
  const parentId = position >= 0 ? options[position + 1] : null
  if (!parentId || parentId.startsWith('-')) {
    console.error('Usage : atelier base --parent <ID> (base d’un chantier à ouvrir sous l’EPIC <ID>)')
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const { branch, warning } = baseOfParent(projectRoot, config, parentId)
  if (warning) {
    console.error(warning)
  }
  if (!branch) {
    console.error(`Branche par défaut inconnue (${defaultBranchUnknownDetail(projectRoot)}).`)
    process.exit(2)
  }
  console.log(branch)
}
