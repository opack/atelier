import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { formatReady, readyReport } from '../lib/ready.mjs'
import { buildWorkItemIndex } from '../lib/relations.mjs'
import { versionFacts } from '../lib/work-item-facts.mjs'
import { commit, draftsWithCauses, draftsWithoutCause, git, makeRepository, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// Configuration of `atelier list --ready`: the work-in-progress limit (`wipLimit`) and the priority
// of the EPICs (`epicPriority`), passed raw to `readyReport` in `config` (as read in
// .claude/atelier.json), validated there: an invalid value is ignored and gives a warning.

const CURRENT = 'feat/FEAT-1-x'
const MAIN = { ref: 'main' }
const PLAN = { 'plan.md': '# Plan\n' }

// A version of a work item: header from `status` and `fields`; `plan` puts a plan.md in its directory.
function version(id, status, fields = {}, { plan = true } = {}) {
  const data = { id, type: id.split('-')[0], title: `Essai ${id}`, status, ...fields }
  const files = plan ? ['spec.md', 'plan.md'] : ['spec.md']
  return { id, directory: `${id}-x`, data, facts: versionFacts({ data, specBody: '', planText: '', files }) }
}

// The conduct `atelier check-plan` writes in the header of a work item whose plan it accepts.
const planAccepted = { slice_tdd: 'no', slice_supervision: 'full' }

// Index built from versions by branch name (a name starting with origin/ is a remote branch).
function indexOf(branches) {
  return buildWorkItemIndex(
    [],
    Object.entries(branches).flatMap(([branch, versions]) => versions.map((entry) => ({ ...entry, branch, date: 0, local: !branch.startsWith('origin/') }))),
    [],
  )
}

function report(index, config) {
  return readyReport(index, { currentBranch: CURRENT, baseOf: () => MAIN, config })
}

const ids = (items) => items.map((item) => item.id)

describe('work in progress of --ready', () => {
  // Started: TEC-60 and TEC-61. Not counted: FEAT-62 (signed without plan), EPIC-63 (signed),
  // FIX-64 (signed on main, done on its unmerged branch, the shown version), FIX-65 (done), FIX-66 (draft).
  const index = indexOf({
    main: [
      version('TEC-60', 'signed', planAccepted),
      version('TEC-61', 'signed', planAccepted),
      version('FEAT-62', 'signed', {}, { plan: false }),
      version('EPIC-63', 'signed'),
      version('FIX-64', 'signed'),
      version('FIX-65', 'done'),
      version('FIX-66', 'draft'),
    ],
    'fix/FIX-64-x': [version('FIX-64', 'done', { branch: 'fix/FIX-64-x' })],
  })

  it('wipLimit déclaré : nombre de commencés (signés qui n’attendent plus leur plan, pas clos, EPIC exclus, version montrée) et limite ; limite atteinte quand le nombre l’atteint ou la dépasse [FEAT-86 AC-9]', () => {
    assert.deepEqual(report(index, { wipLimit: 3 }).wip, { limit: 3, count: 2, reached: false })
    assert.deepEqual(report(index, { wipLimit: 2 }).wip, { limit: 2, count: 2, reached: true })
    assert.deepEqual(report(index, { wipLimit: 1 }).wip, { limit: 1, count: 2, reached: true })
    assert.deepEqual(report(index, { wipLimit: 3 }).warnings, [])
  })

  it('texte : la ligne des travaux en cours en tête, « limite atteinte » seulement quand elle l’est [FEAT-86 AC-9]', () => {
    assert.equal(formatReady(report(index, { wipLimit: 2 })).split(/\r?\n/)[0], 'Travaux en cours : 2 / 2 (limite atteinte)')
    assert.equal(formatReady(report(index, { wipLimit: 3 })).split(/\r?\n/)[0], 'Travaux en cours : 2 / 3')
  })

  it('sans wipLimit : rien des travaux en cours dans le texte ; JSON avec limit null, reached false et le nombre [FEAT-86 AC-9]', () => {
    const result = report(index, {})
    assert.deepEqual(result.wip, { limit: null, count: 2, reached: false })
    assert.deepEqual(result.warnings, [])
    assert.doesNotMatch(formatReady(result), /Travaux en cours/)
  })

  it('aucun chantier non commencé avec wipLimit : la ligne des travaux en cours, puis une seule ligne [FEAT-86 AC-9]', () => {
    const lines = formatReady(report(indexOf({ main: [version('TEC-60', 'signed', planAccepted)] }), { wipLimit: 1 })).trim().split(/\r?\n/).filter(Boolean)
    assert.deepEqual(lines, ['Travaux en cours : 1 / 1 (limite atteinte)', 'Aucun chantier non commencé.'])
  })

  for (const value of [0, -1, 2.5, '3', true, null]) {
    it(`wipLimit ${JSON.stringify(value)} : ignoré comme s’il n’était pas déclaré, avertissement invalid-wip-limit avec la valeur [FEAT-86 AC-10]`, () => {
      const result = report(index, { wipLimit: value })
      assert.deepEqual(result.wip, { limit: null, count: 2, reached: false })
      assert.deepEqual(result.warnings, [{ code: 'invalid-wip-limit', value }])
      assert.doesNotMatch(formatReady(result), /Travaux en cours/)
    })
  }
})

describe('order of --ready by EPIC priority', () => {
  // EPIC-5 (child of EPIC-7), EPIC-9 (child of EPIC-7), EPIC-6 (no parent), EPIC-50 ↔ EPIC-51 (cycle).
  // Blocked work items depend on TEC-99 (unknown).
  const blockedBy = { rel_depends_on: 'TEC-99' }
  const index = indexOf({
    main: [
      version('EPIC-5', 'signed', { rel_parent: 'EPIC-7' }),
      version('EPIC-6', 'signed'),
      version('EPIC-7', 'signed'),
      version('EPIC-9', 'signed', { rel_parent: 'EPIC-7' }),
      version('EPIC-50', 'signed', { rel_parent: 'EPIC-51' }),
      version('EPIC-51', 'signed', { rel_parent: 'EPIC-50' }),
      version('FEAT-74', 'draft', { rel_parent: 'EPIC-5', ...blockedBy }),
      version('FIX-8', 'draft', { rel_parent: 'EPIC-5' }),
      version('TEC-20', 'draft', { rel_parent: 'EPIC-9' }),
      version('FEAT-12', 'draft', { rel_parent: 'EPIC-7' }),
      version('FIX-12', 'draft', { rel_parent: 'EPIC-7', ...blockedBy }),
      version('FIX-1', 'draft', blockedBy),
      version('FIX-3', 'draft', blockedBy),
      version('FEAT-40', 'draft', { rel_parent: 'EPIC-6' }),
      version('FEAT-52', 'draft', { rel_parent: 'EPIC-50' }),
    ],
  })

  it('rang du premier EPIC ancêtre listé, puis numéro, puis identifiant ; sans EPIC listé après, par numéro ; casse ignorée, premier rang d’un doublon, cycle sans blocage [FEAT-86 AC-11]', () => {
    const result = report(index, { epicPriority: ['EPIC-7', 'epic-5', 'epic-7'] })
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-12', 'TEC-20', 'FIX-8', 'FEAT-40', 'FEAT-52'])
    assert.deepEqual(ids(draftsWithCauses(result)), ['FIX-12', 'FEAT-74', 'FIX-1', 'FIX-3'])
  })

  for (const config of [{}, { epicPriority: [] }]) {
    it(`${JSON.stringify(config)} : tous triés par numéro, puis identifiant [FEAT-86 AC-11]`, () => {
      const result = report(index, config)
      assert.deepEqual(ids(draftsWithoutCause(result)), ['FIX-8', 'FEAT-12', 'TEC-20', 'FEAT-40', 'FEAT-52'])
      assert.deepEqual(ids(draftsWithCauses(result)), ['FIX-1', 'FIX-3', 'FIX-12', 'FEAT-74'])
      assert.deepEqual(result.warnings, [])
    })
  }

  it('un identifiant inconnu de l’index ou qui n’est pas un EPIC : avertissement unknown-epic, le reste de l’ordre s’applique [FEAT-86 AC-12]', () => {
    const result = report(index, { epicPriority: ['EPIC-99', 'FEAT-40', 'EPIC-5'] })
    assert.deepEqual(result.warnings, [
      { code: 'unknown-epic', id: 'EPIC-99' },
      { code: 'unknown-epic', id: 'FEAT-40' },
    ])
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FIX-8', 'FEAT-12', 'TEC-20', 'FEAT-40', 'FEAT-52'])
    assert.deepEqual(ids(draftsWithCauses(result)), ['FEAT-74', 'FIX-1', 'FIX-3', 'FIX-12'])
  })

  for (const value of ['EPIC-5', ['EPIC-5', 3], ['EPIC-99', 3], { 'EPIC-5': 1 }, null]) {
    it(`epicPriority ${JSON.stringify(value)} : ignoré en entier, avertissement invalid-epic-priority avec la valeur, aucun unknown-epic [FEAT-86 AC-12]`, () => {
      const result = report(index, { epicPriority: value })
      assert.deepEqual(result.warnings, [{ code: 'invalid-epic-priority', value }])
      assert.deepEqual(ids(draftsWithoutCause(result)), ['FIX-8', 'FEAT-12', 'TEC-20', 'FEAT-40', 'FEAT-52'])
      assert.deepEqual(ids(draftsWithCauses(result)), ['FIX-1', 'FIX-3', 'FIX-12', 'FEAT-74'])
    })
  }
})

describe('atelier list --ready with the configuration of the project', () => {
  // Repository on main with `config` added to .claude/atelier.json: EPIC-5, its child FEAT-30
  // (draft), FIX-2 (draft), TEC-6 and TEC-7 (signed), all committed.
  function repository(config) {
    const directory = makeRepository('main')
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...config }))
    writeWorkItem(directory, { id: 'EPIC-5', status: 'signed', files: PLAN })
    writeWorkItem(directory, { id: 'FEAT-30', status: 'draft', relations: { rel_parent: 'EPIC-5' } })
    writeWorkItem(directory, { id: 'FIX-2', status: 'draft' })
    writeWorkItem(directory, { id: 'TEC-6', status: 'signed', files: PLAN })
    writeWorkItem(directory, { id: 'TEC-7', status: 'signed', files: PLAN })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): chantiers')
    return directory
  }

  const run = (directory, ...cliArguments) => atelierWithEnv(directory, {}, 'list', '--ready', ...cliArguments)

  it('wipLimit et epicPriority valides lus dans .claude/atelier.json : limite atteinte en tête, ordre de priorité [FEAT-86 AC-9, AC-11]', () => {
    const directory = repository({ wipLimit: 2, epicPriority: ['epic-5'] })
    const text = run(directory)
    assert.equal(text.status, 0, text.output)
    assert.equal(text.stdout.split(/\r?\n/)[0], 'Travaux en cours : 2 / 2 (limite atteinte)')
    assert.equal(text.stderr, '')
    const result = JSON.parse(run(directory, '--json').stdout)
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-30', 'FIX-2'])
    assert.deepEqual(result.wip, { limit: 2, count: 2, reached: true })
    assert.deepEqual(result.warnings, [])
  })

  it('wipLimit invalide et EPIC inconnu : message clair sur la sortie d’erreur nommant la clé et la valeur, ou l’identifiant ; code 0 [FEAT-86 AC-10, AC-12]', () => {
    const directory = repository({ wipLimit: 2.5, epicPriority: ['EPIC-99', 'EPIC-5'] })
    for (const cliArguments of [[], ['--json']]) {
      const result = run(directory, ...cliArguments)
      assert.equal(result.status, 0, result.output)
      assert.match(result.stderr, /wipLimit.*2\.5|2\.5.*wipLimit/)
      assert.match(result.stderr, /EPIC-99/)
      assert.doesNotMatch(result.stdout, /Travaux en cours/)
    }
    const result = JSON.parse(run(directory, '--json').stdout)
    assert.deepEqual(result.warnings, [
      { code: 'invalid-wip-limit', value: 2.5 },
      { code: 'unknown-epic', id: 'EPIC-99' },
    ])
    assert.deepEqual(ids(draftsWithoutCause(result)), ['FEAT-30', 'FIX-2'])
  })

  it('epicPriority qui n’est pas une liste de chaînes : message clair sur la sortie d’erreur nommant la clé, code 0 [FEAT-86 AC-12]', () => {
    const directory = repository({ epicPriority: 'EPIC-5' })
    const result = run(directory, '--json')
    assert.equal(result.status, 0, result.output)
    assert.match(result.stderr, /epicPriority/)
    assert.deepEqual(JSON.parse(result.stdout).warnings, [{ code: 'invalid-epic-priority', value: 'EPIC-5' }])
    assert.deepEqual(ids(draftsWithoutCause(JSON.parse(result.stdout))), ['FIX-2', 'FEAT-30'])
  })
})
