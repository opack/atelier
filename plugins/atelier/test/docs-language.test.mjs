import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

// The language of the documents in the skills: the option of `atelier template` and the configuration key that
// they cite are those the CLI reads. How the skills put it is left to the review.

const skillsDirectory = fileURLToPath(new URL('../skills/', import.meta.url))
const skill = (name) => readFileSync(join(skillsDirectory, name, 'SKILL.md'), 'utf8')

describe('language in the skills', () => {
  it('new crée la spec dans la langue du projet, et cite --language pour en choisir une autre [FEAT-62 AC-2]', () => {
    const text = skill('new')
    assert.match(text, /`atelier template spec-(?:(?!--language)[^`])*`/, 'commande sans option, langue du projet')
    assert.match(text, /`[^`]*--language\b[^`]*`/, 'option pour une autre langue')
  })

  it('init propose la clé language, fr ou en, pour le projet comme pour le compagnon [FEAT-62 AC-2]', () => {
    const [project, companion, ...others] = skill('init').split(/^## Variante compagnon$/m)
    assert.ok(companion && others.length === 0, 'une section « Variante compagnon » attendue')
    for (const [variant, text] of [['projet', project], ['compagnon', companion]]) {
      assert.match(text, /"language"\s*:|`language`/, `clé language, variante ${variant}`)
    }
    assert.match(skill('init'), /[`"<]fr\b.*\ben[`">]/, 'valeurs fr et en')
  })

  it('init présente language comme la langue des documents et de la section Process, pour le projet comme pour le compagnon [FEAT-62 AC-19]', () => {
    for (const [index, text] of skill('init').split(/^## Variante compagnon$/m).entries()) {
      const presented = text.split('\n').filter((line) => /`language`/.test(line) && /section (?:« )?Process/.test(line))
      assert.notEqual(presented.length, 0, `clé language et section Process, variante ${index === 0 ? 'projet' : 'compagnon'}`)
    }
  })

  it('init remplace en entier la section Process après un changement de langue du projet [FEAT-62 AC-19]', () => {
    const replaced = skill('init').split('\n').filter((line) => /\blangue\b/.test(line) && /\bremplac[^.]*\b(?:en entier|toute la section|section entière)/.test(line))
    assert.notEqual(replaced.length, 0, 'remplacement de toute la section, jamais ligne à ligne')
  })
})

describe('language instruction handed to the subagents without Bash', () => {
  it('chaque skill qui lance planner, spec-critic ou test-reviewer lui transmet languageInstruction [FEAT-62 AC-12]', () => {
    const launches = [['plan', 'planner'], ['sign', 'spec-critic'], ['adr', 'spec-critic'], ['write-tests', 'test-reviewer']]
    const missing = launches.filter(([name, agent]) => {
      const launching = skill(name).split(/^(?=#{2,3} )/m).filter((section) => section.includes(`\`atelier:${agent}\``) && /\blance\b/i.test(section))
      assert.notEqual(launching.length, 0, `${name} lance ${agent}`)
      return !launching.some((section) => section.includes('`languageInstruction`'))
    })
    assert.deepEqual(missing, [], '`languageInstruction` attendu dans la section de la skill qui lance le sous-agent')
  })
})
