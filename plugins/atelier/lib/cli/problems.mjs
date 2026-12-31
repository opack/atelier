// Inputs of the `problems` section read from the disk and git: the refs carrying the branches, the
// bypasses of the worktrees and the threshold of the configuration.

import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { atelierRootOf, parseWorktrees } from '../common.mjs'
import { modelWorktrees, staleDaysOf } from '../problems.mjs'
import { gitOutput } from './common.mjs'
import { readBranchRefs } from './relations.mjs'
import { defaultBranchAmong, defaultBranchCandidates } from '../remote.mjs'
import { defaultBranchRemote, remotesOf } from './remote.mjs'
import { integrationResolver } from './ready.mjs'
import { bypassPath } from './write-guard.mjs'
import { projectDeclaredBase } from './integration.mjs'
import { canonicalPath } from './companion-roots.mjs'

// { refs, worktrees, worktreeRoot, integrationRefOf, projectDeclared, declaredRefOf, referenceBranch, staleDays,
// warnings } for problemsSection
// (`warnings`: those of staleDaysOf and `worktree-other-volume`). `branchRefs` are the
// refs already read with the index (those of the atelier root); in a companion the branches and the
// worktrees live in the project repository, which is read here (`projectRefs`: its branches, when the
// caller has read them). `worktreeRoot` is the absolute
// directory the paths of the worktrees are relative to: the main worktree of the project, or the
// root of the companion.
// `integrationOf` (name of an integration branch → its base, as readyOfIndex chose it) is built here
// when the caller has none; `refs` are the names of the refs of the index. `referenceBranch` (the reference branch as the index knows it) comes from the refs already read
// (`branchRefs`, `symrefs`) unless the caller has it: the only git call is the list of the remotes.
export function problemsInputs(projectRoot, config, branchRefs, symrefs, { branch, refs: refNames, referenceBranch = undefined, integrationOf = null, projectRefs = null }) {
  const companion = config.mode === 'companion'
  const { worktrees, worktreeRoot, warnings: worktreeWarnings } = readWorktrees(projectRoot, companion ? atelierRootOf(projectRoot, config) : null)
  const stale = staleDaysOf(config)
  return {
    refs: companion ? projectRefs ?? readBranchRefs(projectRoot) : branchRefs,
    worktrees,
    worktreeRoot,
    integrationRefOf: integrationOf ?? integrationResolver(projectRoot, new Set(refNames), branch, () => remotesOf(projectRoot)),
    projectDeclared: projectDeclaredBase(config),
    declaredRefOf: declaredResolver(projectRoot, new Set(refNames), branch),
    referenceBranch: companion ? null : referenceBranch === undefined ? referenceFromRefs(projectRoot, branchRefs, symrefs) : referenceBranch,
    staleDays: stale.staleDays,
    warnings: [...stale.warnings, ...worktreeWarnings],
  }
}

// The function giving the ref of a declared base (see declaredBase) among the refs of the index
// (`refNames`, the current branch excluded), read on the same remote as baseRefOf reads it (ADR 0081); null
// when it is not there. The remote is chosen once.
function declaredResolver(projectRoot, refNames, currentBranch) {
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

// The reference branch (`origin/main`) among the refs read, by the rule of the remote; null when unknown.
export function referenceFromRefs(projectRoot, branchRefs, symrefs) {
  const refs = new Set(branchRefs.map(({ branch, local }) => (local ? `refs/heads/${branch}` : `refs/remotes/${branch}`)))
  return defaultBranchAmong(defaultBranchCandidates(defaultBranchRemote(projectRoot)), { refs, symrefs })
}

// The text of a bypass file; an unreadable one (directory, permissions) gives an empty text, which
// is not JSON and is reported as unreadable.
function readBypassText(file) {
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}

// The worktrees of the repository of `projectRoot` that are not prunable, each with its path
// relative to `root` (the main worktree when null), `/` separated, its branch and the text of its
// `.atelier/bypass.json` (null without a file). One git call.
function readWorktrees(projectRoot, root) {
  const listed = parseWorktrees(gitOutput(projectRoot, ['worktree', 'list', '--porcelain', '-z']) ?? '')
  const worktreeRoot = canonicalPath(root ?? listed[0]?.path ?? projectRoot)
  const present = listed
    .filter((worktree) => !worktree.prunable && existsSync(worktree.path))
    .map(({ path: directory, branch }) => {
      const file = bypassPath(directory)
      return { path: canonicalPath(directory), branch, bypassText: existsSync(file) ? readBypassText(file) : null }
    })
  return { ...modelWorktrees(present, worktreeRoot, path), worktreeRoot }
}
