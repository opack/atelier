import assert from 'node:assert/strict'
import { existsSync, writeFileSync } from 'node:fs'
import { delimiter, join } from 'node:path'
import { describe, it } from 'node:test'
import { git, makeWorkItemsRepository, runCli, specData, specFileText, temporaryDirectory, workItemDirectoryOf } from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, seed, writeRegistry } from './helpers-companion.mjs'

// `atelier record-delivery <ID>…` and `atelier record-pr <ID> <url>`: the delivery of a work item, written
// in the header of its spec, in a companion only. The caller commits the specs whose paths they print.

const PR_URL = 'https://github.com/client/app/pull/7'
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
  const run = (cliArguments, env = {}) => atelierWithEnv(project, { CLAUDE_CONFIG_DIR: configDir, ...env }, ...cliArguments)
  return { companion, project, run }
}

// A `gh` first in the PATH that leaves a file behind when it is called (POSIX only: on Windows it is never found).
function watchedGh() {
  const directory = temporaryDirectory('atelier-gh-')
  const calls = join(directory, 'calls')
  writeFileSync(join(directory, 'gh'), `#!/bin/sh\necho "$@" >> '${calls}'\n`, { mode: 0o755 })
  return { env: { PATH: `${directory}${delimiter}${process.env.PATH}` }, wasCalled: () => existsSync(calls) }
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
  it('writes the date of the day and nothing else, without calling gh, even when a pull request is known [FEAT-146 AC-5]', () => {
    const { companion, project, run } = world([
      { id: 'FEAT-1', status: 'done', relations: { pr_url: PR_URL, reviewed_commit: 'a'.repeat(40) } },
    ])
    const before = specData(companion, 'FEAT-1')
    const gh = watchedGh()

    const result = run(['record-delivery', 'FEAT-1'], gh.env)

    assert.equal(result.status, 0, result.output)
    assert.deepEqual(specData(companion, 'FEAT-1'), { ...before, delivered_at: today() })
    assertPrintsSpecs(result, companion, ['FEAT-1'])
    assert.equal(gh.wasCalled(), false, 'gh called')
    assert.equal(git(project, 'status', '--porcelain').trim(), '')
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

describe('atelier record-pr', () => {
  it('writes the link of a signed or done work item, on any host, then replaces it, without declaring the delivery [FEAT-146 AC-7]', () => {
    const { companion, project, run } = world([{ id: 'FEAT-1', status: 'signed' }, { id: 'FEAT-2', status: 'done' }])
    for (const id of ['FEAT-1', 'FEAT-2']) {
      const before = specData(companion, id)
      for (const url of [PR_URL, 'https://gitlab.example.com/client/app/-/merge_requests/12']) {
        const result = run(['record-pr', id, url])
        assert.equal(result.status, 0, result.output)
        assert.deepEqual(specData(companion, id), { ...before, pr_url: url })
        assertPrintsSpecs(result, companion, [id])
      }
    }
    assert.equal(git(project, 'status', '--porcelain').trim(), '')
  })

  it('refuses a value that is not an https:// URL, and keeps the link already recorded [FEAT-146 AC-7]', () => {
    const { companion, run } = world([{ id: 'FEAT-1', status: 'done', relations: { pr_url: PR_URL } }])
    const before = specFileText(companion, 'FEAT-1')
    for (const value of ['12', '#12', 'http://github.com/client/app/pull/8', 'github.com/client/app/pull/8', 'https://', 'https://github.com/client/app/pull/8 #12']) {
      const result = run(['record-pr', 'FEAT-1', value])
      assert.notEqual(result.status, 0, `${value}: ${result.output}`)
      assert.match(result.stderr, /https:\/\//, value)
      assert.equal(specFileText(companion, 'FEAT-1'), before, value)
    }
  })

  it('refuses a draft, an abandoned or an unknown work item, and writes nothing [FEAT-146 AC-7]', () => {
    const { companion, project, run } = world([{ id: 'FEAT-1', status: 'draft' }, { id: 'FEAT-2', status: 'abandoned' }])
    for (const [label, id, reason] of [
      ['draft', 'FEAT-1', /draft|brouillon/],
      ['abandoned', 'FEAT-2', /abandon/],
      ['unknown', 'FEAT-99', /inconnu|introuvable/],
    ]) {
      assertRefused(run(['record-pr', id, PR_URL]), { id, reason, directories: [companion, project], label })
    }
  })

  it('refuses in a project without a companion, and writes nothing [FEAT-146 AC-7]', () => {
    const directory = makeWorkItemsRepository({ main: [{ id: 'FEAT-1', status: 'done' }] })
    const result = runCli(directory, ['record-pr', 'FEAT-1', PR_URL])
    assert.notEqual(result.status, 0, result.output)
    assert.match(result.stderr, /compagnon/)
    assert.equal(git(directory, 'status', '--porcelain').trim(), '')
  })
})
