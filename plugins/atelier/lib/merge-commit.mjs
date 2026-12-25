// Merge commit of a work item and comparison of a branch's content with it (pure; the git reads are
// in cli/merge-commit.mjs). The history of the overview reuses the search of the merge commit.

import { FIXED_NAMES, parseFrontMatter } from './common.mjs'
import { workItemIdFromDirectoryName } from './identifiers.mjs'

// Commits printed by `git log -z --raw --no-renames --no-abbrev` with the format `%x01%H %P`, newest
// first: [{ hash, parents, changes: [{ status, blob, modes, path }] }]. `blob` is the one after
// the change (all zeros for a deletion; for a combined merge, those of the result); `modes` are all the
// modes of the change (the source ones then the arrival one), so that a deleted submodule is known.
// The output is read by position over its NUL-separated tokens: a header token starts with `\x01`
// (`%H %P`) and opens a commit, a change token starts with `:` and is followed by its path token, any
// other token (empty) is skipped. Git puts a line break before the first change of a simple commit; it
// is removed from the header and change tokens only, never from a path, which is taken as it is (it may
// contain `\x01`, `:` or a line break).
export function parseHistory(output) {
  const tokens = output.split('\0')
  const commits = []
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index].replace(/^\n/, '')
    if (token.startsWith('\x01')) {
      const [hash, ...parents] = token.slice(1).trim().split(' ')
      commits.push({ hash, parents, changes: [] })
    } else if (token.startsWith(':') && commits.length) {
      // `:m m sha sha S` (one parent) or `::m m m sha sha sha SS` (combined merge): one source mode per
      // parent, the result mode, one blob per parent and the result blob, then the status.
      const colons = token.match(/^:+/)[0].length
      const fields = token.slice(colons).split(' ')
      const path = tokens[index + 1]
      index += 1
      if (path) {
        commits.at(-1).changes.push({ status: fields.at(-1), blob: fields.at(-2), modes: fields.slice(0, colons + 1), path })
      }
    }
  }
  return commits
}

// Work item and file name of a file placed directly in a work item directory, whatever the directory
// is called after the identifier (`docs/work-items/FEAT-1-x/spec.md`), null for any other path.
export function workItemDocument(path, workItemsDir = FIXED_NAMES.workItemsDir) {
  if (!path.startsWith(`${workItemsDir}/`)) {
    return null
  }
  const [directory, name, ...others] = path.slice(workItemsDir.length + 1).split('/')
  const id = name && others.length === 0 ? workItemIdFromDirectoryName(directory) : null
  return id ? { id, name } : null
}

// Identifier of the work item whose `spec.md` the path is, null for any other path.
function specWorkItemId(path, workItemsDir) {
  const document = workItemDocument(path, workItemsDir)
  return document?.name === FIXED_NAMES.spec ? document.id : null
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

// Merge bases printed by `git rev-parse <a>...<b> … <c>^{commit} …`: for each of the `count` pairs, its
// two tips then one `^<base>` line per merge base (none when the histories share no commit), then the
// full hashes of the commits (their number is independent of `count`). `bases` is the first base of each
// pair, null when there is none; `commits` the lines that follow the `count` pairs, the full hashes.
export function parseMergeBases(output, count) {
  const bases = []
  const lines = output.split('\n').filter(Boolean)
  let index = 0
  while (bases.length < count && index < lines.length) {
    index += 2
    const found = []
    for (; index < lines.length && lines[index].startsWith('^'); index += 1) {
      found.push(lines[index].slice(1))
    }
    bases.push(found[0] ?? null)
  }
  return { bases, commits: lines.slice(index) }
}

// Paths of the commits of a branch, computed once: `touched` (both paths of a renaming count; sorted,
// without duplicates), `unreadable` (those that `git cat-file --batch-check` cannot be asked about: a
// line break would shift the answers and a carriage return is not safe on the line; a submodule, in any
// mode of a change even a deletion, has its commit in another repository; a name that is not UTF-8 is
// read with the replacement character U+FFFD, which is not the name that git knows) and `comparable`
// (touched and readable, whose blob can be compared).
export function branchPaths(commits) {
  const changes = commits.flatMap((commit) => commit.changes)
  const touched = [...new Set(changes.map(({ path }) => path))].sort()
  const unreadable = new Set(changes.filter(({ path, modes }) => /[\n\r\uFFFD]/.test(path) || modes.includes('160000')).map(({ path }) => path))
  return { touched, unreadable, comparable: touched.filter((path) => !unreadable.has(path)) }
}

// Files touched by the commits of a branch whose content differs between the last commit of the branch
// (`branchBlobs`) and the merge commit (`mergeBlobs`): blob of each comparable path,
// null when absent, an absence being a value. `paths` is what branchPaths gives. A path that cat-file
// cannot read always counts as differing. Sorted, without duplicates.
export function differingFiles({ touched, unreadable }, branchBlobs, mergeBlobs) {
  return touched.filter((path) => unreadable.has(path) || (branchBlobs.get(path) ?? null) !== (mergeBlobs.get(path) ?? null))
}
