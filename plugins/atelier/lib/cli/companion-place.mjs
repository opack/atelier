// Placement of a companion relative to the project (FEAT-111): the facts git and the disk give, then the pure rule
// of companion-place.mjs. Imports nothing from cli/companion-roots.mjs, which uses it.

import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { configFile, insideTree } from '../companion.mjs'
import { defaultCompanionPlace, mainCopyOf, placementProblem, reachedThroughLink } from '../companion-place.mjs'

// Where the file system usually ignores the case of paths.
export function ignoresCase() {
  return ['win32', 'darwin'].includes(process.platform)
}

// The trimmed output of a git command run in `directory`; null on any failure.
export function gitText(directory, gitArguments) {
  try {
    return execFileSync('git', gitArguments, { cwd: directory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return null
  }
}

function physical(path) {
  try {
    return realpathSync.native(path)
  } catch {
    return resolve(path)
  }
}

// The path of the folder `canonical` inside the project root `rootCanonical` as a git pathspec: `./` first, so that a
// folder whose name starts with `:` (or any other magic) is a path, never a pathspec. Forward slashes, trailing `/`.
export function pathspec(rootCanonical, canonical) {
  return `./${relative(rootCanonical, canonical).split(sep).join('/')}/`
}

// Whether git ignores the folder `canonical` inside the project root `rootCanonical` (both canonical): true, false,
// or null when git could not say (`check-ignore -q` exits 0 when ignored, 1 when not, anything else is an error).
// Works on a path that does not exist.
export function ignoredByGit(rootCanonical, canonical) {
  try {
    execFileSync('git', ['check-ignore', '-q', '--', pathspec(rootCanonical, canonical)], { cwd: rootCanonical, stdio: 'ignore' })
    return true
  } catch (error) {
    return error.status === 1 ? false : null
  }
}

// Whether git tracks a file inside the folder `canonical` of the project root `rootCanonical`; null on a git error.
// An output too large for the buffer is a long list of tracked files.
function trackedByGit(rootCanonical, canonical) {
  try {
    return execFileSync('git', ['ls-files', '--', pathspec(rootCanonical, canonical)], { cwd: rootCanonical, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 1 << 16 }).trim() !== ''
  } catch (error) {
    return error.code === 'ENOBUFS' ? true : null
  }
}

// The linked working copies written in the administrative folders of `worktreesDirectory`; a folder without its
// pointer file is not a worktree. The pointer `gitdir` may be relative (`--relative-paths`): to its own folder.
function linkedWorktreeRoots(worktreesDirectory) {
  const roots = []
  for (const entry of readdirSync(worktreesDirectory)) {
    const folder = join(worktreesDirectory, entry)
    try {
      roots.push(physical(dirname(resolve(folder, readFileSync(join(folder, 'gitdir'), 'utf8').trim()))))
    } catch {
      // Not a worktree.
    }
  }
  return roots
}

// The git layout of the working copy `rootCanonical`, read once per resolution: { commonDirectory, bare (read lazily),
// linked, linkedWorktrees } (`linkedWorktrees`: every working copy but the main one, this one included when it is linked;
// `linked`: this working copy is one of them); null when git does not answer.
export function repositoryLayout(rootCanonical) {
  const lines = (gitText(rootCanonical, ['rev-parse', '--absolute-git-dir', '--git-common-dir', '--is-bare-repository']) ?? '').split('\n')
  if (lines.length !== 3) return null
  const [gitDirectory, common, bareHere] = lines
  const commonDirectory = physical(resolve(rootCanonical, common))
  const worktreesDirectory = join(commonDirectory, 'worktrees')
  let linkedWorktrees
  try {
    linkedWorktrees = existsSync(worktreesDirectory) ? linkedWorktreeRoots(worktreesDirectory) : []
  } catch {
    return null
  }
  const linked = physical(gitDirectory) !== commonDirectory
  if (linked) linkedWorktrees.push(rootCanonical)
  // `--is-bare-repository` answers false in a linked worktree of a bare repository: ask git from the common directory,
  // which honours `config.worktree` and `include.path`, unlike a read of the shared `config` file. Asked only when read
  // (by `mainCopyOf`, at registration or for a missing companion), so that a resolution costs a single git.
  let bare = linked ? undefined : bareHere === 'true'
  return {
    commonDirectory,
    get bare() {
      bare ??= gitText(commonDirectory, ['rev-parse', '--is-bare-repository']) === 'true'
      return bare
    },
    linked,
    linkedWorktrees,
  }
}

// The farthest ancestor of `written` (itself included) whose canonical path is the project root; null when none.
// The farthest, so that a link of the tree leading to the root (`alias -> .`) is not taken for the root.
function ancestorAtRoot(rootCanonical, written, ignoreCase) {
  const comparable = (path) => (ignoreCase ? path.toLowerCase() : path)
  let found = null
  for (let current = written; ; current = dirname(current)) {
    if (comparable(physical(current)) === comparable(rootCanonical)) found = current
    if (dirname(current) === current) return found
  }
}

// What forbids the companion written `written` (canonical: `canonical`) for the project `repository`
// ({ rootCanonical, rootLogical }), given its git `layout` (null: unknown); null when its place is allowed. Git
// runs only when the folder lies in the tree and is not reached through a link; an error of git is a null fact.
// `assumeIgnored`: the exclusion is about to be laid, so a folder git does not ignore yet is not refused for it.
export function placementOf(repository, written, canonical, layout, { assumeIgnored = false } = {}) {
  const { rootCanonical, rootLogical } = repository
  const ignoreCase = ignoresCase()
  const throughLink = reachedThroughLink({ rootCanonical, base: ancestorAtRoot(rootCanonical, written, ignoreCase), written, canonical, ignoreCase })
  const judged = insideTree(rootCanonical, canonical, ignoreCase) && !throughLink
  return placementProblem({
    root: rootCanonical,
    companion: written,
    canonical,
    rootLogical,
    ignored: judged ? (assumeIgnored || ignoredByGit(rootCanonical, canonical)) : false,
    gitDirectory: layout?.commonDirectory ?? null,
    linkedWorktrees: layout?.linkedWorktrees ?? null,
    tracked: judged ? trackedByGit(rootCanonical, canonical) : false,
    throughLink,
    ignoreCase,
  })
}

// What forbids registering the companion, for the working copy `repository` run from: its own place, and, from a
// linked worktree, the place against the main working copy (the copy itself, `.atelier`, its tracked files, what it
// does not ignore) (OD5). `layout` is the one of `repository`.
export function registrationProblem(repository, written, canonical, layout) {
  const own = placementOf(repository, written, canonical, layout)
  const main = layout?.linked ? mainCopyOf(layout) : null
  if (own !== null || main === null) return own
  return placementOf({ rootCanonical: main, rootLogical: main }, written, canonical, layout)
}

// The `.atelier/companion` of the main working copy when it has the shape of a companion (a git repository with
// `.claude/atelier.json`), to propose to register when the registered one is not found; null otherwise.
export function registerProposal({ rootCanonical, rootLogical }, layout) {
  const main = layout ? mainCopyOf(layout) : null
  if (main === null) return null
  const candidate = defaultCompanionPlace(main === rootCanonical ? rootLogical : main)
  return existsSync(join(candidate, '.git')) && existsSync(configFile(candidate)) ? candidate : null
}
