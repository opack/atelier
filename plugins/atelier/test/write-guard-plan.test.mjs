import assert from 'node:assert/strict'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, commitFiles, decide, makeSlicedRepository, planNotAccepted, planOf, specFileText } from './helpers.mjs'
import { configDirectory, hookIn } from './helpers-companion.mjs'

// The write guard and the plan: no code nor test of a signed work item (EPIC aside, which implements nothing) is
// written before `atelier check-plan` has accepted its plan, which the level in force (`slice_supervision`) proves.
// Then the TDD of the current slice (`slice_tdd`) alone decides, whatever the type.

const TYPES = ['FEAT', 'FIX', 'REF', 'TEC', 'SPIKE']
const CODE = 'src/budget.ts'
const TEST = 'src/budget.test.ts'

// A signed work item with a single slice; `header`: the fields of the slice.
function signedItem(type, header, { plan = planOf([1]), amendments = '' } = {}) {
  return {
    id: `${type}-12`,
    directory: `/p/docs/work-items/${type}-12-x`,
    spec: { data: { status: 'signed', type, ...header }, body: `# x\n\n## Amendements\n${amendments}` },
    files: plan === null ? ['spec.md'] : ['spec.md', 'plan.md'],
    plan,
  }
}

const isAllowed = (workItem, relativePath) => decide({ workItem, relativePath }).allowed

describe('write guard before the plan is accepted', () => {
  it('refuse le code et les tests en renvoyant à /atelier:plan, que plan.md existe ou non, quel que soit le type [FEAT-147 AC-2]', () => {
    for (const type of TYPES) {
      for (const [label, header, plan] of [
        ['sans plan', planNotAccepted, null],
        ['plan pas encore accepté', planNotAccepted, planOf([1])],
        ['TDD écrit, sans niveau en vigueur', { slice_tdd: 'no', slice_supervision: '' }, planOf([1])],
      ]) {
        for (const relativePath of [CODE, TEST]) {
          const decision = decide({ workItem: signedItem(type, header, { plan }), relativePath })
          assert.equal(decision.allowed, false, `${type}, ${label}, ${relativePath}`)
          assert.match(decision.reason, /\/atelier:plan\b/, `${type}, ${label}, ${relativePath}`)
        }
      }
    }
  })

  it('laisse écrire le plan, les chemins libres et, sous débrayage, le code [FEAT-147 AC-2]', () => {
    const workItem = signedItem('FIX', planNotAccepted, { plan: null })
    for (const relativePath of ['docs/work-items/FIX-12-x/plan.md', 'docs/guide.md']) {
      assert.equal(isAllowed(workItem, relativePath), true, relativePath)
    }
    assert.equal(decide({ workItem, relativePath: CODE, bypass: { reason: 'prod down' } }).allowed, true, 'débrayage')
  })
})

describe('write guard once the plan is accepted', () => {
  it('applique le TDD de la tranche en cours, quel que soit le type [FEAT-147 AC-2]', () => {
    for (const type of TYPES) {
      for (const [label, header, code, test] of [
        ['écriture des tests', { slice_tdd: 'yes' }, false, true],
        ['tests figés', { slice_tdd: 'yes', tests_commit: 'abc1234' }, true, false],
        ['tranche sans TDD', { slice_tdd: 'no' }, true, true],
      ]) {
        const workItem = signedItem(type, { slice_supervision: 'full', ...header })
        assert.equal(isAllowed(workItem, CODE), code, `${type}, ${label} : code`)
        assert.equal(isAllowed(workItem, TEST), test, `${type}, ${label} : test`)
      }
    }
  })

  it('protège encore des tests figés, ou rouverts et pas regelés, quand le TDD de la tranche n’a pas été écrit pour ne pas les faire sortir du gel [FEAT-147 AC-2]', () => {
    const withoutTdd = { slice_tdd: '', slice_supervision: 'full' }
    const frozen = signedItem('FEAT', { ...withoutTdd, tests_commit: 'abc1234' })
    assert.equal(isAllowed(frozen, TEST), false, 'tests figés : test')
    assert.equal(isAllowed(frozen, CODE), true, 'tests figés : code')
    const reopened = signedItem('FEAT', withoutTdd, { amendments: '- 2026-11-01 : tests rouverts (gel quitté : abc1234) : oubli\n' })
    assert.equal(isAllowed(reopened, TEST), true, 'tests rouverts : test')
    assert.equal(isAllowed(reopened, CODE), false, 'tests rouverts : code')
  })

  it('hook-guard refuse tout avant atelier check-plan, puis suit la tranche que le plan déclare [FEAT-147 AC-2]', () => {
    const directory = makeSlicedRepository({ id: 'FIX-20', tdd: 'no', plan: planOf([1], { tdd: 'yes' }), header: planNotAccepted })
    commitFiles(directory, { 'docs/work-items/FIX-20-x/spec.md': `${specFileText(directory, 'FIX-20')}\n- [ ] AC-1 : un.\n` }, 'docs: spec')
    // The reason of the refusal of the hook, null when it lets the write through.
    const refusal = (relativePath) => {
      const input = { cwd: directory, tool_name: 'Write', tool_input: { file_path: join(directory, relativePath), content: 'x\n' } }
      const { status, stdout, stderr } = hookIn(directory, configDirectory(), 'hook-guard', input)
      assert.equal(status, 0, stderr)
      return stdout.trim() ? JSON.parse(stdout).hookSpecificOutput.permissionDecisionReason : null
    }
    for (const relativePath of [CODE, TEST]) assert.match(refusal(relativePath) ?? '', /\/atelier:plan\b/, relativePath)
    atelierOk(directory, 'check-plan')
    assert.equal(refusal(TEST), null, 'test de la tranche en TDD')
    assert.match(refusal(CODE) ?? '', /tests d’abord/, 'code avant les tests')
  })
})
