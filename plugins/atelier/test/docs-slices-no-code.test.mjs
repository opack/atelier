import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { noCodeSlices, planProblems, planSlices } from '../lib/slices.mjs'
import { VOCABULARIES, VOCABULARY } from '../lib/vocabulary.mjs'

// The declaration of a slice without code deliverable that the code parses: the example of the plan
// template is read as one, and the instructions that propose it cite its words.

const pluginText = (relativePath) => readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n')

// The example of a plan template, from its first slice to the end of the comment that holds it, as the slices section of a plan.
function examplePlan(template, { slices }) {
  const section = pluginText(template).split(`\n## ${slices}\n`)[1]?.split('\n## ')[0] ?? ''
  const example = section.match(/\n(### 1\. [\s\S]*?)-->/)?.[1] ?? ''
  return `## ${slices}\n${example}\n`
}

// A signed work item with this plan, whose spec has the criteria that it covers.
function workItemWith(plan, { language, vocabulary }) {
  const criteria = planSlices(plan, vocabulary).flatMap((slice) => slice.criteria)
  const body = `# FEAT-20\n\n${criteria.map((id) => `- [ ] ${id} : criterion.\n`).join('')}`
  return { id: 'FEAT-20', spec: { data: { status: 'signed', type: 'FEAT', tdd: 'yes', language }, body }, plan }
}

describe('slice without code deliverable in the plan template and the instructions', () => {
  it('l’exemple du template du plan, en commentaire, se lit sans problème, avec une tranche en TDD puis une tranche sans livrable de code [TEC-64 AC-11]', () => {
    for (const [language, template] of [['fr', 'templates/plan.md'], ['en', 'templates/en/plan.md']]) {
      const vocabulary = VOCABULARIES[language]
      const plan = examplePlan(template, vocabulary)
      assert.deepEqual(planSlices(plan, vocabulary).map(({ number, tdd }) => [number, tdd]), [[1, 'yes'], [2, 'no']], `${template}\n${plan}`)
      assert.deepEqual(noCodeSlices(plan, vocabulary), [2], template)
      assert.deepEqual(planProblems(workItemWith(plan, { language, vocabulary })), [], template)
    }
  })

  it('la skill plan et l’agent planner citent la déclaration que le code analyse [TEC-64 AC-11]', () => {
    for (const file of ['skills/plan/SKILL.md', 'agents/planner.md']) {
      assert.ok(pluginText(file).includes(VOCABULARY.plan.noCode), file)
    }
  })
})
