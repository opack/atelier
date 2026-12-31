import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { autopilotDecision } from '../lib/autopilot.mjs'
import { makeSlicedRepository, makeWorkItemsRepository, runCli } from './helpers.mjs'
import { facts } from './helpers-autopilot.mjs'

// Mode of the autopilot (FEAT-79, slice 7): when the CLI runs a step, it says whether the autopilot hands it
// to a `step-runner` or runs it in its own session (`direct`), from the nesting depth Claude Code allows
// (`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`, 3 when absent). The fact `subagentSpawnDepth` is the raw value of
// the variable, `undefined` when absent; it is distinct from the fact `mode` (`project` or `companion`).

const DEPTH = 'CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH'

// The facts of a work item whose next step the autopilot runs (`/atelier:write-tests`), with this depth.
const runFacts = (subagentSpawnDepth) => facts({ subagentSpawnDepth })

// `atelier autopilot --json` in `directory`, the variable set to `depth` or removed (`undefined`), parsed.
function autopilotWithDepth(directory, depth) {
  const result = runCli(directory, ['autopilot', '--json'], { [DEPTH]: depth })
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout)
}

describe('autopilot: mode of a step', () => {
  it('rend step-runner quand la profondeur est absente, n’est pas un entier ou vaut au moins 2, direct sous 2 [FEAT-79 AC-14]', () => {
    for (const [depth, mode] of [
      [undefined, 'step-runner'],
      ['', 'step-runner'],
      ['abc', 'step-runner'],
      [' 1', 'step-runner'],
      ['1 ', 'step-runner'],
      ['+1', 'step-runner'],
      ['1.0', 'step-runner'],
      ['01x', 'step-runner'],
      ['2', 'step-runner'],
      ['3', 'step-runner'],
      ['10', 'step-runner'],
      ['1', 'direct'],
      ['0', 'direct'],
      ['-1', 'direct'],
    ]) {
      const decision = autopilotDecision(runFacts(depth))
      assert.equal(decision.action, 'run', `profondeur ${JSON.stringify(depth)} : action`)
      assert.equal(decision.command, '/atelier:write-tests', `profondeur ${JSON.stringify(depth)} : command`)
      assert.equal(decision.mode, mode, `profondeur ${JSON.stringify(depth)} : mode`)
    }
  })

  it('rend le mode pour chaque commande d’étape lancée [FEAT-79 AC-14]', () => {
    for (const command of ['/atelier:plan', '/atelier:write-tests', '/atelier:build', '/atelier:review']) {
      assert.equal(autopilotDecision(facts({ nextCommand: command, subagentSpawnDepth: '1' })).mode, 'direct', `${command} : direct`)
      assert.equal(autopilotDecision(facts({ nextCommand: command })).mode, 'step-runner', `${command} : step-runner`)
    }
  })

  it('rend mode null sur chaque arrêt, quelle que soit la profondeur [FEAT-79 AC-14]', () => {
    for (const [label, input] of [
      ['non installé', { installed: false }],
      ['compagnon inutilisable', { companionProblem: 'Compagnon introuvable.' }],
      ['aucun chantier', { workItem: null }],
      ['sans spec', { workItem: { directory: null, testDrivenPhase: null } }],
      ['clos', { workItem: { status: 'done' } }],
      ['abandonné', { workItem: { status: 'abandoned' } }],
      ['EPIC', { workItem: { type: 'EPIC' } }],
      ['SPIKE sans TDD', { workItem: { type: 'SPIKE', tdd: 'no' } }],
      ['supervision illisible', { workItem: { supervisionProblem: 'Valeur inconnue.' } }],
      ['ADR proposé', { nextCommand: '/atelier:close', proposedAdrs: ['0047-x.md'] }],
      ['commande réservée', { nextCommand: '/atelier:close' }],
      ['sans commande désignée', { nextCommand: null }],
    ]) {
      for (const depth of [undefined, '1', '3']) {
        const decision = autopilotDecision(facts({ ...input, subagentSpawnDepth: depth }))
        assert.equal(decision.action, 'stop', `${label}, profondeur ${depth} : action`)
        assert.equal(decision.mode, null, `${label}, profondeur ${depth} : mode`)
      }
    }
  })

  it('rend mode null sur no-progress, profondeur 1 comprise [FEAT-79 AC-14]', () => {
    for (const depth of [undefined, '1']) {
      const { fingerprint } = autopilotDecision(runFacts(depth))
      const decision = autopilotDecision(runFacts(depth), fingerprint)
      assert.equal(decision.reason, 'no-progress', `profondeur ${depth} : reason`)
      assert.equal(decision.mode, null, `profondeur ${depth} : mode`)
    }
  })

  it('garde la même empreinte quel que soit le mode [FEAT-79 AC-14]', () => {
    const fingerprints = [undefined, '1', '3', 'abc'].map((depth) => autopilotDecision(runFacts(depth)).fingerprint)
    assert.equal(new Set(fingerprints).size, 1, 'une empreinte par profondeur')
    // A fingerprint taken in one mode stops the other on the same state.
    const decision = autopilotDecision(runFacts('1'), autopilotDecision(runFacts(undefined)).fingerprint)
    assert.equal(decision.reason, 'no-progress')
  })

  it('autopilot --json lit la profondeur dans l’environnement [FEAT-79 AC-14]', () => {
    const directory = makeSlicedRepository()
    const direct = autopilotWithDepth(directory, '1')
    assert.equal(direct.action, 'run')
    assert.equal(direct.mode, 'direct')
    assert.equal(autopilotWithDepth(directory, undefined).mode, 'step-runner', 'variable absente')
    assert.equal(autopilotWithDepth(directory, '3').mode, 'step-runner', 'profondeur 3')
    // The raw value reaches the decision: no conversion that would read ' 1' or '1.0' as 1.
    assert.equal(autopilotWithDepth(directory, ' 1').mode, 'step-runner', 'valeur « 1» non entière')
    assert.equal(autopilotWithDepth(directory, '1.0').mode, 'step-runner', 'valeur 1.0 non entière')
    assert.equal(direct.fingerprint, autopilotWithDepth(directory, undefined).fingerprint, 'empreinte indépendante du mode')
  })

  it('autopilot --json rend mode null sur un arrêt [FEAT-79 AC-14]', () => {
    const directory = makeWorkItemsRepository({ branches: { 'feat/FEAT-7-x': [{ id: 'FEAT-7', status: 'draft' }] }, checkout: 'feat/FEAT-7-x' })
    const decision = autopilotWithDepth(directory, '1')
    assert.equal(decision.action, 'stop')
    assert.equal(decision.mode, null)
  })
})
