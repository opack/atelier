import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { AGENT_DEFAULTS, EFFORTS, MODELS } from '../lib/agent-settings.mjs'
import {
  assertLine, atelier, atelierRun, git, makeRepository, makeSlicedRepository, makeWorkItemsRepository, setHeader, slicesSection, temporaryDirectory, threeSlices,
} from './helpers.mjs'
import { clientWithCompanionInside, inClient } from './helpers-companion.mjs'
import { assertNamesPlan, UNKNOWN_FIELD, withUnknownField } from './helpers-plan-unreadable.mjs'

// `atelier agent-settings` in a work item: model and effort each come from the argument, then the plan (the slice in
// progress, or the review of the work item), then the option of the plugin, then the recommended value.

const ID = 'FEAT-20'
const FROM_PLAN = { model: 'plan', effort: 'plan' }

// A plan with one slice per entry of `agentsBySlice`, its choices by subagent; `workItemReview`: those of the final review.
function planWith(agentsBySlice, workItemReview = null) {
  const slices = agentsBySlice.map((agents, index) => ({ criteria: [`AC-${index + 1}`], agents }))
  return `# Plan\n\n${slicesSection(slices, { workItemReview })}`
}

function settingsOf(directory, agent, ...options) {
  return JSON.parse(atelier(directory, 'agent-settings', agent, ...options))
}

describe('agent settings chosen in the plan', () => {
  it('le choix du plan pour la tranche en cours l’emporte sur les options, source « plan », pour chaque sous-agent réglable [FEAT-134 AC-10]', () => {
    const choices = {
      implementer: { model: 'fable', effort: 'high' },
      'overfit-checker': { model: 'haiku', effort: 'low' },
      reviewer: { model: 'sonnet', effort: 'max' },
      'test-reviewer': { model: 'fable', effort: 'low' },
      'test-writer': { model: 'haiku', effort: 'xhigh' },
    }
    const directory = makeSlicedRepository({ plan: planWith([{}, choices]), header: { slice: '2' } })

    for (const [agent, choice] of Object.entries(choices)) {
      const { model, effort, sources } = settingsOf(directory, agent, '--user-model', 'opus', '--user-effort', 'medium')
      assert.deepEqual({ model, effort }, choice, agent)
      assert.deepEqual(sources, FROM_PLAN, agent)
    }
  })

  it('le choix du plan s’applique à un SPIKE sans TDD comme aux autres types [FEAT-134 AC-10]', () => {
    const plan = `# Plan\n\n${slicesSection([{ tdd: 'no', agents: { implementer: { model: 'fable', effort: 'high' } } }])}`
    const directory = makeSlicedRepository({ id: 'SPIKE-20', tdd: 'no', plan })
    const { model, effort, sources } = settingsOf(directory, 'implementer', '--user-model', 'haiku')
    assert.deepEqual({ model, effort }, { model: 'fable', effort: 'high' })
    assert.deepEqual(sources, FROM_PLAN)
  })

  it('l’argument l’emporte sur le plan pour le modèle, l’effort reste celui du plan [FEAT-134 AC-10]', () => {
    const directory = makeSlicedRepository({ plan: planWith([{ implementer: { model: 'fable', effort: 'high' } }]) })
    const { model, effort, sources } = settingsOf(directory, 'implementer', '--args', 'opus')
    assert.deepEqual({ model, effort }, { model: 'opus', effort: 'high' })
    assert.deepEqual(sources, { model: 'argument', effort: 'plan' })
  })

  it('ce que le plan ne règle pas vient de l’option, à défaut de la valeur recommandée [FEAT-134 AC-11, AC-12]', () => {
    const directory = makeSlicedRepository({ plan: planWith([{ implementer: { model: 'fable' }, reviewer: { effort: 'max' } }]) })

    const withOption = settingsOf(directory, 'implementer', '--user-effort', 'low')
    assert.deepEqual([withOption.model, withOption.effort], ['fable', 'low'])
    assert.deepEqual(withOption.sources, { model: 'plan', effort: 'user' })
    assert.deepEqual(withOption.warnings, [])

    const withoutOption = settingsOf(directory, 'implementer')
    assert.deepEqual([withoutOption.model, withoutOption.effort], ['fable', AGENT_DEFAULTS.implementer.effort])
    assert.deepEqual(withoutOption.sources, { model: 'plan', effort: 'recommended' })

    const effortAlone = settingsOf(directory, 'reviewer', '--user-model', 'haiku')
    assert.deepEqual([effortAlone.model, effortAlone.effort], ['haiku', 'max'])
    assert.deepEqual(effortAlone.sources, { model: 'user', effort: 'plan' })
  })
})

describe('agent settings: option of the plugin set aside by the plan', () => {
  const directory = makeSlicedRepository({ plan: planWith([{ implementer: { model: 'fable', effort: 'high' } }]) })

  it('un avertissement nomme chaque option écartée, sa valeur et celle du plan [FEAT-134 AC-12]', () => {
    const { warnings } = settingsOf(directory, 'implementer', '--user-model', 'haiku', '--user-effort', 'low')
    assert.equal(warnings.length, 2, warnings.join('\n'))
    assertLine(warnings.join('\n'), [/implementer_model/, /haiku/, /fable/])
    assertLine(warnings.join('\n'), [/implementer_effort/, /low/, /high/])
  })

  it('aucun avertissement quand l’option vaut la valeur du plan, n’est pas réglée, ou que l’argument l’emporte [FEAT-134 AC-12]', () => {
    const cases = [
      ['valeurs égales', ['--user-model', 'fable', '--user-effort', 'high'], FROM_PLAN],
      ['options non réglées', ['--user-model', 'recommandé (sonnet)', '--user-effort', '${user_config.implementer_effort}'], FROM_PLAN],
      ['argument de modèle', ['--user-model', 'haiku', '--args', 'opus'], { model: 'argument', effort: 'plan' }],
      ['argument d’effort', ['--user-effort', 'low', '--args', 'max'], { model: 'plan', effort: 'argument' }],
    ]
    for (const [label, options, expectedSources] of cases) {
      const { sources, warnings } = settingsOf(directory, 'implementer', ...options)
      assert.deepEqual(sources, expectedSources, label)
      assert.deepEqual(warnings, [], label)
    }
  })
})

describe('agent settings: part of the plan that applies', () => {
  // Slices 1 and 2 and the final review each choose another model for reviewer, slice 1 alone chooses one for implementer,
  // and slice 3 chooses nothing: the model returned tells which part was read.
  const plan = planWith(
    [{ implementer: { model: 'fable' }, reviewer: { model: 'fable' } }, { reviewer: { model: 'haiku' } }, {}],
    { reviewer: { model: 'sonnet' } },
  )
  const modelsAt = (header) => {
    const directory = makeSlicedRepository({ plan, header })
    const modelAndSource = (agent) => {
      const { model, sources } = settingsOf(directory, agent)
      return [model, sources.model]
    }
    return { implementer: modelAndSource('implementer'), reviewer: modelAndSource('reviewer') }
  }

  it('seuls les choix de la tranche en cours s’appliquent [FEAT-134 AC-13]', () => {
    assert.deepEqual(modelsAt({ slice: '2' }), { implementer: ['sonnet', 'recommended'], reviewer: ['haiku', 'plan'] })
    assert.deepEqual(modelsAt({ slice: '3' }), { implementer: ['sonnet', 'recommended'], reviewer: ['opus', 'recommended'] })
  })

  it('pendant la revue du chantier, seuls ceux de « Revue du chantier » s’appliquent [FEAT-134 AC-13]', () => {
    assert.deepEqual(modelsAt({ slice: 'work-item', last_slice: '3' }), {
      implementer: ['sonnet', 'recommended'],
      reviewer: ['sonnet', 'plan'],
    })
  })

  it('dans un chantier à tranche unique, ceux de la tranche 1 s’appliquent, spec sans tranche en cours comprise [FEAT-134 AC-13]', () => {
    for (const header of [{}, { slice: '1' }]) {
      const directory = makeSlicedRepository({ plan: planWith([{ reviewer: { model: 'fable' } }]), header })
      const { model, sources } = settingsOf(directory, 'reviewer')
      assert.deepEqual([model, sources.model], ['fable', 'plan'], JSON.stringify(header))
    }
  })
})

describe('agent settings without a choice of the plan to read', () => {
  const choosingPlan = planWith([{ implementer: { model: 'fable', effort: 'high' } }])

  function repositoryWithoutAtelier() {
    const directory = temporaryDirectory('atelier-none-')
    git(directory, 'init', '-q', '-b', 'main')
    return directory
  }

  it('sans chantier ni tranche en cours à lire, la commande rend l’option, puis la valeur recommandée [FEAT-134 AC-14]', () => {
    const places = {
      'hors d’un dépôt': temporaryDirectory('atelier-outside-'),
      'projet sans atelier': repositoryWithoutAtelier(),
      'aucun chantier actif': makeWorkItemsRepository({ main: [{ id: ID, tdd: 'yes', files: { 'plan.md': choosingPlan } }] }),
      'chantier sans plan': makeSlicedRepository({ plan: null }),
      EPIC: makeSlicedRepository({ id: 'EPIC-20', tdd: 'no', plan: choosingPlan }),
      'tranche en cours absente du plan': makeSlicedRepository({ plan: choosingPlan, header: { slice: '2' } }),
    }
    for (const [label, directory] of Object.entries(places)) {
      assert.deepEqual(settingsOf(directory, 'implementer', '--user-model', 'haiku', '--args', '2'), {
        agent: 'implementer',
        model: 'haiku',
        effort: AGENT_DEFAULTS.implementer.effort,
        sources: { model: 'user', effort: 'recommended' },
        rest: '2',
        warnings: [],
      }, label)
    }
  })

  it('spec-critic, step-runner et planner répondent comme sans chantier, même quand le plan est illisible [FEAT-134 AC-14, AC-15]', () => {
    const withoutWorkItem = makeRepository()
    const withUnreadablePlan = makeSlicedRepository({ plan: withUnknownField(threeSlices) })
    for (const agent of ['spec-critic', 'step-runner', 'planner']) {
      const options = ['--user-model', 'haiku', '--args', 'low']
      assert.deepEqual(settingsOf(withUnreadablePlan, agent, ...options), settingsOf(withoutWorkItem, agent, ...options), agent)
    }
  })
})

describe('agent settings: values given to the planner', () => {
  it('planner reçoit en plus les valeurs recommandées de chaque sous-agent réglable, et les modèles et efforts admis [FEAT-134 AC-15]', () => {
    const { model, effort, sources, planChoices } = settingsOf(makeRepository(), 'planner', '--user-effort', 'max')
    assert.deepEqual([model, effort], [AGENT_DEFAULTS.planner.model, 'max'])
    assert.deepEqual(sources, { model: 'recommended', effort: 'user' })

    const adjustable = ['implementer', 'overfit-checker', 'reviewer', 'test-writer', 'test-reviewer']
    assert.deepEqual(planChoices, {
      recommended: Object.fromEntries(adjustable.map((agent) => [agent, AGENT_DEFAULTS[agent]])),
      models: MODELS,
      efforts: EFFORTS,
    })
  })
})

describe('agent settings in a companion', () => {
  it('la commande lit le plan du compagnon [FEAT-134 AC-16]', () => {
    const workItem = { id: ID, tdd: 'yes', files: { 'plan.md': planWith([{ implementer: { model: 'fable', effort: 'high' } }]) } }
    const { project, configDir } = clientWithCompanionInside({ items: [workItem], point: ID })

    const { status, stdout, output } = inClient(project, configDir, 'agent-settings', 'implementer')
    assert.equal(status, 0, output)
    const { model, effort, sources } = JSON.parse(stdout)
    assert.deepEqual({ model, effort }, { model: 'fable', effort: 'high' })
    assert.deepEqual(sources, FROM_PLAN)
  })
})

describe('agent settings of a work item that cannot be read', () => {
  // The error of the command for a subagent the plan may set, once checked that it refuses without any value.
  function refusalIn(directory) {
    const { status, stdout, stderr } = atelierRun(directory, 'agent-settings', 'reviewer')
    assert.notEqual(status, 0, `réglage rendu\n${stdout}`)
    assert.equal(stdout, '', 'aucune valeur de repli')
    return stderr
  }

  it('un plan illisible est refusé pour un sous-agent réglable, en nommant le plan, la tranche et l’élément fautif [FEAT-134 AC-7]', () => {
    const directory = makeSlicedRepository({ plan: withUnknownField(threeSlices) })
    assertNamesPlan(refusalIn(directory), UNKNOWN_FIELD)
  })

  it('un en-tête de spec illisible est refusé pour un sous-agent réglable, en nommant la spec et la valeur [FEAT-134 AC-7]', () => {
    for (const [key, value] of [['slice', 'deux'], ['language', 'xx']]) {
      const directory = makeSlicedRepository()
      setHeader(directory, ID, { [key]: value })
      assertLine(refusalIn(directory), [/spec\.md/, new RegExp(key), new RegExp(value)], key)
    }
  })
})
