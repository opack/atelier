// Shared input / output of the atelier CLI: project root, configuration, git, standard input.

import { execFileSync, spawnSync } from 'node:child_process'
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_CONFIG, parseBatchCheck, parseCatFileBatch, parsePorcelainPaths, parsePorcelainPathsWithSources, toProjectRelativePath } from '../common.mjs'
import { configFile } from '../companion.mjs'
import { remoteEnvironment } from '../remote.mjs'
import { ignoresCase, resolveRoots } from './companion-roots.mjs'

// ---------- Project and configuration ----------

export function findProjectRoot(startDirectory = process.cwd()) {
  if (process.env.CLAUDE_PROJECT_DIR) {
    return process.env.CLAUDE_PROJECT_DIR
  }
  try {
    return execFileSync('git', ['rev-parse', '--show-toplevel'], {
      cwd: startDirectory,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return startDirectory
  }
}

export function configPath(projectRoot) {
  return configFile(projectRoot)
}

// The roots of the command and its configuration (see resolveRoots): `config` is null when atelier
// is silent here (not installed, no companion) and also when the companion is unusable (`roots.problem`).
// The configuration is the one of the atelier root (the companion's in companion mode) and carries
// `mode` and `atelierRoot`; the code root stays the `projectRoot` every function receives.
export function resolveConfig(projectRoot, options = {}) {
  const roots = resolveRoots(projectRoot, options)
  if (roots.mode === null || roots.problem) {
    return { roots, config: null }
  }
  const path = configPath(roots.atelierRoot)
  let userConfig
  try {
    userConfig = JSON.parse(readFileSync(path, 'utf8'))
  } catch (error) {
    // A broken project configuration keeps failing the command; a broken companion one makes it unusable.
    if (roots.mode === 'project') throw error
    return { roots: { ...roots, problem: `La configuration du compagnon (${path}) est illisible : ${error.message}` }, config: null }
  }
  // Paths are compared without case where the file system usually ignores it.
  const ignoreCase = ignoresCase()
  const config = { ...DEFAULT_CONFIG, ignoreCase, ...userConfig, mode: roots.mode, atelierRoot: roots.atelierRoot }
  // In companion mode `freePaths` holds only what the companion declared: the defaults (docs/, README.md...)
  // suit the project that holds atelier, not the client's code, and the companion's own files are free anyway.
  if (roots.mode === 'companion') config.freePaths = Array.isArray(userConfig.freePaths) ? userConfig.freePaths : []
  return { roots, config }
}

// Returns null when atelier is not installed in the project: every hook then stays silent.
export function loadConfig(projectRoot) {
  return resolveConfig(projectRoot).config
}

// ---------- Git output and plugin root ----------

// Time limit of a git call that reaches a remote.
export const PUSH_LIMIT_MS = 8000

// Environment of a git command that reaches a remote without ever prompting: the rule is `remoteEnvironment`
// (lib/remote.mjs). core.sshCommand is read only when GIT_SSH_COMMAND does not take precedence, from the configuration
// of `directory` (local one included), which a manual `git clone` would not do for the project's configuration:
// intended (same forge, same key).
export function remoteEnv(directory, { bounded = false } = {}) {
  const env = process.env
  const configuredSshCommand = env.GIT_SSH_COMMAND ? null : gitOutput(directory, ['config', '--get', 'core.sshCommand'])
  return remoteEnvironment({ env, configuredSshCommand, bounded })
}

// Runs git without a prompt; stdin ignored unless `input` is given.
export function runGit(directory, gitArguments, { env = {}, timeout, input, maxBuffer } = {}) {
  return spawnSync('git', gitArguments, { cwd: directory, encoding: 'utf8', input, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'], env: { ...process.env, ...env }, timeout, maxBuffer, killSignal: 'SIGKILL' })
}

export function gitOutput(projectRoot, gitArguments) {
  try {
    return execFileSync('git', gitArguments, {
      cwd: projectRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return null
  }
}

const pluginRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..')

// Text of the template `name` in `language`: the French templates are at the root of templates/, the
// others in the folder of their language.
export function readTemplate(name, language) {
  const folder = language === 'fr' ? [] : [language]
  return readFileSync(join(pluginRoot, 'templates', ...folder, name), 'utf8')
}

// ---------- Helpers ----------

// Configuration of the command (null without atelier here), or the end of the command with the
// reason of an unusable companion.
export function loadConfigOrFail(projectRoot) {
  const { config, roots } = resolveConfig(projectRoot)
  if (roots.problem) {
    console.error(roots.problem)
    process.exit(1)
  }
  return config
}

export function requireConfig(projectRoot) {
  const { config, roots } = resolveConfig(projectRoot)
  if (roots.problem) {
    console.error(roots.problem)
    process.exit(1)
  }
  if (!config) {
    console.error('atelier n’est pas installé dans ce projet (pas de .claude/atelier.json). Lance /atelier:init.')
    process.exit(1)
  }
  return config
}

export function readStandardInput() {
  try {
    return JSON.parse(readFileSync(0, 'utf8') || '{}')
  } catch {
    return {}
  }
}

// Writes `value` as JSON through a temporary file renamed over `path`, so that a reader in parallel never
// reads half a file. Removes the temporary file and throws when either step fails.
export function writeJsonAtomically(path, value) {
  const temporary = `${path}.${process.pid}.tmp`
  try {
    writeFileSync(temporary, JSON.stringify(value, null, 2))
    renameSync(temporary, path)
  } catch (error) {
    rmSync(temporary, { force: true })
    throw error
  }
}

export function today() {
  return new Date().toISOString().slice(0, 10)
}

// ---------- Git and working tree ----------

export function git(projectRoot, gitArguments) {
  return gitRaw(projectRoot, gitArguments).trim()
}

// Untrimmed output: `git status --porcelain` lines start with a significant space. `input`: given on stdin.
export function gitRaw(projectRoot, gitArguments, { encoding = 'utf8', input } = {}) {
  return execFileSync('git', gitArguments, { cwd: projectRoot, encoding, input, stdio: [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 })
}

// File list printed by a git command run with -z (NUL-separated, never quoted).
export function gitPaths(projectRoot, gitArguments) {
  return gitRaw(projectRoot, gitArguments).split('\0').filter(Boolean)
}

// Whether a git object or ref exists: false when git says it does not, an error for anything else.
export function gitObjectExists(projectRoot, name) {
  const result = spawnSync('git', ['rev-parse', '--verify', '--quiet', name], { cwd: projectRoot, encoding: 'utf8' })
  if (result.status === 0) {
    return true
  }
  if (result.status === 1 && !result.stderr?.trim()) {
    return false
  }
  throw new Error(result.error?.message || result.stderr?.trim() || `git rev-parse ${name}`)
}

// Text of a file as committed in `commit` (HEAD by default), or null when it is absent from that
// commit (or there is no commit yet). The path is resolved without case first, as the file
// system may ignore it.
export function committedFileText(projectRoot, relativePath, commit = 'HEAD') {
  if (!gitObjectExists(projectRoot, `${commit}^{commit}`)) {
    return null
  }
  const candidates = gitPaths(projectRoot, ['ls-files', '-z', `--with-tree=${commit}`, '--', `:(icase,literal)${relativePath}`])
  const path = candidates.find((candidate) => candidate === relativePath) ?? candidates[0]
  if (!path || !gitObjectExists(projectRoot, `${commit}:${path}`)) {
    return null
  }
  return gitRaw(projectRoot, ['show', `${commit}:${path}`])
}

// Objects requested through `git cat-file --batch` (requests on stdin, so no command line limit).
export function catFileBatch(projectRoot, requests) {
  if (!requests.length) {
    return []
  }
  const result = spawnSync('git', ['cat-file', '--batch'], { cwd: projectRoot, input: `${requests.join('\n')}\n`, maxBuffer: 256 * 1024 * 1024 })
  if (result.status !== 0) {
    throw new Error(result.error?.message || result.stderr?.toString().trim() || 'git cat-file')
  }
  return parseCatFileBatch(result.stdout)
}

// Objects named by `git cat-file --batch-check` (requests on stdin): the ids found, null for a
// missing one, in the order of the requests.
export function catFileBatchCheck(projectRoot, requests) {
  if (!requests.length) {
    return []
  }
  const result = spawnSync('git', ['cat-file', '--batch-check'], { cwd: projectRoot, encoding: 'utf8', input: `${requests.join('\n')}\n`, maxBuffer: 256 * 1024 * 1024 })
  if (result.status !== 0) {
    throw new Error(result.error?.message || result.stderr?.trim() || 'git cat-file')
  }
  return parseBatchCheck(result.stdout)
}

// Files changed in the working tree (uncommitted, including untracked).
export function uncommittedFiles(projectRoot) {
  return parsePorcelainPaths(gitRaw(projectRoot, ['status', '--porcelain', '-z', '--untracked-files=all']))
}

// Same, a rename or copy giving its source and its destination.
export function uncommittedPathsWithSources(projectRoot) {
  return parsePorcelainPathsWithSources(gitRaw(projectRoot, ['status', '--porcelain', '-z', '--untracked-files=all']))
}

export function isAncestor(projectRoot, commit, of) {
  const ancestry = spawnSync('git', ['merge-base', '--is-ancestor', commit, of], { cwd: projectRoot, encoding: 'utf8' })
  if (ancestry.status === 0 || ancestry.status === 1) {
    return ancestry.status === 0
  }
  throw new Error(ancestry.error?.message || ancestry.stderr?.trim() || 'git merge-base')
}

// Whether `commit` exists and is an ancestor of HEAD; an error for anything git cannot answer.
export function isAncestorOfHead(projectRoot, commit) {
  if (!gitObjectExists(projectRoot, `${commit}^{commit}`)) {
    return false
  }
  return isAncestor(projectRoot, commit, 'HEAD')
}

// Project-relative path of a file of the work item directory, as git lists it.
export function workItemFilePath(projectRoot, workItem, name) {
  return toProjectRelativePath(projectRoot, join(workItem.directory, name))
}

export function samePath(config, file, other) {
  return config.ignoreCase ? file.toLowerCase() === other.toLowerCase() : file === other
}
