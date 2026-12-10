// Companion repository (FEAT-52): the registry file and the resolution of the two roots of a command.
// Imports nothing from cli/common.mjs (which calls resolveRoots): git is run here directly.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { configFile, decideRoots, isWithin, parseRegistry, remoteKey } from '../companion.mjs'

// Where the file system usually ignores the case of paths.
export function ignoresCase() {
  return ['win32', 'darwin'].includes(process.platform)
}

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

// Path as compared between spellings: canonical (links resolved, no trailing slash), without case where
// the file system ignores it; null when it cannot be resolved.
export function comparablePath(path) {
  try {
    const resolved = canonicalPath(path)
    return ignoresCase() ? resolved.toLowerCase() : resolved
  } catch {
    return null
  }
}

// Canonical code root and git root of the code repository, and the git root as the code root writes it
// (derived from the code root when it lies inside, never the physical path of another spelling).
export function repositoryRoots(codeRoot) {
  const toplevel = gitText(codeRoot, ['rev-parse', '--show-toplevel'])
  if (toplevel === null) return null
  const codeCanonical = canonicalPath(codeRoot)
  const rootCanonical = canonicalPath(toplevel)
  const rootLogical = isWithin(rootCanonical, codeCanonical, ignoresCase()) ? resolve(codeRoot, relative(codeCanonical, rootCanonical)) : toplevel
  return { codeCanonical, rootCanonical, rootLogical }
}

// Whether git ignores the folder `canonical` inside the project root `rootCanonical` (both canonical). Any git
// error (a path through a link, a broken repository) counts as not ignored. Works on a path that does not exist.
export function ignoredByGit(rootCanonical, canonical) {
  const rest = relative(rootCanonical, canonical).split(sep).join('/')
  try {
    execFileSync('git', ['check-ignore', '-q', '--', `${rest}/`], { cwd: rootCanonical, stdio: 'ignore' })
    return true
  } catch {
    return false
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
    hasConfig: existsSync(configFile(path)),
    canonical,
  }
}

// The two roots of a command run in `codeRoot`, resolved once (see decideRoots): { mode, codeRoot,
// atelierRoot, problem, ignoredCompanion }. `withIgnored`: in a project that holds atelier, also
// read the registry to name the companion registered for its remotes (only status and the session
// start need it); a registry that cannot be read then blocks nothing.
export function resolveRoots(codeRoot, { withIgnored = false } = {}) {
  const hasProjectConfig = existsSync(configFile(codeRoot))
  const input = { codeRoot, hasProjectConfig, ignoreCase: ignoresCase() }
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
          if (candidates.length > 0) {
            input.repository = repositoryRoots(codeRoot)
            for (const state of Object.values(input.states)) {
              if (input.repository && state.canonical && isWithin(input.repository.rootCanonical, state.canonical, ignoresCase()) && state.canonical !== input.repository.rootCanonical) {
                state.ignored = ignoredByGit(input.repository.rootCanonical, state.canonical)
              }
            }
          }
        }
      }
    }
    return { ...decideRoots(input), codeRoot }
  } catch (error) {
    // Reached when a path of the code repository cannot be resolved (canonicalPath in repositoryRoots may
    // throw EACCES or ELOOP): the reason is returned as a problem instead of crashing the command.
    // A project that holds atelier stays a project: nothing blocks, the failure is the registry's.
    if (hasProjectConfig) {
      return { mode: 'project', codeRoot, atelierRoot: codeRoot, problem: null, ignoredCompanion: null, registryError: error.message }
    }
    return { mode: 'companion', codeRoot, atelierRoot: null, problem: `Compagnon illisible : ${error.message}`, ignoredCompanion: null, registryError: null, companionPaths: [] }
  }
}

// The remote keys under which the folder `directory` is registered as a companion (empty when it is
// not one, or when the registry cannot be read). Recognized by canonical path, with or without remote.
export function registeredAsCompanion(directory) {
  let entries
  let here
  try {
    entries = readRegistry()
    here = canonicalPath(directory)
  } catch {
    return []
  }
  return Object.keys(entries).filter((key) => {
    try {
      return isAbsolute(entries[key]) && canonicalPath(entries[key]) === here
    } catch {
      return false
    }
  })
}
