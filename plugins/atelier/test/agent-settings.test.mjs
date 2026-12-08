import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { resolveAgentSettings } from '../lib/agent-settings.mjs'
import { parseFrontMatter } from '../lib/common.mjs'
import { atelier, atelierRun, makeRepository } from './helpers.mjs'

// Result shape: { model, effort, sources: { model, effort }, rest, warnings, refusal }
// sources are 'argument' | 'utilisateur' | 'recommandé'; refusal is null unless the resolution fails.

const DEFAULTS = {
  implementer: { model: 'sonnet', effort: 'medium' },
  'overfit-checker': { model: 'opus', effort: 'medium' },
  reviewer: { model: 'opus', effort: 'high' },
  'spec-critic': { model: 'opus', effort: 'high' },
}

function resolve(agent, options = {}) {
  return resolveAgentSettings(agent, { userModel: undefined, userEffort: undefined, args: '', ...options })
}

describe('agent settings: defaults and user options', () => {
  it('sans option ni argument, chaque sous-agent reçoit son défaut, source « recommandé » [FEAT-27 AC-1]', () => {
    for (const [agent, expected] of Object.entries(DEFAULTS)) {
      const result = resolve(agent)
      assert.equal(result.model, expected.model, agent)
      assert.equal(result.effort, expected.effort, agent)
      assert.deepEqual(result.sources, { model: 'recommandé', effort: 'recommandé' }, agent)
      assert.deepEqual(result.warnings, [], agent)
      assert.equal(result.refusal, null, agent)
    }
  })

  it('une option de modèle seule l’emporte sur le défaut, l’effort reste le défaut [FEAT-27 AC-2]', () => {
    const result = resolve('reviewer', { userModel: 'sonnet' })
    assert.equal(result.model, 'sonnet')
    assert.equal(result.effort, 'high')
    assert.deepEqual(result.sources, { model: 'utilisateur', effort: 'recommandé' })
    assert.deepEqual(result.warnings, [])
  })

  it('une option non réglée (texte ${user_config…} littéral, vide ou absente) compte comme absente, sans avertissement [FEAT-27 AC-3]', () => {
    for (const userModel of ['${user_config.reviewer_model}', '', undefined]) {
      const result = resolve('reviewer', { userModel, userEffort: userModel === undefined ? undefined : userModel.replace('model', 'effort') })
      assert.equal(result.model, 'opus', String(userModel))
      assert.equal(result.effort, 'high', String(userModel))
      assert.deepEqual(result.sources, { model: 'recommandé', effort: 'recommandé' }, String(userModel))
      assert.deepEqual(result.warnings, [], String(userModel))
    }
  })

  it('une option « recommandé (…) » compte comme non réglée, quelle que soit la valeur entre parenthèses, même périmée [FEAT-27 AC-3]', () => {
    for (const [userModel, userEffort] of [['recommandé (opus)', 'recommandé (high)'], ['Recommandé (haiku)', 'RECOMMANDÉ (low)']]) {
      const result = resolve('reviewer', { userModel, userEffort })
      assert.equal(result.model, 'opus', userModel)
      assert.equal(result.effort, 'high', userEffort)
      assert.deepEqual(result.sources, { model: 'recommandé', effort: 'recommandé' }, userModel)
      assert.deepEqual(result.warnings, [], userModel)
    }
  })

  it('une option invalide est ignorée au profit du défaut, avec un avertissement qui nomme la valeur et l’option [FEAT-27 AC-6]', () => {
    for (const userModel of ['gpt', 'inherit', 'claude-opus-5-5']) {
      const result = resolve('reviewer', { userModel })
      assert.equal(result.model, 'opus', userModel)
      assert.equal(result.sources.model, 'recommandé', userModel)
      assert.equal(result.warnings.length, 1, userModel)
      assert.ok(result.warnings[0].includes(userModel), result.warnings[0])
      assert.ok(result.warnings[0].includes('reviewer_model'), result.warnings[0])
    }
    const effort = resolve('implementer', { userEffort: 'ultra' })
    assert.equal(effort.effort, 'medium')
    assert.equal(effort.sources.effort, 'recommandé')
    assert.equal(effort.warnings.length, 1)
    assert.ok(effort.warnings[0].includes('ultra') && effort.warnings[0].includes('implementer_effort'), effort.warnings[0])
  })

  it('les options sont reconnues sans tenir compte de la casse et rendues en minuscules [FEAT-27 AC-8]', () => {
    const result = resolve('implementer', { userModel: 'Sonnet', userEffort: 'XHIGH' })
    assert.equal(result.model, 'sonnet')
    assert.equal(result.effort, 'xhigh')
    assert.deepEqual(result.sources, { model: 'utilisateur', effort: 'utilisateur' })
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
    assert.deepEqual(modelOnly.sources, { model: 'argument', effort: 'utilisateur' })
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
      assert.deepEqual(result.sources, { model: 'recommandé', effort: 'recommandé' }, args)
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

describe('agent settings: defaults declared in the plugin files', () => {
  const pluginFile = (relativePath) => readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)), 'utf8')
  const repositoryFile = (relativePath) => readFileSync(fileURLToPath(new URL(`../../../${relativePath}`, import.meta.url)), 'utf8')
  // userConfig keys only allow letters, digits and underscores.
  const optionKey = (agent, kind) => `${agent.replaceAll('-', '_')}_${kind}`

  it('le manifeste déclare, par sous-agent, une option de modèle et une d’effort, facultatives, « recommandé (<défaut du code>) » par défaut et en tête d’une liste fermée [FEAT-27 AC-10]', () => {
    const userConfig = JSON.parse(pluginFile('.claude-plugin/plugin.json')).userConfig ?? {}
    for (const [agent, expected] of Object.entries(DEFAULTS)) {
      for (const [kind, allowed] of [['model', ['sonnet', 'opus', 'haiku', 'fable']], ['effort', ['low', 'medium', 'high', 'xhigh', 'max']]]) {
        const option = userConfig[optionKey(agent, kind)]
        assert.ok(option, `option ${optionKey(agent, kind)} absente`)
        assert.equal(option.type, 'string', optionKey(agent, kind))
        assert.notEqual(option.required, true, optionKey(agent, kind))
        assert.equal(option.default, `recommandé (${expected[kind]})`, optionKey(agent, kind))
        assert.equal(option.options[0], option.default, `${optionKey(agent, kind)} : « ${option.default} » en tête de liste`)
        assert.deepEqual(option.options.slice(1).sort(), [...allowed].sort(), optionKey(agent, kind))
      }
    }
  })

  it('l’en-tête model / effort de chaque agent est égal au défaut du code [FEAT-27 AC-10]', () => {
    for (const [agent, expected] of Object.entries(DEFAULTS)) {
      const { data } = parseFrontMatter(pluginFile(`agents/${agent}.md`))
      assert.equal(data.name, agent)
      assert.equal(data.model, expected.model, agent)
      assert.equal(data.effort, expected.effort, agent)
    }
  })

  it('le tableau des défauts de modes.md donne, pour chaque sous-agent, le modèle et l’effort du code [FEAT-27 AC-10]', () => {
    const rows = repositoryFile('site/agent/modes.md').split(/\r?\n/).filter((line) => line.trim().startsWith('|'))
    for (const [agent, expected] of Object.entries(DEFAULTS)) {
      const row = rows.find((line) => line.includes(`\`${agent}\``))
      assert.ok(row, `pas de ligne pour ${agent} dans modes.md`)
      assert.ok(row.includes(`\`${expected.model}\``) && row.includes(`\`${expected.effort}\``), row)
    }
  })

  it('l’agent implementer peut éditer, a une section « Interdit » complète et rend « Arrêt : test à revoir » [FEAT-27 AC-13]', () => {
    const { data, body } = parseFrontMatter(pluginFile('agents/implementer.md'))
    for (const tool of ['Read', 'Edit', 'Write', 'Bash']) {
      assert.match(String(data.tools), new RegExp(`\\b${tool}\\b`), tool)
    }
    const forbidden = body.split(/^## /m).find((section) => /^Interdit/.test(section))
    assert.ok(forbidden, 'section « ## Interdit » absente')
    for (const subject of [/test/i, /commit/i, /`atelier/, /spec/i, /decisions\.md/]) {
      assert.match(forbidden, subject)
    }
    assert.ok(body.includes('Arrêt : test à revoir'))
  })
})

describe('agent settings: atelier agent-settings command', () => {
  it('rend en JSON le modèle, l’effort, leurs sources et le reste, option non réglée comprise [FEAT-27 AC-5]', () => {
    const directory = makeRepository('main')
    const output = atelier(directory, 'agent-settings', 'implementer', '--user-model', '${user_config.implementer_model}', '--user-effort', '', '--args', '2 opus')
    const result = JSON.parse(output)
    assert.equal(result.model, 'opus')
    assert.equal(result.effort, 'medium')
    assert.deepEqual(result.sources, { model: 'argument', effort: 'recommandé' })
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

const pluginFile = (relativePath) => readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)), 'utf8')

{
function resolve(options = {}) {
  return resolveAgentSettings('planner', { userModel: undefined, userEffort: undefined, args: '', ...options })
}

describe('agent settings: planner', () => {
  it('sans option ni argument, planner reçoit opus / high, source « recommandé » [FEAT-49 AC-1]', () => {
    const result = resolve()
    assert.equal(result.refusal, null)
    assert.equal(result.model, 'opus')
    assert.equal(result.effort, 'high')
    assert.deepEqual(result.sources, { model: 'recommandé', effort: 'recommandé' })
    assert.deepEqual(result.warnings, [])
  })

  it('l’argument l’emporte sur l’option, qui l’emporte sur la valeur recommandée [FEAT-49 AC-1]', () => {
    const fromArgument = resolve({ userModel: 'haiku', userEffort: 'low', args: 'sonnet medium' })
    assert.equal(fromArgument.model, 'sonnet')
    assert.equal(fromArgument.effort, 'medium')
    assert.deepEqual(fromArgument.sources, { model: 'argument', effort: 'argument' })

    const fromOption = resolve({ userModel: 'haiku', userEffort: 'recommandé (high)' })
    assert.equal(fromOption.model, 'haiku')
    assert.equal(fromOption.effort, 'high')
    assert.deepEqual(fromOption.sources, { model: 'utilisateur', effort: 'recommandé' })
  })

  it('un mot d’argument qui n’est ni un modèle ni un effort est signalé comme ignoré [FEAT-49 AC-1]', () => {
    const result = resolve({ args: 'opus foo' })
    assert.equal(result.model, 'opus')
    assert.equal(result.warnings.length, 1)
    assert.ok(result.warnings[0].includes('foo'), result.warnings[0])
    assert.match(result.warnings[0], /ignor/i)
  })

  it('le manifeste déclare planner_model et planner_effort, facultatives, « recommandé (…) » par défaut et en tête d’une liste fermée [FEAT-49 AC-2]', () => {
    const userConfig = JSON.parse(pluginFile('.claude-plugin/plugin.json')).userConfig ?? {}
    for (const [key, expected, allowed] of [
      ['planner_model', 'opus', ['sonnet', 'opus', 'haiku', 'fable']],
      ['planner_effort', 'high', ['low', 'medium', 'high', 'xhigh', 'max']],
    ]) {
      const option = userConfig[key]
      assert.ok(option, `option ${key} absente`)
      assert.equal(option.type, 'string', key)
      assert.notEqual(option.required, true, key)
      assert.equal(option.default, `recommandé (${expected})`, key)
      assert.equal(option.options[0], option.default, key)
      assert.deepEqual(option.options.slice(1).sort(), [...allowed].sort(), key)
    }
  })

  it('l’agent planner est en opus / high et en lecture seule : Read, Grep, Glob exactement [FEAT-49 AC-3]', () => {
    const { data } = parseFrontMatter(pluginFile('agents/planner.md'))
    assert.equal(data.name, 'planner')
    assert.equal(data.model, 'opus')
    assert.equal(data.effort, 'high')
    assert.deepEqual(String(data.tools).split(',').map((tool) => tool.trim()).sort(), ['Glob', 'Grep', 'Read'])
  })
})
}

{
function resolve(options = {}) {
  return resolveAgentSettings('test-reviewer', { userModel: undefined, userEffort: undefined, args: '', ...options })
}

describe('agent settings: test-reviewer', () => {
  it('sans option ni argument, test-reviewer reçoit opus / high, source « recommandé » [FEAT-74 AC-14]', () => {
    const result = resolve()
    assert.equal(result.refusal, null)
    assert.equal(result.model, 'opus')
    assert.equal(result.effort, 'high')
    assert.deepEqual(result.sources, { model: 'recommandé', effort: 'recommandé' })
    assert.deepEqual(result.warnings, [])
  })

  it('les options test_reviewer_model et test_reviewer_effort réglées l’emportent, source « utilisateur » [FEAT-74 AC-14]', () => {
    const result = resolve({ userModel: 'sonnet', userEffort: 'medium' })
    assert.equal(result.refusal, null)
    assert.equal(result.model, 'sonnet')
    assert.equal(result.effort, 'medium')
    assert.deepEqual(result.sources, { model: 'utilisateur', effort: 'utilisateur' })
    assert.deepEqual(result.warnings, [])
  })

  it('un mot d’argument qui n’est ni un modèle ni un effort est signalé comme ignoré, jamais transmis [FEAT-74 AC-14]', () => {
    const result = resolve({ args: 'AC-4 oublié' })
    assert.equal(result.model, 'opus')
    assert.equal(result.effort, 'high')
    assert.equal(result.warnings.length, 1)
    assert.match(result.warnings[0], /ignor/i)
  })

  it('la commande agent-settings test-reviewer rend opus / high sans option, les valeurs des options sinon [FEAT-74 AC-14]', () => {
    const directory = makeRepository('main')
    const recommended = JSON.parse(atelier(directory, 'agent-settings', 'test-reviewer', '--user-model', '${user_config.test_reviewer_model}', '--user-effort', 'recommandé (high)'))
    assert.equal(recommended.model, 'opus')
    assert.equal(recommended.effort, 'high')
    assert.deepEqual(recommended.sources, { model: 'recommandé', effort: 'recommandé' })

    const fromOptions = JSON.parse(atelier(directory, 'agent-settings', 'test-reviewer', '--user-model', 'haiku', '--user-effort', 'xhigh'))
    assert.equal(fromOptions.model, 'haiku')
    assert.equal(fromOptions.effort, 'xhigh')
    assert.deepEqual(fromOptions.sources, { model: 'utilisateur', effort: 'utilisateur' })
  })

  it('le manifeste déclare test_reviewer_model et test_reviewer_effort, facultatives, « recommandé (…) » par défaut et en tête d’une liste fermée [FEAT-74 AC-14]', () => {
    const userConfig = JSON.parse(pluginFile('.claude-plugin/plugin.json')).userConfig ?? {}
    for (const [key, expected, allowed] of [
      ['test_reviewer_model', 'opus', ['sonnet', 'opus', 'haiku', 'fable']],
      ['test_reviewer_effort', 'high', ['low', 'medium', 'high', 'xhigh', 'max']],
    ]) {
      const option = userConfig[key]
      assert.ok(option, `option ${key} absente`)
      assert.equal(option.type, 'string', key)
      assert.notEqual(option.required, true, key)
      assert.equal(option.default, `recommandé (${expected})`, key)
      assert.equal(option.options[0], option.default, key)
      assert.deepEqual(option.options.slice(1).sort(), [...allowed].sort(), key)
    }
  })

  it('l’agent test-reviewer est en opus / high, comme le défaut du code [FEAT-74 AC-14]', () => {
    const { data } = parseFrontMatter(pluginFile('agents/test-reviewer.md'))
    assert.equal(data.name, 'test-reviewer')
    assert.equal(data.model, 'opus')
    assert.equal(data.effort, 'high')
  })

  it('l’agent test-reviewer est en lecture seule : Read, Grep, Glob exactement, les corrections revenant à la skill [FEAT-74 AC-10]', () => {
    const { data } = parseFrontMatter(pluginFile('agents/test-reviewer.md'))
    assert.deepEqual(String(data.tools).split(',').map((tool) => tool.trim()).sort(), ['Glob', 'Grep', 'Read'])
  })
})
}
