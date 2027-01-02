import assert from 'node:assert/strict'
import { escapeRegExp } from '../lib/common.mjs'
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

// Checks out `branch`, a local branch that follows origin/<tracked> and starts from it.
export function followBranch(directory, tracked, branch = tracked) {
  git(directory, 'switch', '-q', '--track', '-C', branch, `origin/${tracked}`)
}

// The protected branches of the repository below: the bases that a project and a work item declare, and the default
// branch.
export const DECLARED_BASES = ['dev', 'release/1.x']
export const PROTECTED_BRANCHES = ['main', ...DECLARED_BASES]

// A clone whose project declares dev, and where FIX-2 (`fixStatus`) declares release/1.x in a spec that only its own
// branch, checked out, holds. The open EPIC-1, delivered lot by lot, is attached to release/1.x. `workItems` are
// known on every branch.
export function repositoryWithProtectedBranches({ workItems = [], fixStatus = 'signed' } = {}) {
  const lotByLotEpic = { id: 'EPIC-1', relations: { epic_delivery: 'by_lot', branch: 'release/1.x' } }
  const directory = repositoryWithBases({ config: { branchBase: 'dev' }, workItems: [lotByLotEpic, ...workItems] })

  startWork(directory, { branch: 'fix/FIX-2-x' })
  writeWorkItem(directory, { id: 'FIX-2', status: fixStatus, relations: { branch_base: 'release/1.x' } })
  commitFiles(directory, {}, 'docs(work-items): [FIX-2] spec')
  return directory
}

// Recognizes the name of `branch` in a message, as a whole word: `dev` is not found in « devenir ».
export function namesBranch(branch) {
  return new RegExp(`\\b${escapeRegExp(branch)}\\b`)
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
