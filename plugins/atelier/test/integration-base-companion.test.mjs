import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { commit, git, planNotAccepted, writeWorkItem } from './helpers.mjs'
import { pointTo } from './helpers.mjs'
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
    assert.deepEqual(result.epics, [{ id: 'EPIC-1', ...integration }])

    const withoutParent = inClient(project, configDir, 'base', '--json', '--no-parent')
    assert.equal(withoutParent.status, 0, withoutParent.output)
    assert.deepEqual(JSON.parse(withoutParent.stdout).base, { branch: 'main', remote: 'origin', ref: 'origin/main', error: null })
  })
})

describe('declared bases: companion mode', () => {
  // A companion that declares `branchBase: "dev"` and holds FEAT-1, with the client project that knows main, dev
  // and release/1.x on origin. The companion has a branch dev of its own, older than its current one.
  function projectDeclaringDev(workItems) {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1'], { branchBase: 'dev' })
    git(companion, 'branch', 'dev')
    workItems.forEach((workItem) => writeWorkItem(companion, workItem))
    git(companion, 'add', '-A')
    commit(companion, 'docs(work-items): [FEAT-1] work items')

    const project = clientRepository({ origin: `https://${KEY}.git` })
    writeRegistry(configDir, { [KEY]: companion })
    for (const branch of ['main', 'dev', 'release/1.x']) {
      git(project, 'update-ref', `refs/remotes/origin/${branch}`, 'main')
    }
    git(project, 'switch', '-q', '-c', 'feature/login')
    return { project, inProject: (...cliArguments) => inClient(project, configDir, ...cliArguments) }
  }

  it('branchBase et branch_base désignent des branches du projet, pas du compagnon [FEAT-152 AC-4, AC-5]', () => {
    const { project, inProject } = projectDeclaringDev([{ id: 'FEAT-2', relations: { branch_base: 'release/1.x' } }])
    for (const [id, branch] of [['FEAT-1', 'dev'], ['FEAT-2', 'release/1.x']]) {
      pointTo(project, id)
      const { status, stdout, output } = inProject('base', '--json')
      assert.equal(status, 0, output)
      assert.deepEqual(JSON.parse(stdout).base, { branch, remote: 'origin', ref: `origin/${branch}`, error: null }, id)
    }
  })

  it('branchBase ne change pas la branche du compagnon où list --ready lit les chantiers [FEAT-152 AC-4]', () => {
    // FEAT-1 is done on the current branch of the companion only, not on its dev.
    const { inProject } = projectDeclaringDev([
      { id: 'FEAT-1', status: 'done' },
      { id: 'FEAT-2', relations: { ...planNotAccepted, rel_depends_on: 'FEAT-1' } },
    ])
    const { status, stdout, output } = inProject('list', '--ready', '--json')
    assert.equal(status, 0, output)
    assert.deepEqual(JSON.parse(stdout).ready.map((workItem) => workItem.id), ['FEAT-2'])
  })
})
