import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import {
  assertLine, atelierOk, atelierRun, atSliceTwo, commitFiles, commitSpec, epicPlan, headOf, makeSlicedRepository, planOf, setHeader, slicesSection, specData, threeSlices,
  tracedSlice, workItemDirectoryOf, writeReview,
} from './helpers.mjs'
import { assertNamesPlan, UNKNOWN_FIELD, withUnknownField, writePlan } from './helpers-plan-unreadable.mjs'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { listed, makeWorkItemsRepository } from './helpers.mjs'
import { overviewOf } from './helpers-overview.mjs'
import { modelOf, workItemCell, workItemOf, workItemsTable } from './helpers-overview-page.mjs'
import { openWorkItems } from './helpers-overview-table.mjs'

// A plan is unreadable when its form has a problem (see planForm in lib/slices-plan.mjs): the slices of a signed work
// item are then never guessed. Its plan is to be corrected first, and the commands that depend on the slices refuse.

const ID = 'FEAT-20'
const UNCLOSED_COMMENT = '\n<!-- à préciser\n'
const FORMER_PLAN = '# Plan\n\n## Tranches\n1. Lecture — AC couverts : AC-1 — TDD : oui\n'

const planOnDisk = (directory) => readFileSync(join(workItemDirectoryOf(directory, ID), 'plan.md'), 'utf8')

describe('signed work item whose plan is unreadable', () => {
  const { directory } = atSliceTwo()
  const statusWith = (plan) => {
    writePlan(directory, ID, plan)
    return JSON.parse(atelierOk(directory, 'status', '--json'))
  }

  it('status nomme le plan, la tranche et l’élément fautif, et la prochaine étape est de le corriger, sans commande ni tranche [FEAT-134 AC-7]', () => {
    const faults = {
      'champ inconnu': [withUnknownField(threeSlices), UNKNOWN_FIELD],
      'TDD absent': [slicesSection([{ criteria: ['AC-1'] }, { criteria: ['AC-2'], tdd: null }]), [/tranche 2/i, /TDD/]],
      'numérotation trouée': [planOf([1, 3]), [/tranche 2/i, /numérotation/i]],
      'ancienne forme, aucune tranche lue': [FORMER_PLAN, [/aucune tranche/i]],
      'commentaire jamais refermé, sans section des tranches': [`# Plan\n${UNCLOSED_COMMENT}\n${slicesSection([{ criteria: ['AC-1'] }, { criteria: ['AC-2'] }])}`, [/commentaire HTML/i, /masque/]],
    }
    for (const [label, [plan, fault]] of Object.entries(faults)) {
      const { nextStep, nextCommand, workItem } = statusWith(plan)
      assertNamesPlan(nextStep, fault, label)
      assert.equal(nextCommand, null, label)
      assert.deepEqual([workItem.slice, workItem.sliceCount], [null, null], label)
    }
  })

  it('le texte de status et le démarrage de session donnent cette prochaine étape, le bandeau dit le chantier illisible [FEAT-134 AC-7]', () => {
    const { nextStep } = statusWith(withUnknownField(threeSlices))
    assertNamesPlan(nextStep, UNKNOWN_FIELD)
    for (const command of ['status', 'hook-session-start']) {
      assert.ok(atelierOk(directory, command).includes(`Prochaine étape : ${nextStep}`), command)
    }
    assert.match(atelierOk(directory, 'status', '--band'), /"illisible"/)
  })

  it('l’autopilote s’arrête sans commande, en nommant le plan [FEAT-134 AC-7]', () => {
    writePlan(directory, ID, withUnknownField(threeSlices))
    const { action, command, message } = JSON.parse(atelierOk(directory, 'autopilot', '--json'))
    assert.deepEqual([action, command], ['stop', null])
    assertNamesPlan(message, UNKNOWN_FIELD)
  })
})

describe('commands on a signed work item whose plan is unreadable', () => {
  // Slice 2 with its new test committed, reviewed by test-reviewer and not frozen yet.
  function writtenTests() {
    const { directory } = atSliceTwo()
    atelierOk(directory, 'record-review', 'test-reviewer')
    commitSpec(directory)
    commitFiles(directory, { 'test/two.test.mjs': 'test\n' }, 'test: two')
    return directory
  }

  // Slice 2 implemented and reviewed, its review not recorded yet.
  function reviewedSlice() {
    const { directory } = tracedSlice({ slice: 2, extra: { signed_at: '2026-12-01' } })
    writeReview(directory, ID, ['tranche 2'])
    return directory
  }

  // Every slice validated and the review of the whole work item recorded: ready to be closed.
  function reviewedWorkItem() {
    const directory = makeSlicedRepository({ tdd: 'no' })
    commitFiles(directory, { 'src/a.mjs': 'code\n' }, 'feat: a')
    writeReview(directory, ID, ['chantier'])
    commitSpec(directory)
    setHeader(directory, ID, { slice: 'work-item', last_slice: '3', reviewed_commit: headOf(directory) })
    return directory
  }

  // What a refused command must leave as it was: each document of the work item, and the history.
  function recordedState(directory) {
    const folder = workItemDirectoryOf(directory, ID)
    const documents = readdirSync(folder).map((name) => [name, readFileSync(join(folder, name), 'utf8')])
    return { documents, head: headOf(directory) }
  }

  const cases = [
    [writtenTests, ['freeze-tests']],
    [reviewedSlice, ['reopen-tests', 'cas oublié']],
    [writtenTests, ['new-tests']],
    [() => atSliceTwo().directory, ['set-tdd', 'no', 'rien à tester']],
    [reviewedSlice, ['set-reviewed']],
    [() => atSliceTwo().directory, ['record-review', 'test-reviewer']],
    [reviewedSlice, ['review-ids', '--json']],
    [reviewedSlice, ['decisions', '--json']],
    [reviewedWorkItem, ['close-check']],
    [reviewedWorkItem, ['set-status', 'done']],
  ]
  for (const [prepare, command] of cases) {
    const name = command.join(' ')
    it(`« atelier ${name} » refuse en nommant le plan, la tranche et l’élément fautif, sans rien écrire ni rendre, puis aboutit une fois le plan corrigé [FEAT-134 AC-7]`, () => {
      const directory = prepare()
      const readablePlan = planOnDisk(directory)
      writePlan(directory, ID, withUnknownField(readablePlan))
      const before = recordedState(directory)

      const { status, stdout, stderr } = atelierRun(directory, ...command)
      assert.notEqual(status, 0, `${name} accepté\n${stdout}${stderr}`)
      assertNamesPlan(stderr, UNKNOWN_FIELD)
      assert.equal(stdout, '', 'aucune valeur rendue')
      assert.deepEqual(recordedState(directory), before)

      writePlan(directory, ID, readablePlan)
      atelierOk(directory, ...command)
    })
  }

  it('check-plan, commit-docs, adr et set-status abandoned restent permis, pour corriger le plan ou abandonner le chantier [FEAT-134 AC-7]', () => {
    const { directory } = atSliceTwo()
    writePlan(directory, ID, withUnknownField(threeSlices))

    const { output } = atelierRun(directory, 'check-plan')
    assertLine(output, UNKNOWN_FIELD, 'check-plan')
    assert.match(output, /AC-1 : .*absent de la spec/, 'contrôle complet, au-delà de la forme')

    const before = headOf(directory)
    atelierOk(directory, 'commit-docs', ID, 'plan', `docs/work-items/${ID}-x/plan.md`)
    assert.notEqual(headOf(directory), before, 'plan commité')

    atelierOk(directory, 'adr', 'new', 'regle', 'Une règle')
    atelierOk(directory, 'set-status', 'abandoned')
    assert.equal(specData(directory, ID).status, 'abandoned')
  })
})

describe('work items that an unreadable plan does not stop', () => {
  // What `command` prints with the plan `plan`.
  function outputWith(directory, id, plan, ...command) {
    writePlan(directory, id, plan)
    return atelierOk(directory, ...command)
  }

  it('un chantier clos garde la même étape et le même texte que si son plan se lisait [FEAT-134 AC-9]', () => {
    const directory = makeSlicedRepository({ header: { status: 'done', done_at: '2026-12-10', slice: 'work-item', last_slice: '3' } })
    setHeader(directory, ID, { reviewed_commit: headOf(directory) })
    for (const command of [['status'], ['status', '--band'], ['hook-session-start']]) {
      const expected = outputWith(directory, ID, threeSlices, ...command)
      assert.match(expected, /Chantier clôturé/)
      for (const plan of [FORMER_PLAN, withUnknownField(threeSlices)]) {
        assert.equal(outputWith(directory, ID, plan, ...command), expected, command.join(' '))
      }
    }
  })

  it('un chantier clos à tranche unique garde sa ligne de TDD [FEAT-134 AC-9]', () => {
    const directory = makeSlicedRepository({ plan: planOf([1]), header: { status: 'done', done_at: '2026-12-10', slice: '1', slice_tdd: 'yes' } })
    const expected = atelierOk(directory, 'status')
    assert.match(expected, /TDD : oui/)
    assert.equal(outputWith(directory, ID, FORMER_PLAN, 'status'), expected)
  })

  it('un chantier abandonné garde son étape, sans afficher de tranche en cours [FEAT-134 AC-9]', () => {
    const directory = makeSlicedRepository({ header: { status: 'abandoned', slice: '2', slice_tdd: 'yes' } })
    for (const plan of [FORMER_PLAN, withUnknownField(threeSlices)]) {
      const text = outputWith(directory, ID, plan, 'status')
      assert.match(text, /^Prochaine étape : Chantier abandonné\.$/m)
      assert.doesNotMatch(text, /tranche/i)
    }
  })

  it('decisions refuse un chantier clos dont le plan est illisible, en nommant le plan [FEAT-134 AC-9]', () => {
    const directory = makeSlicedRepository({ header: { status: 'done', signed_at: '2026-12-01', done_at: '2026-12-10', slice: 'work-item', last_slice: '3' } })
    atelierOk(directory, 'decisions')
    writePlan(directory, ID, FORMER_PLAN)
    const { status, stdout, stderr } = atelierRun(directory, 'decisions')
    assert.notEqual(status, 0, `dossier rendu\n${stdout}`)
    assertNamesPlan(stderr, [/illisible/i, /aucune tranche/i])
    assert.equal(stdout, '')
  })

  it('un plan sans section « Tranches », comme celui des seuls liens test ↔ critère, reste celui d’un chantier à tranche unique [FEAT-134 AC-9]', () => {
    const directory = makeSlicedRepository({ plan: '# Plan\n\n## Tests\n- AC-1 : test/a.test.mjs › additionne\n' })
    const { nextCommand, workItem } = JSON.parse(atelierOk(directory, 'status', '--json'))
    assert.equal(nextCommand, '/atelier:write-tests')
    assert.deepEqual([workItem.slice, workItem.sliceCount], [null, null])
    atelierOk(directory, 'review-ids')
  })

  it('un EPIC et un SPIKE sans TDD gardent leur étape et leurs commandes [FEAT-134 AC-7]', () => {
    const workItems = [
      ['EPIC-20', makeSlicedRepository({ id: 'EPIC-20', tdd: 'no' }), epicPlan['plan.md']],
      ['SPIKE-20', makeSlicedRepository({ id: 'SPIKE-20', tdd: 'no' }), threeSlices],
    ]
    for (const [id, directory, plan] of workItems) {
      for (const command of ['status', 'review-ids']) {
        const expected = outputWith(directory, id, plan, command)
        assert.equal(outputWith(directory, id, `${plan}${UNCLOSED_COMMENT}`, command), expected, `${id}, ${command}`)
      }
    }
  })
})

describe('list and overview of work items whose plan is unreadable', () => {
  const signed = (id, plan, { tdd = 'yes', ...header } = {}) => ({ id, tdd, relations: header, files: { 'plan.md': plan } })
  const directory = makeWorkItemsRepository({
    main: [
      signed('FEAT-10', threeSlices, { slice: 2 }),
      signed('FEAT-11', '# Plan\n\n## Tests\n- AC-1 : test/a.test.mjs › additionne\n'),
      signed('SPIKE-12', FORMER_PLAN, { tdd: 'no' }),
      signed('FEAT-20', withUnknownField(threeSlices), { slice: 2 }),
    ],
    branches: { 'feat/FEAT-22-x': [signed('FEAT-22', FORMER_PLAN)] },
  })
  const UNREADABLE = ['FEAT-20', 'FEAT-22']
  const isUnreadable = ({ id }) => UNREADABLE.includes(id)

  it('list leur donne l’étape plan-unreadable, « plan illisible », sans tranche, dans l’arbre courant comme sur une autre branche [FEAT-134 AC-8]', () => {
    const items = listed(directory).filter(isUnreadable)
    assert.deepEqual(items.map(({ id, step }) => [id, step]), UNREADABLE.map((id) => [id, 'plan-unreadable']))
    for (const { id, stepLabel } of items) {
      assert.match(stepLabel, /plan illisible/i, id)
      assert.doesNotMatch(stepLabel, /tranche|undefined/i, id)
    }
  })

  it('overview leur donne l’étape plan-unreadable sans tranche, et sa page écrit « plan illisible » [FEAT-134 AC-8]', () => {
    const { model } = overviewOf(directory)
    const items = model.workItems.filter(isUnreadable)
    assert.deepEqual(items.map(({ id, step, slice, unreadable }) => [id, step, slice, unreadable]), UNREADABLE.map((id) => [id, 'plan-unreadable', null, undefined]))

    const page = renderOverviewPage(model)
    for (const id of UNREADABLE) {
      const progress = workItemCell(page, id, 'Avancement')
      assert.match(progress, /plan illisible/i, id)
      assert.doesNotMatch(progress, /tranche|undefined/i, id)
    }
  })

  it('la page les trie par avancement après toutes les étapes [FEAT-134 AC-8]', () => {
    const table = openWorkItems(modelOf({
      workItems: [
        workItemOf('FEAT-20', { step: 'plan-unreadable' }),
        workItemOf('EPIC-22', { step: 'epic-abandon' }),
        workItemOf('FEAT-21', { step: 'reviewed' }),
      ],
    }))

    table.sortBy('Avancement')
    assert.deepEqual(table.shownIds(), ['FEAT-21', 'EPIC-22', 'FEAT-20'])
  })

  it('les autres gardent leur étape et leur tranche, dont un plan sans section « Tranches » et un SPIKE sans TDD [FEAT-134 AC-8, AC-9]', () => {
    const steps = listed(directory).filter((item) => !isUnreadable(item)).map(({ id, step, stepLabel }) => [id, step, stepLabel])
    assert.deepEqual(steps, [
      ['FEAT-10', 'tests', 'Tranche 2/3 : tests d’abord'],
      ['FEAT-11', 'tests', 'tests d’abord'],
      ['SPIKE-12', 'build', 'implémentation'],
    ])

    const items = overviewOf(directory).model.workItems.filter((item) => !isUnreadable(item))
    assert.deepEqual(items.map(({ id, step, slice }) => [id, step, slice]), [
      ['FEAT-10', 'tests', { current: 2, count: 3 }],
      ['FEAT-11', 'tests', null],
      ['SPIKE-12', 'build', null],
    ])
  })
})

describe('list and overview of closed work items whose plan is unreadable', () => {
  const directory = makeWorkItemsRepository({
    main: [
      { id: 'FEAT-14', status: 'done', tdd: 'yes', relations: { done_at: '2026-12-01', slice: 'work-item', last_slice: '3' }, files: { 'report.md': '# Bilan\n\n## 7. Suites\n- F1 : une suite\n' } },
      { id: 'FEAT-15', status: 'abandoned', tdd: 'yes', relations: { slice: 2 } },
    ],
  })

  // What the reader sees of both work items when their plan is `plan`, committed: the follow-ups are read in git.
  function shownWith(plan) {
    for (const id of ['FEAT-14', 'FEAT-15']) {
      writePlan(directory, id, plan)
    }
    commitSpec(directory)
    const { model } = overviewOf(directory)

    return {
      list: atelierOk(directory, 'list', '--all'),
      ready: atelierOk(directory, 'list', '--ready'),
      steps: model.workItems.map(({ id, step, slice }) => [id, step, slice]),
      rows: workItemsTable(renderOverviewPage(model)).rows,
      followUps: model.followUps.map(({ id }) => id),
    }
  }

  it('list et overview montrent la même étape, le même texte et les mêmes suites que si leur plan se lisait [FEAT-134 AC-9]', () => {
    const expected = shownWith(threeSlices)
    assert.deepEqual(expected.steps, [['FEAT-14', 'done', null], ['FEAT-15', 'abandoned', null]])
    assert.deepEqual(expected.followUps, ['FEAT-14/F1'])

    for (const plan of [FORMER_PLAN, withUnknownField(threeSlices)]) {
      assert.deepEqual(shownWith(plan), expected)
    }
  })
})
