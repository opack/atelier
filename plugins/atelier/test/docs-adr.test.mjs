import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseFrontMatter } from '../lib/common.mjs'
import { assertAdrRecipe } from './helpers-adr.mjs'

// The /atelier:adr command (FEAT-53): its instructions are checked at review; only what the
// harness reads from its front matter is tested here.

const skillPath = fileURLToPath(new URL('../skills/adr/SKILL.md', import.meta.url))

describe('/atelier:adr command', () => {
  it('le skill est réservé à l’utilisateur : disable-model-invocation: true dans son frontmatter [FEAT-53 AC-7]', () => {
    assert.ok(existsSync(skillPath), 'skills/adr/SKILL.md')
    const { data } = parseFrontMatter(readFileSync(skillPath, 'utf8'))
    assert.equal(data['disable-model-invocation'], 'true')
    assert.ok(data.description, 'description')
  })
})

// Step 4 of section `## 5.` of /atelier:plan: the recipe for creating an ADR, to which the messages of
// the CLI point (FIX-118, ADR 0047). From its line `4. ` up to the next top-level item or section.
function planStepFour() {
  const text = readFileSync(fileURLToPath(new URL('../skills/plan/SKILL.md', import.meta.url)), 'utf8')
  const section = text.split(/^## /m).find((part) => part.startsWith('5.'))
  assert.ok(section, '## 5. absent de skills/plan/SKILL.md')
  const lines = section.split('\n')
  const start = lines.findIndex((line) => line.startsWith('4. '))
  assert.ok(start !== -1, 'étape 4 absente du §5 de skills/plan/SKILL.md')
  const end = lines.findIndex((line, index) => index > start && /^\d+\. /.test(line))
  return lines.slice(start, end === -1 ? undefined : end).join('\n')
}

describe('/atelier:plan : recette de création d’un ADR', () => {
  it("l'étape 4 du §5 porte la recette de création d'un ADR : remote récupéré, atelier adr new, commit de l'ADR seul et push [FIX-118 AC-5]", () => {
    const step = planStepFour()
    assert.match(step, /recette de création d'un ADR/, step)
    assert.match(step, /git fetch/, step)
    assert.match(step, /atelier adr new/, step)
    assert.match(step, /Réserver le numéro/, step)
    assert.match(step, /commit-docs <ID> 'propose ADR NNNN'/, step)
    assert.match(step, /pousse/, step)
    const fetch = step.indexOf('git fetch')
    const create = step.indexOf('atelier adr new')
    const reserve = step.indexOf('Réserver le numéro')
    assert.ok(fetch < create && create < reserve, 'ordre : fetch, atelier adr new, réservation')
    const reservation = step.slice(reserve)
    assert.match(reservation, /\bseul\b/, reservation)
    assert.match(reservation, /pousse/, reservation)
  })
})
