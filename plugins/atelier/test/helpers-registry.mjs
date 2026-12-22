// Utilities shared by the tests of the number registry (ADR 0055): a bare repository `origin` holding the branch
// `atelier`, clones of it, the traces of the git commands run, and the file of the pending numbers of a clone.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { FIXED_NAMES } from '../lib/common.mjs'
import { git, makeRepository, temporaryDirectory } from './helpers.mjs'

export const REGISTRY = 'refs/heads/atelier'

// A registry whose counters are at 130 (work items) and 55 (ADR).
export const REGISTRY_COUNTERS = { 'last-work-item-id': '130\n', 'last-adr-id': '55\n' }

// A bare repository `origin` whose default branch main holds atelier's configuration, and a clone of it.
export function registryWorld() {
  const source = makeRepository('main')
  const bare = temporaryDirectory('atelier-registry-origin-')
  git(bare, 'init', '-q', '--bare', '-b', 'main')
  git(source, 'remote', 'add', 'origin', bare)
  git(source, 'push', '-q', 'origin', 'main')
  return { bare, clone: cloneOf(bare) }
}

export function cloneOf(bare) {
  const directory = temporaryDirectory('atelier-registry-clone-')
  git(directory, 'clone', '-q', bare, '.')
  return directory
}

// git with `input` on its standard input.
function gitWithInput(directory, input, ...gitArguments) {
  return execFileSync('git', gitArguments, { cwd: directory, input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim()
}

// Points the branch `atelier` of `bare` at a new commit whose tree holds `files` (name → content): without parent,
// or on top of `parent`.
export function setRegistry(bare, files, { parent = null, subject = 'registre' } = {}) {
  const entries = Object.entries(files).map(([name, content]) => `100644 blob ${gitWithInput(bare, content, 'hash-object', '-w', '--stdin')}\t${name}\n`)
  const tree = gitWithInput(bare, entries.join(''), 'mktree')
  const tip = git(bare, 'commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', subject).trim()
  git(bare, 'update-ref', REGISTRY, tip)
  return tip
}

// Fetches the branch `atelier` of origin into its tracking ref, as a reservation would.
export function trackRegistry(clone) {
  git(clone, 'fetch', '-q', 'origin', `+${REGISTRY}:refs/remotes/origin/atelier`)
}

// Subjects of the commits of the registry, the most recent first.
export function registrySubjects(bare) {
  return git(bare, 'log', '--format=%s', REGISTRY).trim().split('\n')
}

export function refsOf(directory) {
  return git(directory, 'for-each-ref', '--format=%(objectname) %(refname)')
}

// A file where git writes every command it runs (GIT_TRACE), and the arguments of each `git <command>` written there.
export function traceFile() {
  return join(temporaryDirectory('atelier-registry-trace-'), 'trace.log')
}

export function tracedCommands(trace, command) {
  if (!existsSync(trace)) return []
  // `git <command>` followed by a space or by the end of the line: a command run without arguments counts.
  const marker = new RegExp(`trace: built-in: git ${command}(?:\\s|$)`)
  return readFileSync(trace, 'utf8').split(/\r?\n/).flatMap((line) => {
    const match = marker.exec(line)
    if (!match) return []
    const rest = line.slice(match.index + match[0].length).trim()
    return [rest === '' ? [] : rest.split(/\s+/).map((argument) => argument.replace(/^'(.*)'$/, '$1'))]
  })
}

// The file of the pending numbers of the clone `directory`, in its common git directory.
export function pendingNumbersPath(directory) {
  return resolve(directory, git(directory, 'rev-parse', '--git-common-dir').trim(), FIXED_NAMES.pendingNumbers)
}

// The lines of that file, none when it does not exist.
export function pendingLines(directory) {
  const path = pendingNumbersPath(directory)
  return existsSync(path) ? readFileSync(path, 'utf8').split('\n').filter(Boolean) : []
}

export function writePendingNumbers(directory, text) {
  writeFileSync(pendingNumbersPath(directory), text)
}

export function removePendingNumbers(directory) {
  rmSync(pendingNumbersPath(directory), { force: true })
}
