import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { git } from './helpers.mjs'
import { advanceRemoteBranch, DECLARED_BASES, followBranch, jsonOf, PROTECTED_BRANCHES, repositoryWithBases, repositoryWithProtectedBranches, startWork } from './helpers-base.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'

// The push that `atelier remote --json` gives never goes to a protected branch (ADR 0085): the default branch,
// the base of the project, a base declared by a known work item, unless an open work item is led on it.

const PROTECTED = { args: null, reason: 'protected-branch', message: null }

const pushOf = (directory) => jsonOf(directory, 'remote', '--json').project.push

const pushed = (...args) => ({ args: ['push', ...args], reason: null, message: null })

describe('push from a protected branch', () => {
  // The open EPIC-1, delivered lot by lot and attached to release/1.x, does not lift its protection.
  for (const branch of PROTECTED_BRANCHES) {
    it(`sur ${branch}, aucun push [FEAT-152 AC-17]`, () => {
      const directory = repositoryWithProtectedBranches()
      followBranch(directory, branch)

      assert.deepEqual(pushOf(directory), PROTECTED)
    })
  }

  // The branch of a version receives other fixes once the first one is delivered.
  it('la base que déclare un chantier clos reste protégée [FEAT-152 AC-17]', () => {
    const directory = repositoryWithProtectedBranches({ fixStatus: 'done' })
    followBranch(directory, 'release/1.x')

    assert.deepEqual(pushOf(directory), PROTECTED)
  })
})

describe('push from a local branch that follows a protected one', () => {
  for (const tracked of DECLARED_BASES) {
    it(`une branche locale qui suit ${tracked} se pousse sous son propre nom, jamais vers ${tracked} [FEAT-152 AC-17]`, () => {
      const directory = repositoryWithProtectedBranches()
      followBranch(directory, tracked, 'local-work')

      assert.deepEqual(pushOf(directory), pushed('-u', 'origin', 'local-work'))
    })
  }
})

describe('push from the branch of an EPIC delivered as a whole', () => {
  it('elle se pousse, même si un autre chantier la déclare en branch_base [FEAT-152 AC-18]', () => {
    const directory = repositoryWithBases({ workItems: [
      { id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: 'epic/crm' } },
      { id: 'FEAT-2', relations: { branch_base: 'epic/crm' } },
    ] })
    advanceRemoteBranch(directory, 'origin', 'epic/crm')
    followBranch(directory, 'epic/crm')

    assert.deepEqual(pushOf(directory), pushed('origin', 'HEAD:epic/crm'))
  })
})

describe('push when the default branch of git is unknown', () => {
  // origin has neither HEAD, main nor master: only dev and release/1.x are known.
  function repositoryWithoutDefaultBranch({ branchBase = 'dev' } = {}) {
    const directory = repositoryWithBases({ config: { branchBase } })
    git(directory, 'update-ref', '-d', 'refs/remotes/origin/main')
    return directory
  }

  it('avec une branchBase lisible, la branche d’un chantier se pousse [FEAT-152 AC-27]', () => {
    const directory = repositoryWithoutDefaultBranch()
    startWork(directory, { start: 'origin/dev', branch: 'feat/FEAT-3-x' })

    assert.deepEqual(pushOf(directory), pushed('-u', 'origin', 'feat/FEAT-3-x'))
  })

  // Nothing then tells whether the current branch is the default one.
  it('avec une branchBase absente du clone, la branche d’un chantier ne se pousse pas [FEAT-152 AC-27]', () => {
    const directory = repositoryWithoutDefaultBranch({ branchBase: 'develop' })
    startWork(directory, { start: 'origin/dev', branch: 'feat/FEAT-3-x' })

    const { args, reason } = pushOf(directory)
    assert.deepEqual({ args, reason }, { args: null, reason: 'default-branch-unknown' })
  })

  it('la branchBase, elle, ne se pousse pas [FEAT-152 AC-17, AC-27]', () => {
    const directory = repositoryWithoutDefaultBranch()
    followBranch(directory, 'dev')

    assert.deepEqual(pushOf(directory), PROTECTED)
  })
})

describe('push in companion mode', () => {
  // A companion that declares `branchBase: "dev"`, with its client project; each has its own branch dev checked out.
  function reportOnDevBranches() {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1'], { branchBase: 'dev' })
    git(companion, 'remote', 'add', 'origin', 'https://github.com/client/app-atelier.git')
    git(companion, 'switch', '-q', '-c', 'dev')

    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    git(project, 'update-ref', 'refs/remotes/origin/dev', 'main')
    followBranch(project, 'dev')

    const { status, stdout, output } = inClient(project, configDir, 'remote', '--json')
    assert.equal(status, 0, output)
    return JSON.parse(stdout)
  }

  it('branchBase protège la branche du projet, pas celle du même nom dans le compagnon [FEAT-152 AC-17]', () => {
    const { project, companion } = reportOnDevBranches()

    assert.deepEqual(project.push, PROTECTED)
    assert.deepEqual(companion.push, pushed('origin', 'dev'))
  })
})
