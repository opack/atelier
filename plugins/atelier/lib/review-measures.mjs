// What the reviewer measures instead of asking git itself (ADR 0026): size of the files touched since the
// base of the review, merges made on the branch since. Pure functions: no access to the disk or git.

// A file past this many lines is too big (the same limit as the split of the modules).
export const LINE_LIMIT = 400

const STATUSES = { A: 'added', M: 'modified', T: 'modified', D: 'deleted', R: 'renamed' }

// Markdown and JSON files are documents or data, not measured.
export function isMeasured(path) {
  return !/\.(md|json)$/i.test(path)
}

// Entries of `git diff --name-status -z -M`: { path, previousPath, status }, sorted by path, unmeasured and
// unknown statuses (unmerged, copies) left out.
export function parseNameStatus(output) {
  const fields = output.split('\0')
  const entries = []
  for (let i = 0; i < fields.length && fields[i]; ) {
    const status = STATUSES[fields[i][0]]
    const renamed = fields[i][0] === 'R' || fields[i][0] === 'C'
    const previousPath = renamed ? fields[i + 1] : null
    const path = fields[renamed ? i + 2 : i + 1]
    i += renamed ? 3 : 2
    if (status && isMeasured(path)) entries.push({ path, previousPath: status === 'renamed' ? previousPath : null, status })
  }
  return entries.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
}

// Paths of the binary files in `git diff --numstat -z -M` output (git prints `-` for both counts of a binary):
// the new path for a rename, which comes as `-\t-\t\0old\0new\0`.
export function parseBinaryPaths(output) {
  const fields = output.split('\0')
  const binary = new Set()
  for (let i = 0; i < fields.length && fields[i]; ) {
    const [added, deleted, path] = fields[i].split('\t')
    const renamed = path === ''
    if (added === '-' && deleted === '-') binary.add(renamed ? fields[i + 2] : path)
    i += renamed ? 3 : 1
  }
  return binary
}

// Lines of a text counted like `wc -l`: the line breaks.
export function countLines(text) {
  let count = 0
  for (let at = text.indexOf('\n'); at >= 0; at = text.indexOf('\n', at + 1)) count++
  return count
}

// 'crosses-limit' (from the limit or fewer to more), 'grows-over-limit' (more lines while it already had
// more than the limit), null otherwise.
export function sizeVerdict(linesAtBase, linesAtHead) {
  if (linesAtHead <= LINE_LIMIT) return null
  if (linesAtBase <= LINE_LIMIT) return 'crosses-limit'
  return linesAtHead > linesAtBase ? 'grows-over-limit' : null
}

// The files of the report from the entries of the diff and the lines counted at both ends (by path).
export function measuredFiles(entries, linesAtBaseOf, linesAtHeadOf) {
  return entries.map((entry) => {
    const linesAtBase = entry.status === 'added' ? 0 : linesAtBaseOf(entry.previousPath ?? entry.path)
    const linesAtHead = entry.status === 'deleted' ? 0 : linesAtHeadOf(entry.path)
    return { ...entry, linesAtBase, linesAtHead, size: sizeVerdict(linesAtBase, linesAtHead) }
  })
}

// Merges from `git log --first-parent --merges --reverse --format=%H%x00%P%x00%s%x00` lines (one record
// per line, fields separated by NUL): { commit, parents (second one first), subject }.
export function parseMergeLog(output) {
  return output.split('\n').filter(Boolean).map((line) => {
    const [commit, parents, subject] = line.split('\0')
    return { commit, secondParent: parents.split(' ')[1], subject }
  })
}

// Origin of a merge: 'default-branch' when its second parent is reachable from the default branch, 'other'
// otherwise, null when the default branch is unknown (`reachable` is null).
export function mergeOrigin(secondParent, reachable) {
  if (!reachable) return null
  return reachable(secondParent) ? 'default-branch' : 'other'
}
