import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { commit, git, makeRepository, planNotAccepted, planOf, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// Shared by the tests of `atelier overview` (FEAT-87): a repository whose work items cover the cases
// of the model, and the runs of the command.

const PLAN_OF_FOUR = { 'plan.md': planOf([1, 2, 3, 4]) }
const PLAN_OF_THREE = { 'plan.md': planOf([1, 2, 3]) }

function commitAll(directory, subject = 'docs(work-items): chantiers') {
  git(directory, 'add', '-A')
  commit(directory, subject)
}

// A repository on `main`, pushed to a bare `origin`, with:
// - EPIC-1, parent of FEAT-30 (in the current tree);
// - FEAT-20 in slice 2 of a plan of 4, FEAT-24 in slice 5 of a plan of 4 (beyond the plan),
//   FEAT-22 at the review of the whole work item, FEAT-21 signed without plan nor slice;
// - FIX-23 done in the current tree, its header still carrying `slice: 3` of a plan of 3;
// - TEC-25 without `branch:`, with `created_at`;
// - FIX-26 done only on its local branch fix/FIX-26-x (absent from the current tree);
// - FEAT-30, in the current tree and on its branch feat/FEAT-30-x, whose versions declare different
//   relations (parents, dependencies, follow-ups cited in lower case, a replaced work item, unknown targets);
// - FEAT-40 only on the remote branch origin/feat/FEAT-40-x;
// - FEAT-45 done (origin of FEAT-30);
// - FEAT-46 signed without plan, blocked by an unknown dependency;
// - a configuration with an invalid `wipLimit` and an `epicPriority` naming an unknown EPIC.
function overviewWorld() {
  const directory = makeRepository('main')
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', wipLimit: '3', epicPriority: ['EPIC-1', 'EPIC-77'] }))
  writeWorkItem(directory, { id: 'EPIC-1', status: 'signed' })
  writeWorkItem(directory, { id: 'FEAT-20', tdd: 'yes', relations: { slice: 2 }, files: PLAN_OF_FOUR })
  writeWorkItem(directory, { id: 'FEAT-21', tdd: 'yes' })
  writeWorkItem(directory, { id: 'FEAT-22', tdd: 'yes', relations: { slice: 'work-item' }, files: PLAN_OF_FOUR })
  writeWorkItem(directory, { id: 'FIX-23', status: 'done', tdd: 'yes', relations: { slice: 3 }, files: PLAN_OF_THREE })
  writeWorkItem(directory, { id: 'FEAT-24', tdd: 'yes', relations: { slice: 5 }, files: PLAN_OF_FOUR })
  writeWorkItem(directory, { id: 'TEC-25', status: 'draft', relations: { created_at: '2026-12-07' } })
  writeWorkItem(directory, { id: 'FEAT-45', status: 'done' })
  writeWorkItem(directory, { id: 'FEAT-46', relations: { ...planNotAccepted, rel_depends_on: 'FEAT-100' } })
  writeWorkItem(directory, {
    id: 'FEAT-30',
    status: 'draft',
    relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FEAT-100, FEAT-21', rel_origin: 'feat-45/f1, FEAT-45/F2', rel_replaces: 'FIX-23' },
  })
  commitAll(directory)

  git(directory, 'switch', '-q', '-c', 'fix/FIX-26-x')
  writeWorkItem(directory, { id: 'FIX-26', status: 'done' })
  commitAll(directory)
  git(directory, 'switch', '-q', 'main')

  git(directory, 'switch', '-q', '-c', 'feat/FEAT-30-x')
  writeWorkItem(directory, {
    id: 'FEAT-30',
    status: 'draft',
    relations: { rel_parent: 'EPIC-2', rel_depends_on: 'FEAT-21, TEC-25', rel_origin: 'FEAT-45/F1' },
  })
  commitAll(directory)
  git(directory, 'switch', '-q', 'main')

  git(directory, 'switch', '-q', '-c', 'feat/FEAT-40-x')
  writeWorkItem(directory, { id: 'FEAT-40', status: 'draft' })
  commitAll(directory)
  git(directory, 'switch', '-q', 'main')

  const origin = temporaryDirectory('atelier-feat87-origin-')
  git(origin, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', 'origin', origin)
  git(directory, 'push', '-q', 'origin', 'main', 'feat/FEAT-40-x')
  git(directory, 'branch', '-q', '-D', 'feat/FEAT-40-x')
  git(directory, 'fetch', '-q', 'origin')
  return directory
}

// A run of `atelier <arguments>` in `directory`: { status, stdout, stderr, output }.
function run(directory, ...cliArguments) {
  return atelierWithEnv(directory, {}, ...cliArguments)
}

// The model of `atelier overview --json`, parsed (exit code 0 checked), with the run.
function overviewOf(directory) {
  const result = run(directory, 'overview', '--json')
  assert.equal(result.status, 0, result.output)
  return { model: JSON.parse(result.stdout), result }
}

export { commitAll, overviewWorld, run, overviewOf }
