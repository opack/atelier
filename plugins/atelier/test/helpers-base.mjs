import assert from 'node:assert/strict'
import { atelierRun, commitFiles, git, makeRepository, pointTo, writeWorkItem } from './helpers.mjs'

// Shared by the tests of the declared bases: `branchBase` in the configuration of a project, `branch_base`
// in the header of a work item.

const WORK_BRANCH = 'feature/work'

// Moves the remote-tracking branch `branch` of `remote` one commit ahead of `from`, no local branch involved.
export function advanceRemoteBranch(directory, remote, branch, from = 'main') {
  const ahead = git(directory, 'commit-tree', `${from}^{tree}`, '-p', from, '-m', `chore: ${branch}`).trim()
  git(directory, 'update-ref', `refs/remotes/${remote}/${branch}`, ahead)
}

// A clone without `<remote>/HEAD` that knows main, dev and release/1.x on `remote`, each with a commit of its
// own. The configuration (`config` added) and `workItems` are committed on main, so on every branch.
export function repositoryWithBases({ remote = 'origin', config = {}, workItems = [] } = {}) {
  const directory = makeRepository('main')
  workItems.forEach((workItem) => writeWorkItem(directory, workItem))
  commitFiles(directory, { '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', ...config }) })

  git(directory, 'remote', 'add', remote, directory)
  for (const branch of ['main', 'dev', 'release/1.x']) {
    advanceRemoteBranch(directory, remote, branch)
  }
  return directory
}

// Checks out a new work branch started from `start`; `id` is its active work item, if any.
export function startWork(directory, { start = 'main', id = null, branch = WORK_BRANCH } = {}) {
  git(directory, 'switch', '-q', '--no-track', '-c', branch, start)
  if (id) {
    pointTo(directory, id)
  }
}

// The JSON that a command which must succeed writes on its standard output. A warning, written on the error
// output, does not prevent it from being read.
export function jsonOf(directory, ...cliArguments) {
  const { status, stdout, output } = atelierRun(directory, ...cliArguments)
  assert.equal(status, 0, output)
  return JSON.parse(stdout)
}

// `atelier base --json <options>`, parsed.
export function baseOf(directory, ...options) {
  return jsonOf(directory, 'base', '--json', ...options)
}

// The base of the known work item `id`, made active on the current branch.
export function baseOfWorkItem(directory, id) {
  pointTo(directory, id)
  return baseOf(directory).base
}

// Checks that no branch is given as the base, and returns the message that says why.
export function unavailableMessage({ base, mergeBase }) {
  assert.equal(base.ref, null)
  assert.equal(mergeBase, null)
  assert.ok(base.error, 'base indisponible sans erreur')
  return base.error.message
}
