// Inputs of the `problems` section read from the disk and git: the refs carrying the branches, the
// bypasses of the worktrees and the threshold of the configuration.

import { existsSync, readFileSync } from 'node:fs'
import { relative, sep } from 'node:path'
import { atelierRootOf } from '../common.mjs'
import { parseWorktrees, staleDaysOf } from '../problems.mjs'
import { gitOutput } from './common.mjs'
import { readBranchRefs } from './relations.mjs'
import { bypassPath } from './write-guard.mjs'
import { canonicalPath } from './companion-roots.mjs'

// { refs, worktrees, worktreeRoot, staleDays, warnings } for problemsSection. `branchRefs` are the
// refs already read with the index (those of the atelier root); in a companion the branches and the
// worktrees live in the project repository, which is read here. `worktreeRoot` is the absolute
// directory the paths of the worktrees are relative to: the main worktree of the project, or the
// root of the companion.
export function problemsInputs(projectRoot, config, branchRefs) {
  const companion = config.mode === 'companion'
  const { worktrees, worktreeRoot } = readWorktrees(projectRoot, companion ? atelierRootOf(projectRoot, config) : null)
  return {
    refs: companion ? readBranchRefs(projectRoot) : branchRefs,
    worktrees,
    worktreeRoot,
    ...staleDaysOf(config),
  }
}

// The text of a bypass file; an unreadable one (directory, permissions) gives an empty text, which
// is not JSON and is reported as unreadable.
function readBypassText(file) {
  try {
    return readFileSync(file, 'utf8')
  } catch {
    return ''
  }
}

// The worktrees of the repository of `projectRoot` that are not prunable, each with its path
// relative to `root` (the main worktree when null), `/` separated, its branch and the text of its
// `.atelier/bypass.json` (null without a file). One git call.
function readWorktrees(projectRoot, root) {
  const listed = parseWorktrees(gitOutput(projectRoot, ['worktree', 'list', '--porcelain', '-z']) ?? '')
  const worktreeRoot = canonicalPath(root ?? listed[0]?.path ?? projectRoot)
  const worktrees = listed
    .filter((worktree) => !worktree.prunable && existsSync(worktree.path))
    .map(({ path, branch }) => {
      const file = bypassPath(path)
      return {
        path: relative(worktreeRoot, canonicalPath(path)).split(sep).join('/') || '.',
        branch,
        bypassText: existsSync(file) ? readBypassText(file) : null,
      }
    })
  return { worktrees, worktreeRoot }
}
