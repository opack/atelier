import assert from 'node:assert/strict'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { shownVersions } from '../lib/list-versions.mjs'
import { overviewModel } from '../lib/overview.mjs'
import { readyAnalysis } from '../lib/ready.mjs'
import { buildWorkItemIndex } from '../lib/relations.mjs'
import { versionFacts } from '../lib/work-item-facts.mjs'
import { git, headOf } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, excludeFileOf, inClient, writeRegistry } from './helpers-companion.mjs'
import { embeddedModel } from './helpers-overview-page.mjs'
import { commitFiles, planNotAccepted, writeWorkItem } from './helpers.mjs'

// `atelier overview` in a project followed by a companion (FEAT-87 slice 4): work items and
// configuration read in the companion, the page written in the `.atelier/` of the project repository,
// nothing changed in either repository.

// Companion on its branch `trunk` (FEAT-1, FEAT-2); client project on `main` with decoys (FEAT-9),
// `.atelier/` excluded by git as the companion setup sets it.
function world() {
  const configDir = configDirectory()
  const companion = companionRepository(['FEAT-1', 'FEAT-2'], { branchFormat: null })
  git(companion, 'switch', '-q', '-c', 'trunk')
  const project = clientWithDecoys()
  appendFileSync(excludeFileOf(project), '\n.atelier/\n')
  writeRegistry(configDir, { 'github.com/client/app': companion })
  return { companion, project, configDir }
}

describe('atelier overview in a companion', () => {
  it('--json puis --html : chantiers du compagnon, mode companion, branche de référence du compagnon, page dans le .atelier/ du projet, aucun des deux dépôts changé [FEAT-87 AC-12]', () => {
    const { companion, project, configDir } = world()
    const status = (directory) => git(directory, 'status', '--porcelain', '--untracked-files=all')
    const before = { companion: status(companion), project: status(project) }

    const json = inClient(project, configDir, 'overview', '--json')
    assert.equal(json.status, 0, json.output)
    const model = JSON.parse(json.stdout)
    assert.equal(model.mode, 'companion')
    assert.equal(model.referenceBranch, 'trunk')
    assert.deepEqual(model.workItems.map((item) => item.id).sort(), ['FEAT-1', 'FEAT-2'])

    const html = inClient(project, configDir, 'overview', '--html')
    assert.equal(html.status, 0, html.output)
    const page = join(project, '.atelier', 'overview.html')
    assert.ok(existsSync(page), `page absente du dépôt du projet\n${html.output}`)
    assert.ok(!existsSync(join(companion, '.atelier', 'overview.html')), 'page écrite dans le compagnon')
    const embedded = JSON.parse(embeddedModel(readFileSync(page, 'utf8')))
    assert.equal(embedded.mode, 'companion')
    assert.deepEqual(embedded.workItems.map((item) => item.id).sort(), ['FEAT-1', 'FEAT-2'])

    assert.deepEqual({ companion: status(companion), project: status(project) }, before)
  })
})

describe('atelier overview in a companion, without the exclusion of .atelier/', () => {
  it('--html dans un projet dont .atelier/ n’est pas encore exclu par git : l’exclusion est posée, la page n’apparaît pas dans git status [FEAT-87 AC-12]', () => {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1'], { branchFormat: null })
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    const status = (directory) => git(directory, 'status', '--porcelain', '--untracked-files=all')
    const before = { companion: status(companion), project: status(project) }

    const html = inClient(project, configDir, 'overview', '--html')
    assert.equal(html.status, 0, html.output)
    assert.ok(existsSync(join(project, '.atelier', 'overview.html')), `page absente du dépôt du projet\n${html.output}`)
    assert.deepEqual({ companion: status(companion), project: status(project) }, before)
  })
})

describe('state of the work items of atelier overview in a companion', () => {
  // The same world, FEAT-1 and FEAT-2 waiting for their plan.
  function worldToPlan() {
    const made = world()
    for (const id of ['FEAT-1', 'FEAT-2']) {
      writeWorkItem(made.companion, { id, relations: planNotAccepted })
    }
    commitFiles(made.companion, {}, 'docs(work-items): specs')
    return made
  }

  // The states of the model, as { id: state }.
  function statesOf(project, configDir) {
    const result = inClient(project, configDir, 'overview', '--json')
    assert.equal(result.status, 0, result.output)
    return Object.fromEntries(JSON.parse(result.stdout).workItems.map(({ id, state }) => [id, state]))
  }

  it('un chantier done est delivered une fois sa livraison enregistrée ou s’il n’a rien à livrer ; sinon il est done et attend sa livraison [FEAT-146 AC-1]', () => {
    const { companion, project, configDir } = worldToPlan()
    git(project, 'switch', '-q', '-c', 'feature/two')
    commitFiles(project, { 'src/two.js': 'export const two = 2\n' }, 'feat: two')
    const notMerged = headOf(project)
    git(project, 'switch', '-q', 'main')
    writeWorkItem(companion, { id: 'FEAT-1', status: 'done', relations: { delivered_at: '2026-12-20' } })
    writeWorkItem(companion, { id: 'FEAT-2', status: 'done', relations: { reviewed_commit: notMerged } })
    writeWorkItem(companion, { id: 'SPIKE-3', status: 'done' })
    writeWorkItem(companion, { id: 'EPIC-4', status: 'done' })
    commitFiles(companion, {}, 'docs(work-items): [FEAT-1] done')

    const result = inClient(project, configDir, 'overview', '--json')
    assert.equal(result.status, 0, result.output)
    assert.deepEqual(JSON.parse(result.stdout).workItems.map(({ id, state, awaitingDelivery }) => [id, state, awaitingDelivery]), [
      ['FEAT-1', 'delivered', false],
      ['FEAT-2', 'done', true],
      ['SPIKE-3', 'delivered', false],
      ['EPIC-4', 'delivered', false],
    ])
  })

  it('un FEAT signé passe de ready à in-progress quand son plan accepté est commité dans le compagnon [FEAT-143 AC-20]', () => {
    const { companion, project, configDir } = worldToPlan()
    assert.deepEqual(statesOf(project, configDir), { 'FEAT-1': 'ready', 'FEAT-2': 'ready' })
    writeWorkItem(companion, { id: 'FEAT-1', files: { 'plan.md': '# Plan\n' } })
    commitFiles(companion, {}, 'docs(work-items): [FEAT-1] plan')
    assert.deepEqual(statesOf(project, configDir), { 'FEAT-1': 'in-progress', 'FEAT-2': 'ready' })
  })
})

// The delivery of the work items, on an index in memory. `deliveryProofs`: the answer of git for each
// work item whose proof was sought, as a Map id → { code: 'proven' | 'not-proven' } or
// { code: 'unverifiable', cause }.
describe('delivery of the work items of the model, from proofs given in memory', () => {
  const BRANCH = 'trunk'

  // The [state, awaitingDelivery, delivery] of each work item of `headers` ({ id, status, … }), all of
  // them committed on the current branch, which is also the reference branch.
  function deliveriesOf(headers, { mode = 'companion', referenceBranch = BRANCH, proofs = {} } = {}) {
    const versions = headers.map((header) => {
      const data = { type: header.id.split('-')[0], title: `Essai ${header.id}`, ...header }
      return { id: data.id, directory: `${data.id}-x`, data, facts: versionFacts({ data, specBody: '', planText: '', files: ['spec.md'] }) }
    })
    const index = buildWorkItemIndex(versions.map((version) => ({ ...version, path: `/p/docs/work-items/${version.directory}` })), [], versions)
    const { states, report } = readyAnalysis(index, { currentBranch: BRANCH, baseOf: () => null, referenceBranch: mode === 'companion' ? null : referenceBranch })
    const model = overviewModel({
      index,
      versions: shownVersions(index, BRANCH),
      ready: report,
      states,
      referenceBranch,
      currentBranch: BRANCH,
      mode,
      generatedAt: '2026-12-28T12:00:00.000Z',
      deliveryProofs: new Map(Object.entries(proofs)),
    })
    return Object.fromEntries(model.workItems.map(({ id, state, awaitingDelivery, delivery }) => [id, [state, awaitingDelivery, delivery]]))
  }

  it('un chantier done est delivered si git prouve sa livraison ; non prouvée ou non vérifiable, il reste done et attend, avec la cause [FEAT-146 AC-1]', () => {
    const headers = ['FEAT-1', 'FEAT-2', 'FEAT-3'].map((id) => ({ id, status: 'done' }))
    headers.push({ id: 'EPIC-4', status: 'done', integration_branch: 'yes' }, { id: 'EPIC-5', status: 'done', integration_branch: 'yes' })
    const proofs = {
      'FEAT-1': { code: 'proven' },
      'FEAT-2': { code: 'not-proven' },
      'FEAT-3': { code: 'unverifiable', cause: 'commit-not-found' },
      'EPIC-4': { code: 'proven' },
      'EPIC-5': { code: 'not-proven' },
    }
    assert.deepEqual(deliveriesOf(headers, { proofs }), {
      'FEAT-1': ['delivered', false, { code: 'proven' }],
      'FEAT-2': ['done', true, { code: 'not-proven' }],
      'FEAT-3': ['done', true, { code: 'unverifiable', cause: 'commit-not-found' }],
      'EPIC-4': ['delivered', false, { code: 'proven' }],
      'EPIC-5': ['done', true, { code: 'not-proven' }],
    })
  })

  it('branche de référence inconnue : un chantier done dont la livraison n’est pas prouvée reste done et attend sa livraison [FEAT-146 AC-1]', () => {
    assert.deepEqual(deliveriesOf([{ id: 'FEAT-1', status: 'done' }], { referenceBranch: null, proofs: { 'FEAT-1': { code: 'not-proven' } } }), {
      'FEAT-1': ['done', true, { code: 'not-proven' }],
    })
  })

  it('une livraison enregistrée porte sa date, un SPIKE et un EPIC sans branche d’intégration n’ont rien à livrer [FEAT-146 AC-1]', () => {
    const headers = [
      { id: 'FEAT-1', status: 'done', delivered_at: '2026-12-20' },
      { id: 'SPIKE-2', status: 'done' },
      { id: 'EPIC-3', status: 'done' },
    ]
    assert.deepEqual(deliveriesOf(headers), {
      'FEAT-1': ['delivered', false, { code: 'recorded', at: '2026-12-20' }],
      'SPIKE-2': ['delivered', false, { code: 'nothing-to-deliver' }],
      'EPIC-3': ['delivered', false, { code: 'nothing-to-deliver' }],
    })
  })

  it('un chantier pas done garde son état et n’a pas de livraison, même sans rien à livrer [FEAT-146 AC-1]', () => {
    const headers = [
      { id: 'FEAT-1', status: 'signed' },
      { id: 'SPIKE-2', status: 'draft' },
      { id: 'SPIKE-3', status: 'abandoned' },
    ]
    assert.deepEqual(deliveriesOf(headers), {
      'FEAT-1': ['signed', false, null],
      'SPIKE-2': ['draft', false, null],
      'SPIKE-3': ['abandoned', false, null],
    })
  })

  it('en projet, l’état vient de la seule branche de référence, sans livraison dans le modèle [FEAT-146 AC-1]', () => {
    const headers = [{ id: 'FEAT-1', status: 'done', delivered_at: '2026-12-20' }, { id: 'SPIKE-2', status: 'done' }]
    assert.deepEqual(deliveriesOf(headers, { mode: 'project' }), {
      'FEAT-1': ['delivered', false, null],
      'SPIKE-2': ['delivered', false, null],
    })
    assert.deepEqual(deliveriesOf(headers, { mode: 'project', referenceBranch: null }), {
      'FEAT-1': ['done', false, null],
      'SPIKE-2': ['done', false, null],
    })
  })
})
