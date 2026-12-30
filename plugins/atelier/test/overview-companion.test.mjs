import assert from 'node:assert/strict'
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { git } from './helpers.mjs'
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

  it('un chantier done dans la branche courante du compagnon est done, jamais delivered [FEAT-143 AC-2]', () => {
    const { companion, project, configDir } = worldToPlan()
    writeWorkItem(companion, { id: 'FEAT-1', status: 'done' })
    commitFiles(companion, {}, 'docs(work-items): [FEAT-1] done')
    assert.deepEqual(statesOf(project, configDir), { 'FEAT-1': 'done', 'FEAT-2': 'ready' })
  })

  it('un FEAT signé passe de ready à in-progress quand son plan accepté est commité dans le compagnon [FEAT-143 AC-20]', () => {
    const { companion, project, configDir } = worldToPlan()
    assert.deepEqual(statesOf(project, configDir), { 'FEAT-1': 'ready', 'FEAT-2': 'ready' })
    writeWorkItem(companion, { id: 'FEAT-1', files: { 'plan.md': '# Plan\n' } })
    commitFiles(companion, {}, 'docs(work-items): [FEAT-1] plan')
    assert.deepEqual(statesOf(project, configDir), { 'FEAT-1': 'in-progress', 'FEAT-2': 'ready' })
  })
})
