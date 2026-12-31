// Base of a work item read from the project (`atelier base --json`, base shown by status), its net diff (`netDiffOf`),
// and the filter dropping files of a SPIKE reverted to the base after its review (`withoutSpikeRevertedFiles`).

import { isSpikeWorkItemReviewed, withoutRevertedToBase } from '../close.mjs'
import { BRANCH_BASE_KEY, baseHiddenBy, declaredBase, declaredEpicBranch, declaredRefChoice, epicBranchChoice, headerDeclaredBase, workItemBase, integrationRefChoice, mergeBaseMissingMessage, openIntegrationEpics } from '../integration.mjs'
import { CLOSED_STATUSES, headerOf, parseRelations } from '../relations.mjs'
import { ambiguousRefusal, divergedRefusal } from '../pointer.mjs'
import { companionDivergedRefusal } from '../pointer-companion.mjs'
import { findProjectRoot, git, gitObjectExists, gitOutput, gitPaths, isAncestor, requireConfig } from './common.mjs'
import { activeWorkItem, currentBranch, defaultBaseRef, defaultBranchName, referenceBranchRef } from './identifiers.mjs'
import { defaultBranchRemote, defaultBranchUnknownDetail, remoteOfBranch } from './remote.mjs'
import { defaultBranchUnknownAdvice, remoteRefusalMessage } from '../remote.mjs'
import { shortRefName } from '../common.mjs'
import { workItemIndex } from './relations.mjs'
import { activeUnreadable, unreadableText } from './language.mjs'
import { readCompanionOfficial, readOfficialBranch } from './pointer-official.mjs'

// ---------- Branch of an EPIC delivered as a whole ----------

// The two ways to read the integration branch of an EPIC (see workItemBase), one for each base computed. In
// its official version, for the commands that act or judge (ADR 0084); `index` is the one of the base.
export function officialEpicBranches(projectRoot, config, index) {
  const companion = config.mode === 'companion'
  const read = new Map()
  const officialChoice = (id, entry) => {
    const header = headerOf(entry)
    // The official branch is not judged for an EPIC closed in the current tree.
    if (CLOSED_STATUSES.includes(entry.here?.status)) {
      return epicBranchChoice(id, header.branch)
    }
    const official = companion
      ? readCompanionOfficial(projectRoot, header)
      : readOfficialBranch(projectRoot, config, id, currentBranch(projectRoot), index)
    let refusal = null
    if (official.kind === 'ambiguous') {
      refusal = ambiguousRefusal(id, official)
    } else if (official.kind === 'diverged') {
      refusal = companion ? companionDivergedRefusal(official) : divergedRefusal(id, official)
    }
    return epicBranchChoice(id, header.branch, official, refusal)
  }
  return (id, entry) => {
    if (!read.has(id)) {
      read.set(id, officialChoice(id, entry))
    }
    return read.get(id)
  }
}

// From the versions already read, for the displays and the hooks of each turn.
export const declaredEpicBranches = () => declaredEpicBranch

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

// The base the configuration of the project declares (see declaredBase), or null.
export function projectDeclaredBase(config) {
  return declaredBase(BRANCH_BASE_KEY, config.branchBase)
}

// Base of a work item whose parent is `parentId`, declaring `ownDeclared` (see workItemBase). The index of
// work items is only built for a work item with a parent; `index` reuses one already built. `epicBranches`
// says how the branch of an EPIC is read (officialEpicBranches or declaredEpicBranches).
export function baseOfParent(projectRoot, config, parentId, index = null, ownDeclared = null, epicBranches = officialEpicBranches) {
  const parentIndex = parentId ? index ?? workItemIndex(projectRoot, config) : null
  return workItemBase(parentIndex, parentId, defaultBranchOf(projectRoot), projectDeclaredBase(config), ownDeclared, epicBranches(projectRoot, config, parentIndex))
}

// Base of the active work item, from the base and the parent declared in its spec; unavailable when that
// spec is unreadable.
export function workItemBaseOf(projectRoot, config, workItem, index = null, epicBranches = officialEpicBranches) {
  const unreadable = activeUnreadable(config, workItem)
  if (unreadable) {
    return baseHiddenBy(workItem.id, unreadable)
  }
  const header = workItem?.spec?.data
  return baseOfParent(projectRoot, config, parseRelations(header).parent[0] ?? null, index, headerDeclaredBase(header), epicBranches)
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

// A declared base (see declaredBase) with its ref: read on the remote of the default branch, whatever the
// local tracking, and on a local branch only without any remote. { declared, branch, local, remote,
// remoteName, refusal }, the refs full or null.
function declaredRefs(projectRoot, declared) {
  const { remote: remoteName, remotes } = defaultBranchRemote(projectRoot)
  const refusal = remoteName === null && remotes.length > 0 ? remoteRefusalMessage(remotes, 'default') : null
  const ref = remoteName ? `refs/remotes/${remoteName}/${declared.branch}` : `refs/heads/${declared.branch}`
  const foundRef = declared.branch && !refusal && gitObjectExists(projectRoot, `${ref}^{commit}`) ? ref : null
  return {
    declared,
    branch: declared.branch,
    local: remoteName ? null : foundRef,
    remote: remoteName ? foundRef : null,
    remoteName,
    refusal,
  }
}

// The base of the work item when something names it, with its existing refs: the integration branch of an
// ancestor EPIC or a declared base ({ branch, local, remote, ... }, each ref full or null), { epicError }
// when the branch of that EPIC is unavailable, or { unreadableError } when an unreadable spec hides it; null
// when the base is the default branch. Computed once per command and passed to baseRefOf and namedBaseRefs.
export function namedBaseOf(projectRoot, config, workItem, index = null, epicBranches = officialEpicBranches) {
  return namedBaseFrom(projectRoot, config, workItemBaseOf(projectRoot, config, workItem, index, epicBranches))
}

// Same from the versions already read, for the displays and the hooks of each turn.
export function shownBaseOf(projectRoot, config, workItem, index = null) {
  return namedBaseOf(projectRoot, config, workItem, index, declaredEpicBranches)
}

// Same, from a base already computed by workItemBaseOf (which also carries its warning).
export function namedBaseFrom(projectRoot, config, base) {
  if (base.unreadableSpec) {
    return { branch: null, remoteName: null, unreadableError: baseProblemOf(projectRoot, config, base) }
  }
  if (base.epicError) {
    const remoteName = base.branch ? remoteOfBranch(projectRoot, base.branch).remote : null
    return { branch: base.branch, remoteName, epicError: base.epicError }
  }
  if (base.epic) {
    return { branch: base.branch, ...integrationRefs(projectRoot, base.branch) }
  }
  return base.declared ? declaredRefs(projectRoot, base.declared) : null
}

// Git ref the work item's work is compared with: the default base ref (see defaultBaseRef) without
// `namedBase`, otherwise the ref of that base. Throws when that base cannot be used (see baseRefChoiceOf):
// falling back to the default branch would count the work of others.
export function baseRefOf(projectRoot, namedBase) {
  const choice = baseRefChoiceOf(projectRoot, namedBase)
  if (choice.error) {
    throw new Error(choice.error)
  }
  return choice.ref
}

// Same choice without throwing: { ref } (null when the default branch is unknown), or { error, reason }
// (see declaredRefChoice, epicBranchChoice and integrationRefChoice; 'remote-unchosen' when several remotes remain without
// a choice, 'spec-unreadable' when an unreadable spec hides the base).
export function baseRefChoiceOf(projectRoot, namedBase) {
  if (!namedBase) {
    return { ref: defaultBaseRef(projectRoot) }
  }
  const { declared, branch, local, remote, remoteName, refusal, epicError, unreadableError } = namedBase
  if (unreadableError) {
    return { error: unreadableError, reason: 'spec-unreadable' }
  }
  if (epicError) {
    return epicError
  }
  if (declared) {
    return declaredRefChoice({ declared, ref: remote ?? local, remoteName, refusal })
  }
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

// Why `base` (see workItemBase) cannot be used, or null: an unreadable spec hides it, the branch of its
// EPIC is unavailable, or the branch it declares cannot be read. The refs of an integration branch are not
// judged here.
export function baseProblemOf(projectRoot, config, { unreadableSpec, epicError, declared }) {
  if (unreadableSpec) {
    return `base indisponible : ${unreadableText(projectRoot, config, unreadableSpec.id, unreadableSpec.unreadable)}`
  }
  if (epicError) {
    return epicError.error
  }
  return declared ? baseRefChoiceOf(projectRoot, declaredRefs(projectRoot, declared)).error ?? null : null
}

// Refs of the base of the work item (see namedBaseOf), and of no other branch: the commits reachable from
// them are not the work item's (ADR 0086). Without a named base, those of the default branch, local and
// remote-tracking. [] when the base is unavailable.
export function namedBaseRefs(projectRoot, namedBase) {
  if (namedBase) {
    return [namedBase.local, namedBase.remote].filter(Boolean)
  }
  const base = defaultBaseRef(projectRoot)
  return base ? [base, `refs/heads/${defaultBranchName(projectRoot, base)}`] : []
}

// Net delivery of a work item: { base (full hash of the merge base with the base ref, recomputed at
// each call, so a merge of the default branch into the branch adds nothing), atHead (true when the
// base is HEAD itself: no commit of its own), files (changed from the base to HEAD, renames split) },
// or { error } when the base cannot be found or used (see baseRefChoiceOf).
export function netDiffOf(projectRoot, config, workItem, index = null, readBase = namedBaseOf) {
  try {
    const ref = baseRefOf(projectRoot, readBase(projectRoot, config, workItem, index))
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
export function withoutSpikeRevertedFiles(projectRoot, config, workItem, files, index = null, readBase = namedBaseOf) {
  if (!isSpikeWorkItemReviewed(workItem) || files.length === 0) {
    return files
  }
  const net = netDiffOf(projectRoot, config, workItem, index, readBase)
  return withoutRevertedToBase(workItem, files, net.error || net.atHead ? null : net.files)
}

// ---------- `atelier base` ----------

// { branch, remote, ref, error } of the named base `namedBase` (see namedBaseOf), ref
// short (`fork/epic/EPIC-1-x`, `epic/EPIC-1-x`), null with `error` { reason, message } when unavailable.
function namedBaseReport(projectRoot, namedBase) {
  const choice = baseRefChoiceOf(projectRoot, namedBase)
  const { branch, remoteName } = namedBase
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
    : { branch, remote, ref: null, error: { reason: 'default-branch-unknown', message: `branche par défaut inconnue (${defaultBranchUnknownDetail(projectRoot)})${remote ? `. Lance ${defaultBranchUnknownAdvice(remote)}` : ''}` } }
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
  // One reader for the base and the list of EPICs: the official branch of an EPIC is read once.
  const epicBranchOf = officialEpicBranches(projectRoot, config, index)
  const sameReader = () => epicBranchOf
  const computedBase = active
    ? workItemBaseOf(projectRoot, config, active, index, sameReader)
    : baseOfParent(projectRoot, config, parent, index, null, sameReader)
  const { epic, warning } = computedBase
  const namedBase = namedBaseFrom(projectRoot, config, computedBase)
  let base = namedBase ? namedBaseReport(projectRoot, namedBase) : defaultBranchReport(projectRoot)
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
    if (!reports.has(name)) {
      reports.set(name, namedBaseReport(projectRoot, { branch: name, ...integrationRefs(projectRoot, name) }))
    }
    return reports.get(name)
  }
  const epics = openIntegrationEpics(index, { currentBranch: currentBranch(projectRoot), chosenRefOf: (name) => reportOf(name).ref, epicBranchOf })
    .map(({ id, branch, epicError }) => ({ id, ...(epicError ? namedBaseReport(projectRoot, namedBaseFrom(projectRoot, config, { branch, epicError })) : reportOf(branch)) }))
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
