import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readdirSync } from 'node:fs'
import { readFileSync } from 'node:fs'
import { headOf, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// Shared by the tests of the history of the overview: repositories whose commits have fixed dates, and
// runs of `atelier overview --json` whose clock is stopped at NOW, so that the bounds of the window are
// known to the second.

const NOW = '2026-12-20T12:00:00.000Z'
const DAY_SECONDS = 24 * 60 * 60

// The instant `days` days and `seconds` seconds before NOW, as ISO 8601.
const beforeNow = (days, seconds = 0) => new Date(Date.parse(NOW) - (days * DAY_SECONDS + seconds) * 1000).toISOString()

// Runs git with the dates and the identities given by the environment. `authoredAt` defaults to `at`.
function gitAt(directory, { at, authoredAt = at, author = 'Test', authorEmail = 'test@example.com', committer = 'Test', committerEmail = 'test@example.com' }, ...gitArguments) {
  return execFileSync('git', ['-c', 'commit.gpgsign=false', ...gitArguments], {
    cwd: directory,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_DATE: authoredAt,
      GIT_AUTHOR_NAME: author,
      GIT_AUTHOR_EMAIL: authorEmail,
      GIT_COMMITTER_DATE: at,
      GIT_COMMITTER_NAME: committer,
      GIT_COMMITTER_EMAIL: committerEmail,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

// Commits everything (empty allowed) with `subject`; returns the full hash. `options`: those of gitAt.
function commitAt(directory, subject, options) {
  gitAt(directory, options, 'add', '-A')
  gitAt(directory, options, 'commit', '--allow-empty', '-q', '-m', subject)
  return headOf(directory)
}

// A repository on `main` with the configuration `config` and the draft work item FEAT-1, in one commit
// made 200 days before NOW (outside the window, even set to 180 days).
function historyRepository(config = {}) {
  const directory = temporaryDirectory('atelier-history-')
  const old = { at: beforeNow(200) }
  gitAt(directory, old, 'init', '-q', '-b', 'main')
  mkdirSync(join(directory, '.claude'))
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...config }))
  writeWorkItem(directory, { id: 'FEAT-1', status: 'draft' })
  commitAt(directory, 'chore: init', old)
  return directory
}

// Loaded before the CLI by NODE_OPTIONS: the current time is NOW, any other date is unchanged.
const stoppedClock = `const now = ${Date.parse(NOW)}
globalThis.Date = class extends Date {
  constructor(...values) { super(...(values.length ? values : [now])) }
  static now() { return now }
}`
const NODE_OPTIONS = `${process.env.NODE_OPTIONS ?? ''} --import=data:text/javascript,${encodeURIComponent(stoppedClock)}`.trim()

// The section `history` of `atelier overview --json` run at NOW (exit code 0 checked), with the whole
// model and the run.
function historyOf(directory) {
  const result = atelierWithEnv(directory, { NODE_OPTIONS }, 'overview', '--json')
  assert.equal(result.status, 0, result.output)
  const model = JSON.parse(result.stdout)
  assert.equal(model.generatedAt, NOW, 'horloge non arrêtée')
  assert.ok(model.history, `clé history absente du modèle : ${Object.keys(model).join(', ')}`)
  return { history: model.history, model, result }
}

// The commits attached to the work item `id` in `history`, [] when it has none.
const attachedCommits = (history, id) => history.workItems.find((workItem) => workItem.id === id)?.commits ?? []

// The subjects of all the attached commits of `history`, sorted.
const attachedSubjects = (history) => history.workItems.flatMap(({ commits }) => commits.map(({ subject }) => subject)).sort()

// The subjects of the commits of `history` without a work item, in the order of the model.
export function unattachedSubjects(history) {
  assert.ok(history.unattachedCommits, `clé unattachedCommits absente de history : ${Object.keys(history).join(', ')}`)
  return history.unattachedCommits.map(({ subject }) => subject)
}

export { NOW, attachedCommits, attachedSubjects, beforeNow, commitAt, gitAt, historyOf, historyRepository }

// The section `history` of `atelier overview --json` run at NOW with `env` added to the environment (exit
// code 0 checked), with the whole model.
export function historyWith(directory, env) {
  const result = atelierWithEnv(directory, { NODE_OPTIONS, ...env }, 'overview', '--json')
  assert.equal(result.status, 0, result.output)
  const model = JSON.parse(result.stdout)
  assert.equal(model.generatedAt, NOW, 'horloge non arrêtée')
  return { history: model.history, model }
}

// The same with `calls`, the number of git processes of the run: one trace file each in a directory
// (GIT_TRACE2_EVENT), counted recursively (a measurement of the suite may redirect them to a subfolder).
export function historyCallsOf(directory, env = {}) {
  const traces = temporaryDirectory('atelier-history-trace-')
  const { history } = historyWith(directory, { ...env, GIT_TRACE2_EVENT: traces })
  const calls = readdirSync(traces, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).length
  assert.ok(calls > 0, 'aucune trace de git : GIT_TRACE2_EVENT ignoré')
  return { history, calls }
}

// The page written by `atelier overview --html` run at NOW (exit code 0 checked), as HTML.
export function historyPageOf(directory) {
  const result = atelierWithEnv(directory, { NODE_OPTIONS }, 'overview', '--html')
  assert.equal(result.status, 0, result.output)
  return readFileSync(join(directory, '.atelier', 'overview.html'), 'utf8')
}
