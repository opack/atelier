import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join, posix, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mjsFiles, readSource } from './helpers.mjs'

// Every call in lib/ gives its vocabulary (FEAT-62). A function that takes a vocabulary takes the French one
// when none is given: a call that forgets it would read or write in French without a word. The functions
// concerned are the named ones with a parameter `vocabulary`, or a parameter whose default is a vocabulary.
// Not seen: a vocabulary taken from a destructured parameter (it is to be a parameter of its own), and a
// function imported through the re-export of another module.
// The rule is a plain function of source texts, so that it can be shown failing on fabricated examples.

const libDirectory = join(dirname(fileURLToPath(import.meta.url)), '..', 'lib')
const OPENING = ['(', '[', '{']
const CLOSING = [')', ']', '}']

// source → its tokens, without comments and spaces.
const significantTokens = (source) => readSource(source).filter(({ type, text }) => type !== 'comment' && (type !== 'code' || text.trim()))
const isCode = (token, text) => token?.type === 'code' && token.text === text

// Tokens → the items of the list opened by tokens[open], each as its text without spaces.
function listItems(tokens, open) {
  const items = ['']
  let depth = 0
  for (let index = open; index < tokens.length; index += 1) {
    const { type, text } = tokens[index]
    if (type === 'code' && CLOSING.includes(text) && --depth === 0) break
    if (depth === 1 && isCode(tokens[index], ',')) items.push('')
    else if (index > open) items[items.length - 1] += type === 'code' ? text : `'${text}'`
    if (type === 'code' && OPENING.includes(text)) depth += 1
  }
  return items.at(-1) === '' ? items.slice(0, -1) : items
}

// Tokens → Map of the named functions that take a vocabulary (`function name(…)`, `const name = (…)`) to
// the position of that parameter.
function vocabularyFunctions(tokens) {
  const functions = new Map()
  tokens.forEach((token, index) => {
    const name = isCode(token, 'function') ? index + 1 : isCode(token, 'const') && isCode(tokens[index + 2], '=') ? index + 1 : null
    const open = name && (isCode(token, 'function') ? name + 1 : name + 2)
    if (!name || !isCode(tokens[open], '(')) return
    const position = listItems(tokens, open).findIndex((parameter) => /^vocabulary(?:=|$)|^[\w$]+=VOCABULAR/.test(parameter))
    if (position >= 0) functions.set(tokens[name].text, position)
  })
  return functions
}

// Source → [{ name, local, target }]: the names imported from a relative module, `target` relative to lib/.
function importedNames(path, source) {
  return [...source.matchAll(/^import\s*\{([^}]*)\}\s*from\s*['"](\.{1,2}\/[^'"]+)['"]/gm)].flatMap(([, names, specifier]) =>
    names.split(',').map((name) => name.trim()).filter(Boolean).map((name) => {
      const [imported, local = imported] = name.split(/\s+as\s+/)
      return { name: imported, local, target: posix.normalize(posix.join(posix.dirname(path), specifier)) }
    }))
}

// modules: Map of path relative to lib/ (posix) → source. The uses of a function that takes a vocabulary
// which do not give it one: a call without it, or the function handed over as it is (`.map(read)`).
function missingVocabularyProblems(modules) {
  const tokensOf = new Map([...modules].map(([path, source]) => [path, significantTokens(source)]))
  const functionsOf = new Map([...tokensOf].map(([path, tokens]) => [path, vocabularyFunctions(tokens)]))
  const problems = []
  for (const [path, tokens] of tokensOf) {
    const known = new Map(functionsOf.get(path))
    for (const { name, local, target } of importedNames(path, modules.get(path))) {
      if (functionsOf.get(target)?.has(name)) known.set(local, functionsOf.get(target).get(name))
    }
    let statement = null // `import` or `export` while its braces are read
    tokens.forEach((token, index) => {
      const [previous, next] = [tokens[index - 1], tokens[index + 1]]
      if ((isCode(token, 'import') || isCode(token, 'export')) && isCode(next, '{')) statement = token.text
      else if (statement && isCode(token, '}')) statement = null
      if (statement || token.type !== 'code' || !known.has(token.text)) return
      const declared = isCode(previous, 'function') || (isCode(previous, 'const') && isCode(next, '='))
      const property = (isCode(previous, '.') && !isCode(tokens[index - 2], '.')) || (isCode(next, ':') && (isCode(previous, '{') || isCode(previous, ',')))
      if (declared || property) return
      const given = isCode(next, '(') ? listItems(tokens, index + 1)[known.get(token.text)] : null
      if (given === null) problems.push(`${path}:${token.line} : ${token.text} est passée telle quelle, sans vocabulaire`)
      else if (given === undefined || given === 'undefined') problems.push(`${path}:${token.line} : ${token.text} est appelée sans vocabulaire`)
    })
  }
  return problems
}

describe('vocabulaire donné à chaque appel dans lib/', () => {
  const reader = "import { VOCABULARY } from './vocabulary.mjs'\nexport function read(text, { strict } = {}, vocabulary = VOCABULARY) { return text }\n"
  // The problems of a module that uses the function `read` of another one, without their place.
  const problemsOf = (code, header = "import { read } from '../reader.mjs'\n") =>
    missingVocabularyProblems(new Map([['reader.mjs', reader], ['cli/user.mjs', `${header}${code}`]])).map((problem) => problem.replace(/^.* : /, ''))
  const called = 'read est appelée sans vocabulaire'
  const handed = 'read est passée telle quelle, sans vocabulaire'

  it('signale un appel sans vocabulaire, où qu’il soit écrit [FEAT-62 AC-15]', () => {
    assert.deepEqual(problemsOf('const a = read(b)'), [called])
    assert.deepEqual(problemsOf('const a = read(b, { strict: true, c: [1, 2] })'), [called], 'virgules à l’intérieur d’un argument')
    assert.deepEqual(problemsOf('const a = `${read(b, c(d, e))}`'), [called], 'dans un gabarit')
    assert.deepEqual(problemsOf('const a = read(b, {}, undefined)'), [called])
    assert.deepEqual(problemsOf('const a = [...read(b)]'), [called])
    assert.deepEqual(problemsOf('const a = scan(b)', "import {\n  read as scan,\n} from '../reader.mjs'\n"), [called.replace('read', 'scan')], 'fonction renommée à l’import')
    assert.deepEqual(problemsOf('const scan = (text, terms = VOCABULARIES.fr) => text\nconst a = scan(b)', ''), [called.replace('read', 'scan')], 'paramètre d’un autre nom')
    assert.deepEqual(problemsOf('function scan(vocabulary) { return 1 }\nconst a = scan()', ''), [called.replace('read', 'scan')], 'fonction du même module')
  })

  it('signale une fonction passée telle quelle, dont l’appel ne donnerait pas le vocabulaire [FEAT-62 AC-15]', () => {
    assert.deepEqual(problemsOf('const a = texts.map(read)'), [handed])
    assert.deepEqual(problemsOf('const a = { read }'), [handed])
    assert.deepEqual(problemsOf('const a = read\n'), [handed])
  })

  it('accepte un appel qui donne le vocabulaire et ignore les autres fonctions [FEAT-62 AC-15]', () => {
    assert.deepEqual(problemsOf('const a = read(b, {}, vocabulary)'), [])
    assert.deepEqual(problemsOf('const a = texts.map((text) => read(text, { c: d(1, 2) }, vocabularyOf(e, f)))'), [])
    assert.deepEqual(problemsOf('const a = file.read(b); const c = { read: 1 }\n// read(b)\nconst d = "read(b)"'), [], 'méthode, clé, commentaire et chaîne')
    assert.deepEqual(problemsOf('function read(text) { return text }\nconst a = read(b)', ''), [], 'même nom dans un autre module')
    assert.deepEqual(problemsOf('export { read }\n'), [], 'réexport')
  })

  it('chaque appel de lib/ et lib/cli/ donne son vocabulaire, lecture et écriture des amendements comprises [FEAT-62 AC-15]', () => {
    const modules = new Map(mjsFiles(libDirectory).map((path) => [relative(libDirectory, path).split(sep).join('/'), readFileSync(path, 'utf8')]))
    const concerned = vocabularyFunctions(significantTokens(modules.get('spec.mjs')))
    for (const name of ['parseAmendments', 'appendAmendmentEntry']) {
      assert.ok(concerned.has(name), `${name} (lib/spec.mjs) prend un paramètre vocabulary`)
    }
    assert.deepEqual(missingVocabularyProblems(modules), [], 'donner le vocabulaire du document lu ou écrit')
  })

  it('les fonctions qui reçoivent le texte d’un plan ou les entrées de réouverture et de regel prennent un vocabulaire, que la règle exige à chaque appel [FEAT-62 AC-15]', () => {
    const readers = {
      'slices-plan.mjs': ['planForm'],
      'slices.mjs': ['planSlices', 'planSliceCount', 'sliceDeclaredNoCode', 'noCodeSlices'],
      'tdd.mjs': ['reopenTestsEntry', 'refreezeTestsEntry', 'isRefreeze', 'lastPendingReopening', 'reopeningStartOf'],
      'new-tests.mjs': ['testsStartOf'],
    }
    for (const [path, names] of Object.entries(readers)) {
      const concerned = vocabularyFunctions(significantTokens(readFileSync(join(libDirectory, path), 'utf8')))
      assert.deepEqual(names.filter((name) => !concerned.has(name)), [], `lib/${path} : fonctions sans paramètre vocabulary`)
    }
  })

  it('les fonctions qui reçoivent le texte d’une revue, ses points ou un titre de section prennent un vocabulaire, que la règle exige à chaque appel [FEAT-62 AC-15]', () => {
    const readers = {
      'review-points.mjs': ['parseReviewPoints', 'reviewPointProblems', 'isTreatment', 'isPostponedToSlice', 'nextReviewIds'],
      'review-sections.mjs': ['reviewTitleScope'],
    }
    for (const [path, names] of Object.entries(readers)) {
      const concerned = vocabularyFunctions(significantTokens(readFileSync(join(libDirectory, path), 'utf8')))
      assert.deepEqual(names.filter((name) => !concerned.has(name)), [], `lib/${path} : fonctions sans paramètre vocabulary`)
    }
  })

  it('les fonctions qui reçoivent le texte d’un bilan ou de decisions.md, ou qui en écrivent une ligne, prennent un vocabulaire, que la règle exige à chaque appel [FEAT-62 AC-15]', () => {
    const concernedNames = {
      'follow-ups.mjs': ['readFollowUpsSection', 'parseFollowUps', 'closeFollowUp', 'reportCloseProblems'],
      'adr.mjs': ['adrCloseProblems'],
      'pointer-move.mjs': ['moveEntry'],
    }
    for (const [path, names] of Object.entries(concernedNames)) {
      const concerned = vocabularyFunctions(significantTokens(readFileSync(join(libDirectory, path), 'utf8')))
      assert.deepEqual(names.filter((name) => !concerned.has(name)), [], `lib/${path} : fonctions sans paramètre vocabulary`)
    }
  })

  it('les fonctions qui lisent ou réécrivent le texte d’un ADR, ou qui tracent sa décision, prennent un vocabulaire, que la règle exige à chaque appel [FEAT-62 AC-15]', () => {
    const names = ['checkAdrForm', 'replacedNumber', 'checkReplacement', 'acceptedAdrText', 'supersededAdrText', 'appendAdrTrace']
    const concerned = vocabularyFunctions(significantTokens(readFileSync(join(libDirectory, 'adr.mjs'), 'utf8')))
    assert.deepEqual(names.filter((name) => !concerned.has(name)), [], 'lib/adr.mjs : fonctions sans paramètre vocabulary')
  })

  it('les fonctions qui reçoivent le texte du plan d’un EPIC prennent un vocabulaire, que la règle exige à chaque appel [FEAT-62 AC-15]', () => {
    const names = ['readLotsTable', 'epicPlanProblems', 'lotsOfPlan', 'lotOrderOf', 'withWorkItemInLot', 'withAddedLot', 'missingLotWarning']
    const concerned = vocabularyFunctions(significantTokens(readFileSync(join(libDirectory, 'epic-lots.mjs'), 'utf8')))
    assert.deepEqual(names.filter((name) => !concerned.has(name)), [], 'lib/epic-lots.mjs : fonctions sans paramètre vocabulary')
  })

  it('les fonctions qui reçoivent le texte du template de la section Process prennent un vocabulaire, que la règle exige à chaque appel [FEAT-62 AC-19]', () => {
    const names = ['renderProcessSection', 'renderCompanionProcessSection']
    const concerned = vocabularyFunctions(significantTokens(readFileSync(join(libDirectory, 'docs.mjs'), 'utf8')))
    assert.deepEqual(names.filter((name) => !concerned.has(name)), [], 'lib/docs.mjs : fonctions sans paramètre vocabulary')
  })

  it('les fonctions qui lisent un document pour le dossier de décisions ou l’historique prennent un vocabulaire, que la règle exige à chaque appel [FEAT-62 AC-15]', () => {
    const readers = {
      'decisions.mjs': ['decisionRecords'],
      'decisions-frozen-tests.mjs': ['reopeningsOf', 'reopeningRecords', 'workItemReviewRecords'],
      'decisions-proofs.mjs': ['oneOffProofs'],
      'decisions-slices.mjs': ['slicesBeforeHistory', 'sliceRecords'],
      'history-decisions.mjs': ['verdictOf'],
    }
    for (const [path, names] of Object.entries(readers)) {
      const concerned = vocabularyFunctions(significantTokens(readFileSync(join(libDirectory, path), 'utf8')))
      assert.deepEqual(names.filter((name) => !concerned.has(name)), [], `lib/${path} : fonctions sans paramètre vocabulary`)
    }
  })
})

// Tokens → the index of the bracket that encloses tokens[index], or -1.
function enclosingBracket(tokens, index) {
  let depth = 0
  for (let at = index - 1; at >= 0; at -= 1) {
    if (tokens[at].type !== 'code') continue
    if (CLOSING.includes(tokens[at].text)) depth += 1
    else if (OPENING.includes(tokens[at].text) && depth-- === 0) return at
  }
  return -1
}

// modules: as above. The places where the French vocabulary is given as it is (`VOCABULARY`, `VOCABULARIES.fr`),
// whatever the document: to a call, a property, a variable, directly or as a fallback. Allowed, and nothing else:
// a term read directly (`VOCABULARY.adr.term`), for the messages, which are in French; the default value of a
// parameter (not of a destructured one: see above); a comparison (`=== VOCABULARIES.fr`); an import or an export;
// the definition of the alias in lib/vocabulary.mjs.
function frenchVocabularyProblems(modules) {
  const problems = []
  for (const [path, source] of modules) {
    const tokens = significantTokens(source)
    tokens.forEach((token, index) => {
      const [beforeName, name, sign] = [tokens[index - 3], tokens[index - 2], tokens[index - 1]]
      const alias = isCode(token, 'VOCABULARY') && !isCode(sign, 'const') // not where the name is declared
      if (!alias && !(isCode(token, 'VOCABULARIES') && isCode(tokens[index + 1], '.') && isCode(tokens[index + 2], 'fr'))) return
      const next = tokens[index + (alias ? 1 : 3)]
      if (isCode(next, '.') || isCode(next, '[')) return // a term
      const bracket = enclosingBracket(tokens, index)
      const listed = isCode(tokens[bracket], '{') && ['import', 'export'].some((word) => isCode(tokens[bracket - 1], word))
      const compared = isCode(name, '=') && isCode(sign, '=')
      const assigned = isCode(sign, '=') && name?.type === 'code' && /^[\p{L}\p{N}_$]+$/u.test(name.text)
      const parameterDefault = assigned && isCode(tokens[bracket], '(') && (isCode(beforeName, '(') || isCode(beforeName, ','))
      const aliasDefinition = path === 'vocabulary.mjs' && assigned && isCode(beforeName, 'const') && name.text === 'VOCABULARY'
      if (listed || compared || parameterDefault || aliasDefinition) return
      problems.push(`${path}:${token.line} : vocabulaire français donné en dur`)
    })
  }
  return problems
}

describe('vocabulaire français jamais donné en dur dans lib/', () => {
  const problemsOf = (code, path = 'user.mjs') => frenchVocabularyProblems(new Map([[path, code]])).map((problem) => problem.replace(/^.* : /, ''))
  const refused = 'vocabulaire français donné en dur'

  it('signale le vocabulaire français donné à un appel, à une propriété ou à une variable, seul ou en repli [FEAT-62 AC-5]', () => {
    const given = [
      'const a = read(b, VOCABULARY)',
      'const a = read(b, {}, VOCABULARIES.fr)',
      'const a = read(VOCABULARY).required',
      'const a = texts.map((text) => read(text, { c: [1, 2] }, VOCABULARY))',
      'const a = `${read(b, VOCABULARY)}`',
      'const a = read(b, vocabulary ?? VOCABULARY)',
      'const a = read(b, known ? vocabulary : VOCABULARIES.fr)',
      'list.push({ id, vocabulary: VOCABULARY })',
      'const a = texts.map((text) => ({ text, vocabulary: VOCABULARIES.fr }))',
      'const a = { vocabulary: known ? VOCABULARY : vocabulary }',
      'const a = { vocabulary: known || VOCABULARIES.fr, id }',
      'const vocabulary = VOCABULARIES.fr',
      'const vocabulary = known ?? VOCABULARY',
      'const id = 1, vocabulary = known ? VOCABULARIES[language] : VOCABULARY',
      'let vocabulary = known || VOCABULARY',
      'export const VOCABULARY = VOCABULARIES.fr',
    ]
    for (const code of given) assert.deepEqual(problemsOf(code), [refused], code)
  })

  it('accepte le vocabulaire du document, la valeur par défaut d’un paramètre, une comparaison et un terme lu directement [FEAT-62 AC-5]', () => {
    const allowed = [
      'const a = read(b, vocabulary)',
      'const a = read(b, VOCABULARIES[language])',
      'function read(text, vocabulary = VOCABULARY) { return text }',
      'const read = (text, vocabulary = VOCABULARIES.fr) => text',
      'fail(`Aucun ${VOCABULARY.adr.term}.`)',
      'const a = Object.keys(VOCABULARIES.fr.adr.fields)',
      'const french = VOCABULARIES.fr.adr.scope',
      'const a = { term: VOCABULARY.adr.term }',
      'const a = vocabulary === VOCABULARIES.fr ? null : read(b, vocabulary)',
      "import {\n  VOCABULARIES,\n  VOCABULARY,\n} from './vocabulary.mjs'",
      '// read(b, VOCABULARY)\nconst a = "read(b, VOCABULARY)"',
    ]
    for (const code of allowed) assert.deepEqual(problemsOf(code), [], code)
  })

  it('n’accepte dans lib/vocabulary.mjs que la définition de l’alias [FEAT-62 AC-5]', () => {
    assert.deepEqual(problemsOf('export const VOCABULARY = VOCABULARIES.fr', 'vocabulary.mjs'), [])
    assert.deepEqual(problemsOf('export const DEFAULT = VOCABULARIES.fr', 'vocabulary.mjs'), [refused])
  })

  it('lib/ et lib/cli/ ne donnent nulle part le vocabulaire français en dur [FEAT-62 AC-5]', () => {
    const modules = new Map(mjsFiles(libDirectory).map((path) => [relative(libDirectory, path).split(sep).join('/'), readFileSync(path, 'utf8')]))
    assert.deepEqual(frenchVocabularyProblems(modules), [], 'donner le vocabulaire du document lu ou écrit')
  })
})
