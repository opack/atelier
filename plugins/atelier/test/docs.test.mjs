import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { escapeRegExp } from '../lib/common.mjs'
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

  it('new part de atelier base --parent [FEAT-21 AC-12]', () => {
    assert.match(pluginText('skills/new/SKILL.md'), /atelier base --parent/)
  })

  it('le template spec-epic propose integration_branch [FEAT-21 AC-12]', () => {
    assert.match(pluginText('templates/spec-epic.md'), new RegExp(escapeRegExp(INTEGRATION_FIELD)))
  })
})
