import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertLine, atelierOk, atelierRun, commitFiles, commitSpec, git, planNotAccepted, setHeader, specData, writeWorkItem } from './helpers.mjs'
import { advanceRemoteBranch, baseOf, jsonOf, repositoryWithBases, startWork, unavailableMessage } from './helpers-base.mjs'

// The base of the children of an EPIC delivered as a whole: the official branch of that EPIC (ADR 0084), never a
// name worked out from its directory. Without an official branch, the base is unavailable, never that of the next rule.

const PROJECT = { branchBase: 'dev', commitFormat: '<prefix>(<scope>): [<ID>] <description>' }
const EPIC_BRANCH = 'epic/crm'
const MOVED_BRANCH = 'epic/customers'
const NAMED_AFTER_DIRECTORY = 'epic/EPIC-1-x'
const CHILD_BRANCH = 'feat/FEAT-2-x'
const EPIC_NOTES = 'docs/work-items/EPIC-1-x/notes.md'

const CHILD = { id: 'FEAT-2', relations: { ...planNotAccepted, rel_parent: 'EPIC-1' } }

function wholeEpic(branch = EPIC_BRANCH, status = 'signed') {
  return { id: 'EPIC-1', status, relations: { epic_delivery: 'whole', branch } }
}

const statusOf = (directory) => jsonOf(directory, 'status', '--json').workItem

// Creates `branch` from main with a version of EPIC-1 of its own, which declares it, then comes back.
function epicVersionOn(directory, branch) {
  git(directory, 'switch', '-q', '-c', branch, 'main')
  setHeader(directory, 'EPIC-1', { branch })
  commitFiles(directory, { [EPIC_NOTES]: `${branch}\n` }, 'docs(work-items): [EPIC-1] notes')
  git(directory, 'switch', '-q', '-')
}

describe('base given by the branch of an EPIC delivered as a whole', () => {
  // origin knows the branch EPIC-1 declares and, as a decoy, the one that would be named after its directory.
  function childOfWholeEpic() {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [wholeEpic(), CHILD] })
    for (const branch of [EPIC_BRANCH, NAMED_AFTER_DIRECTORY]) {
      advanceRemoteBranch(directory, 'origin', branch)
    }
    startWork(directory, { start: `origin/${EPIC_BRANCH}`, id: 'FEAT-2' })
    return directory
  }

  const EPIC_BASE = { branch: EPIC_BRANCH, remote: 'origin', ref: `origin/${EPIC_BRANCH}`, error: null }

  it('la base d’un enfant, ouvert ou à ouvrir, est le branch de l’EPIC, pas un nom tiré de son dossier [FEAT-152 AC-12]', () => {
    const directory = childOfWholeEpic()

    const { epic, base, mergeBase } = baseOf(directory)
    assert.deepEqual({ epic, base }, { epic: 'EPIC-1', base: EPIC_BASE })
    assert.equal(mergeBase, git(directory, 'rev-parse', `origin/${EPIC_BRANCH}`).trim())
    assert.deepEqual(baseOf(directory, '--parent', 'EPIC-1').base, EPIC_BASE, 'enfant à ouvrir')

    const { baseBranch, baseEpic } = statusOf(directory)
    assert.deepEqual({ baseBranch, baseEpic }, { baseBranch: EPIC_BRANCH, baseEpic: 'EPIC-1' })
  })

  it('base --json liste l’EPIC ouvert avec le branch qu’il déclare [FEAT-152 AC-12]', () => {
    assert.deepEqual(baseOf(childOfWholeEpic(), '--no-parent').epics, [{ id: 'EPIC-1', ...EPIC_BASE }])
  })
})

describe('base given by an EPIC moved after its child was opened', () => {
  // EPIC-1 moved from EPIC_BRANCH to MOVED_BRANCH once FEAT-2 was opened: the branch of FEAT-2, checked out, still
  // holds the former copy of EPIC-1. FEAT-2 depends on FEAT-5, another child, not delivered.
  function childOpenedBeforeMove() {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [
      wholeEpic(),
      { id: 'FEAT-5', relations: { rel_parent: 'EPIC-1' } },
    ] })
    epicVersionOn(directory, EPIC_BRANCH)
    startWork(directory, { start: EPIC_BRANCH, id: 'FEAT-2', branch: CHILD_BRANCH })
    writeWorkItem(directory, { id: 'FEAT-2', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FEAT-5' } })
    commitFiles(directory, { 'src/own.mjs': 'export const own = 1\n' }, 'feat(own): [FEAT-2] own code')

    git(directory, 'switch', '-q', '-c', MOVED_BRANCH, EPIC_BRANCH)
    atelierOk(directory, 'move', 'EPIC-1')
    commitSpec(directory)
    git(directory, 'switch', '-q', CHILD_BRANCH)
    assert.equal(specData(directory, 'EPIC-1').branch, EPIC_BRANCH, 'l’enfant doit garder l’ancienne copie de l’EPIC')
    return directory
  }

  it('base --json donne la nouvelle branche de l’EPIC, pour l’enfant ouvert comme pour un enfant à ouvrir [FEAT-152 AC-13]', () => {
    const directory = childOpenedBeforeMove()
    const movedBase = { branch: MOVED_BRANCH, remote: 'origin', ref: MOVED_BRANCH, error: null }

    const { base, epics } = baseOf(directory)
    assert.deepEqual(base, movedBase)
    assert.deepEqual(epics, [{ id: 'EPIC-1', ...movedBase }])
    assert.deepEqual(baseOf(directory, '--parent', 'EPIC-1').base, movedBase)
  })

  it('l’ancienne branche supprimée, les commandes de tests, de revue et de clôture suivent la nouvelle [FEAT-152 AC-13]', () => {
    const directory = childOpenedBeforeMove()
    git(directory, 'branch', '-q', '-D', EPIC_BRANCH)

    const { testsStart } = jsonOf(directory, 'new-tests')
    assert.equal(testsStart.commit, git(directory, 'merge-base', 'HEAD', MOVED_BRANCH).trim())
    atelierOk(directory, 'check-commits')
    assertLine(atelierRun(directory, 'close-check').output, [/\bFEAT-5\b/, new RegExp(MOVED_BRANCH)])
  })
})

describe('base of the children of an EPIC without an official branch', () => {
  function activeChildOf(epic) {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [epic, CHILD] })
    startWork(directory, { id: 'FEAT-2' })
    return directory
  }

  // Two branches hold a version of EPIC-1 that declares them, neither version containing the other.
  function declareRivalBranches(directory) {
    epicVersionOn(directory, EPIC_BRANCH)
    epicVersionOn(directory, MOVED_BRANCH)
  }

  const NAMES_BOTH_RIVALS = [new RegExp(EPIC_BRANCH), new RegExp(MOVED_BRANCH)]

  // Checks the reason of the base, and that EPIC-1 stays among the open EPICs, with the same error.
  function assertUnavailableFor(reason, { base, epics }) {
    assert.equal(base.error.reason, reason)
    assert.deepEqual(epics.map(({ id, ref, error }) => ({ id, ref, error })), [{ id: 'EPIC-1', ref: null, error: base.error }])
  }

  it('branch vide : la base est indisponible, l’EPIC et le champ étant nommés, même si une branche porte le nom de son dossier [FEAT-152 AC-14]', () => {
    const directory = activeChildOf(wholeEpic(''))
    advanceRemoteBranch(directory, 'origin', NAMED_AFTER_DIRECTORY)

    const report = baseOf(directory)
    assertLine(unavailableMessage(report), [/\bEPIC-1\b/, /\bbranch\b/])
    assertUnavailableFor('epic-branch-empty', report)
  })

  it('branch vide : status et list --ready nomment l’EPIC et le champ, sans montrer de base ni donner l’enfant pour prêt [FEAT-152 AC-14]', () => {
    const directory = activeChildOf(wholeEpic(''))
    advanceRemoteBranch(directory, 'origin', NAMED_AFTER_DIRECTORY)

    assert.equal(statusOf(directory).baseBranch, null)
    assert.deepEqual(jsonOf(directory, 'list', '--ready', '--json').ready, [])
    for (const command of [['status'], ['list', '--ready']]) {
      assertLine(atelierOk(directory, ...command), [/\bEPIC-1\b/, /\bbranch\b/], command.join(' '))
    }
  })

  it('branche officielle ambiguë : la base est indisponible, l’EPIC et les branches en concurrence étant nommés [FEAT-152 AC-14]', () => {
    const directory = activeChildOf(wholeEpic())
    declareRivalBranches(directory)

    const report = baseOf(directory)
    assertLine(unavailableMessage(report), [/\bEPIC-1\b/, ...NAMES_BOTH_RIVALS])
    assertUnavailableFor('ambiguous', report)
  })

  it('branche officielle ambiguë : check-commits et new-tests refusent, close-check ne conseille pas la branche par défaut [FEAT-152 AC-14, AC-22]', () => {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [
      wholeEpic(),
      { id: 'FEAT-2', relations: { rel_parent: 'EPIC-1', rel_depends_on: 'FEAT-5' } },
      { id: 'FEAT-5', relations: { rel_parent: 'EPIC-1' } },
    ] })
    startWork(directory, { id: 'FEAT-2' })
    declareRivalBranches(directory)

    for (const command of ['check-commits', 'new-tests']) {
      const { status, output } = atelierRun(directory, command)
      assert.notEqual(status, 0, command)
      assertLine(output, NAMES_BOTH_RIVALS, command)
    }

    const closeCheck = atelierRun(directory, 'close-check')
    assert.notEqual(closeCheck.status, 0, closeCheck.output)
    assert.doesNotMatch(closeCheck.output, /branche par défaut/)
  })

  it('branche officielle divergée de sa distante : la base est indisponible, la branche étant nommée [FEAT-152 AC-14]', () => {
    const directory = activeChildOf(wholeEpic())
    epicVersionOn(directory, EPIC_BRANCH)
    git(directory, 'update-ref', `refs/remotes/origin/${EPIC_BRANCH}`, EPIC_BRANCH)
    git(directory, 'switch', '-q', EPIC_BRANCH)
    git(directory, 'reset', '-q', '--hard', 'main')
    commitFiles(directory, { [EPIC_NOTES]: 'local side\n' }, 'docs(work-items): [EPIC-1] local notes')
    git(directory, 'switch', '-q', '-')

    const report = baseOf(directory)
    assertLine(unavailableMessage(report), [new RegExp(EPIC_BRANCH)])
    assert.equal(report.base.error.reason, 'diverged')
  })

  it('branche officielle introuvable : la base est indisponible, la branche déclarée étant nommée [FEAT-152 AC-14]', () => {
    const report = baseOf(activeChildOf(wholeEpic()))

    assertLine(unavailableMessage(report), [new RegExp(EPIC_BRANCH)])
    assert.equal(report.base.error.reason, 'missing')
  })

  it('branche officielle introuvable alors que la branche déclarée ici existe : la base est indisponible, sans repli sur elle [FEAT-152 AC-14]', () => {
    const directory = activeChildOf(wholeEpic())
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH, 'main')
    setHeader(directory, 'EPIC-1', { branch: MOVED_BRANCH })
    git(directory, 'switch', '-q', '-')

    const namesEpicItself = /\bEPIC-1\b(?!-x)/ // not only a branch named after its directory
    assertLine(unavailableMessage(baseOf(directory)), [namesEpicItself])
  })

  it('EPIC clos : son branch déclaré est pris, même si une autre branche porte une version concurrente [FEAT-152 AC-14]', () => {
    for (const status of ['done', 'abandoned']) {
      const directory = activeChildOf(wholeEpic(EPIC_BRANCH, status))
      declareRivalBranches(directory)

      assert.deepEqual(baseOf(directory).base, { branch: EPIC_BRANCH, remote: 'origin', ref: EPIC_BRANCH, error: null }, status)
    }
  })
})
