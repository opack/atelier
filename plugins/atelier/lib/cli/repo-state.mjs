// `atelier repo-state --json`: the state of the repositories that the skills read instead of asking git themselves (ADR 0026).

import { existsSync } from 'node:fs'
import { configFile, distinctCompanions } from '../companion.mjs'
import { comparablePath } from './companion-roots.mjs'
import { toProjectRelativePath } from '../common.mjs'
import { configState } from '../repo-state.mjs'
import { reviewCodeFiles } from '../review.mjs'
import { findProjectRoot, gitOutput, gitRaw, isAncestor, resolveConfig, uncommittedFiles } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { remoteOfBranch } from './remote.mjs'

// Whether HEAD is in `ref`; false when the ref does not exist.
function headIn(root, ref) {
  try {
    return isAncestor(root, 'HEAD', ref)
  } catch {
    return false
  }
}

// Whether HEAD is pushed: in the branch it tracks (`@{u}`), or else in `<R>/<branch>`, R being the remote of the rule.
function isPushed(root, branch) {
  if (!branch) return false
  if (headIn(root, '@{u}')) return true
  const { remote } = remoteOfBranch(root, branch)
  return remote ? headIn(root, `refs/remotes/${remote}/${branch}`) : false
}

function projectState(root, config) {
  const head = currentBranch(root)
  const branch = head && head !== 'HEAD' ? head : null
  const uncommitted = uncommittedFiles(root)
  return { branch, uncommitted, uncommittedCode: config ? reviewCodeFiles(uncommitted, config) : null, pushed: isPushed(root, branch) }
}

// State of `.claude/atelier.json` in the companion `root`: one `git status` and one `git ls-files`.
function companionConfig(root) {
  const path = toProjectRelativePath(root, configFile(root))
  const tracked = gitOutput(root, ['ls-files', '--', path]) === path
  const status = gitRaw(root, ['status', '--porcelain', '--untracked-files=all', '--', path]).slice(0, 2)
  return { state: configState({ onDisk: existsSync(configFile(root)), tracked, status }), tracked }
}

// The companion registered for the project (usable or not), null outside companion mode.
function companionState(roots) {
  if (roots.mode !== 'companion') return null
  const registered = roots.companionPaths ?? []
  const paths = distinctCompanions(registered, Object.fromEntries(registered.map((path) => [path, { canonical: comparablePath(path) }])))
  const root = roots.atelierRoot ?? (paths.length === 1 ? paths[0] : null)
  if (!root || gitOutput(root, ['rev-parse', '--git-dir']) === null) return null
  return { root, config: companionConfig(root) }
}

export function commandRepoState(rest) {
  if (!rest.includes('--json')) {
    console.error('Usage : atelier repo-state --json')
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const { roots, config } = resolveConfig(projectRoot)
  console.log(JSON.stringify({ project: projectState(projectRoot, config), companion: companionState(roots) }, null, 2))
}
