import assert from 'node:assert/strict'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { nextAction, nextStep } from '../lib/next-step.mjs'
import { atelierOk, draftWorkItem, epicPlan, makeWorkItemsRepository, planOf, signedTec, signedWorkItem, slicedWorkItem, temporaryDirectory } from './helpers.mjs'
import { clientWithDecoys, configDirectory, statusOf, writeRegistry } from './helpers-companion.mjs'
import { commitFiles, commitSpec, makeSlicedRepository, planNotAccepted, specData, specFileText, writeReview } from './helpers.mjs'

// The step command (`nextCommand`) given beside the label of the next step (`nextStep`).

const STEP_COMMANDS = ['/atelier:sign', '/atelier:plan', '/atelier:write-tests', '/atelier:build', '/atelier:review', '/atelier:close', '/atelier:new', '/atelier:init']

// First step command named by a label, by position in the text.
function firstStepCommand(step) {
  const found = STEP_COMMANDS
    .map((command) => ({ command, index: step.search(new RegExp(`${command}(?![\\w-])`)) }))
    .filter(({ index }) => index >= 0)
    .sort((a, b) => a.index - b.index)
  return found[0]?.command ?? null
}

const base = 'a'.repeat(40)
const twoSlices = planOf([1, 2])
const withoutPlan = (workItem) => ({ ...workItem, spec: { data: { ...workItem.spec.data, ...planNotAccepted } } })
const withPlan = (workItem) => ({ ...workItem, files: ['spec.md', 'plan.md'] })
const signed = (data, files = ['spec.md']) => ({ id: 'FIX-9', directory: '/p/docs/work-items/FIX-9-x', spec: { data: { status: 'signed', type: 'FIX', slice_tdd: data.tdd, slice_supervision: 'full', ...data }, body: '# x\n' }, files })
const epic = (data = {}) => ({ id: 'EPIC-5', directory: '/p/docs/work-items/EPIC-5-x', spec: { data: { status: 'signed', type: 'EPIC', ...data }, body: '# x\n' }, files: ['spec.md', 'plan.md'] })
const spike = { ...signedTec, id: 'SPIKE-4', spec: { data: { ...signedTec.spec.data, type: 'SPIKE' } } }
const integrated = { epic_delivery: 'whole', branch: 'epic/EPIC-5-x' }
const closedChildren = [{ id: 'FEAT-6', closed: true, status: 'done' }]

// [label, arguments of nextStep, expected command]: one case per branch of the logic of nextStep.
const CASES = [
  ['aucun chantier actif', [null], null],
  ['aucun chantier actif, plusieurs candidats', [null, 'none', [], null, ['FEAT-1', 'FEAT-2'], 'feat/x'], null],
  ['aucun chantier actif, HEAD détachée', [null, 'none', [], null, [], 'HEAD'], null],
  ['chantier sans spec', [{ id: 'FEAT-3', directory: null, spec: null, files: [] }], '/atelier:new'],
  ['chantier clos', [{ ...signedTec, spec: { data: { status: 'done', type: 'TEC' } } }], null],
  ['chantier abandonné', [{ ...signedTec, spec: { data: { status: 'abandoned', type: 'TEC' } } }], null],
  ['spec en brouillon', [draftWorkItem], '/atelier:sign'],
  ['FEAT signé sans plan', [withoutPlan(signedWorkItem)], '/atelier:plan'],
  ['EPIC sans plan', [{ ...epic(), files: ['spec.md'] }], '/atelier:plan'],
  ['EPIC sans enfant', [epic(), 'none', []], '/atelier:new'],
  ['EPIC aux enfants encore ouverts', [epic(), 'none', [{ id: 'FEAT-6', closed: true, status: 'done' }, { id: 'FEAT-7', closed: false, status: 'signed' }]], null],
  ['EPIC aux enfants clos sans done (abandon par atelier set-status)', [epic(), 'none', [{ id: 'FEAT-6', closed: true, status: 'abandoned' }]], null],
  ['EPIC à branche d’intégration, sans revue', [epic(integrated), 'none', closedChildren], '/atelier:review'],
  ['EPIC à branche d’intégration, revue obsolète', [epic(integrated), 'stale', closedChildren], '/atelier:review'],
  ['EPIC à branche d’intégration, revue à jour', [epic(integrated), 'current', closedChildren], '/atelier:close'],
  ['EPIC sans branche d’intégration, enfants clos', [epic(), 'none', closedChildren], '/atelier:close'],
  ['tranche en écriture des tests', [slicedWorkItem({ slice: '2', slice_base: base }, { plan: twoSlices })], '/atelier:write-tests'],
  ['tranche en implémentation', [slicedWorkItem({ slice: '2', slice_base: base, tests_commit: 'abc1234' }, { plan: twoSlices }), 'none', [], false], '/atelier:build'],
  ['tranche implémentée', [slicedWorkItem({ slice: '2', slice_base: base, tests_commit: 'abc1234', overfit_checked_at: '2026-12-10' }, { plan: twoSlices }), 'none', [], true], '/atelier:review'],
  ['tranche implémentée sans trace de surapprentissage', [slicedWorkItem({ slice: '2', slice_base: base, tests_commit: 'abc1234' }, { plan: twoSlices }), 'none', [], true], '/atelier:build'],
  ['tranche sans TDD', [slicedWorkItem({ slice: '2', slice_base: base }, { plan: twoSlices, type: 'REF', tdd: 'no' }), 'none', [], false], '/atelier:build'],
  ['tranche unique, revue obsolète sans trace de surapprentissage', [slicedWorkItem({ tests_commit: 'abc1234', tests_reviewed_at: '2026-12-10' }, { plan: planOf([1]) }), 'stale'], '/atelier:build'],
  ['revue du chantier', [slicedWorkItem({ slice: 'work-item', last_slice: '2', slice_base: base, tests_commit: 'abc1234' }, { plan: twoSlices }), 'none'], '/atelier:review'],
  ['revue du chantier à jour', [slicedWorkItem({ slice: 'work-item', last_slice: '2', slice_base: base, tests_commit: 'abc1234' }, { plan: twoSlices }), 'current'], '/atelier:close'],
  ['tests rouverts en revue du chantier', [{ ...slicedWorkItem({ slice: 'work-item', last_slice: '2', slice_base: base }, { plan: twoSlices }), facts: { refreezing: true } }, 'none'], '/atelier:write-tests'],
  ['écriture des tests', [withPlan(signedWorkItem)], '/atelier:write-tests'],
  ['implémentation en TDD', [signed({ tdd: 'yes', tests_commit: 'abc1234', slice: '1' }), 'none', [], false], '/atelier:build'],
  ['implémentation sans TDD', [signed({ tdd: 'no' }), 'none', [], false], '/atelier:build'],
  ['implémentation commitée', [signed({ tdd: 'no' }), 'none', [], true], '/atelier:review'],
  ['revue à jour', [signedTec, 'current'], '/atelier:close'],
  ['revue obsolète', [signedTec, 'stale'], '/atelier:review'],
  ['SPIKE à implémenter', [spike, 'none', [], false], '/atelier:build'],
  ['SPIKE implémenté', [spike, 'none', [], true], '/atelier:review'],
]

describe('step command of the next step', () => {
  it('donne la commande d’étape de chaque branche de la logique, ou null hors commande d’étape [FEAT-74 AC-6]', () => {
    for (const [label, args, command] of CASES) {
      assert.equal(nextAction(...args).command, command, label)
    }
  })

  it('la commande est la première commande d’étape que nomme le libellé, calculé par la même logique [FEAT-74 AC-6]', () => {
    for (const [label, args, command] of CASES) {
      const action = nextAction(...args)
      assert.equal(action.step, nextStep(...args), label)
      if (command !== null) assert.equal(firstStepCommand(action.step), command, label)
    }
  })

  it('build quand le libellé nomme ensuite review, review quand il propose de reprendre build [FEAT-74 AC-6]', () => {
    const implementing = signed({ tdd: 'yes', tests_commit: 'abc1234', slice: '1', overfit_checked_at: '2026-12-10' })
    const toBuild = nextAction(implementing, 'none', [], false)
    assert.match(toBuild.step, /\/atelier:build ; ensuite faire relire : \/atelier:review/)
    assert.equal(toBuild.command, '/atelier:build')
    const toReview = nextAction(implementing, 'none', [], true)
    assert.match(toReview.step, /faire relire : \/atelier:review \(ou reprendre \/atelier:build/)
    assert.equal(toReview.command, '/atelier:review')
  })
})

describe('step command in status', () => {
  it('status --json donne nextCommand au premier niveau, à côté de nextStep [FEAT-74 AC-6]', () => {
    const draft = makeWorkItemsRepository({ branches: { 'feat/FEAT-7-x': [{ id: 'FEAT-7', status: 'draft' }] }, checkout: 'feat/FEAT-7-x' })
    const summary = JSON.parse(atelierOk(draft, 'status', '--json'))
    assert.match(summary.nextStep, /\/atelier:sign/)
    assert.equal(summary.nextCommand, '/atelier:sign')
    assert.equal(summary.workItem.nextCommand, undefined, 'au premier niveau seulement')
  })

  it('status --json donne nextCommand null sans chantier actif, et pour un EPIC aux enfants ouverts [FEAT-74 AC-6]', () => {
    const none = makeWorkItemsRepository({ main: [{ id: 'FEAT-6', status: 'done' }] })
    const noneSummary = JSON.parse(atelierOk(none, 'status', '--json'))
    assert.ok('nextCommand' in noneSummary, 'clé présente')
    assert.equal(noneSummary.nextCommand, null)

    const open = makeWorkItemsRepository({
      main: [{ id: 'EPIC-5', files: epicPlan }],
      branches: { 'feat/FEAT-7-x': [{ id: 'FEAT-7', relations: { rel_parent: 'EPIC-5' } }], 'epic/EPIC-5-x': [] },
      checkout: 'epic/EPIC-5-x',
    })
    const openSummary = JSON.parse(atelierOk(open, 'status', '--json'))
    assert.match(openSummary.nextStep, /FEAT-7/)
    assert.equal(openSummary.nextCommand, null)
  })

  it('un compagnon inutilisable donne nextCommand /atelier:init [FEAT-74 AC-6]', () => {
    const configDir = configDirectory()
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': join(temporaryDirectory('atelier-gone-'), 'absent') })
    const summary = statusOf(project, configDir)
    assert.ok(summary.companionProblem, 'précondition : compagnon inutilisable')
    assert.equal(summary.nextCommand, '/atelier:init')
  })
})

describe('step command and the plan of a signed work item', () => {
  const nextCommandOf = (directory) => JSON.parse(atelierOk(directory, 'status', '--json')).nextCommand

  it('/atelier:plan jusqu’à ce que atelier check-plan accepte le plan, que plan.md existe ou non, quel que soit le type hors EPIC ; ensuite l’étape de la tranche 1 [FEAT-147 AC-1]', () => {
    for (const type of ['FEAT', 'FIX', 'REF', 'TEC', 'SPIKE']) {
      const id = `${type}-20`
      const folder = `docs/work-items/${id}-x`
      const directory = makeSlicedRepository({ id, tdd: 'no', plan: null, header: planNotAccepted })
      commitFiles(directory, { [`${folder}/spec.md`]: `${specFileText(directory, id)}\n- [ ] AC-1 : un.\n` }, 'docs: spec')
      assert.equal(nextCommandOf(directory), '/atelier:plan', `${type} sans plan.md`)
      commitFiles(directory, { [`${folder}/plan.md`]: planOf([1], { tdd: 'yes' }) }, 'docs: plan')
      assert.equal(nextCommandOf(directory), '/atelier:plan', `${type}, plan.md pas encore accepté`)
      atelierOk(directory, 'check-plan')
      assert.equal(nextCommandOf(directory), '/atelier:write-tests', `${type}, plan accepté`)
    }
  })

  // An absent `needsPlan` means an accepted plan, as the band reads it.
  it('status --json : workItem.needsPlan est vrai tant que le plan reste à faire, même si plan.md existe ; pour un EPIC, tant que plan.md n’existe pas [FEAT-147 AC-1]', () => {
    const needsPlanOf = (directory) => JSON.parse(atelierOk(directory, 'status', '--json')).workItem.needsPlan ?? false
    for (const [label, options, expected] of [
      ['FIX sans plan.md', { id: 'FIX-20', plan: null, header: planNotAccepted }, true],
      ['FIX, plan.md pas encore accepté', { id: 'FIX-20', plan: planOf([1]), header: planNotAccepted }, true],
      ['FIX, plan accepté', { id: 'FIX-20', plan: planOf([1]) }, false],
      ['EPIC sans plan.md', { id: 'EPIC-20', tdd: 'no', plan: null }, true],
      ['EPIC avec plan.md', { id: 'EPIC-20', tdd: 'no', plan: epicPlan['plan.md'] }, false],
    ]) {
      assert.equal(needsPlanOf(makeSlicedRepository(options)), expected, label)
    }
  })

  it('les tranches sans TDD d’un SPIKE se succèdent jusqu’à la revue du chantier, puis la clôture [FEAT-147 AC-3]', () => {
    const id = 'SPIKE-20'
    const directory = makeSlicedRepository({ id, tdd: 'no', plan: planOf([1, 2], { tdd: 'no' }) })
    // Records the review of `scope`, whose section joins those of the `earlier` ones, then commits it.
    const review = (scope, earlier = []) => {
      writeReview(directory, id, [...earlier, scope])
      atelierOk(directory, 'set-reviewed')
      commitSpec(directory)
    }
    for (const slice of [1, 2]) {
      assert.equal(nextCommandOf(directory), '/atelier:build', `tranche ${slice} à implémenter`)
      commitFiles(directory, { [`src/explore-${slice}.mjs`]: 'export const explore = 1\n' }, `feat: explore ${slice}`)
      assert.equal(nextCommandOf(directory), '/atelier:review', `tranche ${slice} implémentée`)
      review(`tranche ${slice}`, slice === 1 ? [] : ['tranche 1'])
      assert.equal(specData(directory, id).slice, slice === 1 ? '2' : 'work-item', `tranche ${slice} validée`)
    }
    assert.equal(nextCommandOf(directory), '/atelier:review', 'revue du chantier')
    review('chantier', ['tranche 1', 'tranche 2'])
    assert.equal(nextCommandOf(directory), '/atelier:close', 'revue du chantier à jour')
  })
})
