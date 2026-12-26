import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { closeProblems } from '../lib/close.mjs'
import { nextStep } from '../lib/next-step.mjs'
import { setReviewedRefusal, setReviewedUpdate } from '../lib/review.mjs'
import { sliceState } from '../lib/slices.mjs'
import { testDrivenPhase } from '../lib/tdd.mjs'
import { decide, slicedWorkItem, planOf } from './helpers.mjs'
import { reopenTestsRefusal } from '../lib/tdd.mjs'
import { parseAmendments } from '../lib/spec.mjs'
import { atSliceTwo, atelierOk, atelierRun, commitFiles, commitSpec, setHeader, specData, specFileText } from './helpers.mjs'

describe('effective TDD of the current slice (slice_tdd)', () => {
  const base = 'a'.repeat(40)
  const reviewed = { reviewedCommit: base, found: true, isAncestor: true, codeFilesSince: [], amendmentsChanged: false }

  it('une tranche « TDD : non » d’un chantier TDD n’a pas de phase « tests d’abord » : site et tests s’écrivent [FIX-20 AC-2]', () => {
    const workItem = slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'no' })
    assert.equal(testDrivenPhase(workItem), 'none')
    assert.equal(decide({ workItem, relativePath: 'site/cycle/tests.md' }).allowed, true)
    assert.equal(decide({ workItem, relativePath: 'plugins/atelier/test/core.test.mjs' }).allowed, true)
  })

  it('une tranche « TDD : oui » d’un chantier sans TDD commence par les tests ; un SPIKE sans TDD reste hors du cycle [FIX-20 AC-3]', () => {
    const fix = slicedWorkItem({ slice: '1', slice_tdd: 'yes' }, { type: 'FIX', tdd: 'no' })
    assert.equal(testDrivenPhase(fix), 'writing-tests')
    assert.equal(decide({ workItem: fix, relativePath: 'src/budget.ts' }).allowed, false)
    const spike = slicedWorkItem({ slice: '1', slice_tdd: 'yes' }, { type: 'SPIKE', tdd: 'no' })
    assert.equal(testDrivenPhase(spike), 'none')
  })

  it('sans slice_tdd, la phase suit le tdd du chantier et tests_commit [FIX-20 AC-4]', () => {
    const cases = [
      ['tranche non déclarée, TDD', slicedWorkItem({ slice: '2', slice_base: base }), 'writing-tests'],
      ['tranche non déclarée, tests figés', slicedWorkItem({ slice: '2', slice_base: base, tests_commit: 'abc1234' }), 'implementing'],
      ['tranche non déclarée, sans TDD', slicedWorkItem({ slice: '2', slice_base: base }, { tdd: 'no' }), 'none'],
      ['chantier sans plan', slicedWorkItem({}, { plan: null }), 'writing-tests'],
      ['tranche absente du plan', slicedWorkItem({ slice: '5', slice_base: base }), 'writing-tests'],
    ]
    for (const [label, workItem, phase] of cases) {
      assert.equal(testDrivenPhase(workItem), phase, label)
    }
  })

  it('sans slice_tdd, l’enregistrement d’une revue et la clôture suivent le tdd du chantier [FIX-20 AC-4]', () => {
    const sliceOne = slicedWorkItem({ slice: '1', tests_commit: 'abc1234' }, { plan: planOf([1, 2]) })
    const update = setReviewedUpdate(sliceOne, base)
    assert.equal(update.values.slice, '2')
    assert.equal(update.values.tests_commit, '')
    assert.match(update.message, /\/atelier:write-tests/)
    const writing = slicedWorkItem({ slice: '2', slice_base: base })
    const refusal = setReviewedRefusal({ workItem: writing, uncommittedCode: [], specUncommitted: false, changedTests: [] })
    assert.match(refusal, /pas figés/)
    const withoutPlan = slicedWorkItem({ reviewed_commit: base }, { plan: null })
    const problems = closeProblems({ workItem: withoutPlan, reviewFacts: reviewed, uncommittedCode: [], checksFailure: null })
    assert.ok(problems.some((problem) => /pas figés/.test(problem)), problems.join('\n'))
  })

  it('des tests figés restent figés, quoi que dise le TDD de la tranche [FIX-20 AC-5]', () => {
    const frozenNo = slicedWorkItem({ slice: '2', slice_base: base, tests_commit: 'abc1234', slice_tdd: 'no' })
    assert.equal(testDrivenPhase(frozenNo), 'implementing')
    assert.equal(decide({ workItem: frozenNo, relativePath: 'test/one.test.mjs' }).allowed, false)
    const frozenInNonTddWorkItem = slicedWorkItem({ slice: '2', slice_base: base, tests_commit: 'abc1234', slice_tdd: 'yes' }, { tdd: 'no' })
    assert.equal(testDrivenPhase(frozenInNonTddWorkItem), 'implementing')
  })

  it('après une dernière tranche « TDD : non », la revue du chantier ne réclame pas de tests figés [FIX-20 AC-7]', () => {
    const workItem = slicedWorkItem({ slice: 'work-item', last_slice: '3', slice_base: base })
    assert.equal(testDrivenPhase(workItem), 'none')
    assert.match(nextStep(workItem, 'none'), /^Revue du chantier : faire relire l.ensemble : \/atelier:review/)
    const refusal = setReviewedRefusal({ workItem, uncommittedCode: [], specUncommitted: false, changedTests: [] })
    assert.doesNotMatch(refusal ?? '', /pas figés/)
    const closing = { ...workItem, spec: { ...workItem.spec, data: { ...workItem.spec.data, reviewed_commit: base } } }
    const problems = closeProblems({ workItem: closing, reviewFacts: reviewed, uncommittedCode: [], checksFailure: null })
    assert.ok(!problems.some((problem) => /pas figés/.test(problem)), problems.join('\n'))
  })
})

// Plan of three slices: the second « TDD : <second> » (no declaration when null), the others in TDD.
function planWithSecond(second) {
  const tdd = second === null ? '' : ` — TDD : ${second}`
  return `# Plan : FEAT-20\n\n## Tranches\n1. Un — AC couverts : AC-1 — TDD : oui\n2. Deux — AC couverts : aucun${tdd}\n3. Trois — AC couverts : AC-3 — TDD : oui\n`
}

const amendments = (directory) => parseAmendments(specFileText(directory, 'FEAT-20')).entries
const phaseOf = (directory) => JSON.parse(atelierOk(directory, 'status', '--json')).workItem.testDrivenPhase

describe('slice TDD across transitions and commands', () => {
  const base = 'a'.repeat(40)

  it('la revue de la tranche 1 écrit le TDD de la tranche 2 et renvoie vers la bonne étape [FIX-20 AC-6]', () => {
    const reviewed = (second) => setReviewedUpdate(slicedWorkItem({ slice: '1', tests_commit: 'abc1234' }, { plan: planWithSecond(second) }), base)
    const withoutTdd = reviewed('non')
    assert.equal(withoutTdd.values.slice, '2')
    assert.equal(withoutTdd.values.slice_tdd, 'no')
    assert.equal(withoutTdd.values.tests_commit, '')
    assert.match(withoutTdd.message, /\/atelier:build/)
    assert.doesNotMatch(withoutTdd.message, /write-tests/)
    const withTdd = reviewed('oui')
    assert.equal(withTdd.values.slice_tdd, 'yes')
    assert.match(withTdd.message, /\/atelier:write-tests/)
    const undeclared = reviewed(null)
    assert.equal(undeclared.values.slice_tdd, '')
    assert.match(undeclared.message, /\/atelier:write-tests/)
  })

  it('en tranche sans TDD, la prochaine étape le dit et renvoie vers /atelier:build puis la revue [FIX-20 AC-6]', () => {
    const workItem = slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'no' }, { plan: planWithSecond('non') })
    const step = nextStep(workItem, 'none')
    assert.match(step, /^Tranche 2\/3 : /)
    assert.match(step, /sans TDD pour cette tranche/)
    assert.match(step, /\/atelier:build/)
    assert.match(step, /\/atelier:review/)
  })

  it('set-tdd no en tranche 2 écrit slice_tdd et un amendement de tranche, sans toucher au tdd du chantier [FIX-20 AC-9]', () => {
    for (const before of [null, 'yes']) {
      const { directory } = atSliceTwo()
      if (before) setHeader(directory, 'FEAT-20', { slice_tdd: before })
      atelierOk(directory, 'set-tdd', 'no', 'rien', 'à', 'tester')
      const data = specData(directory, 'FEAT-20')
      assert.equal(data.slice_tdd, 'no', String(before))
      assert.equal(data.tdd, 'yes', String(before))
      assert.match(amendments(directory).at(-1), /TDD de la tranche 2 : désactivé : rien à tester$/, String(before))
    }
  })

  it('set-tdd est refusé si les tests de la tranche sont figés, ou si une réouverture est en attente [FIX-20 AC-9]', () => {
    const frozen = atSliceTwo().directory
    atelierOk(frozen, 'record-review', 'test-reviewer')
    commitFiles(frozen, { 'test/two.test.mjs': 'test 2\n' }, 'test: two')
    atelierOk(frozen, 'freeze-tests')
    commitSpec(frozen)
    const refusedFrozen = atelierRun(frozen, 'set-tdd', 'no', 'trop', 'tard')
    assert.notEqual(refusedFrozen.status, 0)
    assert.match(refusedFrozen.output, /reopen-tests|rouvr/)
    assert.equal(specData(frozen, 'FEAT-20').slice_tdd ?? '', '')

    const reopened = atSliceTwo().directory
    atelierOk(reopened, 'reopen-tests', 'test', 'faux')
    commitSpec(reopened)
    const refusedReopened = atelierRun(reopened, 'set-tdd', 'no', 'finalement')
    assert.notEqual(refusedReopened.status, 0)
    assert.match(refusedReopened.output, /rouverts/)
    assert.equal(specData(reopened, 'FEAT-20').slice_tdd ?? '', '')
  })

  it('un chantier repassé en tdd: no après le gel, sans TDD de tranche, n’a plus de tests figés [FIX-20 AC-4]', () => {
    for (const workItem of [
      slicedWorkItem({ slice: '1', tests_commit: 'abc1234' }, { plan: null, tdd: 'no' }),
      slicedWorkItem({ slice: '2', slice_base: base, tests_commit: 'abc1234' }, { tdd: 'no' }),
    ]) {
      assert.equal(testDrivenPhase(workItem), 'none', JSON.stringify(workItem.spec.data))
    }
  })

  it('slice_tdd se lit sans casse ; une valeur inconnue retombe sur le tdd du chantier [FIX-20 AC-4]', () => {
    assert.equal(testDrivenPhase(slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'YES' }, { tdd: 'no' })), 'writing-tests')
    assert.equal(testDrivenPhase(slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'No' })), 'none')
    for (const unknown of ['oui', 'true', 'nn']) {
      assert.equal(testDrivenPhase(slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: unknown })), 'writing-tests', unknown)
      assert.equal(testDrivenPhase(slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: unknown }, { tdd: 'no' })), 'none', unknown)
    }
  })

  it('en tranche sans TDD, freeze-tests et reopen-tests sont refusés et renvoient vers /atelier:build [FIX-20 AC-10]', () => {
    const pure = reopenTestsRefusal(slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'no' }))
    assert.match(pure ?? '', /tranche 2 est sans TDD/)
    assert.match(pure ?? '', /\/atelier:build/)
    const { directory } = atSliceTwo()
    setHeader(directory, 'FEAT-20', { slice_tdd: 'no' })
    commitFiles(directory, { 'test/two.test.mjs': 'test 2\n' }, 'test: two')
    for (const command of ['freeze-tests', 'reopen-tests']) {
      const { status, output } = atelierRun(directory, command, ...(command === 'reopen-tests' ? ['raison'] : []))
      assert.notEqual(status, 0, command)
      assert.match(output, /tranche 2 est sans TDD/, command)
      assert.match(output, /\/atelier:build/, command)
    }
    assert.equal(specData(directory, 'FEAT-20').tests_commit ?? '', '')
  })

  it('en tranche TDD, un gel sans test dans le dernier commit indique comment déclarer la tranche sans TDD [FIX-20 AC-10]', () => {
    const { directory } = atSliceTwo()
    atelierOk(directory, 'record-review', 'test-reviewer')
    commitFiles(directory, { 'site/page.md': 'texte\n' }, 'docs: page')
    const { status, output } = atelierRun(directory, 'freeze-tests')
    assert.notEqual(status, 0)
    assert.match(output, /aucun fichier de test/)
    assert.match(output, /« TDD : non »/)
    assert.match(output, /atelier set-tdd no <raison>/)
  })

  it('en revue d’ensemble après une dernière tranche sans TDD, les tests se rouvrent puis se regèlent ; set-reviewed avait vidé slice_tdd [FIX-20 AC-15]', () => {
    const last = setReviewedUpdate(slicedWorkItem({ slice: '3', slice_base: base, slice_tdd: 'no' }, { plan: planWithSecond('oui') }), base)
    assert.equal(last.values.slice, 'work-item')
    assert.equal(last.values.slice_tdd, '')
    assert.equal(reopenTestsRefusal(slicedWorkItem({ slice: 'work-item', last_slice: '3', slice_base: base })), null)

    const { directory } = atSliceTwo()
    setHeader(directory, 'FEAT-20', { slice: 'work-item', last_slice: '3' })
    assert.equal(phaseOf(directory), 'none')
    atelierOk(directory, 'reopen-tests', 'cas', 'oublié')
    commitSpec(directory)
    assert.equal(phaseOf(directory), 'writing-tests')
    atelierOk(directory, 'record-review', 'test-reviewer')
    commitFiles(directory, { 'test/forgotten.test.mjs': 'cas oublié\n' }, 'test: forgotten case')
    atelierOk(directory, 'freeze-tests')
    commitSpec(directory)
    assert.equal(phaseOf(directory), 'implementing')
  })
})

describe('slice TDD of a chantier without TDD, and of a plan with a single slice', () => {
  const base = 'a'.repeat(40)

  it('en revue d’ensemble d’un chantier tdd: no, des tests figés par une tranche TDD restent figés [FIX-20 AC-15]', () => {
    const workItem = slicedWorkItem({ slice: 'work-item', last_slice: '3', slice_base: base, tests_commit: 'abc1234' }, { tdd: 'no' })
    assert.equal(testDrivenPhase(workItem), 'implementing')
    assert.equal(decide({ workItem, relativePath: 'test/one.test.mjs' }).allowed, false)
  })

  it('en revue d’ensemble d’un chantier tdd: no, reopen-tests est accepté si une tranche a figé des tests, refusé sinon [FIX-20 AC-15]', () => {
    const frozen = atSliceTwo({ tdd: 'no' }).directory
    setHeader(frozen, 'FEAT-20', { slice: '3', slice_tdd: 'yes', tests_commit: 'abc1234' })
    setHeader(frozen, 'FEAT-20', { slice: 'work-item', last_slice: '3', slice_tdd: '', tests_commit: '' })
    atelierOk(frozen, 'reopen-tests', 'cas', 'oublié')
    commitSpec(frozen)
    assert.equal(phaseOf(frozen), 'writing-tests')

    const never = atSliceTwo({ tdd: 'no' }).directory
    setHeader(never, 'FEAT-20', { slice: 'work-item', last_slice: '3' })
    const refused = atelierRun(never, 'reopen-tests', 'cas', 'oublié')
    assert.notEqual(refused.status, 0)
    assert.match(refused.output, /ne suit pas le TDD/)
  })

  it('dans un plan à une seule tranche, set-tdd change aussi slice_tdd [FIX-20 AC-12]', () => {
    const { directory } = atSliceTwo({ plan: planOf([1]) })
    setHeader(directory, 'FEAT-20', { slice: '1', slice_base: '', slice_tdd: 'yes' })
    atelierOk(directory, 'set-tdd', 'no', 'rien', 'à', 'tester')
    const data = specData(directory, 'FEAT-20')
    assert.equal(data.tdd, 'no')
    assert.equal(data.slice_tdd, 'no')
    assert.equal(phaseOf(directory), 'none')
  })
})

describe('first slice without TDD, before any review', () => {
  it('une tranche 1 « TDD : non » (ni slice écrit ni gel) reste en tranches, puis set-reviewed passe à la tranche 2 [FIX-20 AC-6]', () => {
    const sliceOne = slicedWorkItem({ slice_tdd: 'no' }, { plan: planOf([1, 2]) })
    assert.deepEqual(sliceState(sliceOne), { model: 'sliced', slice: 1, sliceCount: 2 })
    assert.equal(testDrivenPhase(sliceOne), 'none')
    assert.equal(setReviewedUpdate(sliceOne, 'a'.repeat(40)).values.slice, '2')
  })
})

describe('reopening of the tests marked as decided by the AI (reopen-tests --ai)', () => {
  it('reopen-tests --ai écrit une réouverture marquée (Claude), que le regel traite comme toute réouverture [FEAT-77 AC-12]', () => {
    const { directory } = atSliceTwo()
    atelierOk(directory, 'record-review', 'test-reviewer')
    commitFiles(directory, { 'test/two.test.mjs': 'test deux\n' }, 'test: two')
    atelierOk(directory, 'freeze-tests')
    commitSpec(directory)
    atelierOk(directory, 'reopen-tests', '--ai', 'RD3', 'cas oublié')
    commitSpec(directory)
    const entries = parseAmendments(specFileText(directory, 'FEAT-20')).entries
    assert.match(entries.at(-1), /^- \d{4}-\d{2}-\d{2} : tests rouverts \(gel quitté : [0-9a-f]+\) \(Claude\) : RD3 cas oublié$/)
    assert.ok(!specData(directory, 'FEAT-20').tests_commit)
    atelierOk(directory, 'record-review', 'test-reviewer')
    commitFiles(directory, { 'test/three.test.mjs': 'cas oublié\n' }, 'test: forgotten case')
    atelierOk(directory, 'freeze-tests')
    assert.match(parseAmendments(specFileText(directory, 'FEAT-20')).entries.at(-1), /tests regelés/)
  })
})
