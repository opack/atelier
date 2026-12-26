// Companion repository (FEAT-52): the registry file and the resolution of the two roots of a command.
// Imports nothing from cli/common.mjs (which calls resolveRoots): git is run here directly.

import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { configFile, decideRoots, insideTree, isWithin, parseRegistry, remoteKey } from '../companion.mjs'
import { gitText, ignoresCase, placementOf, registerProposal, repositoryLayout } from './companion-place.mjs'

export { ignoresCase }

// The user's Claude folder: $CLAUDE_CONFIG_DIR, else ~/.claude.
export function claudeDirectory() {
  return process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude')
}

// In the Claude folder, atelier/companions.json.
export function registryPath() {
  return join(claudeDirectory(), 'atelier', 'companions.json')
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
            const layout = input.repository ? repositoryLayout(input.repository.rootCanonical) : null
            for (const [path, state] of Object.entries(input.states)) {
              if (input.repository && state.canonical) {
                state.placementProblem = placementOf(input.repository, path, state.canonical, layout)
              }
              if (input.repository && !state.exists) {
                state.registerProposal = registerProposal(input.repository, layout)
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

// Whether the companion of `roots` lies strictly inside the project's tree (FEAT-111): the session then
// already reaches it, so the working copy needs no additional directory.
export function companionInTree(roots) {
  if (typeof roots.codeRoot !== 'string' || typeof roots.atelierRoot !== 'string') return false
  return insideTree(canonicalPath(roots.codeRoot), canonicalPath(roots.atelierRoot), ignoresCase())
}
