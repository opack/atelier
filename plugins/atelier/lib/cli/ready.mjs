// list --ready command: the ready and blocked work items and the drafts, each judged in the tree of
// its base branch.
// Reads git (reference branch, refs, ancestry); the rules are in ../ready.mjs and ../integration.mjs.

import { deliveryBaseOf, fallbackReasonText, headerDeclaredBase, workItemBase, integrationRefChoice } from '../integration.mjs'
import { baseFallbackMessage, CONFIG_WARNING_CODES, configWarningMessage, formatReady, readyAnalysis } from '../ready.mjs'
import { remoteRefusalMessage } from '../remote.mjs'
import { isAncestor } from './common.mjs'
import { defaultBranchRemote, remoteOfBranch, remotesOf, defaultBranchUnknownDetail } from './remote.mjs'
import { referenceBranchRef } from './identifiers.mjs'
import { baseProblemOf, projectDeclaredBase } from './integration.mjs'
import { shownVersions } from '../list-versions.mjs'
import { warnUnreadable } from './language.mjs'

// Base of an integration branch `name`, judged from the refs of the index (`refs`: names of the refs
// it read, the current branch excluded): { ref } (a name of the index, or `currentBranch` for its
// committed version) or { unavailable: { branch, reason } }. The current branch counts as an existing
// local branch. At most two ancestry questions, asked only when both refs exist.
function integrationBase(projectRoot, name, refs, currentBranch, remotes, remoteByBranch) {
  const { remote: remoteOfName } = remoteOfBranch(projectRoot, name, remotes)
  if (remoteOfName === null && remotes.length > 0) {
    // No remote chosen: the branch is not read on an arbitrary one, the work items that depend on it are not judged.
    console.error(`Attention : la branche d’intégration ${name} ne peut pas être lue : ${remoteRefusalMessage(remotes, 'branch', name)} ; les chantiers qui en dépendent ne sont pas jugés.`)
    return null
  }
  remoteByBranch[name] = remoteOfName
  const remoteName = `${remoteOfName}/${name}`
  const local = name === currentBranch || refs.has(name)
  const remote = Boolean(remoteOfName) && refs.has(remoteName)
  const both = local && remote
  const choice = integrationRefChoice({
    branch: name,
    local,
    remote,
    localInRemote: both && isAncestor(projectRoot, `refs/heads/${name}`, `refs/remotes/${remoteName}`),
    remoteInLocal: both && isAncestor(projectRoot, `refs/remotes/${remoteName}`, `refs/heads/${name}`),
    remoteName: remoteOfName,
  })
  if (choice.error) {
    return { unavailable: { branch: name, reason: choice.reason } }
  }
  return { ref: choice.ref === 'remote' ? remoteName : name }
}

// The function giving the base of an integration branch by its name (see integrationBase), each
// question asked once; `remotesGetter` is called at each new name (the caller caches the remotes).
export function integrationResolver(projectRoot, refNames, branch, remotesGetter, remoteByBranch = {}) {
  const chosen = new Map()
  return (name) => {
    if (!chosen.has(name)) {
      chosen.set(name, integrationBase(projectRoot, name, refNames, branch, remotesGetter(), remoteByBranch))
    }
    return chosen.get(name)
  }
}

// What may make a base (see workItemBase) unusable, the same for all the work items that share it; none for
// the default branch or a sound integration branch.
function baseSourceOf({ unreadableSpec, epicError, epic, declared }) {
  if (unreadableSpec) {
    return unreadableSpec.id
  }
  if (epicError) {
    return epic
  }
  return declared && `${declared.key}\0${declared.value}`
}

// Whether a base (see workItemBase) cannot be used, asked once for each declaration, EPIC or unreadable spec and
// said then on the standard error; `judged` keeps the answers by source.
function unusableBaseReader(projectRoot, config, judged) {
  return (base) => {
    const source = baseSourceOf(base)
    if (!source) {
      return false
    }
    if (!judged.has(source)) {
      const problem = baseProblemOf(projectRoot, config, base)
      if (problem) {
        console.error(`Attention : ${problem} Les chantiers basés sur elle ne sont pas jugés.`)
      }
      judged.set(source, Boolean(problem))
    }
    return judged.get(source)
  }
}

// The function giving the ref of a declared base (see declaredBase) among the refs of the index
// (`refNames`, the current branch excluded), read on the same remote as baseRefOf reads it (ADR 0081); null
// when it is not there. The remote is chosen once.
export function declaredResolver(projectRoot, refNames, currentBranch) {
  let choice = null
  return ({ branch }) => {
    if (!branch) {
      return null
    }
    choice ??= defaultBranchRemote(projectRoot)
    const { remote, remotes } = choice
    if (remote) {
      return refNames.has(`${remote}/${branch}`) ? `${remote}/${branch}` : null
    }
    return remotes.length === 0 && (refNames.has(branch) || branch === currentBranch) ? branch : null
  }
}

// The function giving the ref of the branch where a work item ({ parent, header }) is delivered (see
// deliveryBaseOf): `defaultRef` without a declared base, else what `declaredRefOf` gives for it; null when
// that base is gone or hidden.
export function deliveryRefs(index, { projectDeclared, defaultRef, declaredRefOf }) {
  return ({ parent, header }) => {
    const base = deliveryBaseOf(index, parent, projectDeclared, headerDeclaredBase(header))
    if (base.unreadableSpec || base.epic) {
      return null
    }
    return base.declared ? declaredRefOf(base.declared) : defaultRef
  }
}

// The function giving the base in which a candidate ({ id, parent, header }) of a project is judged: the
// integration branch of an ancestor EPIC, the base it or the project declares, otherwise the default branch;
// null when unknown, or when that base cannot be used: it is not judged. Completes `warnings` with the broken
// parent links.
function candidateBaseReader(projectRoot, config, index, { projectDeclared, defaultRef, declaredRefOf, integrationOf, judgedBases, warnings }) {
  const isUnusable = unusableBaseReader(projectRoot, config, judgedBases)
  return ({ id, parent, header }) => {
    const base = workItemBase(index, parent, null, projectDeclared, headerDeclaredBase(header))
    if (base.epic && !base.epicError) {
      return integrationOf(base.branch)
    }
    const unusable = isUnusable(base)
    if (base.fallback && unusable) {
      // No base is taken instead of the parent's: only the broken link is said.
      console.error(`Attention : ${id} : ${fallbackReasonText(base.fallback.reason, base.fallback.parent)}.`)
    } else if (base.fallback) {
      warnings.push({ code: 'base-fallback', id, ...base.fallback })
    }
    if (unusable) {
      return null
    }
    const ref = base.declared ? declaredRefOf(base.declared) : defaultRef
    return ref ? { ref } : null
  }
}

// The ready report of an index already built, the states of all its work items, the reference branch
// used (the base of the project, null when unknown or gone), where each work item is delivered, whether
// a base asked for was unavailable and whether the one of the configuration was said to be. The warnings
// are written on the standard error. Shared by `list --ready` and `overview`.
export function readyOfIndex(projectRoot, config, branch, index, refs) {
  if (!branch) {
    console.error('Branche courante sans commit : fais un premier commit avant de lancer cette commande.')
    process.exit(1)
  }
  const refNames = new Set(refs)
  const companion = config.mode === 'companion'
  const projectDeclared = companion ? null : projectDeclaredBase(config)
  const declaredRefOf = declaredResolver(projectRoot, refNames, branch)
  const defaultRef = companion ? branch : referenceBranchRef(projectRoot)
  const reference = projectDeclared ? declaredRefOf(projectDeclared) : defaultRef
  const remotes = remotesOf(projectRoot)
  const remoteByBranch = {}
  const warnings = []
  const judgedBases = new Map()
  const integrationOf = integrationResolver(projectRoot, refNames, branch, () => remotes, remoteByBranch)
  // In a companion project the base is the branch of the companion.
  const candidateBase = companion
    ? () => ({ ref: branch })
    : candidateBaseReader(projectRoot, config, index, { projectDeclared, defaultRef, declaredRefOf, integrationOf, judgedBases, warnings })
  let baseUnavailable = false
  const baseOf = (candidate) => {
    const base = candidateBase(candidate)
    baseUnavailable ||= !base
    return base
  }
  // A declared base that cannot be read is said by the work items that ask for it, and by `overview` even
  // when none does; never as the default branch.
  if (!reference && !projectDeclared) {
    warnings.push({ code: 'no-reference-branch' })
    console.error(`Attention : la branche de référence est introuvable (${defaultBranchUnknownDetail(projectRoot)}) : les chantiers qui en dépendent ne sont pas jugés.`)
  }
  // A companion delivers nothing to a branch of the project (ADR 0017).
  const deliveryRefOf = companion ? () => null : deliveryRefs(index, { projectDeclared, defaultRef, declaredRefOf })
  const { states, report } = readyAnalysis(index, { currentBranch: branch, baseOf, deliveryRefOf, config, warnings })
  for (const warning of report.warnings) {
    if (warning.code === 'base-fallback') {
      console.error(baseFallbackMessage(warning))
    } else if (CONFIG_WARNING_CODES.has(warning.code)) {
      console.error(configWarningMessage(warning))
    }
  }
  const saidProjectBase = judgedBases.get(baseSourceOf({ declared: projectDeclared })) === true
  return { report, states, referenceBranch: reference ?? null, deliveryRefOf, remoteByBranch, integrationOf, baseUnavailable, saidProjectBase }
}

export function commandReady(projectRoot, config, options, branch, index, refs) {
  const { report, remoteByBranch, baseUnavailable } = readyOfIndex(projectRoot, config, branch, index, refs)
  warnUnreadable(projectRoot, config, shownVersions(index, branch))
  console.log(options.json ? JSON.stringify(report, null, 2) : formatReady(report, remoteByBranch, baseUnavailable))
}
