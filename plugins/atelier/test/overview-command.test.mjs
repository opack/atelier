import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { makeRepository, writeWorkItem } from './helpers.mjs'
import { commitAll, overviewOf, overviewWorld, run } from './helpers-overview.mjs'

// `atelier overview --json`: the model of the overview (FEAT-87 slice 1), computed on a real
// repository. The keys and the codes are the contract (ADR 0024).

const TOP_LEVEL_KEYS = ['fetch', 'followUps', 'generatedAt', 'history', 'mode', 'problems', 'ready', 'referenceBranch', 'relations', 'schemaVersion', 'unavailable', 'workItems']
const WORK_ITEM_KEYS = ['awaitingDelivery', 'branch', 'causes', 'closed', 'createdAt', 'delivery', 'dependsOn', 'documents', 'id', 'location', 'lot', 'origin', 'parent', 'replaces', 'slice', 'state', 'status', 'step', 'title', 'type']

// `atelier list --all --json`, parsed (exit code 0 checked).
function listedAll(directory) {
  const result = run(directory, 'list', '--all', '--json')
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout)
}

const lines = (text) => text.split(/\r?\n/).filter((line) => line.trim() !== '')

describe('atelier overview --json', () => {
  const directory = overviewWorld()
  // Computed once, at the first test that needs it (a failure is then reported by that test).
  let computed = null
  const modelOf = () => (computed ??= overviewOf(directory).model)
  const item = (id) => {
    const found = modelOf().workItems.find((workItem) => workItem.id === id)
    assert.ok(found, `${id} absent du modèle : ${modelOf().workItems.map((workItem) => workItem.id).join(', ')}`)
    return found
  }

  it('sort en code 0 un JSON aux clés de premier niveau du contrat, schemaVersion 4, date ISO, mode projet, branche de référence résolue [FEAT-87 AC-1]', () => {
    const model = modelOf()
    assert.deepEqual(Object.keys(model).sort(), TOP_LEVEL_KEYS)
    assert.equal(model.schemaVersion, 4)
    assert.match(model.generatedAt, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/)
    const age = Date.now() - Date.parse(model.generatedAt)
    assert.ok(age >= 0 && age < 10 * 60 * 1000, `generatedAt n’est pas l’heure de la génération : ${model.generatedAt}`)
    assert.equal(model.mode, 'project')
    assert.equal(model.referenceBranch, 'origin/main')
    assert.deepEqual(model.unavailable, [])
  })

  it('un élément par chantier de atelier list --all, dans son ordre, clos et branches locales et distantes compris, aux clés exactes [FEAT-87 AC-1]', () => {
    const model = modelOf()
    assert.deepEqual(model.workItems.map((workItem) => workItem.id), listedAll(directory).map((workItem) => workItem.id))
    for (const id of ['FIX-23', 'FIX-26', 'FEAT-30', 'FEAT-40']) {
      item(id)
    }
    for (const workItem of model.workItems) {
      assert.deepEqual(Object.keys(workItem).sort(), WORK_ITEM_KEYS, workItem.id)
    }
  })

  it('étape en code de atelier list (jamais son libellé), tranche seulement pour un chantier signé sur une tranche numérotée, tranche hors du plan transmise [FEAT-87 AC-2]', () => {
    const model = modelOf()
    const listedById = new Map(listedAll(directory).map((workItem) => [workItem.id, workItem]))
    for (const workItem of model.workItems) {
      assert.equal(workItem.step, listedById.get(workItem.id).step, workItem.id)
    }
    assert.equal(item('FEAT-22').step, 'work-item-review')
    assert.deepEqual(item('FEAT-20').slice, { current: 2, count: 4 })
    assert.deepEqual(item('FEAT-24').slice, { current: 5, count: 4 })
    for (const id of ['FEAT-21', 'FEAT-22', 'FIX-23', 'TEC-25', 'FEAT-40']) {
      assert.equal(item(id).slice, null, id)
    }
  })

  it('branche déclarée (null sans branch:), emplacement de la version montrée, clos jugé sur la version montrée, en attente de livraison hors de la branche de référence, date de création [FEAT-87 AC-2]', () => {
    assert.equal(item('TEC-25').branch, null)
    assert.equal(item('FEAT-40').branch, 'feat/FEAT-40-x')
    assert.equal(item('FIX-23').location, null)
    assert.equal(item('FIX-26').location, 'fix/FIX-26-x')
    assert.equal(item('FEAT-40').location, 'origin/feat/FEAT-40-x')
    assert.equal(item('FIX-23').closed, true)
    assert.equal(item('FEAT-45').closed, true)
    assert.equal(item('FIX-26').closed, true, 'done sur sa seule branche non fusionnée : clos, version montrée par list (ADR 0025)')
    assert.equal(item('FEAT-21').closed, false)
    assert.equal(item('FIX-23').awaitingDelivery, false, 'done et livré dans la branche de référence')
    assert.equal(item('FIX-26').awaitingDelivery, true, 'done sur sa seule branche : clos, en attente de livraison')
    assert.equal(item('FEAT-21').awaitingDelivery, false, 'pas clos')
    assert.equal(item('TEC-25').createdAt, '2026-12-07')
    assert.equal(item('FEAT-21').createdAt, null)
  })

  it('liens d’un chantier : union de ses versions, origine normalisée en majuscules, parent de la version montrée [FEAT-87 AC-3]', () => {
    const feat30 = item('FEAT-30')
    assert.deepEqual(new Set(feat30.dependsOn), new Set(['FEAT-100', 'FEAT-21', 'TEC-25']))
    assert.equal(feat30.dependsOn.length, 3)
    assert.deepEqual(new Set(feat30.origin), new Set(['FEAT-45/F1', 'FEAT-45/F2']))
    assert.equal(feat30.origin.length, 2)
    assert.deepEqual(feat30.replaces, ['FIX-23'])
    const listed = listedAll(directory).find((workItem) => workItem.id === 'FEAT-30')
    assert.deepEqual(feat30.parent, [listed.parent])
  })

  it('relations : une entrée par lien distinct, suites citées séparées, cible inconnue marquée, tri par relation puis numéro de cible [FEAT-87 AC-3]', () => {
    const model = modelOf()
    const ofFeat30 = model.relations.filter((relation) => relation.source === 'FEAT-30')
    assert.deepEqual(ofFeat30, [
      { source: 'FEAT-30', relation: 'parent', target: 'EPIC-2', targetKnown: false },
      { source: 'FEAT-30', relation: 'depends-on', target: 'FEAT-21', targetKnown: true },
      { source: 'FEAT-30', relation: 'depends-on', target: 'TEC-25', targetKnown: true },
      { source: 'FEAT-30', relation: 'depends-on', target: 'FEAT-100', targetKnown: false },
      { source: 'FEAT-30', relation: 'origin', target: 'FEAT-45', followUp: 'F1', targetKnown: true },
      { source: 'FEAT-30', relation: 'origin', target: 'FEAT-45', followUp: 'F2', targetKnown: true },
      { source: 'FEAT-30', relation: 'replaces', target: 'FIX-23', targetKnown: true },
    ])
  })

  it('relations déduites des seuls champs du modèle, groupées par source dans l’ordre des chantiers [FEAT-87 AC-3]', () => {
    const model = modelOf()
    const position = new Map(model.workItems.map((workItem, index) => [workItem.id, index]))
    const sources = model.relations.map((relation) => position.get(relation.source))
    assert.ok(sources.every((value, index) => value !== undefined && (index === 0 || value >= sources[index - 1])), JSON.stringify(model.relations))
    const fromFields = model.workItems.flatMap((workItem) => [
      ...workItem.parent.map((target) => `${workItem.id} parent ${target}`),
      ...workItem.dependsOn.map((target) => `${workItem.id} depends-on ${target}`),
      ...workItem.origin.map((target) => `${workItem.id} origin ${target}`),
      ...workItem.replaces.map((target) => `${workItem.id} replaces ${target}`),
    ])
    const fromRelations = model.relations.map(({ source, relation, target, followUp }) => `${source} ${relation} ${followUp ? `${target}/${followUp}` : target}`)
    assert.deepEqual(new Set(fromRelations), new Set(fromFields))
    assert.equal(fromRelations.length, new Set(fromFields).size)
  })

  it('section ready identique à atelier list --ready --json, avertissements de configuration aussi sur la sortie d’erreur [FEAT-87 AC-4]', () => {
    const listed = run(directory, 'list', '--ready', '--json')
    assert.equal(listed.status, 0, listed.output)
    const { model: again, result } = overviewOf(directory)
    assert.deepEqual(again.ready, JSON.parse(listed.stdout))
    assert.ok(again.ready.warnings.some((warning) => warning.code === 'invalid-wip-limit'), JSON.stringify(again.ready.warnings))
    assert.deepEqual(again.unavailable, [])
    for (const line of lines(listed.stderr)) {
      assert.ok(lines(result.stderr).includes(line), `avertissement absent de la sortie d’erreur : ${line}\n---\n${result.stderr}`)
    }
  })

  it('sans branche de référence : section ready partielle identique à list --ready, referenceBranch null, unavailable limité à la section followUps, message sur la sortie d’erreur [FEAT-87 AC-4]', () => {
    const lonely = makeRepository('trunk')
    writeWorkItem(lonely, { id: 'FEAT-3', status: 'draft' })
    commitAll(lonely)
    const listed = run(lonely, 'list', '--ready', '--json')
    assert.equal(listed.status, 0, listed.output)
    const { model: partial, result } = overviewOf(lonely)
    assert.equal(partial.referenceBranch, null)
    assert.deepEqual(partial.unavailable, [{ section: 'followUps', reason: 'no-reference-branch' }])
    assert.deepEqual(partial.ready, JSON.parse(listed.stdout))
    assert.ok(partial.ready.warnings.some((warning) => warning.code === 'no-reference-branch'), JSON.stringify(partial.ready.warnings))
    assert.ok(lines(listed.stderr).length > 0, listed.output)
    for (const line of lines(listed.stderr)) {
      assert.ok(lines(result.stderr).includes(line), `avertissement absent de la sortie d’erreur : ${line}\n---\n${result.stderr}`)
    }
  })
})
