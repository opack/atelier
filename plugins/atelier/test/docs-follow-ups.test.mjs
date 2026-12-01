import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

// The follow-ups of a report in the templates, the skills and the site (FEAT-45): the report has
// « Dette assumée » and « Suites », a follow-up is `Fn`, cited `<ID>/Fn` from another work item.

const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url))
const text = (relativePath) => readFileSync(join(repositoryRoot, relativePath), 'utf8')
const filesUnder = (relativePath) => readdirSync(join(repositoryRoot, relativePath), { withFileTypes: true }).flatMap((entry) => {
  const path = `${relativePath}/${entry.name}`
  if (entry.isDirectory()) return entry.name.startsWith('.') || entry.name === 'node_modules' ? [] : filesUnder(path)
  return [path]
})
const comments = (content) => [...content.matchAll(/<!--([\s\S]*?)-->/g)].map(([, body]) => body)
const CITATION = /(<ID>|\b[A-Z]+-\d+)\/F(\d+|n|<n>)\b/
const IDENTIFIER = /`F(\d+|n|<n>)`/

describe('suites dans le template du bilan', () => {
  const report = () => text('plugins/atelier/templates/report.md')
  const heading = (title) => report().split('\n').find((line) => new RegExp(`^## (\\d+)\\. ${title}\\s*$`).test(line))

  it('le template porte « Dette assumée » et « Suites », plus « Dette et suites » [FEAT-45 AC-8]', () => {
    assert.ok(heading('Dette assumée'), 'section « Dette assumée »')
    assert.ok(heading('Suites'), 'section « Suites »')
    assert.ok(!report().includes('Dette et suites'))
  })

  it('le format `- F1 : …` est donné en commentaire dans la section « Suites » [FEAT-45 AC-8]', () => {
    assert.ok(heading('Suites'), 'section « Suites »')
    const section = report().split(heading('Suites'))[1].split(/\n## /)[0]
    assert.ok(comments(section).some((body) => /^\s*- F1 : /m.test(body)), section)
  })

  it('la consigne FIX garde la section « Suites » [FEAT-45 AC-8]', () => {
    assert.ok(heading('Suites'), 'section « Suites »')
    const number = heading('Suites').match(/^## (\d+)\./)[1]
    const rule = comments(report()).join('\n').split('\n').find((line) => /\bFIX\b/.test(line))
    assert.ok(rule, 'consigne FIX')
    assert.match(rule, new RegExp(`\\b${number}\\b`), rule)
  })
})

describe('suites dans les skills', () => {
  for (const skill of ['close', 'new', 'review']) {
    it(`${skill} décrit la section « Suites », l’identifiant Fn et sa citation <ID>/Fn [FEAT-45 AC-8]`, () => {
      const content = text(`plugins/atelier/skills/${skill}/SKILL.md`)
      assert.match(content, /« Suites »/)
      assert.match(content, IDENTIFIER)
      assert.match(content, CITATION)
    })
  }

  it('new appelle atelier follow-ups et dit quoi faire si la commande échoue [FEAT-45 AC-8]', () => {
    const paragraphs = text('plugins/atelier/skills/new/SKILL.md').split(/\n\s*\n/).filter((paragraph) => paragraph.includes('atelier follow-ups'))
    assert.ok(paragraphs.length, 'atelier follow-ups cité')
    assert.ok(paragraphs.some((paragraph) => /échou|échec|introuvable/.test(paragraph)), paragraphs.join('\n---\n'))
  })
})

describe('plus de « Dette et suites »', () => {
  // lib/ keeps the term: close-check names the old section to refuse it (AC-7).
  it('templates, skills, agents, hooks, bin, README, CLAUDE.md et site ne citent plus « Dette et suites » [FEAT-45 AC-8]', () => {
    const files = [
      ...['templates', 'skills', 'agents', 'hooks', 'bin'].flatMap((directory) => filesUnder(`plugins/atelier/${directory}`)),
      'CLAUDE.md',
      'README.md',
      ...filesUnder('site').filter((path) => path.endsWith('.md')),
    ]
    assert.ok(['plugins/atelier/templates/report.md', 'site/cycle/cloture.md', 'site/reference/glossaire.md'].every((path) => files.includes(path)), 'les dossiers sont parcourus')
    const found = files.flatMap((path) => text(path).split('\n').flatMap((line, index) =>
      /Dette et suites/i.test(line) ? [`${path}:${index + 1}: ${line.trim()}`] : []))
    assert.deepEqual(found, [])
  })
})

describe('commande /atelier:follow-ups', () => {
  const skill = () => text('plugins/atelier/skills/follow-ups/SKILL.md')

  it('le skill existe, avec une description et une demande en argument [FEAT-45 AC-11]', () => {
    const frontMatter = skill().match(/^---\n([\s\S]*?)\n---/)
    assert.ok(frontMatter, 'en-tête du skill')
    assert.match(frontMatter[1], /^description: .*suite/im)
    assert.match(frontMatter[1], /^argument-hint: /m)
    assert.match(skill(), /\$ARGUMENTS/)
  })

  it('il lance atelier follow-ups --json et filtre selon la demande [FEAT-45 AC-11]', () => {
    assert.match(skill(), /atelier follow-ups --json/)
    assert.match(skill(), /langage naturel|demande/i)
  })

  it('pour une suite retenue, il propose /atelier:new avec rel_origin: <ID>/Fn [FEAT-45 AC-11]', () => {
    const paragraphs = skill().split(/\n\s*\n/).filter((paragraph) => paragraph.includes('/atelier:new'))
    assert.ok(paragraphs.some((paragraph) => /rel_origin/.test(paragraph) && CITATION.test(paragraph)), paragraphs.join('\n---\n'))
  })

  it('la référence des commandes et le README décrivent /atelier:follow-ups [FEAT-45 AC-11]', () => {
    assert.ok(text('site/reference/commandes.md').split('\n').some((line) => line.startsWith('| `/atelier:follow-ups')), 'ligne de commandes.md')
    assert.ok(text('README.md').split('\n').some((line) => line.startsWith('| `/atelier:follow-ups')), 'ligne du README')
  })
})
