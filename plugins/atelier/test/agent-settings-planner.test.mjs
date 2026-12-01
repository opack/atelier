import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { resolveAgentSettings } from '../lib/agent-settings.mjs'
import { parseFrontMatter } from '../lib/common.mjs'

const pluginFile = (relativePath) => readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)), 'utf8')
const site = (page) => readFileSync(fileURLToPath(new URL(`../../../site/${page}`, import.meta.url)), 'utf8')
const tableRow = (text, start) => text.split(/\r?\n/).find((line) => line.startsWith(`| ${start}`))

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

describe('agent settings: /atelier:plan launches planner', () => {
  const text = pluginFile('skills/plan/SKILL.md')

  it('l’argument-hint de plan mentionne le modèle et l’effort [FEAT-49 AC-4]', () => {
    const hint = parseFrontMatter(text).data['argument-hint'] ?? ''
    assert.match(hint, /modèle/)
    assert.match(hint, /effort/)
  })

  it('plan résout planner par la commande, avec les consignes de sign, et lance atelier:planner [FEAT-49 AC-4]', () => {
    const call = "atelier agent-settings planner --user-model '${user_config.planner_model}' --user-effort '${user_config.planner_effort}' --args '$ARGUMENTS'"
    assert.ok(text.includes(call), `appel attendu « ${call} »`)
    for (const instruction of [
      'Passe `model` et `effort` à l’appel du sous-agent',
      'Annonce le modèle, l’effort, leur source et les avertissements',
      'Si la commande échoue, affiche son message et arrête-toi',
      'contient une apostrophe',
      'pas disponible pour l\'organisation',
    ]) {
      assert.ok(text.includes(instruction), `consigne attendue « ${instruction} »`)
    }
    assert.ok(text.includes('`atelier:planner`'), 'lancement de atelier:planner absent')
  })

  it('plan passe au planner le plan existant et la tranche en cours, et décrit la relance [FEAT-49 AC-4]', () => {
    const launch = text.split(/\r?\n\r?\n/).find((paragraph) => paragraph.includes('`atelier:planner`'))
    assert.ok(launch, 'paragraphe de lancement absent')
    assert.ok(launch.includes('`plan.md`'), 'plan.md existant non transmis')
    assert.match(launch, /tranche en cours/)
    const relaunch = text.split(/\r?\n\r?\n/).find((paragraph) => /relance/i.test(paragraph) && paragraph.includes('planner'))
    assert.ok(relaunch, 'relance du planner non décrite')
    for (const content of [/remarque/, /proposition précédente/, /choix (déjà )?tranchés/]) {
      assert.match(relaunch, content)
    }
  })

  it('plan ne recommande plus le mode plan [FEAT-49 AC-4]', () => {
    assert.doesNotMatch(text, /mode plan/i)
  })
})

describe('agent settings: planner in the site', () => {
  it('modes.md donne planner en opus / high et ne cite plus opusplan [FEAT-49 AC-5]', () => {
    const text = site('agent/modes.md')
    const row = text.split(/\r?\n/).find((line) => line.trim().startsWith('|') && line.includes('`planner`'))
    assert.ok(row, 'pas de ligne planner dans modes.md')
    assert.ok(row.includes('`opus`') && row.includes('`high`'), row)
    assert.ok(!text.includes('opusplan'), 'opusplan encore cité')
  })

  it('commandes.md décrit planner et l’argument modèle / effort de /atelier:plan [FEAT-49 AC-5]', () => {
    const text = site('reference/commandes.md')
    assert.ok(tableRow(text, '`planner`'), 'ligne planner absente du tableau des sous-agents')
    const row = tableRow(text, '`/atelier:plan')
    assert.ok(row, 'ligne /atelier:plan absente')
    assert.match(row, /modèle/)
    assert.match(row, /effort/)
  })

  it('configuration.md liste planner_model et planner_effort [FEAT-49 AC-5]', () => {
    const text = site('reference/configuration.md')
    for (const option of ['planner_model', 'planner_effort']) {
      assert.ok(text.includes(`\`${option}\``), `option ${option} absente`)
    }
  })

  it('conception.md cite planner et ne recommande plus le mode plan ; opusplan n’apparaît nulle part [FEAT-49 AC-5]', () => {
    const conception = site('cycle/conception.md')
    assert.ok(conception.includes('`planner`'), 'planner absent de conception.md')
    assert.doesNotMatch(conception, /mode plan/i)
    for (const page of ['reference/commandes.md', 'reference/configuration.md', 'cycle/conception.md']) {
      assert.ok(!site(page).includes('opusplan'), `opusplan encore cité dans ${page}`)
    }
  })
})
