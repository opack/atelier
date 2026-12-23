import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { escapeRegExp } from '../lib/common.mjs'
import { defaultCompanionPlace } from '../lib/companion-place.mjs'
import { INTEGRATION_FIELD } from '../lib/integration.mjs'
import { VOCABULARY } from '../lib/vocabulary.mjs'

const { markers, treatments } = VOCABULARY.review
const pluginText = (relativePath) => readFileSync(fileURLToPath(new URL(`../${relativePath}`, import.meta.url)), 'utf8')

describe('templates on the site', () => {
  const repositoryPath = (relativePath) => fileURLToPath(new URL(`../../../${relativePath}`, import.meta.url))

  // The build itself (`npm run build` in site/) is checked by hand at review: it needs the site's
  // dependencies and takes too long for the test suite.
  it('chaque template du plugin est inclus par la page des templates du site [FEAT-4 AC-13]', () => {
    const page = readFileSync(repositoryPath('site/reference/templates.md'), 'utf8')
    const missing = readdirSync(repositoryPath('plugins/atelier/templates'))
      .filter((name) => name.endsWith('.md'))
      .filter((name) => !page.includes(`@include: ../../plugins/atelier/templates/${name}{`))
    assert.deepEqual(missing, [])
  })
})

describe('review points in agents, skills and templates', () => {
  for (const file of ['skills/review/SKILL.md', 'skills/sign/SKILL.md', 'skills/build/SKILL.md']) {
    it(`${file} obtient les numéros par atelier review-ids [TEC-15 AC-11]`, () => {
      assert.match(pluginText(file), /atelier review-ids/)
    })
  }

  for (const file of ['templates/review.md', 'agents/reviewer.md', 'skills/review/SKILL.md']) {
    it(`${file} donne la forme (repris), (ex-…) et les traitements reporté et requalifié [TEC-15 AC-11]`, () => {
      const text = pluginText(file)
      assert.match(text, new RegExp(`\\(${escapeRegExp(markers.resumed)}\\)`))
      assert.match(text, new RegExp(`\\(${escapeRegExp(markers.formerly)}R[BD]\\d+\\)`))
      assert.match(text, new RegExp(escapeRegExp(treatments.postponed), 'i'))
      assert.match(text, new RegExp(escapeRegExp(treatments.requalified), 'i'))
    })
  }
})

describe('commands and fields used by the EPIC skills and template', () => {
  for (const file of ['skills/review/SKILL.md', 'skills/close/SKILL.md']) {
    it(`${file} appelle atelier check-commits [FEAT-21 AC-11]`, () => {
      assert.match(pluginText(file), /`atelier check-commits`/)
    })

    it(`${file} lit la base dans baseBranch [FEAT-21 AC-12]`, () => {
      assert.match(pluginText(file), /baseBranch/)
    })
  }

  it('new part de atelier base --json [FEAT-21 AC-12]', () => {
    assert.match(pluginText('skills/new/SKILL.md'), /atelier base --json/)
  })

  it('le template spec-epic propose integration_branch [FEAT-21 AC-12]', () => {
    assert.match(pluginText('templates/spec-epic.md'), new RegExp(escapeRegExp(INTEGRATION_FIELD)))
  })
})

describe('companion variant of the init skill', () => {
  const skill = pluginText('skills/init/SKILL.md')
  // The companion variant: from its heading to the end of the skill.
  const variant = () => {
    const start = skill.indexOf('## Variante compagnon')
    assert.notEqual(start, -1, 'section « Variante compagnon » absente de skills/init/SKILL.md')
    return skill.slice(start)
  }
  const lines = () => variant().split(/\r?\n/)

  it('propose par défaut .atelier/companion/, l’emplacement que atelier companion prepare prépare sans argument [FEAT-111 AC-10]', () => {
    const place = defaultCompanionPlace('').replaceAll('\\', '/')
    assert.ok(lines().some((line) => line.includes(place) && /défaut/.test(line)), `aucune ligne ne propose ${place} par défaut`)
    assert.match(variant(), /`atelier companion prepare`/)
  })

  it('fait préparer l’emplacement par atelier companion prepare avant toute création ou tout clonage [FEAT-111 AC-10]', () => {
    const text = variant()
    const prepare = text.indexOf('atelier companion prepare')
    assert.notEqual(prepare, -1, 'atelier companion prepare absent')
    for (const command of ['atelier companion create', 'atelier companion clone']) {
      const position = text.indexOf(command)
      assert.notEqual(position, -1, `${command} absent`)
      assert.ok(prepare < position, `${command} apparaît avant atelier companion prepare`)
    }
  })

  it('fait créer le squelette d’un compagnon neuf par atelier companion create, la configuration passée sur l’entrée standard [FEAT-111 AC-10]', () => {
    const calls = lines().filter((line) => /atelier companion create\s+[^\s`]/.test(line))
    assert.ok(calls.length > 0, 'aucun appel de atelier companion create avec son emplacement')
    const onStandardInput = /entrée standard|<<|\|\s*atelier companion create|atelier companion create\s+("[^"]*"|[^\s"]+)\s*<\s*\S/
    assert.ok(calls.some((line) => onStandardInput.test(line)), `la configuration n’est pas passée sur l’entrée standard :\n${calls.join('\n')}`)
    assert.doesNotMatch(variant(), /git init\s+"?</, 'la variante compagnon crée encore le compagnon à la main par git init "<compagnon>"')
  })

  it('fait cloner un compagnon existant par atelier companion clone, son adresse puis l’emplacement [FEAT-111 AC-10]', () => {
    const call = /atelier companion clone\s+("[^"]*"|[^\s`"]+)\s+("[^"]*"|[^\s`"]+)/
    assert.ok(lines().some((line) => call.test(line)), 'aucun appel de atelier companion clone avec une adresse et un emplacement')
  })

  it('rappelle, après la création, de donner un remote au compagnon neuf par une commande lancée dans le compagnon [FEAT-111 AC-10]', () => {
    const text = variant()
    const create = text.indexOf('atelier companion create')
    const remoteAdd = text.search(/git -C "?<[^>]+>"? remote add /)
    assert.notEqual(remoteAdd, -1, 'aucun git -C "<compagnon>" remote add')
    assert.ok(create !== -1 && create < remoteAdd, 'le rappel du remote ne suit pas la création')
  })

  it('signale les contrôles qui parcourent tout le dossier, à adapter dans les checks du compagnon [FEAT-111 AC-10]', () => {
    const wholeFolder = /`[^`]*\s\.`/
    assert.ok(lines().some((line) => wholeFolder.test(line) && line.includes('checks')), 'aucune consigne ne nomme une commande qui parcourt tout le dossier (`… .`) et les `checks`')
  })

  it('n’indexe dans git que des chemins nommés après -- [FEAT-111 AC-10]', () => {
    assert.doesNotMatch(skill, /\bgit\b[^\n`]*\badd\s+(-A|--all)\b/)
    const additions = [...skill.matchAll(/\bgit(?:\s+-C\s+("[^"]*"|'[^']*'|\S+))?\s+add\b([^`\n]*)/g)].map((match) => match[2].trim())
    const unnamed = additions.filter((rest) => {
      const [separator, ...paths] = rest.split(/\s+/)
      return separator !== '--' || paths.length === 0 || paths.some((path) => ['.', '*', ':/'].includes(path))
    })
    assert.deepEqual(unnamed, [])
  })

  it('fait lancer atelier companion prepare dans la section C2, qui précède la section C4 [FEAT-111 AC-10]', () => {
    const text = variant()
    const start = text.indexOf('### C2.')
    const creation = text.indexOf('### C4.')
    assert.notEqual(start, -1, 'section « C2 » absente de la variante compagnon')
    assert.notEqual(creation, -1, 'section « C4 » absente de la variante compagnon')
    assert.ok(start < creation, 'la section C2 ne précède pas la section C4')
    const next = text.indexOf('\n### ', start + 1)
    const section = text.slice(start, next === -1 ? undefined : next)
    assert.match(section, /`atelier companion prepare\s+[^`]+`/, 'la section C2 ne fait pas lancer atelier companion prepare')
  })

  it('signale les contrôles qui parcourent tout le dossier avant le premier atelier companion create [FEAT-111 AC-10]', () => {
    const text = variant()
    const create = text.indexOf('atelier companion create')
    assert.notEqual(create, -1, 'atelier companion create absent')
    const wholeFolder = /`[^`]*\s\.`/
    const signal = lines().find((line) => wholeFolder.test(line) && line.includes('checks'))
    assert.ok(signal !== undefined, 'aucune consigne ne nomme une commande qui parcourt tout le dossier (`… .`) et les `checks`')
    assert.ok(text.indexOf(signal) < create, 'le signalement des contrôles qui parcourent tout le dossier suit le premier atelier companion create')
  })
})
