import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { DEFAULT_CONFIG, FIXED_NAMES, escapeRegExp } from '../lib/common.mjs'
import { readSource, mjsFiles } from './helpers.mjs'

// Fixed names rule of lib/ (TEC-39): the names of the files, folders and commit scope of the
// work items are identifiers read by the code, the same in every language. They live in one
// constant, FIXED_NAMES of lib/common.mjs, and nowhere else in a string, template or regular
// expression of lib/. Comments do not count.

const libDirectory = join(dirname(fileURLToPath(import.meta.url)), '..', 'lib')
// The number registry adds its counter files and its local file of pending numbers, distinctive enough to be scanned.
const CLOSED_LIST = ['spec.md', 'plan.md', 'review.md', 'report.md', 'decisions.md', 'docs/work-items', 'docs/adr', 'docs/code-references', 'adr', 'rejected', 'superseded', 'docs(work-items)', 'last-work-item-id', 'last-adr-id', 'atelier-pending-ids']
// Fixed names of the number registry too common in messages to be scanned: its branch and the first word of its commit subjects.
const UNSCANNED_NAMES = ['atelier', 'reserve']
const NAME_EDGE = '[\\p{L}\\p{N}_.-]'

// A name is found when neither preceded nor followed by a letter, a digit, `_`, `-` or `.`.
function namePattern(name) {
  return new RegExp(`(?<!${NAME_EDGE})${escapeRegExp(name)}(?!${NAME_EDGE})`, 'u')
}

// An escape sequence made of a letter (\n, \t, \b, \s, \xHH, \uHHHH, \u{…}) separates words, like a space (RD5).
// Strings are read with and without this replacement (RD7); regular expressions only with it (RD14).
const LETTER_ESCAPE = /\\(?:x[0-9a-fA-F]{2}|u[0-9a-fA-F]{4}|u\{[0-9a-fA-F]+\}|[a-zA-Z])/g

// source → problems: a fixed name written in a string, a template part or a regular expression.
function nameProblems(source, names = CLOSED_LIST) {
  const problems = []
  for (const { type, text } of readSource(source)) {
    if (type === 'string' || type === 'template') {
      const unescaped = text.replace(/\\(['"`\\])/g, '$1')
      // Two readings: with and without the letter escapes replaced, so that an escaped backslash ('C:\\review.md') is not read as \r.
      const contents = [unescaped.replace(LETTER_ESCAPE, ' '), unescaped].map((content) => content.replace(/\\([./()-])/g, '$1')) // 'spec\\.md' built into a RegExp
      for (const name of names) if (contents.some((content) => namePattern(name).test(content))) problems.push(`« ${name} » est écrit dans une chaîne`)
    } else if (type === 'regex') {
      const plain = text.replace(LETTER_ESCAPE, ' ').replace(/\\([./()-])/g, '$1') // spec\.md in a regular expression is spec.md
      for (const name of names) if (namePattern(name).test(plain)) problems.push(`« ${name} » figure dans l'expression régulière /${text}/`)
    }
  }
  return problems
}

// lib/common.mjs without the declaration of FIXED_NAMES, the only place where the names are written.
function withoutFixedNames(source) {
  const stripped = source.replace(/export const FIXED_NAMES = (?:Object\.freeze\()?\{[^}]*\}\)?/, '')
  assert.notEqual(stripped, source, 'la déclaration « export const FIXED_NAMES = { … } » est introuvable dans lib/common.mjs')
  return stripped
}

describe('noms fixes des chantiers dans lib/', () => {
  it('FIXED_NAMES porte exactement la liste fermée des noms fixes [TEC-39 AC-4]', () => {
    assert.deepEqual(Object.values(FIXED_NAMES).sort(), [...CLOSED_LIST.filter((name) => name !== 'docs(work-items)'), 'docs', 'work-items', ...UNSCANNED_NAMES].sort())
  })

  it('la configuration par défaut lit docs/work-items [TEC-39 AC-1, AC-4]', () => {
    assert.equal(DEFAULT_CONFIG.workItemsDir, 'docs/work-items')
  })

  it('signale un nom fixe dans une chaîne, un gabarit ou un message [TEC-39 AC-4]', () => {
    assert.equal(nameProblems("const a = 'review.md'").length, 1)
    assert.equal(nameProblems('const a = "docs/work-items"').length, 1)
    assert.equal(nameProblems("const a = 'review.md a des modifications non commitées : commite-le.'").length, 1)
    assert.equal(nameProblems('const a = `Plan introuvable : ${path ?? \'plan.md\'}`').length, 1)
    assert.equal(nameProblems('const a = `${x}/report.md`').length, 1)
    assert.equal(nameProblems('const a = `Commite : docs(work-items): [${id}] review`').length, 1)
    assert.equal(nameProblems("const a = 'docs/work-items/FEAT-1-x/spec.md'").length, 2)
    assert.equal(nameProblems("const a = 'docs/adr/0001-x.md'").length, 2)
  })

  it('signale un nom fixe dans une expression régulière [TEC-39 AC-4]', () => {
    assert.equal(nameProblems('const a = /spec\\.md$/').length, 1)
    assert.equal(nameProblems('const a = /^docs\\/work-items\\//').length, 1)
    assert.equal(nameProblems('const a = /docs\\(work-items\\)/').length, 1)
  })

  it('signale un nom fixe au point échappé dans une chaîne destinée à une expression régulière (RD1) [TEC-39 AC-4]', () => {
    assert.equal(nameProblems("const a = new RegExp('spec\\\\.md$')").length, 1)
    assert.equal(nameProblems('const a = `^docs\\/work-items`').length, 1)
  })

  it('signale un nom fixe placé après une séquence d’échappement à lettre (RD5) [TEC-39 AC-4]', () => {
    assert.equal(nameProblems("const a = 'Fichiers :\\nspec.md'").length, 1)
    assert.equal(nameProblems("const a = 'a\\tplan.md'").length, 1)
    assert.equal(nameProblems('const a = /\\bspec\\.md$/').length, 1)
    assert.equal(nameProblems("const a = 'x\\u00a0review.md'").length, 1)
    assert.equal(nameProblems("const a = 'x\\u00a0decisions.md'").length, 1)
    assert.equal(nameProblems("const a = 'x\\u00a0docs/work-items'").length, 1)
    assert.equal(nameProblems("const a = 'C:\\\\review.md'").length, 1)
  })

  it('ne signale ni un nom plus long, ni une commande, ni un import, ni un commentaire [TEC-39 AC-4]', () => {
    assert.deepEqual(nameProblems("import { x } from './spec.mjs'"), [])
    assert.deepEqual(nameProblems("import { x } from './cli/review.mjs'"), [])
    assert.deepEqual(nameProblems("const a = 'spec-feat.md'"), [])
    assert.deepEqual(nameProblems("const a = 'review-ids'"), [])
    assert.deepEqual(nameProblems("const a = 'relance /atelier:review'"), [])
    assert.deepEqual(nameProblems("const a = 'myreview.md'"), [])
    assert.deepEqual(nameProblems("const a = 'review.md.bak'"), [])
    assert.deepEqual(nameProblems("// lit review.md et docs/work-items\nconst a = 1"), [])
    assert.deepEqual(nameProblems("/* 'spec.md' */ const a = 1"), [])
  })

  it('ne trouve aucun nom fixe écrit en dur dans lib/ hors de FIXED_NAMES [TEC-39 AC-4]', () => {
    const problems = mjsFiles(libDirectory).flatMap((path) => {
      const name = relative(libDirectory, path).split(sep).join('/')
      const source = readFileSync(path, 'utf8')
      return nameProblems(name === 'common.mjs' ? withoutFixedNames(source) : source).map((problem) => `${name} : ${problem}`)
    })
    assert.deepEqual(problems, [], 'tirer ces noms de FIXED_NAMES (lib/common.mjs) au lieu de les écrire en dur')
  })

  it('la configuration par défaut lit docs/adr, identique à FIXED_NAMES [FEAT-53 AC-13]', () => {
    assert.equal(DEFAULT_CONFIG.adrDir, 'docs/adr')
    assert.equal(DEFAULT_CONFIG.adrDir, FIXED_NAMES.adrDir)
  })

  it('FIXED_NAMES porte le dossier des ADR et les noms adr, rejected, superseded [FEAT-53 AC-13]', () => {
    assert.equal(FIXED_NAMES.adrDir, 'docs/adr')
    assert.equal(FIXED_NAMES.adr, 'adr')
    assert.equal(FIXED_NAMES.rejected, 'rejected')
    assert.equal(FIXED_NAMES.superseded, 'superseded')
  })

  it('signale adr, rejected et superseded écrits seuls, pas dans un mot plus long [FEAT-53 AC-13]', () => {
    assert.equal(nameProblems("const a = 'lance /atelier:adr 0014'").length, 1)
    assert.equal(nameProblems("const a = `${dir}/adr/rejected/${file}`").length, 2)
    assert.equal(nameProblems("const a = 'docs/adr/superseded'").length, 3)
    assert.equal(nameProblems('const a = /^adr\\/rejected\\//').length, 2)
    assert.deepEqual(nameProblems("const a = 'adrDir'"), [])
    assert.deepEqual(nameProblems("const a = 'loadr adr-new rejected.x superseded_by'"), [])
  })
})
