import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelierRun, commitFiles, git, planNotAccepted, writeWorkItem } from './helpers.mjs'
import { advanceRemoteBranch, jsonOf, repositoryWithBases } from './helpers-base.mjs'
import { gitProcessesOf } from './helpers-delivery.mjs'

// Where a project delivers a work item (ADR 0083): in its base, or, for the child of an EPIC delivered as a whole,
// where that EPIC is delivered. `atelier overview` and `atelier list --ready` judge there what is delivered and what a
// dependency holds back, never in the default branch of git as such.

const PROJECT = { branchBase: 'dev' }
const RELEASE = { branch_base: 'release/1.x' }

// Merges `workItems`, closed unless they say otherwise, into `branch` of origin only.
function deliverTo(directory, branch, workItems) {
  git(directory, 'switch', '-q', '--detach', `origin/${branch}`)
  workItems.forEach((workItem) => writeWorkItem(directory, { status: 'done', ...workItem }))
  commitFiles(directory, {}, `chore: merge into ${branch}`)
  git(directory, 'update-ref', `refs/remotes/origin/${branch}`, 'HEAD')
  git(directory, 'switch', '-q', 'main')
}

// Closes `workItem` on a branch of its own, started from `start`.
function closeOnItsBranch(directory, start, workItem) {
  git(directory, 'switch', '-q', '--no-track', '-c', `fix/${workItem.id}-x`, start)
  writeWorkItem(directory, { status: 'done', ...workItem })
  commitFiles(directory, {}, `docs(work-items): [${workItem.id}] close`)
  git(directory, 'switch', '-q', 'main')
}

const reportWithFollowUp = { 'report.md': '# Bilan : essai\n\n## 7. Suites\n- F1 : à reprendre\n' }

// { id: [state, awaitingDelivery] } of the work items `ids` in the model of the overview.
function deliveriesOf({ workItems }, ids) {
  const byId = new Map(workItems.map((workItem) => [workItem.id, workItem]))
  return Object.fromEntries(ids.map((id) => [id, [byId.get(id)?.state, byId.get(id)?.awaitingDelivery]]))
}

function assertDeliveries(model, expected) {
  assert.deepEqual(deliveriesOf(model, Object.keys(expected)), expected)
}

const readyOf = (directory) => jsonOf(directory, 'list', '--ready', '--json')
const idsOf = (workItems) => workItems.map((workItem) => workItem.id)
const causesById = (blocked) => Object.fromEntries(blocked.map(({ id, causes }) => [id, causes]))

// A dependency closed on `branch` only, which is not the base of the one that waits for it.
const onlyOn = (branch, dependency) => [{ cause: 'not-in-base', dependency, status: 'done', branches: [branch], uncommitted: false }]

describe('delivery of a work item in its base', () => {
  // The project declares dev. Started everywhere, then merged where its name says:
  // - FIX-2 (release/1.x) and FEAT-7 (child of EPIC-6, lot by lot on release/1.x), in release/1.x; FEAT-4 (dev), in dev;
  // - FIX-3 (release/1.x) in dev, and FEAT-5 (dev) in release/1.x: not in their base.
  // FIX-8 and FIX-9 (release/1.x) are closed on their branch, only the first being merged.
  // To plan: FEAT-10 (dev) and FEAT-11 (release/1.x) wait for FIX-2, FEAT-13 (dev) and FEAT-12 (release/1.x) for FEAT-4.
  function repositoryWithDeliveries() {
    const directory = repositoryWithBases({ config: PROJECT, workItems: [
      { id: 'FIX-2', relations: RELEASE },
      { id: 'FIX-3', relations: RELEASE },
      { id: 'FEAT-4' },
      { id: 'FEAT-5' },
      { id: 'EPIC-6', relations: { ...RELEASE, epic_delivery: 'by_lot' } },
      { id: 'FEAT-7', relations: { rel_parent: 'EPIC-6' } },
      { id: 'FEAT-10', relations: { ...planNotAccepted, rel_depends_on: 'FIX-2' } },
      { id: 'FEAT-11', relations: { ...planNotAccepted, ...RELEASE, rel_depends_on: 'FIX-2' } },
      { id: 'FEAT-12', relations: { ...planNotAccepted, ...RELEASE, rel_depends_on: 'FEAT-4' } },
      { id: 'FEAT-13', relations: { ...planNotAccepted, rel_depends_on: 'FEAT-4' } },
    ] })
    const mergedFix = { id: 'FIX-8', relations: { ...RELEASE, branch: 'fix/FIX-8-x' } }
    closeOnItsBranch(directory, 'origin/release/1.x', mergedFix)
    closeOnItsBranch(directory, 'origin/release/1.x', { id: 'FIX-9', relations: RELEASE })

    deliverTo(directory, 'release/1.x', [
      { id: 'FIX-2', relations: RELEASE, files: reportWithFollowUp },
      { id: 'FEAT-5' },
      { id: 'FEAT-7', relations: { rel_parent: 'EPIC-6' } },
      mergedFix,
    ])
    deliverTo(directory, 'dev', [{ id: 'FIX-3', relations: RELEASE }, { id: 'FEAT-4', files: reportWithFollowUp }])
    return directory
  }

  const directory = repositoryWithDeliveries()

  it('overview compte livré un chantier clos dans sa base, et lui seul [FEAT-152 AC-19]', () => {
    assertDeliveries(jsonOf(directory, 'overview', '--json'), {
      'FIX-2': ['delivered', false],
      'FEAT-4': ['delivered', false],
      'FEAT-7': ['delivered', false],
      'FIX-8': ['delivered', false],
      'FIX-3': ['in-progress', false],
      'FEAT-5': ['in-progress', false],
      'FIX-9': ['done', true],
    })
  })

  it('list --ready ne compte comme travaux en cours que les chantiers absents de leur base [FEAT-152 AC-19]', () => {
    // FIX-3 and FEAT-5.
    assert.equal(readyOf(directory).wip.count, 2)
  })

  it('la branche de référence de la vue d’ensemble est la base du projet : la suite d’un correctif de version n’y est pas encore [FEAT-152 AC-19]', () => {
    const { referenceBranch, followUps } = jsonOf(directory, 'overview', '--json')
    assert.equal(referenceBranch, 'origin/dev')
    assert.deepEqual(idsOf(followUps), ['FEAT-4/F1'])
  })

  it('une dépendance livrée dans une autre base que celle du chantier le bloque ; livrée dans la sienne, elle le laisse prêt [FEAT-152 AC-21]', () => {
    const { ready, blocked } = readyOf(directory)
    assert.deepEqual(idsOf(ready), ['FEAT-11', 'FEAT-13'])
    assert.deepEqual(causesById(blocked), {
      'FEAT-10': onlyOn('origin/release/1.x', 'FIX-2'),
      'FEAT-12': onlyOn('origin/dev', 'FEAT-4'),
    })
  })

  it('les dépendances se jugent dans la base du projet même quand la branche par défaut de git est inconnue [FEAT-152 AC-21]', () => {
    const withoutDefault = repositoryWithBases({ config: PROJECT, workItems: [
      { id: 'FEAT-4' },
      { id: 'FEAT-13', relations: { ...planNotAccepted, rel_depends_on: 'FEAT-4' } },
    ] })
    deliverTo(withoutDefault, 'dev', [{ id: 'FEAT-4' }])
    git(withoutDefault, 'update-ref', '-d', 'refs/remotes/origin/main')

    const { ready, warnings } = readyOf(withoutDefault)
    assert.deepEqual(idsOf(ready), ['FEAT-13'])
    assert.deepEqual(warnings, [])
  })
})

describe('delivery of the children of an EPIC delivered as a whole', () => {
  const wholeEpic = (id, branch, relations = {}) => ({ id, relations: { epic_delivery: 'whole', branch, ...relations } })
  const childOf = (id, parent) => ({ id, relations: { rel_parent: parent } })

  // EPIC-1, open, is delivered in release/1.x. Its branch holds its child FEAT-3, and EPIC-5, closed, with FEAT-6.
  // EPIC-2 was delivered in release/1.x with its child FEAT-4, its branch being deleted since.
  // To plan: FEAT-7, child of EPIC-1, and FIX-8 (release/1.x) wait for FEAT-3, FIX-9 (release/1.x) for FEAT-4.
  function repositoryWithWholeEpics() {
    const openEpic = wholeEpic('EPIC-1', 'epic/crm', RELEASE)
    const deliveredEpic = wholeEpic('EPIC-2', 'epic/billing', RELEASE)
    const nestedEpic = wholeEpic('EPIC-5', 'epic/crm-mail', { rel_parent: 'EPIC-1' })
    const directory = repositoryWithBases({ workItems: [
      openEpic,
      deliveredEpic,
      nestedEpic,
      { id: 'FEAT-7', relations: { ...planNotAccepted, rel_parent: 'EPIC-1', rel_depends_on: 'FEAT-3' } },
      { id: 'FIX-8', relations: { ...planNotAccepted, ...RELEASE, rel_depends_on: 'FEAT-3' } },
      { id: 'FIX-9', relations: { ...planNotAccepted, ...RELEASE, rel_depends_on: 'FEAT-4' } },
    ] })
    advanceRemoteBranch(directory, 'origin', 'epic/crm', 'origin/release/1.x')
    deliverTo(directory, 'epic/crm', [childOf('FEAT-3', 'EPIC-1'), nestedEpic, childOf('FEAT-6', 'EPIC-5')])
    deliverTo(directory, 'release/1.x', [deliveredEpic, childOf('FEAT-4', 'EPIC-2')])
    return directory
  }

  const directory = repositoryWithWholeEpics()

  it('overview ne compte livré un enfant clos que lorsque l’EPIC a rejoint sa propre base, EPIC imbriqué compris [FEAT-152 AC-28]', () => {
    assertDeliveries(jsonOf(directory, 'overview', '--json'), {
      'FEAT-3': ['done', true],
      'FEAT-6': ['done', true],
      'FEAT-4': ['delivered', false],
      'EPIC-2': ['delivered', false],
    })
  })

  it('un enfant clos dans la branche de l’EPIC ne bloque pas un autre enfant ; hors de l’EPIC, il bloque jusqu’à la livraison de celui-ci [FEAT-152 AC-28]', () => {
    const { ready, blocked } = readyOf(directory)
    assert.deepEqual(idsOf(ready), ['FEAT-7', 'FIX-9'])
    assert.deepEqual(causesById(blocked), { 'FIX-8': onlyOn('origin/epic/crm', 'FEAT-3') })
  })
})

describe('closed work items whose base no longer exists', () => {
  const DELETED_BASE = { branch_base: 'release/2.x' }
  const lots = '| Ordre | Chantier | Lot |\n|---|---|---|\n| 1 | FEAT-404 | envoi |\n'

  // All are closed on main, FIX-5 alone having it as its base; FEAT-4 takes the base of EPIC-3.
  const directory = repositoryWithBases({ workItems: [
    { id: 'FIX-2', status: 'done', relations: DELETED_BASE },
    { id: 'EPIC-3', status: 'done', relations: DELETED_BASE, files: { 'plan.md': `# Plan\n\n## Lots\n${lots}` } },
    { id: 'FEAT-4', status: 'done', relations: { rel_parent: 'EPIC-3' } },
    { id: 'FIX-5', status: 'done' },
  ] })

  it('overview ne les compte ni en cours ni livrés, même clos dans une autre branche [FEAT-152 AC-29]', () => {
    assertDeliveries(jsonOf(directory, 'overview', '--json'), {
      'FIX-2': ['done', false],
      'EPIC-3': ['done', false],
      'FEAT-4': ['done', false],
      'FIX-5': ['delivered', false],
    })
  })

  it('overview et list --problems ne signalent pas leur base [FEAT-152 AC-29]', () => {
    for (const command of [['overview', '--json'], ['list', '--problems'], ['list', '--problems', '--json']]) {
      const { status, stderr, output } = atelierRun(directory, ...command)
      assert.equal(status, 0, output)
      assert.doesNotMatch(stderr, /release\/2\.x|branch_base|base indisponible/, command.join(' '))
    }
    assert.equal(atelierRun(directory, 'list', '--problems').stdout.trim(), 'Aucune incohérence trouvée.')

    const { problems, ready } = jsonOf(directory, 'overview', '--json')
    assert.deepEqual(problems.warnings, [])
    assert.deepEqual(ready.warnings, [])
  })
})

describe('closed work items whose base is hidden by an unreadable EPIC', () => {
  const UNKNOWN_KEY = { unknown_key: 'yes' }

  it('overview ne les compte ni livrés ni à livrer, même clos dans la branche par défaut, que l’EPIC soit livré d’un bloc ou non [FEAT-152 AC-23]', () => {
    const directory = repositoryWithBases({ workItems: [
      { id: 'EPIC-1', relations: UNKNOWN_KEY },
      { id: 'FEAT-2', status: 'done', relations: { rel_parent: 'EPIC-1' } },
      { id: 'EPIC-3', relations: { ...UNKNOWN_KEY, epic_delivery: 'whole', branch: 'epic/crm' } },
      { id: 'FEAT-4', status: 'done', relations: { rel_parent: 'EPIC-3' } },
    ] })
    assertDeliveries(jsonOf(directory, 'overview', '--json'), {
      'FEAT-2': ['done', false],
      'FEAT-4': ['done', false],
    })
  })
})

describe('closed work items when the base of the project cannot be found', () => {
  it('overview ne les compte ni livrés ni à livrer, même clos dans la branche par défaut, qui ne devient pas la branche de référence [FEAT-152 AC-3]', () => {
    const directory = repositoryWithBases({ config: { branchBase: 'develop' }, workItems: [{ id: 'FEAT-2', status: 'done' }] })
    const model = jsonOf(directory, 'overview', '--json')
    assertDeliveries(model, { 'FEAT-2': ['done', false] })
    assert.equal(model.referenceBranch, null)
  })
})

describe('cost of the delivery judged in a declared base', () => {
  it('autant de processus git pour trois chantiers clos sur une même base que pour un seul', () => {
    const closedOnRelease = (id) => ({ id, relations: RELEASE })
    const directory = repositoryWithBases()
    const processes = () => gitProcessesOf(() => jsonOf(directory, 'overview', '--json'))

    deliverTo(directory, 'release/1.x', [closedOnRelease('FIX-1')])
    const forOne = processes()
    deliverTo(directory, 'release/1.x', [closedOnRelease('FIX-2'), closedOnRelease('FIX-3')])
    assert.equal(processes(), forOne)
  })
})
