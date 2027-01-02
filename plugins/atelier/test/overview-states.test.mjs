import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { git, makeRepository, planNotAccepted, writeWorkItem } from './helpers.mjs'
import { commitAll, overviewOf, run } from './helpers-overview.mjs'

// The state of each work item in `atelier overview --json` (`state`, and `causes`: why it cannot
// start), on real repositories, and its agreement with the groups of `atelier list --ready`.

const PLAN = { 'plan.md': '# Plan\n' }
const UNREADABLE = { slice: 'chantier' }

const itemsById = (model) => new Map(model.workItems.map((workItem) => [workItem.id, workItem]))

// The values of `key` for the work items `ids`, as { id: value } (undefined for one without the key).
function valuesOf(model, key, ids) {
  const byId = itemsById(model)
  return Object.fromEntries(ids.map((id) => {
    assert.ok(byId.has(id), `${id} absent du modèle`)
    return [id, byId.get(id)[key]]
  }))
}

// A repository on feat/FEAT-30-x, behind the reference branch `main`, FEAT-4 being started and waited
// for by most of the others:
// - TEC-1 draft; FEAT-2 signed; FEAT-3 signed, waiting for FEAT-4; FEAT-4 signed with a plan;
// - EPIC-5 signed with a plan, without child; EPIC-6 signed with a plan, parent of FEAT-4;
// - FEAT-8 done on its branch only; FEAT-9 done on main only;
// - EPIC-10 and FEAT-19 signed here, done on main; FIX-11 abandoned;
// - EPIC-12 signed, EPIC-13 draft, without child; EPIC-14 signed without plan, parent of FEAT-8;
// - FEAT-15 and FEAT-16 (with a plan) signed, TEC-20 draft, FEAT-21 done on main only, all unreadable;
// - EPIC-17 whose integration branch does not exist, parent of FEAT-18, signed;
// - FEAT-22 signed, depending on FEAT-9, delivered.
function statesWorld() {
  const directory = makeRepository('main')
  const waiting = { rel_depends_on: 'FEAT-4' }
  const toPlan = planNotAccepted
  writeWorkItem(directory, { id: 'TEC-1', status: 'draft', relations: waiting })
  writeWorkItem(directory, { id: 'FEAT-2', relations: toPlan })
  writeWorkItem(directory, { id: 'FEAT-3', relations: { ...toPlan, ...waiting } })
  writeWorkItem(directory, { id: 'FEAT-4', relations: { rel_parent: 'EPIC-6', rel_depends_on: 'TEC-1' }, files: PLAN })
  writeWorkItem(directory, { id: 'EPIC-5', files: PLAN })
  writeWorkItem(directory, { id: 'EPIC-6', files: PLAN })
  writeWorkItem(directory, { id: 'EPIC-10', relations: waiting, files: PLAN })
  writeWorkItem(directory, { id: 'FEAT-19', relations: waiting })
  writeWorkItem(directory, { id: 'FIX-11', status: 'abandoned', relations: waiting })
  writeWorkItem(directory, { id: 'EPIC-12', relations: waiting })
  writeWorkItem(directory, { id: 'EPIC-13', status: 'draft', relations: waiting })
  writeWorkItem(directory, { id: 'EPIC-14' })
  writeWorkItem(directory, { id: 'FEAT-15', relations: { ...UNREADABLE, ...waiting } })
  writeWorkItem(directory, { id: 'FEAT-16', relations: UNREADABLE, files: PLAN })
  writeWorkItem(directory, { id: 'EPIC-17', relations: { epic_delivery: 'whole', branch: 'epic/EPIC-17-x' }, files: PLAN })
  writeWorkItem(directory, { id: 'FEAT-18', relations: { ...toPlan, rel_parent: 'EPIC-17' } })
  writeWorkItem(directory, { id: 'TEC-20', status: 'draft', relations: UNREADABLE })
  writeWorkItem(directory, { id: 'FEAT-22', relations: { ...toPlan, rel_depends_on: 'FEAT-9' } })
  commitAll(directory)
  git(directory, 'branch', '-q', 'feat/FEAT-30-x')
  git(directory, 'switch', '-q', '-c', 'feat/FEAT-8-x')
  writeWorkItem(directory, { id: 'FEAT-8', status: 'done', relations: { rel_parent: 'EPIC-14', ...waiting } })
  commitAll(directory)
  git(directory, 'switch', '-q', 'main')
  for (const id of ['FEAT-9', 'EPIC-10', 'FEAT-19']) {
    writeWorkItem(directory, { id, status: 'done', relations: waiting })
  }
  writeWorkItem(directory, { id: 'FEAT-21', status: 'done', relations: UNREADABLE })
  commitAll(directory, 'docs(work-items): delivered')
  git(directory, 'switch', '-q', 'feat/FEAT-30-x')
  return directory
}

describe('state of the work items of atelier overview --json', () => {
  const directory = statesWorld()
  // Computed once, at the first test that needs it (a failure is then reported by that test).
  let computed = null
  const modelOf = () => (computed ??= overviewOf(directory).model)

  it('un seul état par chantier : brouillon, prêt, bloqué, en cours, clos, livré ou abandonné, EPIC compris [FEAT-143 AC-1]', () => {
    const expected = {
      'TEC-1': 'draft',
      'FEAT-2': 'ready',
      'FEAT-3': 'blocked',
      'FEAT-4': 'in-progress',
      'EPIC-5': 'ready',
      'EPIC-6': 'in-progress',
      'FEAT-8': 'done',
      'FEAT-9': 'delivered',
      'EPIC-10': 'delivered',
      'FIX-11': 'abandoned',
      'TEC-20': 'draft',
      'FEAT-21': 'delivered',
      'FEAT-22': 'ready',
    }
    assert.deepEqual(valuesOf(modelOf(), 'state', Object.keys(expected)), expected)
  })

  it('un EPIC sans plan est en cours dès qu’il a un enfant, même clos [FEAT-143 AC-1]', () => {
    assert.deepEqual(valuesOf(modelOf(), 'state', ['EPIC-14']), { 'EPIC-14': 'in-progress' })
  })

  it('les causes d’un brouillon et d’un signé pas commencé, EPIC compris ; aucune pour un chantier commencé, clos, livré ou abandonné qui a pourtant une dépendance pas livrée [FEAT-143 AC-1]', () => {
    const model = modelOf()
    const causes = [{ cause: 'not-done', dependency: 'FEAT-4', status: 'signed' }]
    assert.deepEqual(valuesOf(model, 'state', ['EPIC-12', 'EPIC-13']), { 'EPIC-12': 'blocked', 'EPIC-13': 'draft' })
    assert.deepEqual(valuesOf(model, 'causes', ['TEC-1', 'FEAT-3', 'EPIC-12', 'EPIC-13']), { 'TEC-1': causes, 'FEAT-3': causes, 'EPIC-12': causes, 'EPIC-13': causes })
    assert.deepEqual(valuesOf(model, 'causes', ['FEAT-2', 'FEAT-4', 'EPIC-5', 'FEAT-8', 'FEAT-9', 'EPIC-10', 'FIX-11', 'FEAT-22']), {
      'FEAT-2': [], 'FEAT-4': [], 'EPIC-5': [], 'FEAT-8': [], 'FEAT-9': [], 'EPIC-10': [], 'FIX-11': [], 'FEAT-22': [],
    })
  })

  it('atelier list --ready donne les prêts, les bloqués, les brouillons et le compte des travaux en cours de state, avec les mêmes causes, EPIC exclus [FEAT-143 AC-21]', () => {
    const listed = run(directory, 'list', '--ready', '--json')
    assert.equal(listed.status, 0, listed.output)
    const { ready, blocked, drafts, wip } = JSON.parse(listed.stdout)
    const { workItems } = modelOf()
    const inState = (state) => workItems.filter((workItem) => workItem.type !== 'EPIC' && workItem.state === state)
    const withCauses = (items) => Object.fromEntries(items.map(({ id, causes }) => [id, causes ?? []]))
    assert.deepEqual(withCauses(inState('ready')), withCauses(ready))
    assert.deepEqual(withCauses(inState('blocked')), withCauses(blocked))
    assert.deepEqual(withCauses(inState('draft')), withCauses(drafts))
    assert.equal(inState('in-progress').length, wip.count)
    // The comparison bears on every group, an unavailable base and an unreadable work item included.
    assert.deepEqual(Object.keys(withCauses(ready)), ['FEAT-2', 'FEAT-22'])
    assert.deepEqual(Object.keys(withCauses(blocked)), ['FEAT-3', 'FEAT-18'])
    assert.deepEqual(Object.keys(withCauses(drafts)), ['TEC-1', 'TEC-20'])
    assert.deepEqual(inState('in-progress').map((workItem) => workItem.id), ['FEAT-4', 'FEAT-16'])
    assert.deepEqual(withCauses(inState('signed')), { 'FEAT-15': [] }, 'illisible, signé et sans plan : pas jugé')
  })
})

describe('state of the work items without a reference branch', () => {
  it('un chantier done est done ; un signé pas commencé à base inconnue, EPIC compris, est signed ; aucune cause montrée, brouillon compris [FEAT-143 AC-2]', () => {
    const directory = makeRepository('trunk')
    const waiting = { rel_depends_on: 'TEC-99' }
    writeWorkItem(directory, { id: 'FEAT-1', status: 'done' })
    writeWorkItem(directory, { id: 'FEAT-2', relations: planNotAccepted })
    writeWorkItem(directory, { id: 'FEAT-3', relations: { ...planNotAccepted, ...waiting } })
    writeWorkItem(directory, { id: 'EPIC-4' })
    writeWorkItem(directory, { id: 'FEAT-5', files: PLAN })
    writeWorkItem(directory, { id: 'TEC-6', status: 'draft', relations: waiting })
    commitAll(directory)

    const { model } = overviewOf(directory)
    assert.equal(model.referenceBranch, null)
    const ids = ['FEAT-1', 'FEAT-2', 'FEAT-3', 'EPIC-4', 'FEAT-5', 'TEC-6']
    assert.deepEqual(valuesOf(model, 'state', ids), {
      'FEAT-1': 'done', 'FEAT-2': 'signed', 'FEAT-3': 'signed', 'EPIC-4': 'signed', 'FEAT-5': 'in-progress', 'TEC-6': 'draft',
    })
    assert.deepEqual(valuesOf(model, 'causes', ids), Object.fromEntries(ids.map((id) => [id, []])))
  })

  it('l’enfant signé pas commencé d’un EPIC à branche d’intégration est prêt ou bloqué, avec sa cause, comme dans atelier list --ready [FEAT-143 AC-2]', () => {
    const directory = makeRepository('trunk')
    const parent = { ...planNotAccepted, rel_parent: 'EPIC-1' }
    writeWorkItem(directory, { id: 'EPIC-1', relations: { epic_delivery: 'whole', branch: 'epic/EPIC-1-x' } })
    writeWorkItem(directory, { id: 'FEAT-2', relations: parent })
    writeWorkItem(directory, { id: 'FEAT-3', relations: { ...parent, rel_depends_on: 'FEAT-4' } })
    writeWorkItem(directory, { id: 'FEAT-4', files: PLAN })
    commitAll(directory)
    git(directory, 'branch', '-q', 'epic/EPIC-1-x')

    const causes = [{ cause: 'not-done', dependency: 'FEAT-4', status: 'signed' }]
    const listed = run(directory, 'list', '--ready', '--json')
    assert.equal(listed.status, 0, listed.output)
    const { ready, blocked } = JSON.parse(listed.stdout)
    assert.deepEqual(ready.map((workItem) => workItem.id), ['FEAT-2'])
    assert.deepEqual(blocked.map((workItem) => [workItem.id, workItem.causes]), [['FEAT-3', causes]])

    const { model } = overviewOf(directory)
    const children = ['FEAT-2', 'FEAT-3']
    assert.equal(model.referenceBranch, null)
    assert.deepEqual(valuesOf(model, 'state', children), { 'FEAT-2': 'ready', 'FEAT-3': 'blocked' })
    assert.deepEqual(valuesOf(model, 'causes', children), { 'FEAT-2': [], 'FEAT-3': causes })
  })
})

describe('start of a work item in a project', () => {
  it('un FEAT signé passe de ready à in-progress quand son plan accepté est commité sur sa branche, vu d’une autre branche [FEAT-143 AC-20]', () => {
    const directory = makeRepository('main')
    const workItem = { id: 'FEAT-1', relations: { branch: 'feat/FEAT-1-x' } }
    writeWorkItem(directory, { ...workItem, relations: { ...workItem.relations, ...planNotAccepted } })
    commitAll(directory)
    assert.deepEqual(valuesOf(overviewOf(directory).model, 'state', ['FEAT-1']), { 'FEAT-1': 'ready' })

    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    writeWorkItem(directory, { ...workItem, files: PLAN })
    commitAll(directory, 'docs(work-items): [FEAT-1] plan')
    git(directory, 'switch', '-q', 'main')
    assert.deepEqual(valuesOf(overviewOf(directory).model, 'state', ['FEAT-1']), { 'FEAT-1': 'in-progress' })
  })
})
