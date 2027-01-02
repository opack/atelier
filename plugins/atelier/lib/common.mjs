// Shared ground of atelier: configuration defaults, front matter, path rules, reading of git output.
// Pure functions: no access to the disk, git or the environment.

import nodePath, { basename } from 'node:path'

// ---------- Configuration defaults ----------

export const WORK_ITEM_TYPES = ['FEAT', 'FIX', 'REF', 'TEC', 'SPIKE', 'EPIC']

// Fixed names of the work item files, folders and commit prefix and scope: identifiers read by the code, the
// same in every language. The only place where they are written in lib/.
export const FIXED_NAMES = Object.freeze({
  spec: 'spec.md',
  plan: 'plan.md',
  review: 'review.md',
  report: 'report.md',
  decisions: 'decisions.md',
  workItemsDir: 'docs/work-items',
  adrDir: 'docs/adr',
  codeReferencesDir: 'docs/code-references',
  adr: 'adr',
  rejected: 'rejected',
  superseded: 'superseded',
  commitPrefix: 'docs',
  commitScope: 'work-items',
  // Number registry (ADR 0055): its branch, its two counter files, the file of the numbers of a clone waiting to be
  // reserved, and the first word of its commit subjects.
  numberRegistryBranch: 'atelier',
  lastWorkItemId: 'last-work-item-id',
  lastAdrId: 'last-adr-id',
  pendingNumbers: 'atelier-pending-ids',
  reserveWord: 'reserve',
})

export const DEFAULT_CONFIG = {
  workItemsDir: FIXED_NAMES.workItemsDir,
  adrDir: FIXED_NAMES.adrDir,
  branchBase: undefined, // base branch of the project, without the remote; unset: the default branch of git
  checks: [],
  checkTimeoutSeconds: 300,
  // The most passes a reviewer makes over one scope before the agent stops relaunching it by itself (FEAT-150).
  maxReviewPasses: 2,
  // Conventions of branch and commit subject (FEAT-47): templates with variables, null for none.
  branchFormat: '<type>/<ID>-<slug>',
  commitFormat: '<prefix>(<scope>): [<ID>] <description>',
  // Paths editable without a signed work item.
  freePaths: ['docs/**', '.claude/**', 'CLAUDE.md', 'README.md', '.gitignore'],
  // Paths never editable by the agent.
  sensitivePaths: ['.env', '.env.*', '*.pem', '*.key', '**/secrets/**'],
  // Paths considered as tests (test files, fixtures, snapshots).
  testPaths: ['*.test.*', '*.spec.*', '*.snap', '**/__tests__/**', '**/__snapshots__/**', 'test/**', 'tests/**', 'e2e/**'],
}

// A plugin option left unset reaches a skill as the literal placeholder, or empty.
export function isUnsetOption(value) {
  const text = String(value ?? '').trim()
  return text === '' || /^\$\{user_config\.[^}]*\}$/.test(text)
}

// Escapes a text so that a RegExp built from it matches it literally.
export function escapeRegExp(text) {
  return String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// The lines of a Markdown text with code blocks and HTML comment blocks blanked out, so that line
// numbers are kept and an example table in either is not read. As in CommonMark, a fence closes on
// the same character, at least as long, and a comment block starts with `<!--` at the start of a
// line and ends with the line holding `-->`: a `<!--` inside a cell does not hide the rows after it.
export function visibleLines(text) {
  return scanVisibleLines(text).lines
}

// The numbers (from 1) of the lines that `visibleLines` blanks as part of an HTML comment block.
export function commentLineNumbers(text) {
  return scanVisibleLines(text).commentLines
}

// Whether the text ends inside an HTML comment block that is never closed (which hides what follows).
export function hasUnclosedComment(text) {
  return scanVisibleLines(text).unclosedComment
}

// Whether the text ends inside a code block that is never closed (which hides what follows).
export function hasUnclosedCodeBlock(text) {
  return scanVisibleLines(text).unclosedFence
}

// What an unclosed HTML comment or code block of the text hides, as problems (empty when the text is
// well closed); `hidden` completes « il masque … » (`la fin du bilan`).
export function unclosedBlockProblems(text, hidden) {
  const problems = []
  if (hasUnclosedComment(text)) {
    problems.push(`commentaire HTML non refermé (\`<!--\` sans \`-->\`) : il masque ${hidden}.`)
  }
  if (hasUnclosedCodeBlock(text)) {
    problems.push(`bloc de code non refermé (\`\`\` ou ~~~ sans fermeture) : il masque ${hidden}.`)
  }
  return problems
}

function scanVisibleLines(text) {
  let fence = null
  let comment = false
  const commentLines = new Set()
  const lines = String(text ?? '').normalize('NFC').split(/\r?\n/).map((line, index) => {
    if (comment) {
      commentLines.add(index + 1)
      comment = !line.includes('-->')
      return ''
    }
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && !line.trim().slice(marker.length).trim()) {
        fence = null
      }
      return ''
    }
    if (marker) {
      fence = marker
      return ''
    }
    const open = /^ {0,3}<!--/.exec(line)
    if (open) {
      commentLines.add(index + 1)
      comment = !line.slice(open[0].length).includes('-->')
      return ''
    }
    return line
  })
  return { lines, commentLines, unclosedComment: comment, unclosedFence: fence !== null }
}

// ---------- Front matter ----------

export function parseFrontMatter(text) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/)
  if (!match) {
    return { data: {}, body: text }
  }
  const data = {}
  for (const line of match[1].split(/\r?\n/)) {
    // As in YAML, `#` opens a comment only at the start of the value or after a space:
    // `branch: fix/#12-x` keeps its `#`.
    const keyValue = line.match(/^([A-Za-z_][\w-]*):\s*(.*?)\s*$/)
    if (keyValue) {
      data[keyValue[1]] = keyValue[2].replace(/(^|\s+)#.*$/, '').replace(/^["']|["']$/g, '')
    }
  }
  return { data, body: text.slice(match[0].length) }
}

// Updates (or adds) keys in an existing front matter block, keeping everything else intact.
export function setFrontMatterValues(text, values) {
  const match = text.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!match) {
    const lines = Object.entries(values).map(([key, value]) => `${key}: ${value}`)
    return `---\n${lines.join('\n')}\n---\n\n${text}`
  }
  let lines = match[1].split(/\r?\n/)
  for (const [key, value] of Object.entries(values)) {
    const index = lines.findIndex((line) => line.startsWith(`${key}:`))
    if (index >= 0) {
      lines[index] = `${key}: ${value}`
    } else {
      lines = [...lines, `${key}: ${value}`]
    }
  }
  return `---\n${lines.join('\n')}\n---${text.slice(match[0].length)}`
}

// ---------- Text ----------

// A date written YYYY-MM-DD that exists in the calendar.
export function isRealDate(date) {
  const parsed = new Date(`${date}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

// ---------- Paths and tool edits ----------

function globToRegExp(pattern) {
  const escaped = pattern
    .split('**')
    .map((part) => part.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*').replace(/\?/g, '[^/]'))
    .join('.*')
  return new RegExp(`^${escaped}$`)
}

export function matchesAny(relativePath, patterns, ignoreCase = false) {
  if (ignoreCase) {
    return matchesAny(relativePath.toLowerCase(), patterns.map((pattern) => pattern.toLowerCase()))
  }
  const name = basename(relativePath)
  return patterns.some((pattern) => {
    const prefix = pattern.slice(0, -3)
    if (pattern.endsWith('/**') && !prefix.includes('*')) {
      return relativePath === prefix || relativePath.startsWith(`${prefix}/`)
    }
    if (pattern.startsWith('**/') && matchesAny(relativePath, [pattern.slice(3)])) {
      return true
    }
    const regExp = globToRegExp(pattern)
    return pattern.includes('/') ? regExp.test(relativePath) : regExp.test(name)
  })
}

// Root of the work item documents: the companion repository in companion mode, else the project.
// `config` is the resolved configuration (see loadConfig), which may carry no `atelierRoot`.
export function atelierRootOf(projectRoot, config) {
  return config?.atelierRoot ?? projectRoot
}

// Path of a file relative to the project, with forward slashes, or null when the file is
// outside the project (including another drive on Windows).
export function toProjectRelativePath(projectRoot, filePath, pathApi = nodePath) {
  const relativePath = pathApi.relative(projectRoot, filePath)
  if (relativePath === '..' || relativePath.startsWith(`..${pathApi.sep}`) || pathApi.isAbsolute(relativePath)) {
    return null
  }
  return relativePath.split(pathApi.sep).join('/')
}

// Path of a work item document relative to the project, or null in companion mode: the documents
// then live in the companion repository, even one placed inside the project's tree.
export function projectDocumentPath(projectRoot, config, filePath, pathApi = nodePath) {
  return config.mode === 'companion' ? null : toProjectRelativePath(projectRoot, filePath, pathApi)
}

// A rename or copy is followed by its original path, kept after its destination when
// `keepSources` is true, skipped otherwise.
function porcelainPaths(output, keepSources) {
  const entries = output.split('\0')
  const paths = []
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index]
    if (entry.length < 4) {
      continue
    }
    paths.push(entry.slice(3))
    if (/[RC]/.test(entry.slice(0, 2))) {
      index += 1
      if (keepSources && entries[index]) {
        paths.push(entries[index])
      }
    }
  }
  return paths
}

// Paths listed by `git status --porcelain -z`: NUL-separated and never quoted, so non-ASCII
// names come out as they are. The original path of a rename or copy is skipped.
export function parsePorcelainPaths(output) {
  return porcelainPaths(output, false)
}

// Same listing, keeping the original path of a rename or copy after its destination.
export function parsePorcelainPathsWithSources(output) {
  return porcelainPaths(output, true)
}

// Text of a file after an Edit, MultiEdit or Write, with normalized line endings, or null when
// it cannot be known (the edit does not apply, so the tool itself will fail).
export function applyToolEdit(currentText, toolName, toolInput) {
  const unixLines = (text) => String(text ?? '').replace(/\r\n/g, '\n')
  if (toolName === 'Write') {
    return unixLines(toolInput.content)
  }
  const edits = { Edit: [toolInput], MultiEdit: toolInput.edits }[toolName]
  if (!edits || currentText === null) {
    return null
  }
  let text = unixLines(currentText)
  for (const edit of edits) {
    const oldText = unixLines(edit.old_string)
    const newText = unixLines(edit.new_string)
    if (!oldText || !text.includes(oldText)) {
      return null
    }
    text = edit.replace_all ? text.replaceAll(oldText, () => newText) : text.replace(oldText, () => newText)
  }
  return text
}

// ---------- Git output ----------

// Short name of a ref: refs/heads/x → x, refs/remotes/origin/x → origin/x.
export function shortRefName(ref) {
  return ref.replace(/^refs\/(heads|remotes)\//, '')
}

// Name of a remote branch without its remote (`origin/feat/x` → `feat/x`): the name a spec
// declares in `branch:`. Used by `atelier list` (`list-versions.mjs`).
export function withoutRemote(remoteBranch) {
  return remoteBranch.split('/').slice(1).join('/')
}

// Objects printed by `git cat-file --batch`, in the order of the requests: { id, type, content
// (Buffer) } for each object found, null for a missing one.
export function parseCatFileBatch(output) {
  const objects = []
  let offset = 0
  while (offset < output.length) {
    const end = output.indexOf(0x0a, offset)
    if (end < 0) {
      break // truncated output
    }
    const header = output.subarray(offset, end).toString('utf8')
    if (/ (missing|ambiguous)$/.test(header)) {
      objects.push(null)
      offset = end + 1
      continue
    }
    const [id, type, size] = header.split(' ')
    objects.push({ id, type, content: output.subarray(end + 1, end + 1 + Number(size)) })
    offset = end + 1 + Number(size) + 1
  }
  return objects
}

// Ids printed by `git cat-file --batch-check`, in the order of the requests: the id of each object
// found, null for a missing one (`<request> missing`). Any other line (`ambiguous`, `dangling`…) is an
// error: it is never an absence.
export function parseBatchCheck(output) {
  return output
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const found = line.match(/^([0-9a-f]{40,64}) \w+ \d+$/)
      if (found) {
        return found[1]
      }
      if (/ missing$/.test(line)) {
        return null
      }
      throw new Error(`git cat-file --batch-check: unexpected line "${line}"`)
    })
}

// Entries of a raw tree object (`<mode> <name>\0<binary id>`), as { mode, name, id } with a hex id.
// `idLength` is the length in bytes of an object id (20 for SHA-1, 32 for SHA-256).
export function parseTreeEntries(content, idLength = 20) {
  const entries = []
  let offset = 0
  while (offset < content.length) {
    const space = content.indexOf(0x20, offset)
    const nul = content.indexOf(0x00, space)
    entries.push({
      mode: content.subarray(offset, space).toString('utf8'),
      name: content.subarray(space + 1, nul).toString('utf8'),
      id: content.subarray(nul + 1, nul + 1 + idLength).toString('hex'),
    })
    offset = nul + 1 + idLength
  }
  return entries
}

// ---------- Spec status ----------

export const specStatus = (spec) => spec?.data?.status || 'draft'

// ---------- Git log arguments ----------

// Arguments of the `git log` listing the files changed by the work item since `from` up to `to`: its own
// commits, and of a merge commit only its resolution (what differs from the automatic merge), the
// commits of the default branch (`excludedRefs`) left out (`--diff-merges=remerge`). Without any
// ref to exclude, falls back to the caller's former command (`--diff-merges=<fallbackDiffMerges>`
// when given).
export function codeLogArguments({ from, to = 'HEAD', excludedRefs = [], fallbackDiffMerges = null }) {
  const common = ['log', '--name-only', '-z', '--no-renames']
  if (excludedRefs.length) {
    return [...common, '--diff-merges=remerge', '--format=', `${from}..${to}`, ...excludedRefs.map((ref) => `^${ref}`)]
  }
  return [...common, ...(fallbackDiffMerges ? [`--diff-merges=${fallbackDiffMerges}`] : []), '--format=', `${from}..${to}`]
}

// The worktrees of `git worktree list --porcelain -z`: [{ path, branch (short name; null: detached
// HEAD), prunable }], in the order of git (the main worktree first); a bare repository is left out.
export function parseWorktrees(output) {
  const worktrees = []
  let current = null
  for (const field of output.split('\0')) {
    if (field === '') {
      current = null
      continue
    }
    const [key, ...rest] = field.split(' ')
    const value = rest.join(' ')
    if (key === 'worktree') {
      current = { path: value, branch: null, prunable: false, bare: false }
      worktrees.push(current)
    } else if (current && key === 'branch') {
      current.branch = value.replace(/^refs\/heads\//, '')
    } else if (current && key === 'prunable') {
      current.prunable = true
    } else if (current && key === 'bare') {
      current.bare = true
    }
  }
  return worktrees.filter((worktree) => !worktree.bare).map(({ path, branch, prunable }) => ({ path, branch, prunable }))
}
