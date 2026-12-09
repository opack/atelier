// Merge commit of a work item and comparison of a branch's content with it (pure; the git reads are
// in cli/merge-commit.mjs). FEAT-90 reuses the search of the merge commit.

import { FIXED_NAMES, parseFrontMatter } from './common.mjs'
import { workItemIdFromDirectoryName } from './identifiers.mjs'

// Commits printed by `git log -z --raw --no-renames --no-abbrev` with the format `%x01%H %P`, newest
// first: [{ hash, parents, changes: [{ status, blob, modes, path }] }]. `blob` is the one after
// the change (all zeros for a deletion; for a combined merge, those of the result); `modes` are all the
// modes of the change (the source ones then the arrival one), so that a deleted submodule is known. A change is a token
// starting with `:` followed by its path; the separator between the header and the changes differs
// between a simple commit (`\0\n`) and a merge commit (`\0\0`), so any other token is skipped.
export function parseHistory(output) {
  return output.split('\x01').slice(1).map((chunk) => {
    const [header, ...rest] = chunk.split('\0')
    const [hash, ...parents] = header.trim().split(' ')
    const tokens = rest.map((token) => token.replace(/^\n/, ''))
    const changes = []
    for (let index = 0; index < tokens.length; index += 1) {
      if (!tokens[index].startsWith(':')) {
        continue
      }
      // `:m m sha sha S` (one parent) or `::m m m sha sha sha SS` (combined merge): one source mode per
      // parent, the result mode, one blob per parent and the result blob, then the status.
      const colons = tokens[index].match(/^:+/)[0].length
      const fields = tokens[index].slice(colons).split(' ')
      const path = tokens[index + 1]
      index += 1
      if (path) {
        changes.push({ status: fields.at(-1), blob: fields.at(-2), modes: fields.slice(0, colons + 1), path })
      }
    }
    return { hash, parents, changes }
  })
}

// Identifier of the work item whose `spec.md` the path is (`docs/work-items/FEAT-1-x/spec.md`,
// whatever the directory is called after the identifier), null for any other path.
export function specWorkItemId(path, workItemsDir = FIXED_NAMES.workItemsDir) {
  if (!path.startsWith(`${workItemsDir}/`)) {
    return null
  }
  const [directory, name, ...others] = path.slice(workItemsDir.length + 1).split('/')
  return name === FIXED_NAMES.spec && others.length === 0 ? workItemIdFromDirectoryName(directory) : null
}

// Blobs of the specs of the wanted work items written by the commits (a deletion writes none).
export function specBlobs(commits, ids, workItemsDir) {
  const wanted = new Set(ids)
  const blobs = commits.flatMap(({ changes }) => changes
    .filter(({ status, path }) => status !== 'D' && wanted.has(specWorkItemId(path, workItemsDir)))
    .map(({ blob }) => blob))
  return [...new Set(blobs)]
}

export const isDoneSpec = (text) => parseFrontMatter(text).data.status === 'done'

// Merge commit of each wanted work item: the first commit of the history, following the first
// parent, where its spec is `done`. `commits` come newest first; `doneBlobs` is the set of blobs
// whose spec is `done`. A commit whose parent is unknown (boundary of a shallow history, `shallow`)
// proves nothing, as the work item may have been done before it: the work item is then null for
// good. Map id → hash, null when not found.
export function findMergeCommits({ commits, ids, doneBlobs, shallow, workItemsDir }) {
  const wanted = new Set(ids)
  const found = new Map(ids.map((id) => [id, null]))
  const settled = new Set()
  for (const { hash, parents, changes } of [...commits].reverse()) {
    const boundary = shallow && parents.length === 0
    for (const { status, blob, path } of changes) {
      const id = specWorkItemId(path, workItemsDir)
      if (status !== 'D' && wanted.has(id) && !settled.has(id) && doneBlobs.has(blob)) {
        settled.add(id)
        found.set(id, boundary ? null : hash)
      }
    }
  }
  return found
}

// Merge bases printed by `git rev-parse <a>...<b> …`: for each pair, its two tips then one
// `^<base>` line per merge base, none when the histories share no commit. First base of each pair,
// null when there is none.
export function parseMergeBases(output, count) {
  const bases = []
  const lines = output.split('\n').filter(Boolean)
  for (let index = 0; bases.length < count && index < lines.length;) {
    index += 2
    const found = []
    for (; index < lines.length && lines[index].startsWith('^'); index += 1) {
      found.push(lines[index].slice(1))
    }
    bases.push(found[0] ?? null)
  }
  return bases
}

// Paths that `git cat-file --batch-check` cannot be asked about, computed once: a line break would shift
// the answers and a carriage return is not safe on the line; a submodule (in any mode of a change, even
// a deletion) has its commit in another repository; a name that is not UTF-8 is read with the
// replacement character U+FFFD, which is not the name that git knows.
function unreadablePaths(commits) {
  const unreadable = new Set()
  for (const { changes } of commits) {
    for (const { path, modes } of changes) {
      if (/[\n\r\uFFFD]/.test(path) || modes.includes('160000')) {
        unreadable.add(path)
      }
    }
  }
  return unreadable
}

// Paths touched by the commits (both paths of a renaming count), sorted, without duplicates.
const touchedPaths = (commits) => [...new Set(commits.flatMap(({ changes }) => changes.map(({ path }) => path)))].sort()

// Paths whose blob can be compared: the touched paths except those that cat-file cannot read.
export const comparablePaths = (commits) => {
  const unreadable = unreadablePaths(commits)
  return touchedPaths(commits).filter((path) => !unreadable.has(path))
}

// Files touched by the commits of a branch (`commits`, as parseHistory gives them) whose content differs
// between the last commit of the branch (`branchBlobs`) and the merge commit (`mergeBlobs`): blob of each
// comparable path (see comparablePaths), null when absent, an absence being a value. A path that cat-file
// cannot read always counts as differing. Sorted, without duplicates.
export function differingFiles(commits, branchBlobs, mergeBlobs) {
  const unreadable = unreadablePaths(commits)
  return touchedPaths(commits).filter((path) => unreadable.has(path) || (branchBlobs.get(path) ?? null) !== (mergeBlobs.get(path) ?? null))
}
