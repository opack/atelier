import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseFrontMatter } from '../lib/common.mjs'

const DEFAULTS = {
  implementer: { model: 'sonnet', effort: 'medium' },
  'overfit-checker': { model: 'opus', effort: 'medium' },
  reviewer: { model: 'opus', effort: 'high' },
  'spec-critic': { model: 'opus', effort: 'high' },
}

const pluginFile = (relativePath) => readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)), 'utf8')
const site = (page) => readFileSync(fileURLToPath(new URL(`../../../site/${page}`, import.meta.url)), 'utf8')
const tableRow = (text, start) => text.split(/\r?\n/).find((line) => line.startsWith(`| ${start}`))

describe('agent settings: skills that launch the subagents', () => {
  const skill = (name) => readFileSync(fileURLToPath(new URL(`../skills/${name}/SKILL.md`, import.meta.url)), 'utf8')
  const call = (agent, withArguments) => {
    const option = agent.replaceAll('-', '_')
    const base = `atelier agent-settings ${agent} --user-model '\${user_config.${option}_model}' --user-effort '\${user_config.${option}_effort}'`
    return withArguments ? `${base} --args '$ARGUMENTS'` : base
  }
  const instructions = [
    'Passe `model` et `effort` à l’appel du sous-agent',
    'Annonce le modèle, l’effort, leur source et les avertissements',
    'Si la commande échoue, affiche son message et arrête-toi',
  ]

  it('sign, review et build résolvent leurs sous-agents par la commande, valeurs entre guillemets simples, et en suivent le résultat [FEAT-27 AC-11]', () => {
    for (const [name, agents] of [['sign', [['spec-critic', true]]], ['review', [['reviewer', true]]], ['build', [['implementer', true], ['overfit-checker', false]]]]) {
      const text = skill(name)
      for (const [agent, withArguments] of agents) {
        assert.ok(text.includes(call(agent, withArguments)), `${name} : appel attendu « ${call(agent, withArguments)} »`)
      }
      for (const instruction of instructions) {
        assert.ok(text.includes(instruction), `${name} : consigne attendue « ${instruction} »`)
      }
    }
  })

  it('write-tests résout test-reviewer par la commande, sans l’argument de la commande, et en suit le résultat [FEAT-74 AC-10]', () => {
    const text = skill('write-tests')
    assert.ok(text.includes(call('test-reviewer', false)), `write-tests : appel attendu « ${call('test-reviewer', false)} »`)
    const line = text.split(/\r?\n/).find((candidate) => candidate.includes('atelier agent-settings test-reviewer'))
    assert.doesNotMatch(line, /--args/)
    for (const instruction of instructions) {
      assert.ok(text.includes(instruction), `write-tests : consigne attendue « ${instruction} »`)
    }
  })

  it('dans build, overfit-checker est résolu sans l’argument de la commande [FEAT-27 AC-11]', () => {
    const line = skill('build').split(/\r?\n/).find((candidate) => candidate.includes('atelier agent-settings overfit-checker'))
    assert.ok(line, 'appel pour overfit-checker absent')
    assert.doesNotMatch(line, /--args/)
  })

  it('build confie tout le code à implementer et lance atelier checks après chaque retour [FEAT-27 AC-12]', () => {
    const text = skill('build')
    const sections = text.split(/^## /m)
    for (const heading of [/^1\. /, /^2\. /, /^Sans TDD/]) {
      const section = sections.find((candidate) => heading.test(candidate))
      assert.ok(section, `section ${heading} absente`)
      assert.ok(section.includes('`atelier:implementer`'), `section ${heading} sans atelier:implementer`)
    }
    const workItemReview = text.split(/\r?\n\r?\n/).find((paragraph) => paragraph.includes('`slice: "chantier"`'))
    assert.ok(workItemReview && workItemReview.includes('`atelier:implementer`'), 'corrections de la revue du chantier sans atelier:implementer')
    assert.ok(text.includes('Après chaque retour d’`implementer`, lance `atelier checks`'))
    for (const ownCode of ['Écris le code', 'Implémente la tranche']) {
      assert.ok(!text.includes(ownCode), `consigne où build code lui-même : « ${ownCode} »`)
    }
  })
})

describe('agent settings: documentation', () => {
  const read = (path) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8')
  const site = (page) => read(`../../../site/${page}`)
  const tableRow = (text, start) => text.split(/\r?\n/).find((line) => line.startsWith(`| ${start}`))
  const options = Object.keys(DEFAULTS).flatMap((agent) => ['model', 'effort'].map((kind) => `${agent.replaceAll('-', '_')}_${kind}`))

  it('modes.md présente l’ordre de résolution [FEAT-27 AC-14]', () => {
    const text = site('agent/modes.md')
    assert.ok(text.includes('/plugin configure atelier'), 'option utilisateur non expliquée')
    assert.match(text, /argument de la commande/)
    assert.match(text, /Valeurs recommandées/)
  })

  it('configuration.md liste les 8 options [FEAT-27 AC-14]', () => {
    const text = site('reference/configuration.md')
    for (const option of options) {
      assert.ok(text.includes(`\`${option}\``), `option ${option} absente de configuration.md`)
    }
    assert.match(text, /\]\(\.\.\/agent\/modes[^)]*\)/, 'pas de renvoi vers les valeurs recommandées de modes.md')
  })

  it('commandes.md donne le modèle et l’effort en argument de build, review et sign, et décrit implementer [FEAT-27 AC-14]', () => {
    const text = site('reference/commandes.md')
    for (const command of ['build', 'review', 'sign']) {
      const row = tableRow(text, `\`/atelier:${command}`)
      assert.ok(row, `ligne /atelier:${command} absente`)
      assert.match(row, /modèle/, `/atelier:${command} : modèle non mentionné`)
      assert.match(row, /effort/, `/atelier:${command} : effort non mentionné`)
    }
    assert.ok(tableRow(text, '`implementer`'), 'ligne implementer absente du tableau des sous-agents')
  })

  it('limites.md dit que les variables d’environnement l’emportent sur la résolution [FEAT-27 AC-14]', () => {
    const text = site('reference/limites.md')
    for (const variable of ['CLAUDE_CODE_EFFORT_LEVEL', 'CLAUDE_CODE_SUBAGENT_MODEL_FORCE']) {
      assert.ok(text.includes(`\`${variable}\``), `${variable} absente de limites.md`)
    }
  })

  it('l’argument-hint de build, review et sign mentionne le modèle et l’effort [FEAT-27 AC-14]', () => {
    for (const name of ['build', 'review', 'sign']) {
      const hint = parseFrontMatter(read(`../skills/${name}/SKILL.md`)).data['argument-hint'] ?? ''
      assert.match(hint, /modèle/, `${name} : modèle absent de l’argument-hint`)
      assert.match(hint, /effort/, `${name} : effort absent de l’argument-hint`)
    }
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
