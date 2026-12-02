// Companion repository (FEAT-52): the registry file and the resolution of the two roots of a command.
// Imports nothing from cli/common.mjs (which calls resolveRoots): git is run here directly.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, join, resolve } from 'node:path'
import { decideRoots, parseRegistry, remoteKey } from '../companion.mjs'

function gitText(directory, gitArguments) {
  try {
    return execFileSync('git', gitArguments, { cwd: directory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return null
  }
}

// $CLAUDE_CONFIG_DIR, else ~/.claude, then atelier/companions.json.
export function registryPath() {
  const configDirectory = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude')
  return join(configDirectory, 'atelier', 'companions.json')
}

// The registry read from disk; absent means empty, a broken one throws.
export function readRegistry(path = registryPath()) {
  return parseRegistry(existsSync(path) ? readFileSync(path, 'utf8') : null)
}

// Keys of every remote of the repository; local remotes have no key and are ignored.
export function repositoryKeys(directory) {
  const output = gitText(directory, ['config', '--get-regexp', '^remote\\..*\\.url$']) ?? ''
  const keys = output
    .split('\n')
    .filter((line) => line !== '')
    .map((line) => remoteKey(line.slice(line.indexOf(' ') + 1)))
    .filter((key) => key !== null)
  return [...new Set(keys)]
}

// Absolute path with symbolic links resolved. The path may not exist: the nearest existing ancestor
// is resolved and the rest of the path is appended. Throws on any error other than ENOENT / ENOTDIR.
export function canonicalPath(path) {
  const absolute = resolve(path)
  const missing = []
  let current = absolute
  for (;;) {
    try {
      return join(realpathSync.native(current), ...missing.reverse())
    } catch (error) {
      if (!['ENOENT', 'ENOTDIR'].includes(error.code)) {
        throw error
      }
      const parent = dirname(current)
      if (parent === current) {
        return absolute
      }
      missing.push(basename(current))
      current = parent
    }
  }
}

function companionState(path) {
  let canonical = null
  try {
    canonical = canonicalPath(path)
  } catch {
    // Compared as written.
  }
  return {
    exists: existsSync(path),
    isGit: existsSync(join(path, '.git')),
    hasConfig: existsSync(join(path, '.claude', 'atelier.json')),
    canonical,
  }
}

// The two roots of a command run in `codeRoot`, resolved once (see decideRoots): { mode, codeRoot,
// atelierRoot, problem, ignoredCompanion }. `withIgnored`: in a project that holds atelier, also
// read the registry to name the companion registered for its remotes (only status and the session
// start need it); a registry that cannot be read then blocks nothing.
export function resolveRoots(codeRoot, { withIgnored = false } = {}) {
  const hasProjectConfig = existsSync(join(codeRoot, '.claude', 'atelier.json'))
  const input = { codeRoot, hasProjectConfig }
  try {
    if (!hasProjectConfig || withIgnored) {
      input.keys = repositoryKeys(codeRoot)
      if (input.keys.length > 0) {
        try {
          input.registry = readRegistry()
        } catch (error) {
          input.registryError = `${registryPath()} (${error.message})`
        }
        if (!hasProjectConfig) {
          const candidates = input.keys.filter((key) => Object.hasOwn(input.registry ?? {}, key)).map((key) => input.registry[key])
          input.states = Object.fromEntries(candidates.map((path) => [path, companionState(path)]))
        }
      }
    }
    return { ...decideRoots(input), codeRoot }
  } catch (error) {
    // A project that holds atelier stays a project: nothing blocks, the failure is the registry's.
    if (hasProjectConfig) {
      return { mode: 'project', codeRoot, atelierRoot: codeRoot, problem: null, ignoredCompanion: null, registryError: error.message }
    }
    return { mode: 'companion', codeRoot, atelierRoot: null, problem: `Compagnon illisible : ${error.message}`, ignoredCompanion: null, registryError: null }
  }
}
