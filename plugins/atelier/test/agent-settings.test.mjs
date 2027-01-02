import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { AGENT_DEFAULTS, resolveAgentSettings } from '../lib/agent-settings.mjs'
import { atelier, atelierRun, makeRepository, makeSlicedRepository } from './helpers.mjs'

// Result shape: { model, effort, sources: { model, effort }, rest, warnings, refusal }
// sources are 'argument' | 'user' | 'recommended'; refusal is null unless the resolution fails.

function resolve(agent, options = {}) {
  return resolveAgentSettings(agent, { userModel: undefined, userEffort: undefined, args: '', ...options })
}

describe('agent settings: defaults and user options', () => {
  it('sans option ni argument, chaque sous-agent reçoit son défaut, source « recommended » [FEAT-27 AC-1]', () => {
    for (const [agent, expected] of Object.entries(AGENT_DEFAULTS)) {
      const result = resolve(agent)
      assert.equal(result.model, expected.model, agent)
      assert.equal(result.effort, expected.effort, agent)
      assert.deepEqual(result.sources, { model: 'recommended', effort: 'recommended' }, agent)
      assert.deepEqual(result.warnings, [], agent)
      assert.equal(result.refusal, null, agent)
    }
  })

  it('une option de modèle seule l’emporte sur le défaut, l’effort reste le défaut [FEAT-27 AC-2]', () => {
    const result = resolve('reviewer', { userModel: 'sonnet' })
    assert.equal(result.model, 'sonnet')
    assert.equal(result.effort, 'high')
    assert.deepEqual(result.sources, { model: 'user', effort: 'recommended' })
    assert.deepEqual(result.warnings, [])
  })

  it('une option non réglée (texte ${user_config…} littéral, vide ou absente) compte comme absente, sans avertissement [FEAT-27 AC-3]', () => {
    for (const userModel of ['${user_config.reviewer_model}', '', undefined]) {
      const result = resolve('reviewer', { userModel, userEffort: userModel === undefined ? undefined : userModel.replace('model', 'effort') })
      assert.equal(result.model, 'opus', String(userModel))
      assert.equal(result.effort, 'high', String(userModel))
      assert.deepEqual(result.sources, { model: 'recommended', effort: 'recommended' }, String(userModel))
      assert.deepEqual(result.warnings, [], String(userModel))
    }
  })

  it('une option « recommandé (…) » compte comme non réglée, quelle que soit la valeur entre parenthèses, même périmée [FEAT-27 AC-3]', () => {
    for (const [userModel, userEffort] of [['recommandé (opus)', 'recommandé (high)'], ['Recommandé (haiku)', 'RECOMMANDÉ (low)']]) {
      const result = resolve('reviewer', { userModel, userEffort })
      assert.equal(result.model, 'opus', userModel)
      assert.equal(result.effort, 'high', userEffort)
      assert.deepEqual(result.sources, { model: 'recommended', effort: 'recommended' }, userModel)
      assert.deepEqual(result.warnings, [], userModel)
    }
  })

  it('une option invalide est ignorée au profit du défaut, avec un avertissement qui nomme la valeur et l’option [FEAT-27 AC-6]', () => {
    for (const userModel of ['gpt', 'inherit', 'claude-opus-5-5']) {
      const result = resolve('reviewer', { userModel })
      assert.equal(result.model, 'opus', userModel)
      assert.equal(result.sources.model, 'recommended', userModel)
      assert.equal(result.warnings.length, 1, userModel)
      assert.ok(result.warnings[0].includes(userModel), result.warnings[0])
      assert.ok(result.warnings[0].includes('reviewer_model'), result.warnings[0])
    }
    const effort = resolve('implementer', { userEffort: 'ultra' })
    assert.equal(effort.effort, 'medium')
    assert.equal(effort.sources.effort, 'recommended')
    assert.equal(effort.warnings.length, 1)
    assert.ok(effort.warnings[0].includes('ultra') && effort.warnings[0].includes('implementer_effort'), effort.warnings[0])
  })

  it('les options sont reconnues sans tenir compte de la casse et rendues en minuscules [FEAT-27 AC-8]', () => {
    const result = resolve('implementer', { userModel: 'Sonnet', userEffort: 'XHIGH' })
    assert.equal(result.model, 'sonnet')
    assert.equal(result.effort, 'xhigh')
    assert.deepEqual(result.sources, { model: 'user', effort: 'user' })
    assert.deepEqual(result.warnings, [])
  })
})

describe('agent settings: command argument', () => {
  it('l’argument l’emporte sur les options et le défaut, modèle et effort indépendamment [FEAT-27 AC-4]', () => {
    const both = resolve('implementer', { userModel: 'haiku', userEffort: 'low', args: 'opus high' })
    assert.equal(both.model, 'opus')
    assert.equal(both.effort, 'high')
    assert.deepEqual(both.sources, { model: 'argument', effort: 'argument' })

    const modelOnly = resolve('implementer', { userModel: 'haiku', userEffort: 'low', args: 'opus' })
    assert.equal(modelOnly.model, 'opus')
    assert.equal(modelOnly.effort, 'low')
    assert.deepEqual(modelOnly.sources, { model: 'argument', effort: 'user' })
  })

  it('les mots non reconnus sont rendus comme reste, sans avertissement pour implementer [FEAT-27 AC-5]', () => {
    const mixed = resolve('implementer', { args: '2 opus' })
    assert.equal(mixed.model, 'opus')
    assert.equal(mixed.rest, '2')
    assert.deepEqual(mixed.warnings, [])

    for (const args of ['2', 'ultra']) {
      const result = resolve('implementer', { args })
      assert.equal(result.rest, args)
      assert.equal(result.model, 'sonnet', args)
      assert.equal(result.effort, 'medium', args)
      assert.deepEqual(result.sources, { model: 'recommended', effort: 'recommended' }, args)
      assert.deepEqual(result.warnings, [], args)
    }

    assert.equal(resolve('implementer', { args: 'opus high' }).rest, '')
  })

  it('deux modèles ou deux efforts différents sont refusés, en nommant les deux valeurs ; une valeur répétée est tolérée [FEAT-27 AC-7]', () => {
    for (const [args, first, second] of [['opus sonnet', 'opus', 'sonnet'], ['low high', 'low', 'high']]) {
      const result = resolve('reviewer', { args })
      assert.equal(typeof result.refusal, 'string', args)
      assert.ok(result.refusal.includes(first) && result.refusal.includes(second), result.refusal)
    }
    const repeated = resolve('reviewer', { args: 'opus opus' })
    assert.equal(repeated.refusal, null)
    assert.equal(repeated.model, 'opus')
    assert.equal(repeated.sources.model, 'argument')
  })

  it('l’argument est reconnu sans tenir compte de la casse et l’emporte sur une option en majuscules [FEAT-27 AC-8]', () => {
    const result = resolve('reviewer', { userModel: 'Sonnet', args: 'Opus HIGH' })
    assert.equal(result.model, 'opus')
    assert.equal(result.effort, 'high')
    assert.deepEqual(result.sources, { model: 'argument', effort: 'argument' })
    assert.equal(result.rest, '')
  })

  it('un reste pour reviewer ou spec-critic est rendu avec un avertissement qui dit qu’il est ignoré, pas pour implementer [FEAT-27 AC-9]', () => {
    for (const agent of ['reviewer', 'spec-critic']) {
      const result = resolve(agent, { args: 'foo' })
      assert.equal(result.rest, 'foo', agent)
      assert.equal(result.warnings.length, 1, agent)
      assert.ok(result.warnings[0].includes('foo'), result.warnings[0])
      assert.match(result.warnings[0], /ignor/i)
    }
    assert.deepEqual(resolve('implementer', { args: 'foo' }).warnings, [])
  })
})

describe('agent settings: planner and test-reviewer', () => {
  const label = { planner: 'FEAT-49 AC-1', 'test-reviewer': 'FEAT-74 AC-14' }
  for (const agent of ['planner', 'test-reviewer']) {
    it(`${agent} : l’argument l’emporte sur l’option, qui l’emporte sur la valeur recommandée [${label[agent]}]`, () => {
      const fromArgument = resolve(agent, { userModel: 'haiku', userEffort: 'low', args: 'sonnet medium' })
      assert.equal(fromArgument.model, 'sonnet')
      assert.equal(fromArgument.effort, 'medium')
      assert.deepEqual(fromArgument.sources, { model: 'argument', effort: 'argument' })

      const fromOption = resolve(agent, { userModel: 'haiku', userEffort: `recommandé (${AGENT_DEFAULTS[agent].effort})` })
      assert.equal(fromOption.model, 'haiku')
      assert.equal(fromOption.effort, AGENT_DEFAULTS[agent].effort)
      assert.deepEqual(fromOption.sources, { model: 'user', effort: 'recommended' })
    })

    it(`${agent} : un mot d’argument qui n’est ni un modèle ni un effort est signalé comme ignoré [${label[agent]}]`, () => {
      const result = resolve(agent, { args: 'opus foo' })
      assert.equal(result.model, 'opus')
      assert.equal(result.warnings.length, 1)
      assert.ok(result.warnings[0].includes('foo'), result.warnings[0])
      assert.match(result.warnings[0], /ignor/i)
    })
  }
})

describe('agent settings: atelier agent-settings command', () => {
  it('rend en JSON le modèle, l’effort, leurs sources et le reste, option non réglée comprise [FEAT-27 AC-5]', () => {
    const directory = makeRepository('main')
    const output = atelier(directory, 'agent-settings', 'implementer', '--user-model', '${user_config.implementer_model}', '--user-effort', '', '--args', '2 opus')
    const result = JSON.parse(output)
    assert.equal(result.model, 'opus')
    assert.equal(result.effort, 'medium')
    assert.deepEqual(result.sources, { model: 'argument', effort: 'recommended' })
    assert.equal(result.rest, '2')
    assert.deepEqual(result.warnings, [])
  })

  it('sort avec un code non nul et nomme les deux valeurs en cas de refus ; tolère une valeur répétée [FEAT-27 AC-7]', () => {
    const directory = makeRepository('main')
    const refused = atelierRun(directory, 'agent-settings', 'reviewer', '--args', 'opus sonnet')
    assert.notEqual(refused.status, 0)
    assert.match(refused.output, /opus/)
    assert.match(refused.output, /sonnet/)

    const repeated = JSON.parse(atelier(directory, 'agent-settings', 'reviewer', '--args', 'opus opus'))
    assert.equal(repeated.model, 'opus')
    assert.equal(repeated.effort, 'high')
  })

  it('la commande refuse une option répétée, qui contournerait le refus de deux valeurs [FEAT-27 AC-7]', () => {
    const directory = makeRepository('main')
    const repeated = atelierRun(directory, 'agent-settings', 'reviewer', '--args', 'opus sonnet', '--args', '')
    assert.equal(repeated.status, 1, repeated.output)
    assert.match(repeated.output, /--args/)
  })
})

describe('agent settings: atelier agent-settings test-reviewer', () => {
  it('rend le défaut sans option, les valeurs des options sinon [FEAT-74 AC-14]', () => {
    const directory = makeRepository('main')
    const recommended = JSON.parse(atelier(directory, 'agent-settings', 'test-reviewer', '--user-model', '${user_config.test_reviewer_model}', '--user-effort', 'recommandé (high)'))
    assert.equal(recommended.model, AGENT_DEFAULTS['test-reviewer'].model)
    assert.equal(recommended.effort, AGENT_DEFAULTS['test-reviewer'].effort)
    assert.deepEqual(recommended.sources, { model: 'recommended', effort: 'recommended' })

    const fromOptions = JSON.parse(atelier(directory, 'agent-settings', 'test-reviewer', '--user-model', 'haiku', '--user-effort', 'xhigh'))
    assert.equal(fromOptions.model, 'haiku')
    assert.equal(fromOptions.effort, 'xhigh')
    assert.deepEqual(fromOptions.sources, { model: 'user', effort: 'user' })
  })
})

describe('agent settings: test-writer', () => {
  it('test-writer est recommandé opus / high [FEAT-79 AC-11]', () => {
    assert.deepEqual(AGENT_DEFAULTS['test-writer'], { model: 'opus', effort: 'high' })
    const result = resolve('test-writer')
    assert.equal(result.refusal, null)
    assert.equal(result.model, 'opus')
    assert.equal(result.effort, 'high')
    assert.deepEqual(result.sources, { model: 'recommended', effort: 'recommended' })
  })

  it('atelier agent-settings test-writer rend opus / high sans réglage, le réglage de l’utilisateur sinon [FEAT-79 AC-11]', () => {
    const directory = makeRepository('main')
    const recommended = JSON.parse(atelier(directory, 'agent-settings', 'test-writer', '--user-model', '${user_config.test_writer_model}', '--user-effort', 'recommandé (high)'))
    assert.equal(recommended.model, 'opus')
    assert.equal(recommended.effort, 'high')
    assert.deepEqual(recommended.sources, { model: 'recommended', effort: 'recommended' })
    assert.deepEqual(recommended.warnings, [])

    const fromOptions = JSON.parse(atelier(directory, 'agent-settings', 'test-writer', '--user-model', 'sonnet', '--user-effort', 'low'))
    assert.equal(fromOptions.model, 'sonnet')
    assert.equal(fromOptions.effort, 'low')
    assert.deepEqual(fromOptions.sources, { model: 'user', effort: 'user' })
  })
})

describe('agent settings: step-runner', () => {
  it('step-runner est recommandé opus / high [FEAT-79 AC-11]', () => {
    assert.deepEqual(AGENT_DEFAULTS['step-runner'], { model: 'opus', effort: 'high' })
    const result = resolve('step-runner')
    assert.equal(result.refusal, null)
    assert.equal(result.model, 'opus')
    assert.equal(result.effort, 'high')
    assert.deepEqual(result.sources, { model: 'recommended', effort: 'recommended' })
  })

  it('atelier agent-settings step-runner rend opus / high sans réglage, le réglage de l’utilisateur sinon [FEAT-79 AC-11]', () => {
    const directory = makeRepository('main')
    const recommended = JSON.parse(atelier(directory, 'agent-settings', 'step-runner', '--user-model', '${user_config.step_runner_model}', '--user-effort', 'recommandé (high)'))
    assert.equal(recommended.model, 'opus')
    assert.equal(recommended.effort, 'high')
    assert.deepEqual(recommended.sources, { model: 'recommended', effort: 'recommended' })
    assert.deepEqual(recommended.warnings, [])

    const fromOptions = JSON.parse(atelier(directory, 'agent-settings', 'step-runner', '--user-model', 'sonnet', '--user-effort', 'low'))
    assert.equal(fromOptions.model, 'sonnet')
    assert.equal(fromOptions.effort, 'low')
    assert.deepEqual(fromOptions.sources, { model: 'user', effort: 'user' })
  })
})

describe('agent settings: codes of the sources', () => {
  it('chaque source vaut argument, user ou recommended, une option laissée à « recommandé (…) » valant recommended [FEAT-62 AC-14]', () => {
    const directory = makeRepository('main')
    for (const agent of Object.keys(AGENT_DEFAULTS)) {
      const sourcesOf = (...options) => JSON.parse(atelier(directory, 'agent-settings', agent, ...options)).sources
      assert.deepEqual(sourcesOf('--user-model', 'recommandé (opus)', '--user-effort', 'low'), { model: 'recommended', effort: 'user' }, agent)
      assert.deepEqual(sourcesOf('--user-model', 'sonnet', '--user-effort', 'recommandé (high)', '--args', 'haiku'), { model: 'argument', effort: 'recommended' }, agent)
    }
  })
})

describe('agent settings: level wished for a plan and recommended effort', () => {
  // `atelier agent-settings planner` with `options`, in a repository whose project default of supervision is `projectDefault`.
  function planner(options, projectDefault, directory = makeRepository('main')) {
    if (projectDefault !== undefined) {
      writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', supervision: projectDefault }))
    }
    return atelierRun(directory, 'agent-settings', 'planner', ...options)
  }
  const settingsOf = (...values) => {
    const { status, stdout, output } = planner(...values)
    assert.equal(status, 0, output)
    return JSON.parse(stdout)
  }

  it('le niveau souhaité vaut l’argument, seul ou avec un modèle et un effort, sinon le défaut du projet, sinon full [FEAT-147 AC-7]', () => {
    for (const [args, projectDefault, level, source] of [
      ['light', 'minimal', 'light', 'argument'],
      ['sonnet Minimal medium', 'full', 'minimal', 'argument'],
      ['light light', 'full', 'light', 'argument'],
      ['full', 'max', 'full', 'argument'],
      ['', 'minimal', 'minimal', 'project'],
      ['opus', '', 'full', 'recommended'],
      ['', undefined, 'full', 'recommended'],
    ]) {
      const result = settingsOf(['--args', args], projectDefault)
      assert.deepEqual(result.supervision, { level, source }, `« ${args} », défaut ${projectDefault}`)
      assert.deepEqual(result.warnings, [], args)
    }
    const { model, effort } = settingsOf(['--args', 'sonnet minimal medium'])
    assert.deepEqual([model, effort], ['sonnet', 'medium'])
  })

  it('deux niveaux différents, ou un défaut du projet invalide sans argument, sont refusés [FEAT-147 AC-7]', () => {
    const twice = planner(['--args', 'full light'])
    assert.equal(twice.status, 2, twice.output)
    assert.match(twice.output, /full, light/)
    const invalid = planner(['--args', 'opus'], 'max')
    assert.equal(invalid.status, 2, invalid.output)
    assert.match(invalid.output, /"max".*atelier\.json/)
  })

  it('sur un EPIC, un niveau en argument est refusé ; sans argument, aucun niveau n’est donné, quel que soit le défaut du projet [FEAT-147 AC-7]', () => {
    const epic = () => makeSlicedRepository({ id: 'EPIC-20', plan: null })
    const refused = planner(['--args', 'light'], undefined, epic())
    assert.equal(refused.status, 2, refused.output)
    assert.match(refused.output, /EPIC/)
    for (const projectDefault of [undefined, 'minimal', 'max']) {
      assert.deepEqual(settingsOf([], projectDefault, epic()).supervision, { level: null, source: null }, `défaut ${projectDefault}`)
    }
  })

  it('l’effort recommandé cède à l’argument et à l’option de l’utilisateur, et remplace la valeur par défaut [FEAT-147 AC-7]', () => {
    for (const [options, effort, source] of [
      [[], 'low', 'recommended'],
      [['--user-effort', 'recommandé (high)'], 'low', 'recommended'],
      [['--user-effort', 'max'], 'max', 'user'],
      [['--user-effort', 'max', '--args', 'medium'], 'medium', 'argument'],
    ]) {
      const result = settingsOf(['--recommended-effort', 'low', ...options])
      assert.deepEqual([result.effort, result.sources.effort], [effort, source], options.join(' '))
    }
  })
})
