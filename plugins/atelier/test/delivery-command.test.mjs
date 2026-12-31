import assert from 'node:assert/strict'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { git, headOf, makeWorkItemsRepository, runCli, specData, workItemDirectoryOf } from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, seed, writeRegistry } from './helpers-companion.mjs'

// `atelier record-delivery <ID>…`: the delivery of a work item, written in the header of its spec, in a
// companion only. The caller commits the specs whose paths it prints.

const today = () => new Date().toISOString().slice(0, 10)

// A client project followed by a companion that holds the work items `items`, none of them active.
function world(items) {
  const configDir = configDirectory()
  const companion = companionRepository([], { branchFormat: null })
  for (const item of items) {
    seed(companion, item)
  }
  const project = clientWithDecoys()
  writeRegistry(configDir, { 'github.com/client/app': companion })
  const run = (cliArguments) => atelierWithEnv(project, { CLAUDE_CONFIG_DIR: configDir }, ...cliArguments)
  return { companion, project, run }
}

function assertPrintsSpecs(result, companion, ids) {
  const lines = result.stdout.trim().split(/\r?\n/).map((line) => line.replaceAll('\\', '/'))
  assert.deepEqual(lines, ids.map((id) => join(workItemDirectoryOf(companion, id), 'spec.md').replaceAll('\\', '/')))
}

// Asserts a refusal that names the work item and the reason, and leaves no change in `directories`.
function assertRefused(result, { id, reason, directories, label }) {
  assert.notEqual(result.status, 0, `${label}: ${result.output}`)
  assert.ok(result.stderr.includes(id), `${label}: ${result.output}`)
  assert.match(result.stderr, reason, label)
  for (const directory of directories) {
    assert.equal(git(directory, 'status', '--porcelain').trim(), '', label)
  }
}

describe('atelier record-delivery', () => {
  it('writes the date of the day and nothing else [FEAT-146 AC-5]', () => {
    const { companion, project, run } = world([
      { id: 'FEAT-1', status: 'done', relations: { reviewed_commit: 'a'.repeat(40) } },
    ])
    const before = specData(companion, 'FEAT-1')

    const result = run(['record-delivery', 'FEAT-1'])

    assert.equal(result.status, 0, result.output)
    assert.deepEqual(specData(companion, 'FEAT-1'), { ...before, delivered_at: today() })
    assertPrintsSpecs(result, companion, ['FEAT-1'])
    assert.equal(git(project, 'status', '--porcelain').trim(), '')
  })

  it('writes the date of the day for a work item whose code is already in the reference branch of the client [FEAT-146 AC-5]', () => {
    const { companion, project, run } = world([])
    seed(companion, { id: 'FEAT-1', status: 'done', relations: { reviewed_commit: headOf(project) } })
    const before = specData(companion, 'FEAT-1')

    const result = run(['record-delivery', 'FEAT-1'])

    assert.equal(result.status, 0, result.output)
    assert.deepEqual(specData(companion, 'FEAT-1'), { ...before, delivered_at: today() })
  })

  it('writes every given work item, an EPIC with an integration branch included [FEAT-146 AC-5]', () => {
    const { companion, run } = world([
      { id: 'FEAT-1', status: 'done' },
      { id: 'EPIC-3', status: 'done', relations: { integration_branch: 'yes' } },
      { id: 'FEAT-4', status: 'done' },
    ])

    const result = run(['record-delivery', 'FEAT-1', 'EPIC-3'])

    assert.equal(result.status, 0, result.output)
    assert.equal(specData(companion, 'FEAT-1').delivered_at, today())
    assert.equal(specData(companion, 'EPIC-3').delivered_at, today())
    assert.ok(!specData(companion, 'FEAT-4').delivered_at, 'work item not asked for')
    assertPrintsSpecs(result, companion, ['FEAT-1', 'EPIC-3'])
  })

  it('writes none of the given work items when one is refused [FEAT-146 AC-5]', () => {
    const { companion, run } = world([{ id: 'FEAT-1', status: 'done' }, { id: 'FEAT-2', status: 'signed' }])
    const result = run(['record-delivery', 'FEAT-1', 'FEAT-2'])
    assertRefused(result, { id: 'FEAT-2', reason: /\bdone\b/, directories: [companion], label: 'last one refused' })
  })

  it('refuses a work item that is not done, unknown, already delivered or without anything to deliver, and writes nothing [FEAT-146 AC-6]', () => {
    const { companion, project, run } = world([
      { id: 'FEAT-1', status: 'signed' },
      { id: 'FEAT-2', status: 'abandoned' },
      { id: 'FEAT-3', status: 'done', relations: { delivered_at: '2026-12-01' } },
      { id: 'SPIKE-4', status: 'done' },
      { id: 'EPIC-5', status: 'done' },
    ])
    for (const [label, id, reason] of [
      ['signed', 'FEAT-1', /\bdone\b/],
      ['abandoned', 'FEAT-2', /\bdone\b/],
      ['unknown', 'FEAT-99', /inconnu|introuvable/],
      ['already delivered', 'FEAT-3', /déjà/],
      ['SPIKE', 'SPIKE-4', /rien à livrer/],
      ['EPIC without an integration branch', 'EPIC-5', /rien à livrer/],
    ]) {
      assertRefused(run(['record-delivery', id]), { id, reason, directories: [companion, project], label })
    }
  })

  it('refuses in a project without a companion, and writes nothing [FEAT-146 AC-6]', () => {
    const directory = makeWorkItemsRepository({ main: [{ id: 'FEAT-1', status: 'done' }] })
    const result = runCli(directory, ['record-delivery', 'FEAT-1'])
    assert.notEqual(result.status, 0, result.output)
    assert.match(result.stderr, /compagnon/)
    assert.equal(git(directory, 'status', '--porcelain').trim(), '')
  })
})
