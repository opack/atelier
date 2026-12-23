// State of a repository as the skills read it (`atelier repo-state --json`). Pure functions: no access to the disk or git.

// State of the configuration of the companion: `onDisk` (the file exists), `tracked` (git tracks it),
// `status` (its two-letter `git status --porcelain` code, '' when git reports nothing).
// → 'missing' (not on disk), 'new' (never committed: untracked or only added), 'modified' (differs from HEAD) or 'unchanged'.
export function configState({ onDisk, tracked, status }) {
  if (!onDisk) return 'missing'
  if (!tracked || status.startsWith('A') || status === '??') return 'new'
  return status.trim() === '' ? 'unchanged' : 'modified'
}
