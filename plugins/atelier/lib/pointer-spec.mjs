// What `atelier use` writes in a spec (`branch:`) and what to do with the spec afterwards.
// Pure functions: no access to the disk, git or the environment.

import { parseFrontMatter } from './common.mjs'

// Why `branch: <branch>` would not be read back as `branch` from the spec text (null when it would):
// a `#` (comment), a trailing quote or a duplicated `branch:` line change the value read.
export function branchHeaderProblem(text, branch) {
  if (parseFrontMatter(text).data.branch === branch) {
    return null
  }
  return `le nom de la branche « ${branch} » ne se relirait pas dans « branch: » de la spec (caractère spécial ou ligne branch: en double) : rien n’a été écrit.`
}

// Text of a spec with `branch: <branch>` in its header: the existing line replaced, else a line added
// at the end of the header. The rest is kept byte for byte, line endings included (mixed LF/CRLF),
// which is why this does not use setFrontMatterValues (it rewrites every separator as LF).
// null when the spec has no header.
export function withBranchHeader(text, branch) {
  const match = text.match(/^---(\r?\n)([\s\S]*?)(\r?\n)---/)
  if (!match) {
    return null
  }
  const [whole, , header, newline] = match
  const lines = header.split(/\r?\n/)
  const index = lines.findIndex((line) => line.startsWith('branch:'))
  const updated = index >= 0 ? lines.map((line, position) => (position === index ? `branch: ${branch}` : line)) : [...lines, `branch: ${branch}`]
  const separators = header.match(/\r?\n/g) ?? []
  const joined = updated.reduce((result, line, position) => result + (position > 0 ? (separators[position - 1] ?? newline) : '') + line, '')
  return `---${match[1]}${joined}${newline}---${text.slice(whole.length)}`
}

// What to do with a spec after `atelier use`: { commit, reason }. `commit` is no (nothing to commit), yes
// (only the `branch:` header differs: commit it without asking) or ask (ask the user first). `reason`:
// untracked (HEAD does not hold the spec), unchanged, branch-only or other-lines. The caller has git judge,
// with its filters (line endings, `core.autocrlf`): `inHead` (HEAD holds the spec), `unchanged` (the file on disk
// is, once filtered, the blob of HEAD), `branchOnly` (it is, once filtered, the blob of HEAD with the `branch:`
// line of the disk written in: see `withBranchHeader`).
export function specCommitDecision({ inHead, unchanged, branchOnly }) {
  if (!inHead) return { commit: 'ask', reason: 'untracked' }
  if (unchanged) return { commit: 'no', reason: 'unchanged' }
  return branchOnly ? { commit: 'yes', reason: 'branch-only' } : { commit: 'ask', reason: 'other-lines' }
}
