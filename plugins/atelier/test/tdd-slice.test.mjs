import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { closeProblems } from '../lib/close.mjs'
import { nextStep } from '../lib/next-step.mjs'
import { setReviewedRefusal, setReviewedUpdate } from '../lib/review.mjs'
import { sliceState } from '../lib/slices.mjs'
import { reopenTestsRefusal, testDrivenPhase } from '../lib/tdd.mjs'
import { parseAmendments } from '../lib/spec.mjs'
import { atSliceTwo, atelierOk, atelierRun, commitFiles, commitSpec, decide, git, makeSlicedRepository, planNotAccepted, planOf, setHeader, slicedWorkItem, specData, specFileText, workItemDirectoryOf } from './helpers.mjs'
import { entriesOfToday } from './helpers-move.mjs'

describe('effective TDD of the current slice (slice_tdd)', () => {
  const base = 'a'.repeat(40)
  const reviewed = { reviewedCommit: base, found: true, isAncestor: true, codeFilesSince: [], amendmentsChanged: false }

  it('une tranche « TDD : non » d’un chantier TDD n’a pas de phase « tests d’abord » : site et tests s’écrivent [FIX-20 AC-2]', () => {
    const workItem = slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'no' })
    assert.equal(testDrivenPhase(workItem), 'none')
    assert.equal(decide({ workItem, relativePath: 'site/cycle/tests.md' }).allowed, true)
    assert.equal(decide({ workItem, relativePath: 'plugins/atelier/test/core.test.mjs' }).allowed, true)
  })

  it('une tranche « TDD : oui » d’un chantier sans TDD commence par les tests, SPIKE compris [FIX-20 AC-3]', () => {
    const fix = slicedWorkItem({ slice: '1', slice_tdd: 'yes' }, { type: 'FIX', tdd: 'no' })
    assert.equal(testDrivenPhase(fix), 'writing-tests')
    assert.equal(decide({ workItem: fix, relativePath: 'src/budget.ts' }).allowed, false)
    const spike = slicedWorkItem({ slice: '1', slice_tdd: 'yes' }, { type: 'SPIKE', tdd: 'no' })
    assert.equal(testDrivenPhase(spike), 'writing-tests')
  })

  it('en tranche TDD, l’enregistrement d’une revue et la clôture réclament des tests figés [FIX-20 AC-4]', () => {
    const sliceOne = slicedWorkItem({ slice: '1', tests_commit: 'abc1234' }, { plan: planOf([1, 2]) })
    const update = setReviewedUpdate(sliceOne, base)
    assert.equal(update.values.slice, '2')
    assert.equal(update.values.tests_commit, '')
    assert.match(update.message, /\/atelier:write-tests/)
    const writing = slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'yes' })
    const refusal = setReviewedRefusal({ workItem: writing, uncommittedCode: [], specUncommitted: false, changedTests: [] })
    assert.match(refusal, /pas figés/)
    const withoutPlan = slicedWorkItem({ reviewed_commit: base, slice_tdd: 'yes' }, { plan: null })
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

// Plan of three slices: the second « TDD : <second> », the others in TDD.
function planWithSecond(second) {
  return `# Plan : FEAT-20\n\n## Tranches\n1. Un — AC couverts : AC-1 — TDD : oui — Supervision : full\n2. Deux — AC couverts : aucun — TDD : ${second} — Supervision : full\n3. Trois — AC couverts : AC-3 — TDD : oui — Supervision : full\n`
}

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
  })

  it('en tranche sans TDD, la prochaine étape le dit et renvoie vers /atelier:build puis la revue [FIX-20 AC-6]', () => {
    const workItem = slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'no' }, { plan: planWithSecond('non') })
    const step = nextStep(workItem, 'none')
    assert.match(step, /^Tranche 2\/3 : /)
    assert.match(step, /sans TDD pour cette tranche/)
    assert.match(step, /\/atelier:build/)
    assert.match(step, /\/atelier:review/)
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
    assert.equal(specData(frozen, 'FEAT-20').slice_tdd, 'yes')

    const reopened = atSliceTwo().directory
    atelierOk(reopened, 'reopen-tests', 'test', 'faux')
    commitSpec(reopened)
    const refusedReopened = atelierRun(reopened, 'set-tdd', 'no', 'finalement')
    assert.notEqual(refusedReopened.status, 0)
    assert.match(refusedReopened.output, /rouverts/)
    assert.equal(specData(reopened, 'FEAT-20').slice_tdd, 'yes')
  })

  it('slice_tdd se lit sans casse [FIX-20 AC-4]', () => {
    assert.equal(testDrivenPhase(slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'YES' }, { tdd: 'no' })), 'writing-tests')
    assert.equal(testDrivenPhase(slicedWorkItem({ slice: '2', slice_base: base, slice_tdd: 'No' })), 'none')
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
    assert.equal(reopenTestsRefusal(slicedWorkItem({ slice: 'work-item', last_slice: '3', slice_base: base }), { frozenBefore: true }), null)

    const { directory } = atSliceTwo()
    setHeader(directory, 'FEAT-20', { tests_commit: 'abc1234' }) // the freeze of a slice in TDD, kept in the history
    setHeader(directory, 'FEAT-20', { slice: 'work-item', last_slice: '3', slice_tdd: '', tests_commit: '' })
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

// `atelier set-tdd [--ai] <yes|no> [reason]` changes the TDD in force (`slice_tdd`) of the slice in progress, a single
// slice included, and nothing else in the spec nor in the plan. The change is an entry of decisions.md, whose title
// carries `(Claude)` after the date when the AI decides (`--ai`).
describe('atelier set-tdd in the slice in progress', () => {
  const ID = 'FEAT-20'
  const journalOf = (directory) => {
    const path = join(workItemDirectoryOf(directory, ID), 'decisions.md')
    return existsSync(path) ? readFileSync(path, 'utf8') : ''
  }

  function assertRefused(directory, value, reason, label) {
    const { status, output } = atelierRun(directory, 'set-tdd', value, 'finalement')
    assert.equal(status, 2, `${label}\n${output}`)
    assert.match(output, reason, label)
    assert.equal(git(directory, 'status', '--porcelain'), '', `${label} : rien n’est écrit`)
  }

  it('ne change que le TDD de cette tranche, unique ou non, et l’inscrit dans decisions.md sans en faire une tranche reprise [FEAT-147 AC-11]', () => {
    for (const [from, to, change] of [['yes', 'no', 'désactivé'], ['no', 'yes', 'activé']]) {
      const phase = to === 'yes' ? 'writing-tests' : 'none'
      const cases = [
        [2, atSliceTwo({ tdd: from }).directory],
        [1, makeSlicedRepository({ tdd: from, plan: planOf([1], { tdd: from }) })],
      ]
      for (const [slice, directory] of cases) {
        const label = `tranche ${slice}, ${to}`
        const spec = specFileText(directory, ID)
        atelierOk(directory, 'set-tdd', to, 'rendu', 'visuel')
        assert.equal(specFileText(directory, ID), spec.replace(`\nslice_tdd: ${from}\n`, `\nslice_tdd: ${to}\n`), `${label} : rien d’autre ne change dans la spec`)
        const entries = entriesOfToday(journalOf(directory))
        assert.equal(entries.length, 1, `${label}\n${journalOf(directory)}`)
        assert.match(entries[0], new RegExp(`^## \\d{4}-\\d{2}-\\d{2} : TDD de la tranche ${slice} : ${change}(?!\\p{L})`, 'u'), label)
        assert.match(entries[0], /rendu visuel/, label)
        assert.doesNotMatch(entries[0], /Claude/, label)
        const { testDrivenPhase: shownPhase, resumedSlice } = JSON.parse(atelierOk(directory, 'status', '--json')).workItem
        assert.deepEqual({ shownPhase, resumedSlice }, { shownPhase: phase, resumedSlice: false }, label)
      }
    }
  })

  it('avec --ai, l’entrée porte (Claude) après la date [FEAT-147 AC-11]', () => {
    const { directory } = atSliceTwo()
    atelierOk(directory, 'set-tdd', '--ai', 'no', 'rendu', 'visuel')
    assert.equal(specData(directory, ID).slice_tdd, 'no')
    const [entry = '', ...others] = entriesOfToday(journalOf(directory))
    assert.deepEqual(others, [])
    assert.match(entry, /^## \d{4}-\d{2}-\d{2} \(Claude\) : .*tranche 2\b/)
    assert.match(entry, /rendu visuel/)
    assert.doesNotMatch(entry, /--ai/)
  })

  it('avec la valeur déjà en vigueur, le dit et n’écrit rien, avec ou sans --ai [FEAT-147 AC-11]', () => {
    const cases = [
      ['yes', [], atSliceTwo().directory],
      ['no', ['--ai'], makeSlicedRepository({ tdd: 'no', plan: planOf([1], { tdd: 'no' }) })],
    ]
    for (const [value, ai, directory] of cases) {
      const output = atelierOk(directory, 'set-tdd', ...ai, value, 'rendu', 'visuel')
      assert.equal(git(directory, 'status', '--porcelain'), '', `${value} : ni la spec ni decisions.md ne changent`)
      assert.match(output, /déjà/, value)
    }
  })

  it('refuse sur une tranche unique aux tests figés, ou rouverts et pas regelés, sans rien écrire [FEAT-147 AC-11]', () => {
    const frozen = makeSlicedRepository({ plan: planOf([1]), header: { tests_commit: 'abc1234' } })
    for (const value of ['no', 'yes']) assertRefused(frozen, value, /tranche 1\b.*figés|figés.*tranche 1\b/, `tests figés, ${value}`)
    const reopened = makeSlicedRepository({ plan: planOf([1]) })
    const amended = `${specFileText(reopened, ID)}\n## Amendements\n- 2026-12-10 : tests rouverts (gel quitté : abc1234) : cas oublié\n`
    commitFiles(reopened, { [`docs/work-items/${ID}-x/spec.md`]: amended }, 'docs: reopen')
    assertRefused(reopened, 'no', /rouverts/, 'tests rouverts')
  })

  it('refuse sans plan accepté, pendant la revue du chantier et sur un EPIC, qui n’a pas de tranche, sans rien écrire [FEAT-147 AC-11]', () => {
    const atReview = { slice: 'work-item', last_slice: '3' }
    const cases = [
      ['plan pas encore accepté', { header: planNotAccepted }, /\/atelier:plan/],
      ['tranche unique, plan pas encore accepté', { plan: planOf([1]), header: planNotAccepted }, /\/atelier:plan/],
      ['revue du chantier', { header: atReview }, /revue du chantier/],
      ['revue du chantier, tests figés', { header: { ...atReview, tests_commit: 'abc1234' } }, /revue du chantier/],
      ['EPIC', { id: 'EPIC-20', plan: '# Plan\n' }, /\bEPIC\b(?!-)/],
    ]
    for (const [label, options, reason] of cases) {
      for (const value of ['no', 'yes']) assertRefused(makeSlicedRepository(options), value, reason, `${label}, ${value}`)
    }
  })
})
