import assert from 'node:assert/strict'
import { rmSync } from 'node:fs'
import { commitFiles, git, makeRepository, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// Shared by the tests of `atelier branches` (FEAT-100): a repository whose local branches cover the
// verdicts that the command reads from git, and the runs of the command.

// Commits everything with `files` written (null deletes a file).
function commitAll(directory, subject, files = {}) {
  commitFiles(directory, files, subject)
}

// A repository pushed to a bare `origin` (reference branch `origin/main`), with the local branches:
// - feat/FEAT-4-bilan-suites: FEAT-4 is read in its name only (`branch: feat/FEAT-4-relations` on
//   main), squashed into main where FEAT-4 becomes done, nothing after: delivered;
// - feat/FEAT-4-retouche: FEAT-4 read in its name, the delivered content plus a commit after the
//   merge that changes src/b.txt: content differs;
// - feat/FEAT-5-x: FEAT-5 signed on main, done on the branch, pushed then deleted from origin ([gone]);
// - feat/FEAT-6-x: FEAT-6 draft on main, pushed, then one commit more than its remote branch;
// - spike/SPIKE-38-essai: SPIKE-38 absent from main;
// - opack/feat-new-work-item and feature/JIRA-123-x: no work item, last commit contained in main;
// - opack/Atelier: no work item, a commit of its own;
// - feat/FEAT-8-x, checked out in the worktree `worktree`; feat/FEAT-9-x, checked out in the worktree
//   `prunableWorktree`, whose folder was removed;
// - main (local default branch, not checked out) and travail (current branch, no work item).
function branchesWorld() {
  const directory = makeRepository('main')
  commitAll(directory, 'chore: base', { 'src/a.txt': 'a0\n', 'src/b.txt': 'b0\n' })
  writeWorkItem(directory, { id: 'FEAT-4', relations: { branch: 'feat/FEAT-4-relations' } })
  writeWorkItem(directory, { id: 'FEAT-5', relations: { branch: '' } })
  writeWorkItem(directory, { id: 'FEAT-6', status: 'draft', relations: { branch: '' } })
  writeWorkItem(directory, { id: 'FEAT-8', relations: { branch: '' } })
  writeWorkItem(directory, { id: 'FEAT-9', relations: { branch: '' } })
  commitAll(directory, 'docs(work-items): chantiers')
  const contained = git(directory, 'rev-parse', 'HEAD').trim()

  git(directory, 'switch', '-q', '-c', 'feat/FEAT-4-bilan-suites')
  commitAll(directory, 'feat: [FEAT-4] code', { 'src/b.txt': 'b1\n', 'src/c.txt': 'c1\n' })
  writeWorkItem(directory, { id: 'FEAT-4', status: 'done', relations: { branch: 'feat/FEAT-4-relations' } })
  commitAll(directory, 'docs(work-items): [FEAT-4] close')
  git(directory, 'switch', '-q', '-c', 'feat/FEAT-4-retouche')
  git(directory, 'switch', '-q', 'main')
  git(directory, 'merge', '--squash', '-q', 'feat/FEAT-4-bilan-suites')
  commitAll(directory, '[FEAT-4] Relations (#4)')
  git(directory, 'switch', '-q', 'feat/FEAT-4-retouche')
  commitAll(directory, 'feat: [FEAT-4] après la fusion', { 'src/b.txt': 'b2\n' })

  const origin = temporaryDirectory('atelier-feat100-origin-')
  git(origin, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', 'origin', origin)

  git(directory, 'switch', '-q', '-c', 'feat/FEAT-5-x', 'main')
  writeWorkItem(directory, { id: 'FEAT-5', status: 'done', relations: { branch: '' } })
  commitAll(directory, 'docs(work-items): [FEAT-5] close')
  git(directory, 'push', '-q', '-u', 'origin', 'feat/FEAT-5-x')
  git(directory, 'push', '-q', 'origin', '--delete', 'feat/FEAT-5-x')

  git(directory, 'switch', '-q', '-c', 'feat/FEAT-6-x', 'main')
  commitAll(directory, 'feat: [FEAT-6] début', { 'src/f.txt': 'f1\n' })
  git(directory, 'push', '-q', '-u', 'origin', 'feat/FEAT-6-x')
  commitAll(directory, 'feat: [FEAT-6] suite non poussée', { 'src/f.txt': 'f2\n' })

  git(directory, 'switch', '-q', '-c', 'spike/SPIKE-38-essai', 'main')
  writeWorkItem(directory, { id: 'SPIKE-38', relations: { branch: '' } })
  commitAll(directory, 'docs(work-items): [SPIKE-38] spec')

  git(directory, 'branch', 'opack/feat-new-work-item', contained)
  git(directory, 'branch', 'feature/JIRA-123-x', contained)
  git(directory, 'switch', '-q', '-c', 'opack/Atelier', 'main')
  commitAll(directory, 'chore: essai', { 'src/o.txt': 'o1\n' })

  git(directory, 'branch', 'feat/FEAT-8-x', 'main')
  git(directory, 'branch', 'feat/FEAT-9-x', 'main')
  const worktree = temporaryDirectory('atelier-feat100-worktree-')
  const prunableWorktree = temporaryDirectory('atelier-feat100-prunable-')
  git(directory, 'worktree', 'add', '-q', worktree, 'feat/FEAT-8-x')
  git(directory, 'worktree', 'add', '-q', prunableWorktree, 'feat/FEAT-9-x')
  rmSync(prunableWorktree, { recursive: true, force: true })

  git(directory, 'switch', '-q', 'main')
  git(directory, 'push', '-q', 'origin', 'main')
  git(directory, 'fetch', '-q', '--prune', 'origin')
  git(directory, 'switch', '-q', '-c', 'travail')
  return { directory, worktree, prunableWorktree }
}

// A run of `atelier <arguments>` in `directory`: { status, stdout, stderr, output }.
function run(directory, ...cliArguments) {
  return atelierWithEnv(directory, {}, ...cliArguments)
}

// `atelier branches --json` parsed, exit code 0 checked.
function branchesOf(directory, ...cliArguments) {
  const result = run(directory, 'branches', '--json', ...cliArguments)
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout)
}

// Every ref and every worktree of `directory`, to show that a run changed none.
function refsAndWorktrees(directory) {
  return {
    refs: git(directory, 'for-each-ref', '--format=%(refname) %(objectname)'),
    worktrees: git(directory, 'worktree', 'list', '--porcelain'),
  }
}

export { commitAll, branchesWorld, run, branchesOf, refsAndWorktrees }
