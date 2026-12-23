// Checks run by the checks command, the closing check and the stop hook, cached per working tree
// (the hook of the agent's own runs records its pass in the same state, see checks-hook.mjs).

import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { checksGreenOn, checksPlan, withGreen } from '../checks.mjs'
import { ensureAtelierDirectory } from './companion.mjs'
import { findProjectRoot, gitPaths, requireConfig } from './common.mjs'

// ---------- Running the checks ----------

// Code and other paths that differ between a recorded tree and the current one (renames reported
// as a deletion and an addition), or null when git cannot say (unknown or pruned tree, no repository).
export function changedPathsBetween(projectRoot, base, tree) {
  try {
    return gitPaths(projectRoot, ['diff', '--name-only', '--no-renames', '-z', base, tree])
  } catch {
    return null
  }
}

// Runs the checks of `plan` (see checksPlan) in order and stops at the first failure, which is
// returned (`command` is the command actually run); null when everything passes. A reduced entry
// reads the changed files from `.atelier/changed-files`, named by ATELIER_CHANGED_FILES: the names
// never go through the shell.
export function runChecks(projectRoot, config, plan, changed) {
  // The list is only for reduced entries: every other entry runs without ATELIER_CHANGED_FILES,
  // even when the parent process had it.
  const { ATELIER_CHANGED_FILES: _inherited, ...baseEnv } = process.env
  let listPath = null
  if (changed && plan.some((entry) => entry.level === 'reduced')) {
    listPath = join(projectRoot, '.atelier', 'changed-files')
    writeFileSync(listPath, changed.map((file) => `${file}\n`).join(''), 'utf8')
  }
  for (const entry of plan) {
    const env = entry.level === 'reduced' && listPath ? { ...baseEnv, ATELIER_CHANGED_FILES: listPath } : baseEnv
    const result = spawnSync(entry.command, {
      cwd: projectRoot,
      env,
      shell: true,
      encoding: 'utf8',
      timeout: config.checkTimeoutSeconds * 1000,
      maxBuffer: 20 * 1024 * 1024,
    })
    if (result.status !== 0) {
      const output = `${result.stdout ?? ''}\n${result.stderr ?? ''}`.trim().split('\n').slice(-60).join('\n')
      return { check: entry.check, command: entry.command, output: result.error ? `${result.error.message}\n${output}` : output }
    }
  }
  return null
}

// Runs the configured checks unless they already passed on the current working tree (the state
// shared with the Stop hook), then records a pass. Without a tree id, the checks always run.
export function runChecksOnce(projectRoot, config, { force = false } = {}) {
  if (config.checks.length === 0) {
    return { failure: null, reused: false }
  }
  const tree = currentTreeId(projectRoot, config)
  const state = tree === null ? {} : cachedGateState(projectRoot)
  if (!force && checksGreenOn(state, tree)) {
    return { failure: null, reused: true }
  }
  const failure = runChecks(projectRoot, config, checksPlan(config, null), null)
  if (!failure && tree !== null) {
    recordFullGreen(projectRoot, tree)
  }
  return { failure, reused: false }
}

// Records that every check passed with its full command on `tree`, keeping the other keys of the state.
function recordFullGreen(projectRoot, tree) {
  try {
    writeGateState(projectRoot, withGreen(cachedGateState(projectRoot), tree, 'full'))
  } catch {
    // The pass is only a cache: failing to record it means running the checks again next time.
  }
}

// Writes the gate state through a temporary file renamed over it, so that a run of the checks in parallel
// never reads half a file (and then drops the other keys). Throws when it cannot: each caller decides.
export function writeGateState(projectRoot, state) {
  const path = gateStatePath(projectRoot)
  const temporary = `${path}.${process.pid}.tmp`
  try {
    writeFileSync(temporary, JSON.stringify(state, null, 2))
    renameSync(temporary, path)
  } catch (error) {
    rmSync(temporary, { force: true })
    throw error
  }
}

export function commandChecks(options) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  if (config.checks.length === 0) {
    console.log('Aucun contrôle configuré dans .claude/atelier.json.')
    return
  }
  const { failure, reused } = runChecksOnce(projectRoot, config, { force: options.includes('--force') })
  if (failure) {
    console.log(`❌ ${failure.check.name} (${failure.check.command})\n${failure.output}`)
    process.exitCode = 2
    return
  }
  const names = config.checks.map((check) => check.name).join(', ')
  console.log(reused
    ? `✅ ${names} : déjà verts sur cet état du code, non relancés (atelier checks --force pour les relancer).`
    : `✅ ${names}`)
}

function gateStatePath(projectRoot) {
  return join(projectRoot, '.atelier', 'gate.json')
}

export function readGateState(projectRoot) {
  const path = gateStatePath(projectRoot)
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}
}

// The gate state read as a cache: unreadable means empty, so the checks simply run.
function cachedGateState(projectRoot) {
  try {
    return readGateState(projectRoot)
  } catch {
    return {}
  }
}

// Id of the working tree, or null when git cannot compute it (no repository, `.atelier` unusable).
export function currentTreeId(projectRoot, config) {
  try {
    ensureAtelierDirectory(projectRoot, config)
    return workingTreeId(projectRoot)
  } catch {
    return null
  }
}

// Identifies the content of the working tree (tracked and untracked files, `.atelier/` excluded),
// through a separate index kept in `.atelier/` so that the real index is never touched.
// `indexFile` is the separate index (default: in `.atelier/` of `projectRoot`).
export function workingTreeId(projectRoot, indexFile = join(projectRoot, '.atelier', 'gate-index')) {
  const env = { ...process.env, GIT_INDEX_FILE: indexFile }
  // No exclude pathspec: git rejects it when `.atelier/` is ignored, as /atelier:init does.
  // When it is not ignored, `add` stages the gate's own index, which changes under git's feet:
  // `--force` lets `rm` drop it anyway (without it, rm fails and no tree id can be computed).
  execFileSync('git', ['add', '--all'], { cwd: projectRoot, env, stdio: 'ignore' })
  execFileSync('git', ['rm', '-r', '--cached', '--force', '--quiet', '--ignore-unmatch', '.atelier'], { cwd: projectRoot, env, stdio: 'ignore' })
  return execFileSync('git', ['write-tree'], { cwd: projectRoot, env, encoding: 'utf8' }).trim()
}
