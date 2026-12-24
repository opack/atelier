import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { noCodeSlices } from '../lib/slices.mjs'
import { VOCABULARY } from '../lib/vocabulary.mjs'

// The declaration of a slice without code deliverable that the code parses: the example of the plan
// template is read as one, and the instructions that propose it cite its words.

const pluginText = (relativePath) => readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)), 'utf8').replace(/\r\n/g, '\n')

describe('slice without code deliverable in the plan template and the instructions', () => {
  it('l’entrée d’exemple du template du plan, en commentaire, est lue comme une tranche sans livrable de code [TEC-64 AC-11]', () => {
    const section = pluginText('templates/plan.md').split(`\n## ${VOCABULARY.slices}\n`)[1]?.split('\n## ')[0] ?? ''
    const comment = section.match(/<!--([\s\S]*?)-->/)?.[1] ?? ''
    const entries = comment.split('\n').filter((line) => /^\d+\. /.test(line))
    assert.deepEqual(noCodeSlices(`## ${VOCABULARY.slices}\n${entries.join('\n')}\n`), [2], section)
  })

  it('la skill plan et l’agent planner citent la déclaration que le code analyse [TEC-64 AC-11]', () => {
    for (const file of ['skills/plan/SKILL.md', 'agents/planner.md']) {
      assert.ok(pluginText(file).includes(VOCABULARY.plan.noCode), file)
    }
  })
})
