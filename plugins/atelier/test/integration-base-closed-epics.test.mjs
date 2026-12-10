import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { commit, git, makeRepository, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// `atelier base --json` (TEC-96): an EPIC closed on its integration branch, done (integration-base.test.mjs)
// or abandoned (here), is not listed in `epics` (RD43 of the work item review).

function commitAll(directory, subject) {
  git(directory, 'add', '-A')
  commit(directory, subject)
}

// On its own branch from main: the EPIC `id` with an integration branch, at `status`.
function epicOnBranch(directory, id, status) {
  git(directory, 'switch', '-q', '-c', `epic/${id}-x`, 'main')
  writeWorkItem(directory, { id, status, relations: { integration_branch: 'yes' } })
  commitAll(directory, `docs(work-items): [${id}] spec`)
}

describe('atelier base --json: the closed EPICs', () => {
  it('un EPIC abandoned sur sa branche d’intégration n’est pas listé, un EPIC signé l’est [TEC-96 AC-5]', () => {
    const directory = makeRepository('main')
    epicOnBranch(directory, 'EPIC-1', 'signed')
    epicOnBranch(directory, 'EPIC-3', 'abandoned')
    git(directory, 'switch', '-q', 'main')

    const run = atelierWithEnv(directory, {}, 'base', '--json', '--no-parent')
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(JSON.parse(run.stdout).epics.map((epic) => epic.id), ['EPIC-1'])
  })
})
