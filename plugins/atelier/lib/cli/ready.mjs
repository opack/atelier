// list --ready command: the ready and blocked work items, each judged in the tree of its base branch.
// Reads git (reference branch, refs, ancestry); the rules are in ../ready.mjs and ../integration.mjs.

import { workItemBase, integrationRefChoice } from '../integration.mjs'
import { baseFallbackMessage, CONFIG_WARNING_CODES, configWarningMessage, formatReady, readyReport } from '../ready.mjs'
import { isAncestor } from './common.mjs'
import { REMOTE } from './integration.mjs'
import { referenceBranchRef } from './identifiers.mjs'

// Base of an integration branch `name`, judged from the refs of the index (`refs`: names of the refs
// it read, the current branch excluded): { ref } (a name of the index, or `currentBranch` for its
// committed version) or { unavailable: { branch, reason } }. The current branch counts as an existing
// local branch. At most two ancestry questions, asked only when both refs exist.
function integrationBase(projectRoot, name, refs, currentBranch) {
  const remoteName = `${REMOTE}/${name}`
  const local = name === currentBranch || refs.has(name)
  const remote = refs.has(remoteName)
  const both = local && remote
  const choice = integrationRefChoice({
    branch: name,
    local,
    remote,
    localInRemote: both && isAncestor(projectRoot, `refs/heads/${name}`, `refs/remotes/${remoteName}`),
    remoteInLocal: both && isAncestor(projectRoot, `refs/remotes/${remoteName}`, `refs/heads/${name}`),
  })
  if (choice.error) {
    return { unavailable: { branch: name, reason: choice.reason } }
  }
  return { ref: choice.ref === 'remote' ? remoteName : name }
}

// The ready report of an index already built, and the reference branch it used (null when unknown).
// The warnings are written on the standard error. Shared by `list --ready` and `overview`.
export function readyOfIndex(projectRoot, config, branch, index, refs) {
  if (!branch) {
    console.error('Branche courante sans commit : fais un premier commit avant de lancer atelier list --ready.')
    process.exit(1)
  }
  const refNames = new Set(refs)
  const reference = config.mode === 'companion' ? branch : referenceBranchRef(projectRoot)
  const warnings = []
  const chosen = new Map()
  const integrationOf = (name) => {
    if (!chosen.has(name)) {
      chosen.set(name, integrationBase(projectRoot, name, refNames, branch))
    }
    return chosen.get(name)
  }
  // Base of a candidate: the integration branch of an ancestor EPIC, otherwise the reference branch
  // (null when unknown: the candidate is not judged). In a companion project the base is the branch
  // of the companion.
  const baseOf = ({ id, parent }) => {
    if (parent && config.mode !== 'companion') {
      const base = workItemBase(index, parent, null)
      if (base.epic) {
        return integrationOf(base.branch)
      }
      if (base.fallback) {
        warnings.push({ code: 'base-fallback', id, ...base.fallback })
      }
    }
    return reference ? { ref: reference } : null
  }
  if (!reference) {
    warnings.push({ code: 'no-reference-branch' })
    console.error('Attention : la branche de référence est introuvable (ni origin/HEAD, ni origin/main, ni origin/master, ni main, ni master) : les chantiers qui en dépendent ne sont pas jugés.')
  }
  const report = readyReport(index, { currentBranch: branch, baseOf, config, warnings })
  for (const warning of report.warnings) {
    if (warning.code === 'base-fallback') {
      console.error(baseFallbackMessage(warning))
    } else if (CONFIG_WARNING_CODES.has(warning.code)) {
      console.error(configWarningMessage(warning))
    }
  }
  return { report, referenceBranch: reference ?? null }
}

export function commandReady(projectRoot, config, options, branch, index, refs) {
  const { report } = readyOfIndex(projectRoot, config, branch, index, refs)
  console.log(options.json ? JSON.stringify(report, null, 2) : formatReady(report))
}
