import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierRun, commit, git, makeRepository, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'

// The official branch of a work item (ADR 0048), observed through `atelier use <id> --json` run from a
// branch that does not hold it: the switch it gives names the official branch.

function switchTarget(directory, id) {
  const run = atelierRun(directory, 'use', id, '--json')
  assert.equal(run.status, 0, run.output)
  return JSON.parse(run.stdout)
}

describe('official branch: the self-declared version that contains the others', () => {
  it('X déplacé de a vers b, puis un commit sur a qui ne touche pas X : depuis une troisième branche, la branche officielle est b [FEAT-119 AC-24]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'feat/a')
    writeWorkItem(directory, { id: 'FEAT-1' })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] spec')
    // What `move` leaves: b created from a, `branch: feat/b` committed on b.
    git(directory, 'switch', '-q', '-c', 'feat/b')
    const specPath = join(workItemDirectoryOf(directory, 'FEAT-1'), 'spec.md')
    writeFileSync(specPath, readFileSync(specPath, 'utf8').replace('branch: feat/a', 'branch: feat/b'))
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] move')
    // Later work on a, outside X: the tip of a is newer, its version of X is not.
    git(directory, 'switch', '-q', 'feat/a')
    writeWorkItem(directory, { id: 'FEAT-2' })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-2] spec')
    git(directory, 'switch', '-q', '-c', 'feat/c', 'main')

    assert.deepEqual(switchTarget(directory, 'FEAT-1'), { id: 'FEAT-1', actions: [['switch', 'feat/b']] })
  })
})
