import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nextAction } from '../lib/next-step.mjs'
import { atelierOk, draftWorkItem, implementedSlice, makeSlicedRepository, makeWorkItemsRepository, planOf, setHeader, signedTec, slicedWorkItem } from './helpers.mjs'

// Next step when the trace required by the current step is missing (FEAT-109): `nextStep` names the
// reviewer to run and `nextCommand` is the skill that runs it.

const base = 'a'.repeat(40)
const twoSlices = planOf([1, 2])
const statusOf = (directory) => JSON.parse(atelierOk(directory, 'status', '--json'))

// Slice 2 of a TDD work item, tests frozen, with the header fields `data`.
const implementing = (data = {}) => slicedWorkItem({ slice: '2', slice_base: base, tests_commit: 'abc1234', tests_reviewed_at: '2026-12-10', ...data }, { plan: twoSlices })
// A TDD work item with a single slice, tests frozen.
const single = (data = {}) => slicedWorkItem({ tests_commit: 'abc1234', tests_reviewed_at: '2026-12-10', ...data }, { plan: planOf([1]) })

// Asserts the step command of `action` and that its label names `reviewer` (a word).
function assertNamesReviewer(action, reviewer, command, label) {
  assert.equal(action.command, command, `${label} : commande`)
  assert.match(action.step, new RegExp(`(?<![\\w-])${reviewer}(?![\\w-])`), `${label} : le libellé nomme ${reviewer}\n${action.step}`)
}

describe('prochaine étape selon la trace manquante', () => {
  it('spec en brouillon sans trace : nomme spec-critic, commande /atelier:sign [FEAT-109 AC-18]', () => {
    assertNamesReviewer(nextAction(draftWorkItem), 'spec-critic', '/atelier:sign', 'brouillon sans trace')
    const emptied = { ...draftWorkItem, spec: { data: { ...draftWorkItem.spec.data, spec_reviewed_at: '' } } }
    assertNamesReviewer(nextAction(emptied), 'spec-critic', '/atelier:sign', 'brouillon, trace vide')
  })

  it('tests en écriture sans trace : nomme test-reviewer, commande /atelier:write-tests [FEAT-109 AC-18]', () => {
    assertNamesReviewer(nextAction(slicedWorkItem({ slice: '2', slice_base: base }, { plan: twoSlices })), 'test-reviewer', '/atelier:write-tests', 'tranche 2')
    assertNamesReviewer(nextAction(slicedWorkItem({ slice: '2', slice_base: base, tests_reviewed_at: '' }, { plan: twoSlices })), 'test-reviewer', '/atelier:write-tests', 'tranche 2, trace vide')
    assertNamesReviewer(nextAction(slicedWorkItem({}, { plan: planOf([1]) })), 'test-reviewer', '/atelier:write-tests', 'tranche unique')
    const refreezing = { ...slicedWorkItem({ slice: 'work-item', last_slice: '2', slice_base: base }, { plan: twoSlices }), facts: { refreezing: true } }
    assertNamesReviewer(nextAction(refreezing, 'none'), 'test-reviewer', '/atelier:write-tests', 'tests rouverts en revue du chantier')
  })

  it('tranche TDD implémentée sans trace de surapprentissage : nomme overfit-checker, commande /atelier:build et non /atelier:review [FEAT-109 AC-18]', () => {
    assertNamesReviewer(nextAction(implementing(), 'none', [], true), 'overfit-checker', '/atelier:build', 'tranche 2')
    assertNamesReviewer(nextAction(single(), 'none', [], true), 'overfit-checker', '/atelier:build', 'tranche unique')
    assertNamesReviewer(nextAction(implementing({ overfit_checked_at: '' }), 'none', [], true), 'overfit-checker', '/atelier:build', 'tranche 2, trace vide')
    assertNamesReviewer(nextAction(single({ overfit_checked_at: '' }), 'none', [], true), 'overfit-checker', '/atelier:build', 'tranche unique, trace vide')
  })

  it('tranche unique TDD à la revue obsolète sans trace de surapprentissage (tests rouverts) : nomme overfit-checker, commande /atelier:build ; avec la trace, refaire relire [FEAT-109 AC-18]', () => {
    assertNamesReviewer(nextAction(single(), 'stale'), 'overfit-checker', '/atelier:build', 'sans trace')
    assertNamesReviewer(nextAction(single({ overfit_checked_at: '' }), 'stale'), 'overfit-checker', '/atelier:build', 'trace vide')
    const traced = nextAction(single({ overfit_checked_at: '2026-12-10' }), 'stale')
    assert.equal(traced.command, '/atelier:review')
    assert.doesNotMatch(traced.step, /overfit-checker/)
  })

  it('revue à jour : la clôture suit, même sans trace de surapprentissage, qui n’est pas exigée rétroactivement [FEAT-109 AC-18]', () => {
    const action = nextAction(single(), 'current')
    assert.equal(action.command, '/atelier:close')
    assert.doesNotMatch(action.step, /overfit-checker/)
  })

  it('avec la trace de surapprentissage, la tranche TDD implémentée passe à la revue, sans renvoyer à overfit-checker [FEAT-109 AC-18]', () => {
    for (const [label, workItem] of [['tranche 2', implementing({ overfit_checked_at: '2026-12-10' })], ['tranche unique', single({ overfit_checked_at: '2026-12-10' })]]) {
      const action = nextAction(workItem, 'none', [], true)
      assert.equal(action.command, '/atelier:review', label)
      assert.match(action.step, /faire relire/, label)
      assert.doesNotMatch(action.step, /overfit-checker/, label)
    }
  })

  it('relecture déjà faite : le libellé ne nomme plus spec-critic ni test-reviewer, la commande de l’étape reste [FEAT-109 AC-18]', () => {
    const reviewed = { ...draftWorkItem, spec: { data: { ...draftWorkItem.spec.data, spec_reviewed_at: '2026-12-10' } } }
    const signing = nextAction(reviewed)
    assert.equal(signing.command, '/atelier:sign')
    assert.doesNotMatch(signing.step, /spec-critic/)
    for (const [label, workItem] of [['tranche 2', slicedWorkItem({ slice: '2', slice_base: base, tests_reviewed_at: '2026-12-10' }, { plan: twoSlices })], ['tranche unique', slicedWorkItem({ tests_reviewed_at: '2026-12-10' }, { plan: planOf([1]) })]]) {
      const writing = nextAction(workItem)
      assert.equal(writing.command, '/atelier:write-tests', label)
      assert.doesNotMatch(writing.step, /test-reviewer/, label)
    }
  })

  it('le surapprentissage n’est pas exigé hors TDD ni en revue du chantier : la revue suit, sans renvoyer à overfit-checker [FEAT-109 AC-18]', () => {
    const cases = [
      ['tranche « TDD : non »', nextAction(slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'no' }, { plan: twoSlices }), 'none', [], true)],
      ['chantier sans TDD', nextAction(signedTec, 'none', [], true)],
      ['revue du chantier', nextAction(slicedWorkItem({ slice: 'work-item', last_slice: '2', slice_base: base, tests_commit: 'abc1234' }, { plan: twoSlices }), 'none')],
    ]
    for (const [label, action] of cases) {
      assert.equal(action.command, '/atelier:review', label)
      assert.match(action.step, /faire relire/, label)
      assert.doesNotMatch(action.step, /overfit-checker/, label)
    }
  })
})

describe('prochaine étape selon la trace manquante, dans status --json', () => {
  it('brouillon sans trace : nextStep nomme spec-critic, nextCommand /atelier:sign [FEAT-109 AC-18]', () => {
    const directory = makeWorkItemsRepository({ branches: { 'feat/FEAT-7-x': [{ id: 'FEAT-7', status: 'draft' }] }, checkout: 'feat/FEAT-7-x' })
    const summary = statusOf(directory)
    assert.match(summary.nextStep, /spec-critic/)
    assert.equal(summary.nextCommand, '/atelier:sign')
  })

  it('tests en écriture sans trace : nextStep nomme test-reviewer, nextCommand /atelier:write-tests [FEAT-109 AC-18]', () => {
    const summary = statusOf(makeSlicedRepository())
    assert.match(summary.nextStep, /test-reviewer/)
    assert.equal(summary.nextCommand, '/atelier:write-tests')
  })

  it('tranche TDD au code commité sans trace de surapprentissage : /atelier:build et overfit-checker, puis /atelier:review une fois la trace enregistrée [FEAT-109 AC-18]', () => {
    const { directory } = implementedSlice({ slice: 1, extra: { tests_reviewed_at: '2026-12-10' } })
    const before = statusOf(directory)
    assert.match(before.nextStep, /overfit-checker/)
    assert.equal(before.nextCommand, '/atelier:build')
    atelierOk(directory, 'record-review', 'overfit-checker')
    const after = statusOf(directory)
    assert.equal(after.nextCommand, '/atelier:review', 'trace enregistrée, même non commitée')
    assert.match(after.nextStep, /faire relire/)
    assert.doesNotMatch(after.nextStep, /overfit-checker/)
    setHeader(directory, 'FEAT-20', {})
    assert.equal(statusOf(directory).nextCommand, '/atelier:review', 'trace commitée')
    setHeader(directory, 'FEAT-20', { overfit_checked_at: '' })
    assert.equal(statusOf(directory).nextCommand, '/atelier:build', 'trace effacée (vide)')
  })
})

describe('prochaine étape pendant l’implémentation, selon la trace de surapprentissage', () => {
  it('tranche TDD à implémenter sans trace : le libellé nomme overfit-checker avant la revue, commande /atelier:build [FEAT-109 AC-18]', () => {
    for (const [label, workItem] of [['tranche 2', implementing()], ['tranche unique', single()], ['tranche 2, trace vide', implementing({ overfit_checked_at: '' })]]) {
      const action = nextAction(workItem, 'none', [], false)
      assertNamesReviewer(action, 'overfit-checker', '/atelier:build', label)
      assert.ok(action.step.indexOf('overfit-checker') < action.step.indexOf('/atelier:review'), `${label} : overfit-checker avant la revue\n${action.step}`)
    }
  })

  it('avec la trace, ou hors TDD, le libellé à implémenter ne renvoie pas à overfit-checker [FEAT-109 AC-18]', () => {
    const cases = [
      ['tranche 2 avec trace', implementing({ overfit_checked_at: '2026-12-10' })],
      ['tranche unique avec trace', single({ overfit_checked_at: '2026-12-10' })],
      ['tranche « TDD : non »', slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'no' }, { plan: twoSlices })],
      ['chantier sans TDD', signedTec],
    ]
    for (const [label, workItem] of cases) {
      const action = nextAction(workItem, 'none', [], false)
      assert.equal(action.command, '/atelier:build', label)
      assert.doesNotMatch(action.step, /overfit-checker/, label)
    }
  })
})
