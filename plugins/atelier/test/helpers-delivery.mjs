import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { commitFiles, git, headOf, writeWorkItem } from './helpers.mjs'
import { temporaryDirectory } from './helpers.mjs'
import { companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'

// Shared by the tests of the proof of delivery (delivery-proof*.test.mjs): the branches of a client project, its
// companion, and what the model of the overview says of a delivery.

const CLIENT = 'github.com/client/app'
const UNKNOWN_COMMIT = '0123456789abcdef0123456789abcdef01234567'

// One commit per entry of `commits` ({ path: content }) on `branch`, created from `main` unless it exists;
// `main` is left checked out. Returns the last commit, the one a review would record.
function develop(project, branch, ...commits) {
  const known = git(project, 'branch', '--list', branch).trim() !== ''
  git(project, 'switch', '-q', ...(known ? [branch] : ['-c', branch, 'main']))
  commits.forEach((files, index) => commitFiles(project, files, `feat: ${branch} ${index + 1}`))
  const reviewed = headOf(project)
  git(project, 'switch', '-q', 'main')
  return reviewed
}

function squashMerge(project, branch) {
  git(project, 'merge', '-q', '--squash', branch)
  commitFiles(project, {}, `feat: ${branch} (squash)`)
}

// The companion of `project`, holding `workItems` (specs, `reviewed_commit` and the like in `relations`),
// and `run`, the CLI in the project.
function followed(project, workItems) {
  const configDir = configDirectory()
  const companion = companionRepository([], { branchFormat: null })
  workItems.forEach((workItem) => writeWorkItem(companion, workItem))
  commitFiles(companion, {}, 'docs(work-items): [FEAT-1] work items')
  writeRegistry(configDir, { [CLIENT]: companion })
  return { project, companion, run: (...cliArguments) => inClient(project, configDir, ...cliArguments) }
}

const reviewedAt = (id, commit) => ({ id, status: 'done', relations: { reviewed_commit: commit } })

// The [state, delivery] of the work item `id` of `model`.
function deliveryIn(model, id) {
  const workItem = model.workItems.find((candidate) => candidate.id === id)
  assert.ok(workItem, `${id} absent du modèle`)
  return [workItem.state, workItem.delivery]
}

const PROVEN = ['delivered', { code: 'proven' }]
const NOT_PROVEN = ['done', { code: 'not-proven' }]
const unverifiable = (cause) => ['done', { code: 'unverifiable', cause }]

// The lines of the error output that say a delivery could not be verified.
const unverifiableLines = ({ stderr }) => stderr.split(/\r?\n/).filter((line) => /non vérifiable/.test(line))

export { CLIENT, UNKNOWN_COMMIT, develop, squashMerge, followed, reviewedAt, deliveryIn, PROVEN, NOT_PROVEN, unverifiable, unverifiableLines }

// The number of git processes that `run` starts: one trace file each in a directory (GIT_TRACE2_EVENT).
export function gitProcessesOf(run) {
  const traces = temporaryDirectory('atelier-delivery-trace-')
  const previous = process.env.GIT_TRACE2_EVENT
  process.env.GIT_TRACE2_EVENT = traces
  try {
    run()
  } finally {
    if (previous === undefined) {
      delete process.env.GIT_TRACE2_EVENT
    } else {
      process.env.GIT_TRACE2_EVENT = previous
    }
  }

  const processes = readdirSync(traces).length
  assert.ok(processes > 0, 'aucune trace de git : GIT_TRACE2_EVENT ignoré')
  return processes
}
