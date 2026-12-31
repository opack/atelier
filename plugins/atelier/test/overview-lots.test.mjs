import assert from 'node:assert/strict'
import { readdirSync } from 'node:fs'
import { describe, it } from 'node:test'
import { git, makeRepository, planNotAccepted, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'
import { commitAll, overviewOf } from './helpers-overview.mjs'

// The lot of each work item in `atelier overview --json` (`lot`): the order of the lot that cites it
// in the plan of its parent EPIC, read first in the branch of the shown version of the work item,
// then in the branch where `atelier list --problems` reads the plan of the EPIC.

const HEADER = '| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |\n|---|---|---|---|---|---|'

// The plan of an EPIC with the given lots, [order, identifiers] each.
const planOfLots = (...lots) => `# Plan\n\n## Lots\n${HEADER}\n${lots.map(([order, workItems]) => `| ${order} | ${workItems} | lot | FEAT | — | AC-1 |`).join('\n')}\n`

const writeEpic = (directory, id, lots, { status = 'signed', ...relations } = {}) =>
  writeWorkItem(directory, { id, status, relations: { branch: `epic/${id}-x`, ...relations }, files: { 'plan.md': planOfLots(...lots) } })
const writeChild = (directory, id, parent, status = 'signed') =>
  writeWorkItem(directory, { id, status, relations: { ...planNotAccepted, branch: `feat/${id}-x`, ...(parent && { rel_parent: parent }) } })

// Creates `branch` from the current commit of main, runs `write` there, commits, then comes back to main.
function onBranch(directory, branch, write) {
  git(directory, 'switch', '-q', '-c', branch, 'main')
  write()
  commitAll(directory)
  git(directory, 'switch', '-q', 'main')
}

// The lots of the work items `ids`, as { id: lot } (undefined for one without the key).
function lotsOf(model, ids) {
  return Object.fromEntries(ids.map((id) => {
    const found = model.workItems.find((workItem) => workItem.id === id)
    assert.ok(found, `${id} absent du modèle`)
    return [id, found.lot]
  }))
}

describe('lot of the work items of atelier overview --json', () => {
  it('lot lu dans la branche du chantier, sinon dans la branche de référence ; null pour un enfant qu’aucun lot ne cite, sous un plan invalide, ou sans parent ; le même de toute branche courante [FEAT-143 AC-3]', () => {
    const directory = makeRepository('main')
    writeEpic(directory, 'EPIC-7', [[1, '']])
    writeEpic(directory, 'EPIC-8', [[1, 'FEAT-6'], [1, '']])
    writeChild(directory, 'FEAT-4', 'EPIC-7')
    writeChild(directory, 'FEAT-5', null)
    writeChild(directory, 'FEAT-6', 'EPIC-8')
    commitAll(directory)
    onBranch(directory, 'feat/FEAT-1-x', () => {
      writeChild(directory, 'FEAT-1', 'EPIC-7')
      writeEpic(directory, 'EPIC-7', [[1, ''], [9, 'FEAT-1']])
    })
    onBranch(directory, 'feat/FEAT-2-x', () => writeChild(directory, 'FEAT-2', 'EPIC-7'))
    onBranch(directory, 'feat/FEAT-3-x', () => {
      writeChild(directory, 'FEAT-3', 'EPIC-7')
      writeEpic(directory, 'EPIC-7', [[1, ''], [5, 'FEAT-3']])
    })
    writeEpic(directory, 'EPIC-7', [[1, ''], [2, 'FEAT-2, FEAT-5'], [3, 'FEAT-3']])
    commitAll(directory)

    const expected = { 'FEAT-1': 9, 'FEAT-2': 2, 'FEAT-3': 5, 'FEAT-4': null, 'FEAT-5': null, 'FEAT-6': null, 'EPIC-7': null }
    for (const branch of ['main', 'feat/FEAT-1-x', 'feat/FEAT-2-x']) {
      git(directory, 'switch', '-q', branch)
      assert.deepEqual(lotsOf(overviewOf(directory).model, Object.keys(expected)), expected, `depuis ${branch}`)
    }
  })

  it('EPIC à branche d’intégration : lot lu dans cette branche tant qu’il est ouvert, dans la branche de référence quand il est clos ; null quand il est ouvert et que cette branche est introuvable [FEAT-143 AC-3]', () => {
    const integration = { integration_branch: 'yes' }
    const directory = makeRepository('main')
    writeEpic(directory, 'EPIC-10', [[1, '']], integration)
    commitAll(directory)
    onBranch(directory, 'epic/EPIC-10-x', () => writeEpic(directory, 'EPIC-10', [[6, 'FEAT-11']], integration))
    onBranch(directory, 'feat/FEAT-11-x', () => writeChild(directory, 'FEAT-11', 'EPIC-10'))
    onBranch(directory, 'feat/FEAT-21-x', () => writeChild(directory, 'FEAT-21', 'EPIC-20', 'done'))
    onBranch(directory, 'feat/FEAT-31-x', () => writeChild(directory, 'FEAT-31', 'EPIC-30', 'done'))
    onBranch(directory, 'feat/FEAT-41-x', () => writeChild(directory, 'FEAT-41', 'EPIC-40'))
    onBranch(directory, 'epic/EPIC-30-x', () => writeEpic(directory, 'EPIC-30', [[7, 'FEAT-31']], { status: 'done', ...integration }))
    writeEpic(directory, 'EPIC-10', [[1, 'FEAT-11']], integration)
    // Closed, its integration branch deleted since.
    writeEpic(directory, 'EPIC-20', [[4, 'FEAT-21']], { status: 'done', ...integration })
    // Closed, its integration branch still there, with another lot.
    writeEpic(directory, 'EPIC-30', [[3, 'FEAT-31']], { status: 'done', ...integration })
    // Open, without its integration branch: never read in the reference branch instead.
    writeEpic(directory, 'EPIC-40', [[8, 'FEAT-41']], integration)
    commitAll(directory)
    // From a branch without EPIC-20, EPIC-30 nor EPIC-40: their plans are neither in the current tree
    // nor in the branches of their children.
    git(directory, 'switch', '-q', 'feat/FEAT-11-x')

    const expected = { 'FEAT-11': 6, 'FEAT-21': 4, 'FEAT-31': 3, 'FEAT-41': null }
    assert.deepEqual(lotsOf(overviewOf(directory).model, Object.keys(expected)), expected)
  })
})

// The model of `atelier overview --json` and its number of git processes (one trace file per process,
// counted recursively: a measurement of the suite may redirect them to a subfolder).
function tracedOverview(directory) {
  const traces = temporaryDirectory('atelier-feat143-trace-')
  const result = atelierWithEnv(directory, { GIT_TRACE2_EVENT: traces }, 'overview', '--json')
  assert.equal(result.status, 0, result.output)
  const processes = readdirSync(traces, { withFileTypes: true, recursive: true }).filter((entry) => entry.isFile()).length
  assert.ok(processes > 0, 'aucune trace de git : GIT_TRACE2_EVENT ignoré')
  return { model: JSON.parse(result.stdout), processes }
}

describe('atelier overview --json, git processes', () => {
  it('appels à git identiques avec 1 ou 4 chantiers, chacun avec son état et son lot lu sur sa branche [FEAT-143 AC-3]', () => {
    const processes = [1, 4].map((count) => {
      const directory = makeRepository('main')
      writeEpic(directory, 'EPIC-90', [[1, '']])
      commitAll(directory)
      const numbers = Array.from({ length: count }, (_, position) => position + 1)
      for (const number of numbers) {
        onBranch(directory, `feat/FEAT-${number}-x`, () => {
          writeChild(directory, `FEAT-${number}`, 'EPIC-90')
          writeEpic(directory, 'EPIC-90', [[number, `FEAT-${number}`]])
        })
      }
      const traced = tracedOverview(directory)
      const ids = numbers.map((number) => `FEAT-${number}`)
      assert.deepEqual(lotsOf(traced.model, ids), Object.fromEntries(numbers.map((number) => [`FEAT-${number}`, number])))
      assert.ok(ids.every((id) => traced.model.workItems.find((workItem) => workItem.id === id).state === 'ready'), 'chaque enfant est jugé prêt')
      return traced.processes
    })
    assert.equal(processes[1], processes[0])
  })
})
