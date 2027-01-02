import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { commitFiles, git } from './helpers.mjs'
import { clientWithDecoys } from './helpers-companion.mjs'
import { develop, deliveryIn, followed, gitProcessesOf, NOT_PROVEN, PROVEN, squashMerge, unverifiable } from './helpers-delivery.mjs'

// The proof by git that the code of a closed work item reached the client is sought, in a companion, in the branch
// where the work item is delivered (ADR 0083): its base, or the one of its EPIC delivered as a whole.

const RELEASE = { branch_base: 'release/1.x' }
const DELETED_BASE = { branch_base: 'release/2.x' }

// Creates `base` on the remote of the client, as its clone knows it, with `branches` squashed into it; no local
// branch of that name is left.
function publishBase(project, base, branches) {
  git(project, 'switch', '-q', '-c', base, 'main')
  branches.forEach((branch) => squashMerge(project, branch))
  git(project, 'update-ref', `refs/remotes/origin/${base}`, base)
  git(project, 'switch', '-q', 'main')
  git(project, 'branch', '-q', '-D', base)
}

const closedAt = (id, commit, relations = {}) => ({ id, status: 'done', relations: { reviewed_commit: commit, ...relations } })

function overviewIn({ run }) {
  const result = run('overview', '--json')
  assert.equal(result.status, 0, result.output)
  return { model: JSON.parse(result.stdout), stderr: result.stderr }
}

const awaitsDelivery = (model, id) => model.workItems.find((workItem) => workItem.id === id).awaitingDelivery

// Without its base, git can prove nothing: only the user can say that the work item was delivered.
function assertAwaitsDeclaration(model, id) {
  assert.deepEqual(deliveryIn(model, id), unverifiable('base-not-found'))
  assert.equal(awaitsDelivery(model, id), true, `${id} n’attend pas sa livraison`)
}

describe('delivery proven in the base of the work item, in a companion', () => {
  // A client whose companion declares dev as the base of the project. Each branch of code is named after the base that
  // receives it: `release-*` in release/1.x, `dev-*` in dev, `epic-*` in the branch of EPIC-5, open. The code of FIX-9
  // and FIX-10, whose base no longer exists, is in main too; only FIX-10 was declared delivered.
  function worldOfBases() {
    const project = clientWithDecoys()
    const reviewed = Object.fromEntries(['release-fix', 'release-epic', 'dev-fix', 'dev-feature', 'dev-orphan', 'main-feature', 'epic-feature']
      .map((branch) => [branch, develop(project, branch, { [`src/${branch}.js`]: 'code\n' })]))
    publishBase(project, 'release/1.x', ['release-fix', 'release-epic'])
    publishBase(project, 'dev', ['dev-fix', 'dev-feature', 'dev-orphan'])
    publishBase(project, 'epic/crm', ['epic-feature'])
    squashMerge(project, 'main-feature')
    squashMerge(project, 'dev-orphan')
    git(project, 'update-ref', 'refs/remotes/origin/main', 'main')

    const world = followed(project, [
      closedAt('FIX-1', reviewed['release-fix'], RELEASE),
      closedAt('FIX-2', reviewed['dev-fix'], RELEASE),
      closedAt('FEAT-3', reviewed['dev-feature']),
      closedAt('FEAT-4', reviewed['main-feature']),
      { id: 'EPIC-5', relations: { ...RELEASE, epic_delivery: 'whole', branch: 'epic/crm' } },
      closedAt('FEAT-6', reviewed['epic-feature'], { rel_parent: 'EPIC-5' }),
      closedAt('EPIC-7', reviewed['release-epic'], { ...RELEASE, epic_delivery: 'whole', branch: 'epic/billing' }),
      closedAt('FEAT-8', reviewed['release-epic'], { rel_parent: 'EPIC-7' }),
      closedAt('FIX-9', reviewed['dev-orphan'], DELETED_BASE),
      closedAt('FIX-10', reviewed['dev-orphan'], { ...DELETED_BASE, delivered_at: '2026-12-20' }),
    ])
    commitFiles(world.companion, { '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', branchFormat: null, branchBase: 'dev' }) })
    return world
  }

  // Read once, at the first test that needs it.
  let read = null
  const overview = () => (read ??= overviewIn(worldOfBases()))

  function assertDeliveries(expected) {
    const { model } = overview()
    assert.deepEqual(Object.fromEntries(Object.keys(expected).map((id) => [id, deliveryIn(model, id)])), expected)
  }

  it('code fusionné dans la base du chantier, la sienne ou celle du projet : livraison prouvée ; dans une autre branche : non prouvée [FEAT-152 AC-19]', () => {
    assertDeliveries({ 'FIX-1': PROVEN, 'FIX-2': NOT_PROVEN, 'FEAT-3': PROVEN, 'FEAT-4': NOT_PROVEN })
  })

  it('enfant d’un EPIC livré d’un bloc : livraison prouvée dans la base de l’EPIC, pas dans sa branche [FEAT-152 AC-28]', () => {
    assertDeliveries({ 'FEAT-6': NOT_PROVEN, 'EPIC-7': PROVEN, 'FEAT-8': PROVEN })
  })

  it('base disparue : livraison non vérifiable de cause base-not-found, même si son code est dans une autre branche, en attente de sa déclaration, sans rien sur la sortie d’erreur [FEAT-152 AC-29]', () => {
    const { model, stderr } = overview()
    assertAwaitsDeclaration(model, 'FIX-9')
    assert.equal(stderr, '')
  })

  it('base disparue, livraison déclarée : chantier livré, qui n’est plus en attente [FEAT-152 AC-29]', () => {
    assertDeliveries({ 'FIX-10': ['delivered', { code: 'recorded', at: '2026-12-20' }] })
    assert.equal(awaitsDelivery(overview().model, 'FIX-10'), false)
  })
})

describe('delivery of the child of an unreadable EPIC, in a companion', () => {
  it('sa base est inconnue : livraison non vérifiable de cause base-not-found, même si son code est dans la branche par défaut, en attente de sa déclaration [FEAT-152 AC-23]', () => {
    const project = clientWithDecoys()
    const reviewed = develop(project, 'feature', { 'src/feature.js': 'code\n' })
    squashMerge(project, 'feature')
    git(project, 'update-ref', 'refs/remotes/origin/main', 'main')

    const { model } = overviewIn(followed(project, [
      { id: 'EPIC-1', relations: { unknown_key: 'yes' } },
      closedAt('FEAT-2', reviewed, { rel_parent: 'EPIC-1' }),
    ]))
    assertAwaitsDeclaration(model, 'FEAT-2')
  })
})

describe('delivery when the base of the project cannot be found, in a companion', () => {
  it('livraison non vérifiable de cause base-not-found, même si le code est dans la branche par défaut, en attente de sa déclaration [FEAT-152 AC-3, AC-4]', () => {
    const project = clientWithDecoys()
    const reviewed = develop(project, 'feature', { 'src/feature.js': 'code\n' })
    squashMerge(project, 'feature')
    git(project, 'update-ref', 'refs/remotes/origin/main', 'main')

    const world = followed(project, [closedAt('FEAT-2', reviewed)])
    commitFiles(world.companion, { '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', branchBase: 'develop' }) })
    assertAwaitsDeclaration(overviewIn(world).model, 'FEAT-2')
  })
})

describe('cost of the proof sought in a declared base', () => {
  it('autant de processus git pour trois chantiers clos sur une même base que pour un seul', () => {
    const project = clientWithDecoys()
    const reviewed = ['first', 'second', 'third'].map((branch) => develop(project, branch, { [`src/${branch}.js`]: 'code\n' }))
    publishBase(project, 'release/1.x', ['first', 'second', 'third'])

    const closedFixes = reviewed.map((commit, index) => closedAt(`FIX-${index + 1}`, commit, RELEASE))
    const processesFor = (workItems) => {
      const world = followed(project, workItems)
      return gitProcessesOf(() => overviewIn(world))
    }
    assert.equal(processesFor(closedFixes), processesFor(closedFixes.slice(0, 1)))
  })
})
