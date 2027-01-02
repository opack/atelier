import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { shownVersions } from '../lib/list-versions.mjs'
import { overviewModel } from '../lib/overview.mjs'
import { buildWorkItemIndex } from '../lib/relations.mjs'
import { versionFacts } from '../lib/work-item-facts.mjs'

// The model of the overview (FEAT-87), computed on an index given in memory, without a repository:
// relations deduplicated and sorted, parent taken from another version, awaiting delivery judged on
// the reference branch and not on the location of the shown version.

const CURRENT = 'feat/FEAT-1-x'
const READY = { ready: [], blocked: [], wip: { limit: null, count: 0, reached: false }, warnings: [] }

// A version of a work item: header from `status` and `fields`.
function version(id, status, fields = {}) {
  const data = { id, type: id.split('-')[0], title: `Essai ${id}`, status, ...fields }
  return { id, directory: `${id}-x`, data, facts: versionFacts({ data, specBody: '', planText: '', files: ['spec.md'] }) }
}

// Index built from versions: `disk` (current tree on disk), `head` (committed version of the current
// branch, the disk one when not given), `branches` (branch name → versions; origin/… is remote).
function indexOf({ disk = [], head = disk, branches = {} }) {
  return buildWorkItemIndex(
    disk.map((entry) => ({ ...entry, path: `/p/docs/work-items/${entry.directory}` })),
    Object.entries(branches).flatMap(([branch, versions]) => versions.map((entry) => ({ ...entry, branch, date: 0, local: !branch.startsWith('origin/') }))),
    head,
  )
}

// The model of `index`, the current branch being CURRENT.
function modelOf(index, referenceBranch = 'main') {
  return overviewModel({
    index,
    versions: shownVersions(index, CURRENT),
    ready: READY,
    referenceBranch,
    currentBranch: CURRENT,
    mode: 'project',
    generatedAt: '2026-12-09T12:00:00.000Z',
  })
}

const relationsFrom = (model, source) => model.relations.filter((relation) => relation.source === source).map(({ source: _, ...rest }) => rest)

function itemOf(model, id) {
  const found = model.workItems.find((workItem) => workItem.id === id)
  assert.ok(found, `${id} absent du modèle`)
  return found
}

describe('relations of the model, on an index in memory', () => {
  it('un lien déclaré par plusieurs versions, ou écrit en minuscules dans l’une, ne donne qu’une relation [FEAT-87 AC-3]', () => {
    const index = indexOf({
      disk: [version('FEAT-30', 'signed', { rel_depends_on: 'FEAT-20', rel_origin: 'feat-45/f1', rel_replaces: 'FEAT-10' })],
      branches: { 'feat/FEAT-30-x': [version('FEAT-30', 'signed', { rel_depends_on: 'FEAT-20, feat-20', rel_origin: 'FEAT-45/F1', rel_replaces: 'feat-10' })] },
    })
    assert.deepEqual(relationsFrom(modelOf(index), 'FEAT-30'), [
      { relation: 'depends-on', target: 'FEAT-20', targetKnown: false },
      { relation: 'origin', target: 'FEAT-45', followUp: 'F1', targetKnown: false },
      { relation: 'replaces', target: 'FEAT-10', targetKnown: false },
    ])
  })

  it('relations triées par source dans l’ordre des chantiers, puis parent, depends-on, origin, replaces, puis cible par numéro, puis suite par numéro, quel que soit l’ordre d’écriture [FEAT-87 AC-3]', () => {
    const index = indexOf({
      disk: [
        version('FEAT-30', 'signed', {
          rel_replaces: 'FEAT-11',
          rel_origin: 'FEAT-45/F10, FEAT-9, FEAT-45/F2, FEAT-45',
          rel_depends_on: 'FEAT-10, FEAT-9',
          rel_parent: 'EPIC-2',
        }),
        version('FEAT-4', 'signed', { rel_depends_on: 'FEAT-30' }),
      ],
    })
    const model = modelOf(index)
    assert.deepEqual(model.relations.map(({ source, relation, target, followUp }) => [source, relation, target, followUp ?? '']), [
      ['FEAT-4', 'depends-on', 'FEAT-30', ''],
      ['FEAT-30', 'parent', 'EPIC-2', ''],
      ['FEAT-30', 'depends-on', 'FEAT-9', ''],
      ['FEAT-30', 'depends-on', 'FEAT-10', ''],
      ['FEAT-30', 'origin', 'FEAT-9', ''],
      ['FEAT-30', 'origin', 'FEAT-45', ''],
      ['FEAT-30', 'origin', 'FEAT-45', 'F2'],
      ['FEAT-30', 'origin', 'FEAT-45', 'F10'],
      ['FEAT-30', 'replaces', 'FEAT-11', ''],
    ])
    assert.ok(model.relations.every((relation) => !('followUp' in relation) || relation.followUp), 'clé followUp vide')
  })

  it('sans parent dans la version montrée, le parent est le premier d’une autre version, et c’est la seule relation parent [FEAT-87 AC-3]', () => {
    const index = indexOf({
      disk: [version('FEAT-30', 'signed', { branch: CURRENT })],
      branches: {
        'feat/FEAT-30-x': [version('FEAT-30', 'signed', { rel_parent: 'EPIC-2' })],
        'feat/FEAT-30-y': [version('FEAT-30', 'signed', { rel_parent: 'EPIC-3' })],
      },
    })
    const model = modelOf(index)
    const [parent] = itemOf(model, 'FEAT-30').parent
    assert.ok(['EPIC-2', 'EPIC-3'].includes(parent), `parent repris d’une autre version attendu : ${parent}`)
    assert.deepEqual(itemOf(model, 'FEAT-30').parent, [parent])
    assert.deepEqual(model.relations.filter((relation) => relation.relation === 'parent'), [{ source: 'FEAT-30', relation: 'parent', target: parent, targetKnown: false }])
  })
})

describe('awaiting delivery, on an index in memory', () => {
  it('done dans l’arbre courant de sa branche non fusionnée : clos ici, en attente de livraison [FEAT-87 AC-2]', () => {
    const index = indexOf({
      disk: [version('FEAT-30', 'done', { branch: CURRENT })],
      branches: { main: [version('FEAT-30', 'signed')] },
    })
    const item = itemOf(modelOf(index), 'FEAT-30')
    assert.equal(item.location, null)
    assert.equal(item.closed, true)
    assert.equal(item.awaitingDelivery, true)
  })

  it('done sur une autre branche et done dans la branche de référence : pas en attente, quel que soit l’emplacement montré [FEAT-87 AC-2]', () => {
    const index = indexOf({
      branches: {
        'fix/FIX-26-x': [version('FIX-26', 'done', { branch: 'fix/FIX-26-x' })],
        main: [version('FIX-26', 'done', { branch: 'fix/FIX-26-x' })],
      },
    })
    const item = itemOf(modelOf(index), 'FIX-26')
    assert.notEqual(item.location, null, 'la version montrée doit être celle de sa branche pour ce cas')
    assert.equal(item.closed, true)
    assert.equal(item.awaitingDelivery, false)
  })

  it('abandonné absent de la branche de référence : clos, jamais en attente de livraison [FEAT-87 AC-2]', () => {
    const index = indexOf({ disk: [version('FEAT-31', 'abandoned', { branch: CURRENT })] })
    const item = itemOf(modelOf(index), 'FEAT-31')
    assert.equal(item.closed, true)
    assert.equal(item.awaitingDelivery, false)
  })

  it('sans branche de référence, aucun chantier en attente de livraison [FEAT-87 AC-2]', () => {
    const index = indexOf({
      disk: [version('FEAT-30', 'done', { branch: CURRENT })],
      branches: { 'fix/FIX-26-x': [version('FIX-26', 'done', { branch: 'fix/FIX-26-x' })] },
    })
    const model = modelOf(index, null)
    assert.equal(model.referenceBranch, null)
    for (const id of ['FEAT-30', 'FIX-26']) {
      assert.equal(itemOf(model, id).closed, true, id)
      assert.equal(itemOf(model, id).awaitingDelivery, false, id)
    }
  })
})
