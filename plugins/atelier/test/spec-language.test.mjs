import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { DEFAULT_CONFIG, escapeRegExp } from '../lib/common.mjs'
import { amendmentsDiffer, appendAmendmentEntry, checkSpec, parseAmendments } from '../lib/spec.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { assertLine, atelierOk, atelierRun, atSliceTwo, commitFiles, commitSpec, makeSlicedRepository, makeWorkItemsRepository, runCli, setHeader, specData, specFileText, specText, temporaryDirectory } from './helpers.mjs'
import { pseudoVocabulary } from './helpers-language.mjs'
import { PROJECT_LANGUAGES, englishReportOf, setProjectLanguage } from './helpers-language.mjs'

// The terms are written in full, never taken from the vocabulary under test.
const ENGLISH_SECTIONS = {
  FEAT: ['Context', 'Description', 'Acceptance criteria', 'Non-functional'],
  FIX: ['Problem', 'Reproduction', 'Probable cause', 'Proposed solution', 'Non-regression criterion'],
  REF: ['Scope', 'Why now', 'Current state', 'Non-regression proof', 'Strategy', 'Completion criterion'],
  TEC: ['What', 'Why', 'Verification'],
  SPIKE: ['Question', 'Why', 'Budget', 'What counts as an answer'],
  EPIC: ['Vision', 'Why', 'Global acceptance criteria', 'Ground rules', 'Out of scope'],
}
const ENGLISH_CRITERIA = {
  FEAT: 'Acceptance criteria',
  FIX: 'Non-regression criterion',
  REF: 'Completion criterion',
  TEC: 'Verification',
  EPIC: 'Global acceptance criteria',
}
const FRENCH_SECTIONS = {
  FEAT: ['Contexte', 'Description', "Critères d'acceptation", 'Non-fonctionnel'],
  FIX: ['Problème', 'Reproduction', 'Cause probable', 'Solution proposée', 'Critère de non-régression'],
  TEC: ['Quoi', 'Pourquoi', 'Vérification'],
}

// The sections `titles`, numbered, each holding `content`: with a criterion in every section, none is missing.
const CRITERION = '- [ ] AC-1: the total is shown.'
const bodyOf = (titles, content = CRITERION) => titles.map((title, index) => `## ${index + 1}. ${title}\n${content}\n`).join('\n')
const replaced = (titles, title, other) => titles.map((candidate) => (candidate === title ? other : candidate))
const absent = (title) => `Section « ${title} » absente.`

const draftText = (type, body, header = {}) => specText({ id: `${type}-12`, status: 'draft', body, relations: header })

// `atelier check-spec` on a spec written outside any project.
function checkSpecOf(type, body, header) {
  const path = join(temporaryDirectory('atelier-check-spec-'), 'spec.md')
  writeFileSync(path, draftText(type, body, header))
  return atelierRun(dirname(path), 'check-spec', path)
}
const listedProblems = (output) => output.trim().split(/\r?\n/).map((line) => line.replace(/^- /, ''))

// A repository on the branch of FEAT-12, whose reviewed draft is ready to be signed.
function draftRepository(body, header = {}) {
  const spec = { id: 'FEAT-12', status: 'draft', body, relations: { ...header, spec_reviewed_at: '2026-12-10' } }
  return makeWorkItemsRepository({ branches: { 'feat/FEAT-12-x': [spec] }, checkout: 'feat/FEAT-12-x' })
}

describe('spec checked and signed in its language', () => {
  it('une spec anglaise de chaque type est complète avec ses titres anglais [FEAT-62 AC-5]', () => {
    for (const [type, titles] of Object.entries(ENGLISH_SECTIONS)) {
      const { status, output } = checkSpecOf(type, bodyOf(titles), { language: 'en' })
      assert.equal(status, 0, `${type}\n${output}`)
      assert.match(output, /Spec complète\./, type)
    }
  })

  it('une spec anglaise incomplète est refusée en citant le titre anglais de chaque section absente ou sans critère [FEAT-62 AC-5]', () => {
    for (const [type, titles] of Object.entries(ENGLISH_SECTIONS)) {
      const { status, output } = checkSpecOf(type, '', { language: 'en' })
      assert.equal(status, 2, `${type}\n${output}`)
      assert.deepEqual(listedProblems(output), titles.map(absent), type)
    }
    for (const [type, title] of Object.entries(ENGLISH_CRITERIA)) {
      const { status, output } = checkSpecOf(type, bodyOf(ENGLISH_SECTIONS[type], 'Text.'), { language: 'en' })
      assert.equal(status, 2, `${type}\n${output}`)
      const problems = listedProblems(output)
      assert.equal(problems.length, 1, `${type}\n${output}`)
      assert.ok(problems[0].startsWith(`Section « ${title} » : aucun critère numéroté`), `${type}\n${output}`)
    }
  })

  it('un titre français dans une spec anglaise est refusé, même proche de l’anglais, en citant le titre anglais attendu [FEAT-62 AC-6]', () => {
    const cases = [
      ['FEAT', 'Contexte', 'Context'],
      ['FEAT', "Critères d'acceptation", 'Acceptance criteria'],
      ['FIX', 'Problème', 'Problem'],
      ['TEC', 'Vérification', 'Verification'],
    ]
    for (const [type, french, english] of cases) {
      const { status, output } = checkSpecOf(type, bodyOf(replaced(ENGLISH_SECTIONS[type], english, french)), { language: 'en' })
      assert.equal(status, 2, `${french}\n${output}`)
      assert.deepEqual(listedProblems(output), [absent(english)], french)
    }
  })

  it('un titre anglais dans une spec française est refusé, même proche du français, en citant le titre français attendu [FEAT-62 AC-6]', () => {
    const cases = [
      ['FEAT', 'Context', 'Contexte'],
      ['FIX', 'Problem', 'Problème'],
      ['TEC', 'Verification', 'Vérification'],
    ]
    for (const [type, english, french] of cases) {
      const { status, output } = checkSpecOf(type, bodyOf(replaced(FRENCH_SECTIONS[type], french, english)))
      assert.equal(status, 2, `${english}\n${output}`)
      assert.deepEqual(listedProblems(output), [absent(french)], english)
    }
  })

  it('un titre français écrit sans ses accents est refusé en citant le titre attendu [FEAT-62 AC-6]', () => {
    const { status, output } = checkSpecOf('FEAT', bodyOf(replaced(FRENCH_SECTIONS.FEAT, "Critères d'acceptation", "Criteres d'acceptation")))
    assert.equal(status, 2, output)
    assert.deepEqual(listedProblems(output), [absent("Critères d'acceptation")])
  })

  it('un titre reste reconnu avec une autre casse, des accents décomposés, des mots ou une ponctuation à sa suite [FEAT-62 AC-1]', () => {
    const variants = [
      ['CONTEXTE et historique', 'description', "Critères d'acceptation".normalize('NFD'), 'Non-fonctionnel (sécurité)'],
      ['Contexte, historique', 'Description:', "Critères d'acceptation", 'Non-fonctionnel'],
    ]
    for (const titles of variants) assert.deepEqual(checkSpec(draftText('FEAT', bodyOf(titles))), [], titles.join(' | '))
  })

  it('un libellé seul ne remplit pas une section, avec ou sans espace avant les deux-points [FEAT-62 AC-5]', () => {
    const languages = [
      [ENGLISH_SECTIONS.FEAT, { language: 'en' }, 'Non-functional', 'Security / authorization'],
      [FRENCH_SECTIONS.FEAT, {}, 'Non-fonctionnel', 'Sécurité / autorisation'],
    ]
    for (const [titles, header, title, label] of languages) {
      const withLast = (content) => checkSpec(draftText('FEAT', bodyOf(titles).replace(/(## 4\. .*\n)[^]*$/, `$1${content}\n`), header))
      for (const colon of [' :', ':', '\u00a0:']) {
        assert.deepEqual(withLast(`- ${label}${colon}`), [`Section « ${title} » vide.`], JSON.stringify(label + colon))
        assert.deepEqual(withLast(`- ${label}${colon} N/A`), [], JSON.stringify(`${label}${colon} N/A`))
      }
    }
  })

  it('check-spec refuse une langue inconnue ou vide avec le fichier, la valeur et les valeurs admises [FEAT-62 AC-4]', () => {
    for (const value of ['de', 'EN', '', 'null']) {
      const { status, output } = checkSpecOf('FEAT', bodyOf(FRENCH_SECTIONS.FEAT), { language: value })
      assert.notEqual(status, 0, `${JSON.stringify(value)}\n${output}`)
      assertUnknownLanguage(output, value)
    }
  })

  it('sign refuse une langue inconnue ou vide avec le même message, sans rien écrire [FEAT-62 AC-4]', () => {
    for (const value of ['de', '']) {
      const directory = draftRepository(bodyOf(FRENCH_SECTIONS.FEAT), { language: value })
      const before = specFileText(directory, 'FEAT-12')
      const { status, output } = atelierRun(directory, 'sign')
      assert.notEqual(status, 0, `${JSON.stringify(value)}\n${output}`)
      assertUnknownLanguage(output, value)
      assert.equal(specFileText(directory, 'FEAT-12'), before)
    }
  })

  it('une commande qui trace un amendement refuse une langue inconnue sans rien écrire dans la spec signée [FEAT-62 AC-4]', () => {
    // Each repository is ready for its command: only the language, changed by hand after signature, stops it.
    const reopened = atSliceTwo().directory
    atelierOk(reopened, 'reopen-tests', 'cas oublié')
    commitSpec(reopened)
    const cases = [
      [['reopen-tests', 'cas oublié'], atSliceTwo().directory, {}],
      [['set-tdd', 'no', 'rien à tester'], atSliceTwo().directory, {}],
      [['freeze-tests'], reopened, { tests_reviewed_at: '2026-12-10' }],
    ]
    for (const [command, directory, header] of cases) {
      setHeader(directory, 'FEAT-20', { ...header, language: 'de' })
      commitFiles(directory, { 'test/two.test.mjs': 'test 2\n' }, 'test: two')
      const before = specFileText(directory, 'FEAT-20')
      const { status, output } = atelierRun(directory, ...command)
      assert.notEqual(status, 0, `${command[0]}\n${output}`)
      assert.equal(specFileText(directory, 'FEAT-20'), before, command[0])
      assertUnknownLanguage(output, 'de')
    }
  })

  it('status rend l’état d’un brouillon de langue inconnue, avec la cause dans specProblems [FEAT-62 AC-4]', () => {
    // An empty body: sections read in a fallback language would add their own problems.
    const directory = draftRepository('', { language: 'de' })
    atelierOk(directory, 'status')
    const { status, stdout, output } = atelierRun(directory, 'status', '--json')
    assert.equal(status, 0, output)
    const { specProblems } = JSON.parse(stdout).workItem
    assert.equal(specProblems.length, 1, specProblems.join('\n'))
    assertLine(specProblems[0], [/language/, /["«]\s*de\s*["»]/, /\bfr\b.{1,6}\ben\b/])
  })

  it('check-spec cherche une suite citée dans le bilan du chantier d’origine, dans la langue de celui-ci, quelle que soit celle de la configuration [FEAT-62 AC-3, AC-9]', () => {
    const origin = (id, header, report) => ({ id, status: 'done', relations: header, files: { 'report.md': report } })
    const directory = makeWorkItemsRepository({
      main: [origin('FEAT-21', { language: 'en' }, englishReportOf('- F1 : one')), origin('FEAT-22', {}, '# Bilan\n\n## 7. Suites\n- F1 : one\n')],
    })
    const path = join(directory, 'draft.md')
    for (const language of PROJECT_LANGUAGES) {
      setProjectLanguage(directory, language)
      for (const [cited, sections, header] of [['FEAT-21', FRENCH_SECTIONS, {}], ['FEAT-22', ENGLISH_SECTIONS, { language: 'en' }]]) {
        const label = `${cited}, configuration ${JSON.stringify(language)}`
        const check = (followUp) => {
          writeFileSync(path, draftText('TEC', bodyOf(sections.TEC), { ...header, rel_origin: `${cited}/${followUp}` }))
          return atelierRun(directory, 'check-spec', path)
        }
        const known = check('F1')
        assert.equal(known.status, 0, `${label}\n${known.output}`)
        const unknown = check('F9')
        assert.equal(unknown.status, 2, `${label}\n${unknown.output}`)
        assertLine(unknown.output, [new RegExp(`${cited}/F9`)], label)
      }
    }
  })

  it('sign signe une spec anglaise complète [FEAT-62 AC-5]', () => {
    const directory = draftRepository(bodyOf(ENGLISH_SECTIONS.FEAT), { language: 'en' })
    const { status, output } = atelierRun(directory, 'sign')
    assert.equal(status, 0, output)
    const { status: written, language } = specData(directory, 'FEAT-12')
    assert.deepEqual({ written, language }, { written: 'signed', language: 'en' })
  })

  it('sign refuse une spec anglaise au titre français en citant le titre anglais attendu [FEAT-62 AC-6]', () => {
    const directory = draftRepository(bodyOf(replaced(ENGLISH_SECTIONS.FEAT, 'Context', 'Contexte')), { language: 'en' })
    const { status, output } = atelierRun(directory, 'sign')
    assert.notEqual(status, 0, output)
    assert.deepEqual(output.match(/Section « .*/g), [absent('Context')])
    assert.equal(specData(directory, 'FEAT-12').status, 'draft')
  })

  it('le signataire que git ne nomme pas s’écrit unknown dans toutes les langues [FEAT-62 AC-5]', () => {
    const gitConfig = join(temporaryDirectory('atelier-no-identity-'), 'gitconfig')
    for (const identity of ['', '[user]\n\tname =\n']) { // no name, then an empty one
      writeFileSync(gitConfig, identity)
      for (const [titles, header] of [[FRENCH_SECTIONS.FEAT, {}], [ENGLISH_SECTIONS.FEAT, { language: 'en' }]]) {
        const directory = draftRepository(bodyOf(titles), header)
        const { status, output } = runCli(directory, ['sign'], { GIT_CONFIG_GLOBAL: gitConfig })
        assert.equal(status, 0, output)
        assert.equal(specData(directory, 'FEAT-12').signed_by, 'unknown', JSON.stringify({ identity, header }))
      }
    }
  })

  // One line names the file, the key, the value and the accepted values.
  function assertUnknownLanguage(output, value) {
    assertLine(output, [/spec\.md/, /language/, new RegExp(`["«]\\s*${escapeRegExp(value)}\\s*["»]`), /\bfr\b.{1,6}\ben\b/], JSON.stringify(value))
  }
})

describe('amendments read and written in the language of the spec', () => {
  it('une entrée s’ajoute à la section Amendments d’une spec anglaise, créée si elle manque [FEAT-62 AC-5]', () => {
    const entry = '2026-11-20 : criterion added'
    const existing = '# T\n\n## Amendments\n- 2026-11-01 : first\n\n## Appendix\nEnd.\n'
    assert.equal(
      appendAmendmentEntry(existing, entry, VOCABULARIES.en),
      '# T\n\n## Amendments\n- 2026-11-01 : first\n- 2026-11-20 : criterion added\n\n## Appendix\nEnd.\n',
    )
    assert.equal(appendAmendmentEntry('# T\n\n## 1. What\nX.\n', entry, VOCABULARIES.en), '# T\n\n## 1. What\nX.\n\n## Amendments\n- 2026-11-20 : criterion added\n')
  })

  it('une entrée se lit avec ou sans espace avant les deux-points, en anglais comme en français [FEAT-62 AC-5]', () => {
    const entries = ['- 2026-11-01 : one', '- 2026-11-02: two\n  continued', '- 2026-11-03\u00a0: three']
    for (const [title, vocabulary] of [['Amendments', VOCABULARIES.en], ['Amendements', VOCABULARIES.fr]]) {
      const read = parseAmendments(`# T\n\n## ${title}\n${entries.join('\n')}\n\n## Notes\nEnd.\n`, vocabulary)
      assert.deepEqual(read, { sectionCount: 1, entries, rest: `# T\n\n## ${title}\n## Notes\nEnd.\n` }, title)
    }
  })

  it('une commande écrit son entrée dans la section Amendments d’une spec anglaise [FEAT-62 AC-5]', () => {
    const directory = makeSlicedRepository({ plan: null, header: { language: 'en', tests_commit: 'abc1234' } })
    atelierOk(directory, 'reopen-tests', 'missing case')
    const text = specFileText(directory, 'FEAT-20')
    assert.deepEqual(text.match(/^## Amend.*$/gm), ['## Amendments'])
    assert.equal(parseAmendments(text, VOCABULARIES.en).entries.length, 1, text)
  })

  it('une entrée ajoutée à une spec anglaise change ses amendements, une autre modification non [FEAT-62 AC-5]', () => {
    const text = draftText('TEC', `${bodyOf(ENGLISH_SECTIONS.TEC)}\n## Amendments\n- 2026-11-01 : first\n`, { language: 'en' })
    assert.equal(amendmentsDiffer(text, `${text}- 2026-11-20 : second\n`), true)
    assert.equal(amendmentsDiffer(text, text.replace('the total', 'the sum')), false)
  })
})

describe('spec in a pseudo-language', () => {
  // What reading and writing a spec must do with any vocabulary, given the functions that do it.
  function assertSpecInPseudoLanguage(functions) {
    const check = (type, body) => functions.checkSpec(draftText(type, body), DEFAULT_CONFIG, pseudoVocabulary)
    for (const [type, sections] of Object.entries(pseudoVocabulary.sections)) {
      const titles = Object.values(sections)
      assert.deepEqual(check(type, bodyOf(titles)), [], type)
      assert.deepEqual(check(type, ''), titles.map(absent), type)
      const criteria = sections[pseudoVocabulary.criteria[type]]
      const uncounted = check(type, bodyOf(titles, 'Texte.'))
      assert.equal(uncounted.length, criteria ? 1 : 0, type)
      if (criteria) assert.ok(uncounted[0].startsWith(`Section « ${criteria} » : `), uncounted[0])
    }
    // A title that ends with an accented letter: followed by other words, by letters, or without its accent.
    const titles = Object.values(pseudoVocabulary.sections.TEC)
    const checkFirst = (title, content) => check('TEC', bodyOf(replaced(titles, 'Sí', title), content))
    assert.deepEqual(checkFirst('Sí (detalle)'), [])
    assert.deepEqual(checkFirst('Síntesis'), [absent('Sí')])
    assert.deepEqual(checkFirst('Si'), [absent('Sí')])
    // A label alone, with letters French does not have.
    assert.deepEqual(check('TEC', bodyOf(titles).replace(CRITERION, '- Bezpečnosť :')), ['Section « Sí » vide.'])

    const entry = '2026-11-20 : [x]'
    const written = functions.appendAmendmentEntry('# T\n', entry, pseudoVocabulary)
    assert.equal(written, '# T\n\n## [Amendements~]\n- 2026-11-20 : [x]\n')
    assert.deepEqual(functions.parseAmendments(written, pseudoVocabulary).entries, [`- ${entry}`])
    assert.equal(functions.parseAmendments('## Amendements\n', pseudoVocabulary).sectionCount, 0)
  }
  const functions = { checkSpec, parseAmendments, appendAmendmentEntry }

  it('la spec et ses amendements se lisent et s’écrivent avec un vocabulaire factice [FEAT-62 AC-15]', () => {
    assertSpecInPseudoLanguage(functions)
  })

  it('un terme français en dur, une frontière de mot sans accents ou un alphabet limité au français fait échouer la lecture en pseudo-langue [FEAT-62 AC-15]', () => {
    assertSpecInPseudoLanguage(functions) // so that each failure below comes from its fabricated fault
    // Each fault with the wrong result it gives: the one the failed assertion received.
    const faults = {
      'titres français en dur': [{ checkSpec: (text, config) => checkSpec(text, config, VOCABULARIES.fr) }, FRENCH_SECTIONS.FEAT.map(absent)],
      'titre suivi de \\b': [{ checkSpec: checkSpecWithWordBoundary }, [absent('Sí')]],
      'libellé seul aux lettres du français': [{ checkSpec: checkSpecWithFrenchLetters }, []],
      'section écrite en dur': [
        { appendAmendmentEntry: (text, entry) => `${text}\n## Amendements\n- ${entry}\n` },
        '# T\n\n## Amendements\n- 2026-11-20 : [x]\n',
      ],
      'section suivie de \\b': [
        {
          parseAmendments: (text, vocabulary) =>
            new RegExp(`^## ${escapeRegExp(vocabulary.amendments)}\\b`, 'm').test(text) ? parseAmendments(text, vocabulary) : { sectionCount: 0, entries: [], rest: text },
        },
        [],
      ],
    }
    for (const [label, [fault, actual]] of Object.entries(faults)) {
      assert.throws(() => assertSpecInPseudoLanguage({ ...functions, ...fault }), { code: 'ERR_ASSERTION', actual }, label)
    }
  })

  // A title that ends with a letter is recognized only before a `\b`: the headings it misses are renamed.
  function checkSpecWithWordBoundary(text, config, vocabulary) {
    const required = Object.values(vocabulary.sections).flatMap(Object.values).filter((title) => /\p{L}$/u.test(title))
    const missed = (heading) => required.some((title) => heading.startsWith(title) && !new RegExp(`^${escapeRegExp(title)}\\b`).test(heading))
    return checkSpec(text.replace(/^(## \d+\. )(.*)$/gm, (line, number, heading) => (missed(heading) ? `${number}-` : line)), config, vocabulary)
  }

  // A label alone is recognized only with the letters of French: any other one counts as content.
  function checkSpecWithFrenchLetters(text, config, vocabulary) {
    return checkSpec(text.replace(/^- (.+?) ?:$/gm, (line, label) => (/^[A-Za-zÀ-ÿ' /]+$/.test(label) ? line : `${line} x`)), config, vocabulary)
  }
})
