import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { escapeRegExp } from '../lib/common.mjs'
import { closeFollowUp, parseFollowUps, readFollowUpsSection, reportCloseProblems } from '../lib/follow-ups.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { assertLine, atelierBin, git, makeWorkItemsRepository, setHeader, workItemDirectoryOf } from './helpers.mjs'
import { englishReportOf, pseudoVocabulary } from './helpers-language.mjs'
import { atelierRun } from './helpers.mjs'
import { PROJECT_LANGUAGES, mixedLanguagesRepository, setProjectLanguage } from './helpers-language.mjs'

// The terms are written in full, never taken from the vocabulary under test.
const DATE = '2026-12-23'
const frenchReportOf = (followUps) => `# Bilan : FEAT-22 Essai\n\n## 7. Suites\n${followUps}\n`

// The ways of writing the space before a colon, applied to a text written with an ordinary space.
const COLONS = [' :', ':', '\u00a0:']
const withColon = (text, colon) => text.replaceAll(' :', colon)

describe('follow-ups of a report read in its language', () => {
  const languages = [
    [VOCABULARIES.en, englishReportOf('- F1 : first\n  - detail\n  - done on 2026-12-01 : checked\n- F2 : second\n  - Dismissed on 2026-12-02 : useless\n- F3 : third')],
    [VOCABULARIES.fr, frenchReportOf('- F1 : first\n  - detail\n  - faite le 2026-12-01 : checked\n- F2 : second\n  - Écartée le 2026-12-02 : useless\n- F3 : third')],
  ]

  it('les suites et leurs fermetures se lisent avec ou sans espace avant les deux-points, en anglais comme en français [FEAT-62 AC-5]', () => {
    for (const [vocabulary, report] of languages) {
      for (const colon of COLONS) {
        const label = `${vocabulary.followUps.section}, ${JSON.stringify(colon)}`
        const read = parseFollowUps(withColon(report, colon), vocabulary).map(({ id, text, details, closure }) => ({ id, text, details, closure }))
        assert.deepEqual(read, [
          { id: 'F1', text: 'first', details: ['detail'], closure: { kind: 'done', date: '2026-12-01', text: 'checked' } },
          { id: 'F2', text: 'second', details: [], closure: { kind: 'dismissed', date: '2026-12-02', text: 'useless' } },
          { id: 'F3', text: 'third', details: [], closure: null },
        ], label)
        assert.deepEqual(reportCloseProblems(withColon(report, colon), vocabulary), [], label)
      }
    }
  })

  it('un bilan ne se lit que dans la langue demandée [FEAT-62 AC-5]', () => {
    const [[, english], [, french]] = languages
    assert.deepEqual(parseFollowUps(french, VOCABULARIES.en), [])
    assert.deepEqual(parseFollowUps(english, VOCABULARIES.fr), [])
  })
})

describe('report checked at close in its language', () => {
  // Asserts that one problem of the report holds each of `expected`.
  function assertCited(text, expected, label) {
    const problems = reportCloseProblems(text, VOCABULARIES.en)
    assert.ok(problems.some((problem) => expected.every((term) => problem.includes(term))), `${label} : ${expected.join(' + ')} attendu dans\n${problems.join('\n')}`)
  }

  it('un bilan anglais sans suite s’écrit « None. » [FEAT-62 AC-5]', () => {
    assert.deepEqual(reportCloseProblems(englishReportOf('None.'), VOCABULARIES.en), [])
  })

  it('une consigne sur les suites cite le titre et les mots-clés de la langue du bilan [FEAT-62 AC-5]', () => {
    assertCited(null, ['« Follow-ups »'], 'bilan absent')
    assertCited('# Report : FEAT-21\n', ['« Follow-ups »', '« None. »'], 'section absente')
    assertCited(englishReportOf(''), ['« Follow-ups »', '« None. »'], 'section vide')
    assertCited(englishReportOf('- F1 : first\n  - done : checked'), ['F1', '« done on ', '« dismissed on '], 'fermeture sans date')
    assertCited(englishReportOf('- F1 : first\n  done by TEC-9'), ['done by TEC-9', '- done on '], 'fermeture sans marqueur de liste')
  })

  it('un titre français, ou « Aucune. », dans un bilan anglais est refusé en citant le terme anglais attendu [FEAT-62 AC-6]', () => {
    assertCited(englishReportOf('None.').replace('## 7. Follow-ups', '## 7. Suites'), ['« Follow-ups »'], 'titre français')
    assertCited(englishReportOf('Aucune.'), ['« None. »'], 'marqueur français')
  })
})

describe('closing line written in the language of the report', () => {
  it('une suite d’un bilan anglais se ferme par une ligne anglaise, sans autre changement [FEAT-62 AC-5]', () => {
    const before = englishReportOf('- F1 : first\n  - dismissed on 2026-12-01: useless\n- F2 : second')
    for (const [kind, line] of [['done', `done on ${DATE} : checked`], ['dismissed', `dismissed on ${DATE} : checked`]]) {
      const result = closeFollowUp(before, 'F2', { kind, date: DATE, text: 'checked' }, VOCABULARIES.en)
      assert.deepEqual(result, { report: before.replace('- F2 : second\n', `- F2 : second\n  - ${line}\n`), line }, kind)
    }
  })
})

describe('atelier close-follow-up across languages', () => {
  // main: FEAT-21 done in English, FEAT-22 done in French, each with the open follow-up F1; the active work
  // item is FEAT-30, in the language `active`.
  const repository = (active = {}) => makeWorkItemsRepository({
    main: [
      { id: 'FEAT-21', status: 'done', relations: { done_at: '2026-12-01', language: 'en' }, files: { 'report.md': englishReportOf('- F1 : first') } },
      { id: 'FEAT-22', status: 'done', relations: { done_at: '2026-12-01' }, files: { 'report.md': frenchReportOf('- F1 : first') } },
    ],
    branches: { 'feat/FEAT-30-x': [{ id: 'FEAT-30', relations: active }] },
    checkout: 'feat/FEAT-30-x',
  })
  const reportOf = (directory, id) => readFileSync(join(workItemDirectoryOf(directory, id), 'report.md'), 'utf8')
  const today = () => new Date().toISOString().slice(0, 10)

  // Runs the command with `input` on its standard input.
  function closeRun(directory, reference, kind, input) {
    const result = spawnSync(process.execPath, [atelierBin, 'close-follow-up', reference, kind], {
      cwd: directory, encoding: 'utf8', input, env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
    })
    return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
  }

  it('la fermeture s’écrit dans la langue du chantier d’origine, jamais dans celle du chantier actif [FEAT-62 AC-10]', () => {
    for (const [origin, active, kind, keyword] of [
      ['FEAT-21', {}, 'done', 'done on'],
      ['FEAT-21', {}, 'dismissed', 'dismissed on'],
      ['FEAT-22', { language: 'en' }, 'done', 'faite le'],
    ]) {
      const directory = repository(active)
      const before = reportOf(directory, origin)
      const { status, output } = closeRun(directory, `${origin}/F1`, kind, 'checked')
      assert.equal(status, 0, `${origin}\n${output}`)
      const line = `${keyword} ${today()} : checked`
      assert.equal(reportOf(directory, origin), before.replace('- F1 : first\n', `- F1 : first\n  - ${line}\n`), origin)
      assert.ok(output.split(/\r?\n/).includes(line), output)
    }
  })

  it('refuse un chantier d’origine de langue inconnue avant d’écrire, en nommant sa spec, la valeur et les valeurs admises [FEAT-62 AC-4]', () => {
    const directory = repository()
    setHeader(directory, 'FEAT-22', { language: 'de' })
    const { status, output } = closeRun(directory, 'FEAT-22/F1', 'done', 'checked')
    assert.notEqual(status, 0, output)
    assertLine(output, [/FEAT-22-x\/spec\.md/, /language/, /["«]\s*de\s*["»]/, /\bfr\b.{1,6}\ben\b/])
    assert.equal(git(directory, 'status', '--porcelain').trim(), '', 'aucun fichier modifié')
  })
})

describe('atelier follow-ups across languages', () => {
  const directory = mixedLanguagesRepository()

  // Asserts the follow-ups listed: those of FEAT-20 (French) and FEAT-21 (English), never those of FEAT-32 (unknown
  // language), which is reported on the standard error.
  function assertFollowUps(label) {
    const { status, stdout, stderr } = atelierRun(directory, 'follow-ups', '--json')
    assert.equal(status, 0, `${label}\n${stderr}`)
    const read = JSON.parse(stdout).map(({ id, text, state, by }) => [id, text, state, by.map((citer) => citer.id)])
    assert.deepEqual(read, [['FEAT-20/F1', 'one', 'open', []], ['FEAT-21/F1', 'one', 'in-progress', ['FEAT-10']], ['FEAT-21/F3', 'three', 'open', []]], label)
    return stderr
  }

  it('les suites de chaque bilan se lisent dans la langue de son chantier [FEAT-62 AC-9]', () => {
    assertFollowUps('français et anglais')
  })

  it('un chantier clos de langue inconnue est signalé sur la sortie d’erreur, et ses suites ne sont pas lues [FEAT-62 AC-4]', () => {
    const cause = [/docs\/work-items\/FEAT-32-x\/spec\.md/, /language/, /["«]\s*de\s*["»]/]
    assertLine(assertFollowUps('--json'), cause)
    const { status, stdout, stderr } = atelierRun(directory, 'follow-ups')
    assert.equal(status, 0, stderr)
    assertLine(stdout, [/FEAT-21\/F3/, /ouverte/])
    assertLine(stderr, cause)
  })

  it('la langue de la configuration, valide ou non, ne change aucune suite [FEAT-62 AC-3, AC-9]', () => {
    for (const language of PROJECT_LANGUAGES) {
      setProjectLanguage(directory, language)
      assertFollowUps(JSON.stringify(language))
    }
  })
})

describe('follow-ups in a pseudo-language', () => {
  const reportOf = (followUps) => `# Report\n\n## 7. [Suites~]\n${followUps}\n`

  // What reading, checking and closing follow-ups must do with any vocabulary, given the functions that do it.
  function assertFollowUpsInPseudoLanguage(functions) {
    const report = reportOf('- F1 : uno\n  - cerró [le~] 2026-12-01 : visto\n- F2 : dos\n  - [Écartée~] [le~] 2026-12-02: no\n- F3 : tres\n  - faite le 2026-12-01 : visto')
    const read = functions.parseFollowUps(report, pseudoVocabulary).map(({ id, details, closure }) => [id, details, closure?.kind ?? null])
    assert.deepEqual(read, [['F1', [], 'done'], ['F2', [], 'dismissed'], ['F3', ['faite le 2026-12-01 : visto'], null]])
    assert.deepEqual(functions.parseFollowUps(frenchReportOf('- F1 : uno'), pseudoVocabulary), [])
    assert.equal(functions.readFollowUpsSection('## [Dette et suites~]\n', pseudoVocabulary).debtAndFollowUps, true)

    assert.deepEqual(functions.reportCloseProblems(report, pseudoVocabulary), [])
    assert.deepEqual(functions.reportCloseProblems(reportOf('[Aucune.~]'), pseudoVocabulary), [])
    assert.notDeepEqual(functions.reportCloseProblems(reportOf('- F1 : uno\n  cerró por TEC-9'), pseudoVocabulary), [])

    for (const [kind, keyword] of [['done', 'cerró'], ['dismissed', '[écartée~]']]) {
      const { line } = functions.closeFollowUp(report, 'F3', { kind, date: DATE, text: 'visto' }, pseudoVocabulary)
      assert.equal(line, `${keyword} [le~] ${DATE} : visto`)
    }
  }
  const functions = { readFollowUpsSection, parseFollowUps, reportCloseProblems, closeFollowUp }

  it('les suites se lisent, se contrôlent et se ferment avec un vocabulaire factice [FEAT-62 AC-15]', () => {
    assertFollowUpsInPseudoLanguage(functions)
  })

  it('un terme français en dur ou une frontière de mot sans accents fait échouer les suites en pseudo-langue [FEAT-62 AC-15]', () => {
    assertFollowUpsInPseudoLanguage(functions) // so that each failure below comes from its fabricated fault
    const faults = {
      'suites lues en français': { parseFollowUps: (text) => parseFollowUps(text, VOCABULARIES.fr) },
      'section lue en français': { readFollowUpsSection: (text) => readFollowUpsSection(text, VOCABULARIES.fr) },
      'bilan contrôlé en français': { reportCloseProblems: (text) => reportCloseProblems(text, VOCABULARIES.fr) },
      'fermeture écrite en français': { closeFollowUp: (text, id, closure) => closeFollowUp(text, id, closure, VOCABULARIES.fr) },
      'mot-clé suivi de \\b': { parseFollowUps: parseFollowUpsWithWordBoundary },
    }
    for (const [label, fault] of Object.entries(faults)) {
      assert.throws(() => assertFollowUpsInPseudoLanguage({ ...functions, ...fault }), { code: 'ERR_ASSERTION' }, label)
    }
  })

  // A closing line is recognized only when a `\b` follows its keyword: the others are left out.
  function parseFollowUpsWithWordBoundary(text, vocabulary) {
    const { done } = vocabulary.followUps.closures
    const recognized = new RegExp(`${escapeRegExp(done)}\\b`)
    return parseFollowUps(text.split('\n').filter((line) => !line.includes(done) || recognized.test(line)).join('\n'), vocabulary)
  }
})
