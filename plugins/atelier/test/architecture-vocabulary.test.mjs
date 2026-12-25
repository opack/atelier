import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { escapeRegExp } from '../lib/common.mjs'
import { VOCABULARIES, VOCABULARY } from '../lib/vocabulary.mjs'
import { readSource, WORD, mjsFiles } from './helpers.mjs'

// Vocabulary rule of lib/ (REF-34): the French terms of the documents live in lib/vocabulary.mjs only.
// The rule is a plain function of a source text, so that each position can be shown failing on a
// fabricated example; the source is read by readSource (helpers.mjs).

const libDirectory = join(dirname(fileURLToPath(import.meta.url)), '..', 'lib')
const SPACE = '[\\s\\u00a0\\u202f]*'
const COMMON_WORDS = new Set(['Description', 'Point', 'Fichier', 'Question', 'Budget', 'Cadre', 'Quoi', 'Pourquoi'])
// English terms that are also codes: status, `tdd` values, kinds of review scope, modes.
const ENGLISH_CODES = new Set(['done', 'yes', 'no', 'slice', 'project', 'overall', 'on'])
// VOCABULARY → every string value, except the `criteria` values (they are keys, not terms).
function vocabularyTerms(vocabulary = VOCABULARY) {
  const terms = new Set()
  const walk = (value, key) => {
    if (key === 'criteria') return
    if (typeof value === 'string') terms.add(value)
    else if (value && typeof value === 'object') for (const [childKey, child] of Object.entries(value)) walk(child, childKey)
  }
  walk(vocabulary, '')
  return [...terms]
}

// Whole term: word boundaries only where the term starts or ends with a word character ("ex-").
function termPattern(term, prefix = '', suffix = '', flags = 'u') {
  const before = WORD.test(term[0]) ? '(?<![\\p{L}\\p{N}_])' : ''
  const after = WORD.test(term.at(-1)) ? '(?![\\p{L}\\p{N}_])' : ''
  return new RegExp(`${prefix}${before}${escapeRegExp(term)}${after}${suffix}`, flags)
}

// Tokens → the strings and template parts written in the arguments of `new RegExp(…)`, at any depth.
function regExpArguments(tokens) {
  const inside = new Set()
  let depth = 0
  let word = null // last code token, spaces left out
  for (const token of tokens) {
    if (token.type === 'string' || token.type === 'template') {
      if (depth) inside.add(token)
    } else if (token.type === 'code' && token.text.trim()) {
      if (token.text === '(' && (depth || word === 'RegExp')) depth++
      else if (token.text === ')' && depth) depth--
      word = token.text
    }
  }
  return inside
}

// Text of a regular expression without its escape pairs (\b, \s, \n, \\…), which are not letters of a term.
const withoutEscapes = (text) => text.replace(/\\[A-Za-z\\]/g, ' ')
// Value of a string source: a letter escape (`\n`) counts as a space, any other pair as its character.
const stringValue = (text) => text.replace(/\\([\s\S])/g, (_, char) => (/[A-Za-z]/.test(char) ? ' ' : char))

// Tokens → the template parts that start inside a citation opened by an earlier part of the same template.
// readSource does not say which template a part belongs to: the source around it tells the first part
// (after "`") and the last one (not before "${"), and nested templates close before the outer one resumes.
function partsInOpenCitation(tokens, source) {
  const inside = new Set()
  const templates = [] // for each template being read, innermost last: whether a citation is open
  for (const token of tokens.filter(({ type }) => type === 'template')) {
    if (source[token.start - 1] === '`') templates.push(false)
    if (templates.at(-1)) inside.add(token)
    const lastMark = token.text.match(/[«»]/g)?.at(-1)
    if (lastMark) templates[templates.length - 1] = lastMark === '«'
    if (source[token.start + token.text.length] !== '$') templates.pop()
  }
  return inside
}

// The parts of the citations « … » of a string that hold several, separated by a punctuation mark. In a
// template part, the citation may start or end in an interpolation: it is then open on that side, or on
// both when the part starts inside a citation (`inCitation`) that it does not close.
function citationParts(content, isTemplate, inCitation) {
  return [...content.matchAll(/(^|«)([^«»]*)(»|$)/g)].flatMap(([, opening, cited, closing]) => {
    if (isTemplate ? !opening && !closing && !inCitation : !opening || !closing) return []
    return cited.trim().replace(/^(?:#{2,3}|[-*]) /, '').split(/[:—–|/()]/).map((part) => part.trim())
  })
}

// source → problems: a term of the vocabulary written in grammar position outside lib/vocabulary.mjs.
function vocabularyProblems(source, terms = vocabularyTerms()) {
  const problems = []
  const tokens = readSource(source)
  const patterns = regExpArguments(tokens)
  const inCitation = partsInOpenCitation(tokens, source)
  for (const token of tokens) {
    const { type, text } = token
    if (patterns.has(token)) {
      const plain = withoutEscapes(stringValue(text))
      for (const term of terms) if (termPattern(term).test(plain)) problems.push(`« ${term} » figure dans un argument de new RegExp`)
    } else if (type === 'string' || type === 'template') {
      const content = text.replace(/\\(['"`\\])/g, '$1')
      const lines = content.replace(/\\n/g, '\n') // `\n` written in the source counts as a line break
      const cited = citationParts(content, type === 'template', inCitation.has(token))
      for (const term of terms) {
        if (content === term && !COMMON_WORDS.has(term)) problems.push(`« ${term} » est le contenu entier d'une chaîne`)
        else if (termPattern(term, '(?:^|\\n)#{2,3} ').test(lines)) problems.push(`« ${term} » est un titre dans une chaîne`)
        else if (termPattern(term, `«${SPACE}(?:#{2,3} )?`, `${SPACE}»`).test(content)) problems.push(`« ${term} » est cité entre « » dans une chaîne`)
        else if (cited.includes(term)) problems.push(`« ${term} » figure dans une citation composée`)
      }
    } else if (type === 'regex') {
      const plain = withoutEscapes(text)
      for (const term of terms) if (termPattern(term).test(plain)) problems.push(`« ${term} » figure dans l'expression régulière /${text}/`)
    }
  }
  return problems
}

// vocabulary.mjs text → problems: the module must import nothing.
function vocabularyImportProblems(source) {
  const code = readSource(source).filter(({ type }) => type === 'code').map(({ text }) => text).join(' ')
  return /(?<![\w$])import(?![\w$])(?!\s*\.\s*meta)|(?<![\w$])export\s*(?:\*(?:\s*as\s*[\w$]+)?|\{[^}]*\})\s*from(?![\w$])/.test(code) ? ['lib/vocabulary.mjs importe un module'] : []
}

const terms = vocabularyTerms()
const flagged = (source) => vocabularyProblems(source, terms)
// The terms common to both languages are left to the French rule.
const englishTerms = vocabularyTerms(VOCABULARIES.en).filter((term) => !terms.includes(term) && !ENGLISH_CODES.has(term))
// A code may be a whole string or a citation, never a word of a regular expression.
const inRegExp = (problem) => /» figure dans (?:un argument de new RegExp$|l'expression régulière )/.test(problem)
const flaggedInEnglish = (source) => [
  ...vocabularyProblems(source, englishTerms),
  ...vocabularyProblems(source, [...ENGLISH_CODES]).filter(inRegExp),
]

describe('vocabulaire des documents dans lib/', () => {
  it('lit les commentaires, chaînes, gabarits et expressions régulières [REF-34 AC-2]', () => {
    const tokens = readSource("const a = 'x' // c1\n/* c2 */ const b = `p${ \"in\" + `q${1}` }r` ; const c = /[/]'/g; const d = 6 / 2 / 1; return /e/")
    const of = (type) => tokens.filter((token) => token.type === type).map(({ text }) => text)
    assert.deepEqual(of('comment'), ['// c1', '/* c2 */'])
    assert.deepEqual(of('string'), ['x', 'in'])
    assert.deepEqual(of('template'), ['p', 'q', '', 'r'])
    assert.deepEqual(of('regex'), ["[/]'", 'e'])
  })

  it('calcule la liste des termes depuis VOCABULARY, sans les clés de criteria [REF-34 AC-2]', () => {
    const list = vocabularyTerms({ a: 'Un', criteria: { FEAT: 'cleSeule' }, b: { c: 'Deux' } })
    assert.deepEqual(list, ['Un', 'Deux'])
    assert.ok(vocabularyTerms().includes('Amendements'))
    assert.ok(!vocabularyTerms().includes('acceptanceCriteria'))
  })

  it('signale un terme qui est le contenu entier d\'une chaîne [REF-34 AC-2]', () => {
    assert.equal(flagged("const a = 'Amendements'").length, 1)
    assert.equal(flagged('const a = "Critères d\'acceptation"').length, 1)
    assert.equal(flagged("const a = 'Pourquoi maintenant'").length, 1)
  })

  it('signale un terme qui est la partie statique d\'un gabarit [REF-34 AC-2]', () => {
    assert.equal(flagged('const a = `Amendements`').length, 1)
    assert.equal(flagged('const a = `${x}${`Tranches`}`').length, 1)
  })

  it('signale un terme dans une expression régulière [REF-34 AC-2]', () => {
    assert.equal(flagged('const a = /^## Amendements$/m').length, 1)
    assert.equal(flagged('const a = text.match(/(?:reporté|écarté)/)').length, 2)
    assert.equal(flagged('return /Tranches/.test(x)').length, 1)
    assert.equal(flagged('const a = /\\bTranches\\b/').length, 1)
    assert.equal(flagged('const a = /^##\\sAmendements$/m').length, 1)
    assert.equal(flagged('const a = /\\nAmendements/').length, 1)
    assert.equal(flagged('const a = /\\\\Tranches/').length, 1)
    assert.equal(flagged('const a = `${b} ${/Tranches/.test(x)}`').length, 1)
  })

  it('signale un terme cité entre « » dans une chaîne ou un gabarit [REF-34 AC-2]', () => {
    assert.equal(flagged("const a = 'la section « Amendements » manque'").length, 1)
    assert.equal(flagged('const a = `la section « Amendements » de ${x}`').length, 1)
    assert.equal(flagged("const a = 'la section « ## Amendements » manque'").length, 1)
    assert.equal(flagged("const a = 'la section « ### Tranches » manque'").length, 1)
  })

  it('signale un terme en titre « ## » ou « ### » dans une chaîne ou un gabarit [REF-34 AC-2]', () => {
    assert.equal(flagged('const a = `${x}\n\n## Amendements\n`').length, 1)
    assert.equal(flagged("const a = `${x}\\n\\n## Amendements\\n`").length, 1)
    assert.equal(flagged("const a = '## Tranches'").length, 1)
    assert.equal(flagged("const a = 'x\\n### Tranches'").length, 1)
    assert.deepEqual(flagged("const a = '## Tranchesx et # Tranches'"), [])
  })

  it('signale un terme n\'importe où dans un argument de new RegExp [FEAT-62 AC-16]', () => {
    assert.equal(flagged("const a = new RegExp('^(?:reporté|écarté)$')").length, 2)
    assert.equal(flagged("const a = new RegExp('\\\\bTranches\\\\s+(\\\\d+)', 'iu')").length, 1)
    assert.equal(flagged('const a = new RegExp(`^\\\\s*${escapeRegExp(b)}\\\\nTranches (.+)$`)').length, 1)
    assert.equal(flagged("const a = new RegExp([b, 'les Tranches de'].map((c) => d(c)).join('|') + ' puis Amendements')").length, 2)
    assert.equal(flagged("const a = new RegExp(\n  '^x',\n  // Tranches\n  'reporté à',\n)").length, 1)
    assert.deepEqual(flagged("const a = new RegExp('^x$').test('reporté à une tranche')"), [], 'une phrase hors des arguments')
    assert.deepEqual(flagged("const a = new RegExp('Tranchesx')"), [], 'un mot plus long que le terme')
  })

  it('signale un terme dans une citation composée [FEAT-62 AC-16]', () => {
    assert.equal(flagged("const a = 'la tranche porte « TDD : oui » au plan'").length, 2)
    assert.equal(flagged("const a = 'écris « Remplace: NNNN » en tête'").length, 1, 'sans espace avant les deux-points')
    assert.equal(flagged("const a = 'écris « - Portée : projet » dessous'").length, 2, 'citation d\'une ligne de liste')
    assert.equal(flagged("const a = 'écris « TDD : oui|non »'").length, 3)
    assert.equal(flagged("const a = 'le point est « reporté (tranche N) »'").length, 1)
    assert.equal(flagged('const a = `la tranche porte « ${b} : oui » au plan`').length, 1, 'début de la citation interpolé')
    assert.equal(flagged('const a = `la tranche porte « TDD : ${b} » au plan`').length, 1, 'fin de la citation interpolée')
    assert.equal(flagged('const a = `titre « ## ${b} N : tranche : ${c} » attendu`').length, 1, 'terme entre deux interpolations')
    assert.deepEqual(flagged('const a = `${b} : oui : ${c}`'), [], 'entre deux interpolations, hors d\'une citation')
    assert.deepEqual(flagged('const a = `« ${b} » : oui : ${c}`'), [], 'après une citation refermée')
    assert.deepEqual(flagged("const a = 'TDD : oui'"), [], 'hors d\'une citation')
    assert.deepEqual(flagged("const a = '« x : y », Portée : projet, « z »'"), [], 'entre deux citations')
    assert.deepEqual(flagged("const a = 'la phrase « il est reporté : on attend »'"), [], 'un mot dans une phrase citée')
  })

  it('ne signale ni les mots d\'une phrase, ni les mots courants entiers, ni les commentaires [REF-34 AC-2]', () => {
    assert.deepEqual(flagged("const a = 'reporté à une tranche'"), [])
    assert.deepEqual(flagged("const a = 'Aucun tour en retard'"), [])
    assert.deepEqual(flagged("const a = 'Description'"), [])
    assert.deepEqual(flagged("const a = 'Point'"), [])
    assert.deepEqual(flagged("// 'Amendements' et /Tranches/ et « Amendements »\nconst a = 1"), [])
    assert.deepEqual(flagged("/* const a = 'Amendements' */ const b = 1"), [])
    assert.deepEqual(flagged('const a = 6 / 2 + x / Amendements'), [])
  })

  it('échoue si lib/vocabulary.mjs importe un module [REF-34 AC-2]', () => {
    assert.equal(vocabularyImportProblems("import { x } from './common.mjs'\nexport const A = 1").length, 1)
    assert.equal(vocabularyImportProblems("export { x } from './common.mjs'").length, 1)
    assert.equal(vocabularyImportProblems("export * as ns from './common.mjs'").length, 1)
    assert.deepEqual(vocabularyImportProblems('const a = import.meta.url'), [])
    assert.equal(vocabularyImportProblems("const a = await import('./x.mjs')").length, 1)
    assert.deepEqual(vocabularyImportProblems("// import x\nexport const A = 'import'"), [])
  })

  it('ne trouve aucun terme du vocabulaire en position de grammaire dans lib/ et lib/cli/ [REF-34 AC-2]', () => {
    const problems = mjsFiles(libDirectory)
      .filter((path) => relative(libDirectory, path).split(sep).join('/') !== 'vocabulary.mjs')
      .flatMap((path) => flagged(readFileSync(path, 'utf8')).map((problem) => `${relative(libDirectory, path)} : ${problem}`))
    assert.deepEqual(problems, [], 'tirer ces termes de VOCABULARY (lib/vocabulary.mjs) au lieu de les écrire en dur')
    assert.deepEqual(vocabularyImportProblems(readFileSync(join(libDirectory, 'vocabulary.mjs'), 'utf8')), [])
  })

  it('signale un terme anglais, sauf un mot qui est aussi un code [FEAT-62 AC-16]', () => {
    assert.equal(flaggedInEnglish("const a = '## Amendments'").length, 1)
    assert.equal(flaggedInEnglish('const a = /Acceptance criteria/').length, 1)
    assert.equal(flaggedInEnglish("const a = 'Reviewed commit'").length, 1)
    assert.equal(flaggedInEnglish("const a = new RegExp('^(?:postponed|dismissed)$')").length, 2)
    assert.equal(flaggedInEnglish("const a = 'écris « Supersedes: NNNN » en tête'").length, 1)
    assert.equal(flaggedInEnglish("const a = new RegExp('^(?:slice|overall)$')").length, 2)
    assert.equal(flaggedInEnglish('const a = /^done on /').length, 2)
    assert.deepEqual(flaggedInEnglish("const a = b === 'done' ? 'en-tête « tdd: no »' : c"), [])
  })

  it('ne trouve aucun terme anglais en position de grammaire dans lib/ et lib/cli/ [FEAT-62 AC-16]', () => {
    const problems = mjsFiles(libDirectory)
      .filter((path) => relative(libDirectory, path).split(sep).join('/') !== 'vocabulary.mjs')
      .flatMap((path) => flaggedInEnglish(readFileSync(path, 'utf8')).map((problem) => `${relative(libDirectory, path)} : ${problem}`))
    assert.deepEqual(problems, [], 'tirer ces termes de VOCABULARIES (lib/vocabulary.mjs) au lieu de les écrire en dur')
  })
})

describe('lecteur de sources des tests d’architecture', () => {
  it('lit une division après ++ ou -- comme une division, pas comme une expression régulière', () => {
    const tokens = readSource("const a = i++ / 2; const b = 'x'; const c = j-- / 3; const d = 'y'")
    assert.deepEqual(tokens.filter((token) => token.type === 'regex'), [])
    assert.deepEqual(tokens.filter((token) => token.type === 'string').map(({ text }) => text), ['x', 'y'])
  })

  it('lit une expression régulière après l’accolade fermante d’un bloc et après la condition d’une instruction [FEAT-62 AC-16]', () => {
    for (const start of ['if (a) { b() }\n', 'if (a) {} else { b() } ', 'function a() {}\n', 'class A { b() {} }\n', 'const a = () => { b() }\n', 'if (a(b)) ', 'while (a) ', 'for (const a of b(c)) ', 'const a = `${() => { if (b) ']) {
      const tokens = readSource(`${start}/it's/g.test('x')`)
      assert.deepEqual(tokens.filter((token) => token.type === 'regex').map(({ text }) => text), ["it's"], start)
      assert.deepEqual(tokens.filter((token) => token.type === 'string').map(({ text }) => text), ['x'], start)
    }
  })

  it('lit une division après une expression entre parenthèses, un appel ou un objet [FEAT-62 AC-16]', () => {
    for (const start of ['const a = (b + c)', 'const a = b(c)', 'const a = b.if(c)', 'const a = (b) => (c)', 'const a = { b: 1 }', 'const a = b({ c: { d: 1 } }, {})', 'return { b: 1 }', 'const a = [b, { c }][0], d = b ? c : {}']) {
      const tokens = readSource(`${start} / 2 + 'x'.length / 3`)
      assert.deepEqual(tokens.filter((token) => token.type === 'regex'), [], start)
      assert.deepEqual(tokens.filter((token) => token.type === 'string').map(({ text }) => text), ['x'], start)
    }
  })
})
