import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { AGENT_DEFAULTS, EFFORTS, MODELS, PLAN_AGENTS } from '../lib/agent-settings.mjs'
import { parseFrontMatter } from '../lib/common.mjs'
import { readdirSync } from 'node:fs'

const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')
const pluginFile = (relativePath) => read(`../${relativePath}`)
const site = (page) => read(`../../../site/${page}`)
const tools = (agent) => String(parseFrontMatter(pluginFile(`agents/${agent}.md`)).data.tools).split(',').map((tool) => tool.trim())
// userConfig keys only allow letters, digits and underscores.
const optionKey = (agent, kind) => `${agent.replaceAll('-', '_')}_${kind}`

describe('agent settings: defaults declared in the plugin files and the site', () => {
  it('le manifeste déclare, par sous-agent, une option facultative de modèle et une d’effort, « recommandé (<défaut du code>) » en tête d’une liste fermée [FEAT-27 AC-10]', () => {
    const userConfig = JSON.parse(pluginFile('.claude-plugin/plugin.json')).userConfig ?? {}
    for (const [agent, expected] of Object.entries(AGENT_DEFAULTS)) {
      for (const [kind, allowed] of [['model', MODELS], ['effort', EFFORTS]]) {
        const key = optionKey(agent, kind)
        const option = userConfig[key]
        assert.ok(option, `option ${key} absente`)
        assert.equal(option.type, 'string', key)
        assert.notEqual(option.required, true, key)
        assert.equal(option.default, `recommandé (${expected[kind]})`, key)
        assert.equal(option.options[0], option.default, `${key} : « ${option.default} » en tête de liste`)
        assert.deepEqual(option.options.slice(1).sort(), [...allowed].sort(), key)
      }
    }
  })

  it('l’en-tête model / effort de chaque agent est égal au défaut du code [FEAT-27 AC-10]', () => {
    for (const [agent, expected] of Object.entries(AGENT_DEFAULTS)) {
      const { data } = parseFrontMatter(pluginFile(`agents/${agent}.md`))
      assert.equal(data.name, agent)
      assert.equal(data.model, expected.model, agent)
      assert.equal(data.effort, expected.effort, agent)
    }
  })

  it('le tableau des défauts de modes.md donne, pour chaque sous-agent, le modèle et l’effort du code [FEAT-27 AC-10]', () => {
    const rows = site('agent/modes.md').split(/\r?\n/).filter((line) => line.trim().startsWith('|'))
    for (const [agent, expected] of Object.entries(AGENT_DEFAULTS)) {
      const row = rows.find((line) => line.includes(`\`${agent}\``))
      assert.ok(row, `pas de ligne pour ${agent} dans modes.md`)
      assert.ok(row.includes(`\`${expected.model}\``) && row.includes(`\`${expected.effort}\``), row)
    }
  })
})

describe('agent settings: tools declared by the agents', () => {
  it('planner et test-reviewer sont en lecture seule : Read, Grep, Glob exactement [FEAT-49 AC-3]', () => {
    for (const agent of ['planner', 'test-reviewer']) {
      assert.deepEqual(tools(agent).sort(), ['Glob', 'Grep', 'Read'], agent)
    }
  })

  it('step-runner peut mener une étape : Skill, Agent et les outils d’édition [FEAT-79 AC-8]', () => {
    for (const tool of ['Skill', 'Agent', 'Read', 'Edit', 'Write', 'Bash', 'Grep', 'Glob']) {
      assert.ok(tools('step-runner').includes(tool), tool)
    }
  })

  it('implementer peut éditer [FEAT-27 AC-13]', () => {
    for (const tool of ['Read', 'Edit', 'Write', 'Bash']) {
      assert.ok(tools('implementer').includes(tool), tool)
    }
  })
})

describe('agent settings: skills that launch the subagents', () => {
  const skill = (name) => pluginFile(`skills/${name}/SKILL.md`)
  const call = (agent, withArguments) => {
    const base = `atelier agent-settings ${agent} --user-model '\${user_config.${optionKey(agent, 'model')}}' --user-effort '\${user_config.${optionKey(agent, 'effort')}}'`
    return withArguments ? `${base} --args '$ARGUMENTS'` : base
  }

  it('sign, review, build, plan et write-tests résolvent leurs sous-agents par l’appel exact de la commande [FEAT-27 AC-11]', () => {
    for (const [name, agents] of [
      ['sign', [['spec-critic', true]]],
      ['review', [['reviewer', true]]],
      ['build', [['implementer', true], ['overfit-checker', false]]],
      ['plan', [['planner', true]]],
      ['write-tests', [['test-reviewer', false]]],
    ]) {
      const text = skill(name)
      for (const [agent, withArguments] of agents) {
        const expected = call(agent, withArguments)
        const line = text.split(/\r?\n/).find((candidate) => candidate.includes(`atelier agent-settings ${agent}`))
        assert.ok(line?.includes(expected), `${name} : appel attendu « ${expected} »`)
        if (!withArguments) assert.doesNotMatch(line, /--args/, `${name} : ${agent} sans --args`)
      }
    }
  })

  it('write-tests résout test-writer par l’appel exact de la commande, sans --args [FEAT-79 AC-10, AC-11]', () => {
    const expected = call('test-writer', false)
    const line = skill('write-tests').split(/\r?\n/).find((candidate) => candidate.includes('atelier agent-settings test-writer'))
    assert.ok(line?.includes(expected), `write-tests : appel attendu « ${expected} »`)
    assert.doesNotMatch(line, /--args/)
  })

  it('autopilot résout step-runner par l’appel exact de la commande, sans --args [FEAT-79 AC-7, AC-11]', () => {
    const expected = call('step-runner', false)
    const line = skill('autopilot').split(/\r?\n/).find((candidate) => candidate.includes('atelier agent-settings step-runner --user-model'))
    assert.ok(line?.includes(expected), `autopilot : appel attendu « ${expected} »`)
    assert.doesNotMatch(line, /--args/)
  })

  it('autopilot est réservé à l’utilisateur : disable-model-invocation: true, aucun sous-agent ne la relance [FEAT-79 AC-7]', () => {
    assert.equal(parseFrontMatter(skill('autopilot')).data['disable-model-invocation'], 'true')
  })

  it('build appelle atelier checks [FEAT-27 AC-12]', () => {
    assert.ok(skill('build').includes('`atelier checks`'))
  })
})

describe('agent settings: sources cited by the skills', () => {
  it('chaque skill qui résout un sous-agent cite les codes argument, user et recommended, plus plan si le plan peut régler ce sous-agent, et annonce « recommandé » [FEAT-62 AC-14]', () => {
    const texts = readdirSync(fileURLToPath(new URL('../skills/', import.meta.url))).map((name) => [name, pluginFile(`skills/${name}/SKILL.md`)])
    const resolving = texts.filter(([, text]) => text.includes('atelier agent-settings '))
    assert.ok(resolving.length > 0, 'aucune skill lue')
    for (const [name, text] of resolving) {
      // The codes listed between parentheses after « sources ».
      const cited = [...text.matchAll(/\bsources \(([^)]*)\)/g)].map(([, list]) => [...list.matchAll(/`([^`]+)`/g)].map(([, code]) => code))
      assert.ok(cited.length > 0, `${name} : aucune liste de sources`)
      const resolved = [...text.matchAll(/atelier agent-settings ([a-z-]+)/g)].map(([, agent]) => agent)
      const planSets = resolved.some((agent) => PLAN_AGENTS.includes(agent))
      const expected = planSets ? ['argument', 'plan', 'user', 'recommended'] : ['argument', 'user', 'recommended']
      for (const codes of cited) assert.deepEqual(codes, expected, name)
      assert.match(text, /« [a-z-]+ : [a-z]+ \/ [a-z]+ \(recommandé\) »/, `${name} : annonce en français`)
    }
  })
})
