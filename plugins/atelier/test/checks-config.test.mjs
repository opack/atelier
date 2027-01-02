import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { reducedCommandProblems } from '../lib/checks.mjs'
import { atelierRun, makeWorkItemsRepository, specData, specText, temporaryDirectory } from './helpers.mjs'

// Checks declared in .claude/atelier.json (FEAT-98, slice 3): a `reducedCommand` that is not a
// non-empty text is reported by `status` and `check-spec`, without refusing `atelier sign`.

// Values of `reducedCommand` that are not a non-empty text: empty, spaces only, not text.
const INVALID_REDUCED = ['', '   ', 42, null, ['npm test'], { run: 'npm test' }]

// Two checks: `lint` with the reduced command `reduced` (written as JSON, so `null` stays `null`),
// `tests` with a valid one.
const checksWith = (reduced) => [
  { name: 'lint', command: 'npm run lint', reducedCommand: reduced },
  { name: 'tests', command: 'npm test', reducedCommand: 'node scripts/affected-tests.mjs' },
]

function writeConfig(directory, checks) {
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', checks }))
}

// A repository on the branch of the draft TEC-40 (complete spec), its configuration declaring `checks`.
function draftRepository(checks) {
  const directory = makeWorkItemsRepository({ branches: { 'tec/TEC-40-x': [{ id: 'TEC-40', status: 'draft', relations: { spec_reviewed_at: '2026-12-10' } }] }, checkout: 'tec/TEC-40-x' })
  writeConfig(directory, checks)
  return directory
}

// `atelier check-spec` on a spec written outside a fresh repository whose configuration declares `checks`.
function checkSpecWith(checks, spec = {}) {
  const directory = makeWorkItemsRepository({})
  writeConfig(directory, checks)
  const path = join(temporaryDirectory('atelier-feat98-spec-'), 'spec.md')
  writeFileSync(path, specText({ id: 'TEC-30', status: 'draft', ...spec }))
  return atelierRun(directory, 'check-spec', path)
}

const linesOf = (text) => text.split(/\r?\n/)
// The lines of `output` that report the reduced command of `name`.
const reducedLines = (output, name) => linesOf(output).filter((line) => line.includes('reducedCommand') && line.includes(name))

describe('invalid reduced command in the configuration', () => {
  it('signale chaque contrôle dont reducedCommand n’est pas un texte non vide, en le nommant [FEAT-98 AC-10]', () => {
    for (const value of INVALID_REDUCED) {
      const problems = reducedCommandProblems({ ...DEFAULT_CONFIG, checks: checksWith(value) })
      assert.equal(problems.length, 1, JSON.stringify(value))
      assert.ok(problems[0].includes('lint') && problems[0].includes('reducedCommand'), `${JSON.stringify(value)} : ${problems[0]}`)
      assert.ok(!problems[0].includes('tests'), `${JSON.stringify(value)} : le contrôle valide n’est pas nommé`)
    }
  })

  it('ne signale rien pour un contrôle sans reducedCommand ni pour une commande réduite valide [FEAT-98 AC-10]', () => {
    const checks = [
      { name: 'lint', command: 'npm run lint' },
      { name: 'tests', command: 'npm test', reducedCommand: '  node scripts/affected-tests.mjs  ' },
    ]
    assert.deepEqual(reducedCommandProblems({ ...DEFAULT_CONFIG, checks }), [])
    assert.deepEqual(reducedCommandProblems(DEFAULT_CONFIG), [])
  })

  it('check-spec signale le contrôle en note, sans changer son code de sortie [FEAT-98 AC-10]', () => {
    for (const value of ['', 42]) {
      const complete = checkSpecWith(checksWith(value))
      assert.equal(complete.status, 0, `${JSON.stringify(value)}\n${complete.output}`)
      assert.equal(reducedLines(complete.output, 'lint').length, 1, complete.output)
    }
    const incomplete = checkSpecWith(checksWith(''), { body: '# vide\n' })
    assert.equal(incomplete.status, 2, incomplete.output)
    assert.equal(reducedLines(incomplete.output, 'lint').length, 1, incomplete.output)
  })

  it('check-spec ne dit rien des commandes réduites valides ou absentes [FEAT-98 AC-10]', () => {
    const { status, output } = checkSpecWith([{ name: 'lint', command: 'npm run lint' }, { name: 'tests', command: 'npm test', reducedCommand: 'npm test -- x' }])
    assert.equal(status, 0, output)
    assert.ok(!output.includes('reducedCommand'), output)
  })

  it('status signale le contrôle en texte et dans checksProblems du JSON [FEAT-98 AC-10]', () => {
    const directory = draftRepository(checksWith('   '))
    const text = atelierRun(directory, 'status')
    assert.equal(text.status, 0, text.output)
    assert.equal(reducedLines(text.output, 'lint').length, 1, text.output)
    const json = atelierRun(directory, 'status', '--json')
    assert.equal(json.status, 0, json.output)
    const { checksProblems } = JSON.parse(json.output)
    assert.equal(checksProblems.length, 1, JSON.stringify(checksProblems))
    assert.ok(checksProblems[0].includes('lint') && checksProblems[0].includes('reducedCommand'), checksProblems[0])
  })

  it('status signale le contrôle même sans chantier actif [FEAT-98 AC-10]', () => {
    const directory = makeWorkItemsRepository({})
    writeConfig(directory, checksWith(null))
    const { status, output } = atelierRun(directory, 'status', '--json')
    assert.equal(status, 0, output)
    assert.equal(JSON.parse(output).checksProblems.length, 1, output)
  })

  it('status donne une liste checksProblems vide quand les commandes réduites sont valides ou absentes [FEAT-98 AC-10]', () => {
    const directory = draftRepository([{ name: 'lint', command: 'npm run lint' }, { name: 'tests', command: 'npm test', reducedCommand: 'npm test -- x' }])
    const { status, output } = atelierRun(directory, 'status', '--json')
    assert.equal(status, 0, output)
    assert.deepEqual(JSON.parse(output).checksProblems, [])
  })

  it('sign signe la spec malgré une reducedCommand invalide [FEAT-98 AC-10]', () => {
    const directory = draftRepository(checksWith(''))
    const { status, output } = atelierRun(directory, 'sign')
    assert.equal(status, 0, output)
    assert.equal(specData(directory, 'TEC-40').status, 'signed')
  })
})
