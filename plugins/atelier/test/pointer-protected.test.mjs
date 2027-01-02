import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertLine, atelierRun, git } from './helpers.mjs'
import { DECLARED_BASES, followBranch, jsonOf, namesBranch, PROTECTED_BRANCHES, repositoryWithProtectedBranches } from './helpers-base.mjs'
import { assertRefused, decisionsOf, pointerOf, specOf } from './helpers-pointer.mjs'

// `atelier use` and `atelier move` attach no work item to a protected branch (ADR 0085), nor to a local branch
// that follows one, but always let the user leave it for the branch of a work item.

const WORK_BRANCH = 'feat/FEAT-4-x'

// Known on every branch: FEAT-3 has no branch yet, FEAT-4 is led on WORK_BRANCH, FEAT-5 on dev.
function repositoryToAttachFrom() {
  const directory = repositoryWithProtectedBranches({ workItems: [
    { id: 'FEAT-3' },
    { id: 'FEAT-4', relations: { branch: WORK_BRANCH } },
    { id: 'FEAT-5', relations: { branch: 'dev' } },
  ] })
  git(directory, 'branch', WORK_BRANCH, 'main')
  return directory
}

// Runs `atelier <command> <id> <options>` and checks that it is refused, a line of its message matching `patterns`,
// and that neither the pointer, the documents of the work item nor the current branch change.
function assertAttachmentRefused(directory, [command, id, ...options], patterns) {
  const stateOf = () => ({ decisions: decisionsOf(directory, id), branch: git(directory, 'branch', '--show-current') })
  const spec = specOf(directory, id)
  const before = stateOf()

  const run = atelierRun(directory, command, id, ...options, '--json')
  assertRefused(directory, id, run, { spec })
  assert.deepEqual(stateOf(), before)
  assertLine(run.output, patterns, [command, id, ...options].join(' '))
}

const ADVISES_UNTRACKING = /git branch --unset-upstream/

describe('atelier use on a protected branch', () => {
  for (const branch of PROTECTED_BRANCHES) {
    it(`sur ${branch}, refuse de rattacher un chantier, avec ou sans --here [FEAT-152 AC-17]`, () => {
      const directory = repositoryToAttachFrom()
      followBranch(directory, branch)

      assertAttachmentRefused(directory, ['use', 'FEAT-3'], [namesBranch(branch)])
      assertAttachmentRefused(directory, ['use', 'FEAT-4', '--here'], [namesBranch(branch)])
    })

    it(`sur une branche locale qui suit ${branch}, refuse de même et donne la commande qui retire le suivi [FEAT-152 AC-17]`, () => {
      const directory = repositoryToAttachFrom()
      followBranch(directory, branch, 'local-work')

      assertAttachmentRefused(directory, ['use', 'FEAT-3'], [namesBranch(branch), ADVISES_UNTRACKING])
      assertAttachmentRefused(directory, ['use', 'FEAT-4', '--here'], [namesBranch(branch), ADVISES_UNTRACKING])
    })
  }

  it('un chantier déjà déclaré sur une base autre que la branche par défaut ne s’y rattache pas [FEAT-152 AC-17]', () => {
    const directory = repositoryToAttachFrom()
    followBranch(directory, 'dev')

    assertAttachmentRefused(directory, ['use', 'FEAT-5'], [namesBranch('dev')])
  })

  it('rend la bascule vers la branche du chantier, depuis chaque branche protégée et depuis une branche locale qui la suit [FEAT-152 AC-17]', () => {
    const directory = repositoryToAttachFrom()
    for (const tracked of PROTECTED_BRANCHES) {
      for (const current of [tracked, 'local-work']) {
        followBranch(directory, tracked, current)
        assert.deepEqual(jsonOf(directory, 'use', 'FEAT-4', '--json').actions, [['switch', WORK_BRANCH]], `${current} suit ${tracked}`)
      }
    }
  })

  it('un EPIC livré lot par lot se rattache à une base déclarée [FEAT-152 AC-17]', () => {
    const directory = repositoryToAttachFrom()
    followBranch(directory, 'dev')

    assert.equal(jsonOf(directory, 'use', 'EPIC-1', '--json').branch, 'dev')
    assert.deepEqual(JSON.parse(pointerOf(directory)), { dev: 'EPIC-1' })
  })
})

describe('atelier move to a protected branch', () => {
  for (const base of DECLARED_BASES) {
    it(`refuse ${base}, donnée ou courante, que le chantier ait déjà une branche ou non [FEAT-152 AC-17]`, () => {
      const directory = repositoryToAttachFrom()
      git(directory, 'switch', '-q', WORK_BRANCH)
      assertAttachmentRefused(directory, ['move', 'FEAT-4', base], [namesBranch(base)])

      followBranch(directory, base)
      assertAttachmentRefused(directory, ['move', 'FEAT-4'], [namesBranch(base)])
      assertAttachmentRefused(directory, ['move', 'FEAT-3'], [namesBranch(base)])
    })
  }

  for (const tracked of PROTECTED_BRANCHES) {
    it(`refuse une branche locale qui suit ${tracked} et donne la commande qui retire le suivi [FEAT-152 AC-17]`, () => {
      const directory = repositoryToAttachFrom()
      followBranch(directory, tracked, 'local-work')

      assertAttachmentRefused(directory, ['move', 'FEAT-4'], [namesBranch(tracked), ADVISES_UNTRACKING])
    })
  }
})
