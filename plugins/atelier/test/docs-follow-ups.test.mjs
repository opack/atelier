import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { parseFollowUps, readFollowUpsSection } from '../lib/follow-ups.mjs'
import { VOCABULARY } from '../lib/vocabulary.mjs'

// The follow-ups in the report template and the skills that call `atelier follow-ups`: the sections
// the code reads, the `- F1 : …` format it parses, and the command each skill runs.

const { assumedDebt, section: followUpsSection } = VOCABULARY.followUps
const repositoryRoot = fileURLToPath(new URL('../../../', import.meta.url))
const text = (relativePath) => readFileSync(join(repositoryRoot, relativePath), 'utf8')
const comments = (content) => [...content.matchAll(/<!--([\s\S]*?)-->/g)].map(([, body]) => body)

describe('follow-ups in the report template', () => {
  const report = () => text('plugins/atelier/templates/report.md')
  const heading = (title) => report().split('\n').find((line) => new RegExp(`^## (\\d+)\\. ${title}\\s*$`).test(line))

  it('le template porte les sections « Dette assumée » et « Suites » lues par le code [FEAT-45 AC-8]', () => {
    assert.ok(heading(assumedDebt), `section « ${assumedDebt} »`)
    assert.ok(readFollowUpsSection(report()).found, `section « ${followUpsSection} »`)
  })

  it('le format `- F1 : …` donné en commentaire de la section des suites est celui que le code analyse [FEAT-45 AC-8]', () => {
    assert.ok(readFollowUpsSection(report()).found, `section « ${followUpsSection} »`)
    const section = report().split(heading(followUpsSection))[1].split(/\n## /)[0]
    const example = comments(section).find((body) => /^\s*- F1 : /m.test(body))
    assert.ok(example, section)
    const items = example.split('\n').filter((line) => /^\s*- /.test(line)).join('\n')
    const parsed = parseFollowUps(`## ${followUpsSection}\n${items}\n`)
    assert.deepEqual(parsed.map(({ id }) => id), ['F1', 'F2', 'F3'])
  })
})

describe('skills calling atelier follow-ups', () => {
  it('new appelle atelier follow-ups [FEAT-45 AC-8]', () => {
    assert.match(text('plugins/atelier/skills/new/SKILL.md'), /atelier follow-ups/)
  })

  it('follow-ups appelle atelier follow-ups --json [FEAT-45 AC-11]', () => {
    assert.match(text('plugins/atelier/skills/follow-ups/SKILL.md'), /atelier follow-ups --json/)
  })
})
