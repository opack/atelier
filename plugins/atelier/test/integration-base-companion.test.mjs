import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { commit, git, writeWorkItem } from './helpers.mjs'
import { clientRepository, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'

// `atelier base --json` in companion mode (TEC-96, OD19 of slice 3; contract: integration-base.test.mjs):
// the work items, and so the EPICs and their parents, are read in the companion, while the branches
// (default branch, integration branches) and their remotes are those of the project.

const KEY = 'github.com/client/app'
const EPIC_BRANCH = 'epic/EPIC-1-x'

describe('atelier base --json: companion mode', () => {
  it('chantier du compagnon enfant d’un EPIC à branche d’intégration : la branche d’intégration et la branche par défaut lues dans le projet, sur son remote ; l’EPIC listé depuis le compagnon [TEC-96 AC-2]', () => {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1'])
    writeWorkItem(companion, { id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: EPIC_BRANCH } })
    writeWorkItem(companion, { id: 'FEAT-2', tdd: 'yes', relations: { rel_parent: 'EPIC-1' } })
    git(companion, 'add', '-A')
    commit(companion, 'docs(work-items): [EPIC-1] spec')
    const project = clientRepository({ origin: `https://${KEY}.git` })
    writeRegistry(configDir, { [KEY]: companion })
    // The integration branch exists in the project only on origin, one commit ahead of main.
    git(project, 'update-ref', 'refs/remotes/origin/main', 'main')
    git(project, 'switch', '-q', '-c', EPIC_BRANCH)
    commit(project, 'chore: integration')
    git(project, 'update-ref', `refs/remotes/origin/${EPIC_BRANCH}`, EPIC_BRANCH)
    git(project, 'switch', '-q', '-c', 'feature/login')
    git(project, 'branch', '-q', '-D', EPIC_BRANCH)
    const used = inClient(project, configDir, 'use', 'FEAT-2')
    assert.equal(used.status, 0, used.output)

    const run = inClient(project, configDir, 'base', '--json')
    assert.equal(run.status, 0, run.output)
    const result = JSON.parse(run.stdout)
    assert.equal(result.parent, 'EPIC-1')
    assert.equal(result.epic, 'EPIC-1')
    const integration = { branch: EPIC_BRANCH, remote: 'origin', ref: `origin/${EPIC_BRANCH}`, error: null }
    assert.deepEqual(result.base, integration)
    assert.equal(result.mergeBase, git(project, 'merge-base', 'HEAD', `origin/${EPIC_BRANCH}`).trim())
    assert.deepEqual(result.defaultBranch, { branch: 'main', remote: 'origin', ref: 'origin/main', error: null })
    assert.deepEqual(result.epics, [{ id: 'EPIC-1', ...integration }])
  })
})
