import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { adrCloseProblems } from '../lib/adr.mjs'
import { DEFAULT_CONFIG, escapeRegExp } from '../lib/common.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { assertLine, atelierOk, atelierRun, commitFiles, headOf, makeSlicedRepository, setHeader, specData, specFileText } from './helpers.mjs'
import { adrText } from './helpers-adr.mjs'
import { englishPlan, englishReportOf, englishReviewTextOf, pseudoVocabulary } from './helpers-language.mjs'

// Closing a work item in the language of its documents. The terms are written in full, never taken from the
// vocabulary under test.
const DATE = '2026-12-23'

// The ways of writing the space before a colon, applied to a text written with an ordinary space.
const COLONS = [' :', ':', '\u00a0:']
const withColon = (text, colon) => text.replaceAll(' :', colon)

// A decisions.md with one entry, whose scope line is `line`.
const decisionsWith = (line) => `# Decisions : FEAT-20 Example\n\n## ${DATE} : naming rule\n- Context : a question.\n${line}\n`

describe('scope lines of decisions.md read in the language of the work item', () => {
  // The problems of an entry with this scope line, ADR 0001 being accepted.
  const problemsOf = (line, vocabulary) => adrCloseProblems({
    folder: 'docs/work-items/FEAT-20-x/adr', paths: ['docs/adr/0001-one.md'], decisionsText: decisionsWith(line), config: DEFAULT_CONFIG,
  }, vocabulary)

  it('une portée projet anglaise exige un ADR décidé, avec ou sans espace avant les deux-points [FEAT-62 AC-5]', () => {
    for (const colon of COLONS) {
      const problems = (line) => problemsOf(withColon(line, colon), VOCABULARIES.en)
      assert.deepEqual(problems('- Scope : project, ADR 0001'), [], JSON.stringify(colon))
      assert.deepEqual(problems('- Scope : work item'), [], JSON.stringify(colon))
      const undecided = problems('- Scope : project, ADR 0099')
      assert.equal(undecided.length, 1, JSON.stringify(colon))
      for (const expected of ['naming rule', '0099']) assert.ok(undecided[0].includes(expected), undecided[0])
      const unnumbered = problems('- Scope : project')
      assert.equal(unnumbered.length, 1, JSON.stringify(colon))
      for (const expected of ['naming rule', '« project »']) assert.ok(unnumbered[0].includes(expected), unnumbered[0])
    }
  })

  // Asserts that the scope line is refused in an English decisions.md, the entry named and the English line cited.
  function assertFrenchScopeRefused(line) {
    const problems = problemsOf(line, VOCABULARIES.en)
    assert.ok(problems.some((problem) => problem.includes('naming rule') && problem.includes('Scope : project')), `${line}\n${problems.join('\n') || 'aucun problème'}`)
  }

  it('une portée projet écrite en français dans un decisions.md anglais est signalée en citant la ligne anglaise attendue, même si son ADR est accepté [FEAT-62 AC-6]', () => {
    for (const line of ['- Portée : projet', '- Portée: projet', '- Portée : projet, ADR 0001', '- Portée : projet, ADR 0099']) assertFrenchScopeRefused(line)
  })

  it('une portée projet traduite à moitié est signalée de même [FEAT-62 AC-6]', () => {
    for (const line of ['- Scope : projet, ADR 0099', '- Portée : project, ADR 0099']) assertFrenchScopeRefused(line)
  })

  // What reading a scope line must do with any vocabulary, given the function that does it.
  function assertScopeInPseudoLanguage(read) {
    assert.deepEqual(read('- [Portée~] : aquí, [ADR~] 0001', pseudoVocabulary), [])
    assert.equal(read('- [Portée~]: aquí, [ADR~] 0099', pseudoVocabulary).length, 1)
    assert.equal(read('- [Portée~] : aquí', pseudoVocabulary).length, 1)
  }

  it('une ligne de portée se lit avec un vocabulaire factice ; un terme français en dur ou une frontière de mot sans accents fait échouer sa lecture [FEAT-62 AC-15]', () => {
    assertScopeInPseudoLanguage(problemsOf)
    assert.throws(() => assertScopeInPseudoLanguage((line) => problemsOf(line, VOCABULARIES.fr)), { code: 'ERR_ASSERTION' })
    // The scope is recognized only when a `\b` follows its keyword.
    const withWordBoundary = (line, vocabulary) => (new RegExp(`${escapeRegExp(vocabulary.adr.scope.project)}\\b`).test(line) ? problemsOf(line, vocabulary) : [])
    assert.throws(() => assertScopeInPseudoLanguage(withWordBoundary), { code: 'ERR_ASSERTION' })
  })
})

describe('closing an English work item', () => {
  const folder = 'docs/work-items/FEAT-20-x'
  const review = englishReviewTextOf([{ title: `Review 1 : work item : ${DATE}`, blocking: [['RB1. Point', '`src/a.mjs`', 'fixed']], discuss: [['None', '', '']] }])
  const documents = {
    [`${folder}/review.md`]: review,
    [`${folder}/report.md`]: englishReportOf('- F1 : first\n  - done on 2026-12-01: checked\n- F2 : second'),
    [`${folder}/decisions.md`]: decisionsWith('- Scope : project, ADR 0001'),
  }

  // FEAT-20 in English, its work item review recorded, every document committed: ready to be closed.
  function closable() {
    const directory = makeSlicedRepository({ plan: englishPlan, tdd: 'no', header: { language: 'en' } })
    commitFiles(directory, { 'src/a.mjs': 'code\n', 'docs/adr/0001-one.md': adrText('0001'), ...documents }, 'feat: a')
    setHeader(directory, 'FEAT-20', { slice: 'work-item', last_slice: '3', reviewed_commit: headOf(directory) })
    return directory
  }

  it('close-check puis set-status done aboutissent avec des documents aux titres et mots-clés anglais [FEAT-62 AC-5]', () => {
    const directory = closable()
    atelierOk(directory, 'close-check')
    atelierOk(directory, 'set-status', 'done')
    assert.equal(specData(directory, 'FEAT-20').status, 'done')
  })

  it('un terme français dans le bilan, decisions.md ou la revue bloque la clôture, en citant le terme anglais attendu [FEAT-62 AC-6]', () => {
    const directory = closable()
    const cases = [
      ['report.md', '## 7. Follow-ups', '## 7. Suites', [/report\.md/, /« Follow-ups »/]],
      ['decisions.md', '- Scope : project', '- Portée : projet', [/decisions\.md/, /naming rule/, /Scope : project/]],
      ['review.md', '| fixed |', '| corrigé |', [/review\.md/, /RB1/, /fixed, test added/]],
    ]
    for (const [name, english, french, expected] of cases) {
      const path = `${folder}/${name}`
      assert.ok(documents[path].includes(english), name)
      commitFiles(directory, { [path]: documents[path].replace(english, french) }, 'docs: french')
      const { status, output } = atelierRun(directory, 'set-status', 'done')
      assert.equal(status, 2, `${name}\n${output}`)
      assertLine(output, expected, name)
      assert.equal(output.split('\n').filter((line) => line.startsWith('- ')).length, 1, `${name} : seul problème\n${output}`)
      // Only the ADR rule blocks: the conclusion must not ask for another review.
      if (name === 'decisions.md') {
        assert.match(output, /atelier close-check/, output)
        assert.doesNotMatch(output, /\/atelier:review/, output)
      }
      assert.equal(specData(directory, 'FEAT-20').status, 'signed', name)
      commitFiles(directory, { [path]: documents[path] }, 'docs: english')
    }
  })

  it('close-check et set-status done refusent une langue inconnue, en nommant la spec, la valeur et les valeurs admises [FEAT-62 AC-4]', () => {
    const directory = closable()
    setHeader(directory, 'FEAT-20', { language: 'de' })
    const before = specFileText(directory, 'FEAT-20')
    for (const command of [['close-check'], ['set-status', 'done']]) {
      const { status, output } = atelierRun(directory, ...command)
      assert.equal(status, 2, `${command.join(' ')}\n${output}`)
      assertLine(output, [/FEAT-20-x\/spec\.md/, /language/, /["«]\s*de\s*["»]/, /\bfr\b.{1,6}\ben\b/], command.join(' '))
      assert.equal(specFileText(directory, 'FEAT-20'), before, command.join(' '))
    }
  })
})
