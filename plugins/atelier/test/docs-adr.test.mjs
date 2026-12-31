import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { ADR_CREATION_RECIPE } from '../lib/adr.mjs'
import { parseFrontMatter } from '../lib/common.mjs'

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

// The recipe for creating an ADR, to which the messages of the CLI point (ADR_CREATION_RECIPE,
// ADR 0055): the step of the skill it names exists and calls the command it gives.
function citedRecipe() {
  const cited = ADR_CREATION_RECIPE.match(/\/atelier:(\S+) §(\d+) étape (\d+) : (atelier \S+ \S+)/)
  assert.ok(cited, `ADR_CREATION_RECIPE ne nomme plus « /atelier:<skill> §<n> étape <n> : atelier <commande> » : ${ADR_CREATION_RECIPE}`)
  const [, skill, section, step, command] = cited
  return { skill, section, step, command }
}

// From the line `<step>. ` of section `## <section>.` up to the next top-level item or section.
function skillStep({ skill, section, step }) {
  const path = `skills/${skill}/SKILL.md`
  const text = readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), 'utf8')
  const part = text.split(/^## /m).find((candidate) => candidate.startsWith(`${section}.`))
  assert.ok(part, `## ${section}. absent de ${path}`)
  const lines = part.split('\n')
  const start = lines.findIndex((line) => line.startsWith(`${step}. `))
  assert.ok(start !== -1, `étape ${step} absente du §${section} de ${path}`)
  const end = lines.findIndex((line, index) => index > start && /^\d+\. /.test(line))
  return lines.slice(start, end === -1 ? undefined : end).join('\n')
}

describe('ADR creation recipe cited by the CLI messages', () => {
  it('l’étape de la skill que nomme ADR_CREATION_RECIPE existe et appelle la commande qu’elle donne [FIX-118 AC-5]', () => {
    const recipe = citedRecipe()
    const step = skillStep(recipe)
    assert.ok(step.includes(recipe.command), `${recipe.command} absent de l’étape citée :\n${step}`)
  })
})
