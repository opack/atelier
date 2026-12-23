import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

// The `[<ID> AC-x]` label of the tests in the instructions of the skills and agents that write,
// check or review tests: required in an atelier project, never in a companion's project, where the
// test ↔ criterion link is written in the work item's plan.md (one line per criterion, under the
// slice: file › test name). Read line by line: each bullet or paragraph of these files is one line.

const pluginRoot = fileURLToPath(new URL('..', import.meta.url))
const instructions = {
  'skills/write-tests/SKILL.md': 'write-tests',
  'skills/build/SKILL.md': 'build',
  'agents/implementer.md': 'implementer',
  'agents/reviewer.md': 'reviewer',
  'agents/test-reviewer.md': 'test-reviewer',
}
const lines = (path) => readFileSync(join(pluginRoot, path), 'utf8').split(/\r?\n/)
const companionMode = /`mode`[^\n]*`companion`/
const mentionsCompanion = (line) => /compagnon/i.test(line)
const asksForLabel = (line) => line.includes('[<ID> AC-') || /étiquette/i.test(line)
const coverageByCitation = (line) => /qui (le|les) citen?t?\b/.test(line)
const planLink = (line) => mentionsCompanion(line) && line.includes('plan.md') && line.includes('›')

describe('test labels in the instructions, in a companion', () => {
  for (const [path, name] of Object.entries(instructions)) {
    it(`${name} : toute ligne qui demande l’étiquette des tests en réserve l’usage hors compagnon [TEC-64 AC-9]`, () => {
      const unscoped = lines(path).filter((line) => asksForLabel(line) && !mentionsCompanion(line))
      assert.deepEqual(unscoped, [], `${path} : étiquette demandée sans exception pour le compagnon`)
    })

    it(`${name} : aucune ligne ne juge un critère couvert seulement par un test qui le cite, sans exception pour le compagnon [TEC-64 AC-9]`, () => {
      const unscoped = lines(path).filter((line) => coverageByCitation(line) && !mentionsCompanion(line))
      assert.deepEqual(unscoped, [], `${path} : couverture jugée par la citation du critère sans exception pour le compagnon`)
    })

    it(`${name} : en compagnon, le lien test ↔ critère se lit ou s’écrit dans le plan.md du chantier, fichier › nom du test [TEC-64 AC-9]`, () => {
      const text = lines(path)
      assert.ok(text.some(planLink), `${path} : aucune ligne ne situe le lien test ↔ critère dans plan.md en compagnon (fichier › nom du test)`)
      assert.ok(text.some((line) => companionMode.test(line)), `${path} : le compagnon n’est pas reconnu par \`mode\` qui vaut \`companion\``)
    })
  }
})

describe('test labels in the instructions, in an atelier project', () => {
  for (const path of ['skills/write-tests/SKILL.md', 'skills/build/SKILL.md', 'agents/implementer.md']) {
    it(`${instructions[path]} : l’étiquette [<ID> AC-x] reste demandée dans un projet atelier [TEC-64 AC-9]`, () => {
      assert.ok(lines(path).some((line) => line.includes('[<ID> AC-x]')), `${path} : l’étiquette n’est plus demandée`)
    })
  }

  it('reviewer : la couverture d’un critère par un test qui le cite reste exigée dans un projet atelier [TEC-64 AC-9]', () => {
    assert.ok(lines('agents/reviewer.md').some(coverageByCitation), 'agents/reviewer.md : plus de couverture par citation')
  })
})

describe('test labels in the test writer instructions, in a companion', () => {
  const path = 'agents/test-writer.md'

  it('test-writer : toute ligne qui demande l’étiquette des tests en réserve l’usage hors compagnon [TEC-64 AC-9]', () => {
    const unscoped = lines(path).filter((line) => asksForLabel(line) && !mentionsCompanion(line))
    assert.deepEqual(unscoped, [], `${path} : étiquette demandée sans exception pour le compagnon`)
  })

  it('test-writer : en compagnon, le lien test ↔ critère s’écrit dans le plan.md du chantier, fichier › nom du test [TEC-64 AC-9]', () => {
    const text = lines(path)
    assert.ok(text.some(planLink), `${path} : aucune ligne ne situe le lien test ↔ critère dans plan.md en compagnon (fichier › nom du test)`)
    assert.ok(text.some((line) => companionMode.test(line)), `${path} : le compagnon n’est pas reconnu par \`mode\` qui vaut \`companion\``)
  })

  it('test-writer : l’étiquette [<ID> AC-x] reste demandée dans un projet atelier [TEC-64 AC-9]', () => {
    assert.ok(lines(path).some((line) => line.includes('[<ID> AC-x]')), `${path} : l’étiquette n’est plus demandée`)
  })
})
