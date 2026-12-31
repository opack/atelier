import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { isRefreeze, lastPendingReopening, refreezeTestsEntry, reopenTestsEntry, reopeningStartOf } from '../lib/tdd.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { atSliceTwo, atelierOk, atelierRun, commitFiles, commitSpec, git, setHeader, specData, specFileText, workItemDirectoryOf } from './helpers.mjs'
import { pseudoVocabulary } from './helpers-language.mjs'
import { entriesOfToday } from './helpers-move.mjs'

// The terms are written in full, never taken from the vocabulary under test.
const ENGLISH_PLAN = `# Plan : FEAT-20

## Slices
1. One — ACs covered : AC-1 — TDD : yes — Supervision : full
2. Two — ACs covered : AC-2 — TDD : yes — Supervision : full
3. Three — ACs covered : AC-3 — TDD : yes — Supervision : full
`
const DATE = '2026-12-10'

// The ways of writing the space before a colon, applied to a text written with an ordinary space.
const COLONS = [' :', ':', '\u00a0:']
const withColon = (text, colon) => text.replaceAll(' :', colon)

const englishSliceTwo = () => atSliceTwo({ plan: ENGLISH_PLAN, header: { language: 'en' } })
const phaseOf = (directory) => JSON.parse(atelierOk(directory, 'status', '--json')).workItem.testDrivenPhase

// The amendments section of the spec, which must be the only one: its lines, the date of each entry as `DATE`.
function amendmentLines(directory) {
  const [, ...sections] = specFileText(directory, 'FEAT-20').split(/^(?=## Amend)/m)
  assert.equal(sections.length, 1, sections.join('\n'))
  return sections[0].trim().split('\n').map((line) => line.replace(/^- \d{4}-\d{2}-\d{2} /, '- DATE '))
}

// Commits `files` as the reviewed tests of the slice, then freezes them: the short hash of their commit.
function freeze(directory, files) {
  atelierOk(directory, 'record-review', 'test-reviewer')
  commitFiles(directory, files, 'test: slice')
  const commit = git(directory, 'rev-parse', '--short', 'HEAD').trim()
  atelierOk(directory, 'freeze-tests')
  commitSpec(directory)
  return commit
}

describe('amendment entries of the tests written in the language of the spec', () => {
  it('la réouverture, marquée ou non, et le regel s’écrivent en anglais [FEAT-62 AC-5]', () => {
    assert.equal(reopenTestsEntry(DATE, 'abc1234', 'missing case', {}, VOCABULARIES.en), `${DATE} : tests reopened (previous freeze : abc1234) : missing case`)
    assert.equal(reopenTestsEntry(DATE, 'abc1234', 'missing case', { ai: true }, VOCABULARIES.en), `${DATE} : tests reopened (previous freeze : abc1234) (Claude) : missing case`)
    assert.equal(refreezeTestsEntry(DATE, 'def5678', VOCABULARIES.en), `${DATE} : tests refrozen : def5678`)
  })
})

describe('pending reopening read in the language of the spec', () => {
  const languages = [
    [VOCABULARIES.en, 'tests reopened (previous freeze : abc1234) (Claude) : missing case', 'tests refrozen : def5678'],
    [VOCABULARIES.fr, 'tests rouverts (gel quitté : abc1234) (Claude) : cas oublié', 'tests regelés : def5678'],
  ]

  it('la réouverture en cours et son gel quitté se lisent avec ou sans espace avant les deux-points, en anglais comme en français [FEAT-62 AC-5]', () => {
    for (const [vocabulary, reopened, refrozen] of languages) {
      for (const colon of COLONS) {
        const [reopening, refreeze] = [reopened, refrozen].map((entry) => withColon(`- ${DATE} : ${entry}`, colon))
        assert.equal(lastPendingReopening([reopening], vocabulary), reopening, reopening)
        assert.equal(reopeningStartOf([reopening], vocabulary), 'abc1234', reopening)
        assert.equal(isRefreeze([reopening], vocabulary), true, reopening)
        assert.equal(isRefreeze([reopening, refreeze], vocabulary), false, refreeze)
        assert.equal(reopeningStartOf([reopening, refreeze], vocabulary), null, refreeze)
      }
    }
  })
})

describe('tests of an English work item reopened, frozen and left out of TDD', () => {
  it('en tranche 2, la réouverture puis le regel sont tracés en anglais, et le regel accepte les tests modifiés [FEAT-62 AC-5]', () => {
    const { directory, base } = englishSliceTwo()
    atelierOk(directory, 'reopen-tests', 'wrong test')
    const reopened = `- DATE : tests reopened (previous freeze : ${base}) : wrong test`
    assert.deepEqual(amendmentLines(directory), ['## Amendments', reopened])
    commitSpec(directory)

    for (const command of [['reopen-tests', 'again'], ['set-tdd', 'no', 'nothing to test']]) {
      const { status, output } = atelierRun(directory, ...command)
      assert.equal(status, 2, `${command[0]}\n${output}`)
      assert.match(output, /rouverts/, command[0])
    }

    const commit = freeze(directory, { 'test/one.test.mjs': 'ligne a\nligne B\nligne c\n' })
    assert.deepEqual(amendmentLines(directory), ['## Amendments', reopened, `- DATE : tests refrozen : ${commit}`])
    assert.equal(phaseOf(directory), 'implementing')
  })

  it('un gel sans fichier de test dans le dernier commit cite la déclaration sans TDD du plan anglais [FEAT-62 AC-5]', () => {
    const { directory } = englishSliceTwo()
    atelierOk(directory, 'record-review', 'test-reviewer')
    commitFiles(directory, { 'site/page.md': 'text\n' }, 'docs: page')
    const { status, output } = atelierRun(directory, 'freeze-tests')
    assert.equal(status, 2, output)
    assert.match(output, /aucun fichier de test.*« TDD : no »/)
  })

  it('en revue d’ensemble, la réouverture rend la phase d’écriture des tests, et l’en-tête slice garde la valeur chantier [FEAT-62 AC-5]', () => {
    const { directory } = englishSliceTwo()
    setHeader(directory, 'FEAT-20', { tests_commit: 'abc1234' }) // the freeze of a slice in TDD, kept in the history
    setHeader(directory, 'FEAT-20', { slice: 'work-item', last_slice: '3', tests_commit: '' })
    assert.equal(phaseOf(directory), 'none')
    atelierOk(directory, 'reopen-tests', 'missing case')
    commitSpec(directory)
    assert.equal(phaseOf(directory), 'writing-tests')
    freeze(directory, { 'test/forgotten.test.mjs': 'missing case\n' })
    assert.equal(phaseOf(directory), 'implementing')
    assert.equal(specData(directory, 'FEAT-20').slice, 'work-item')
  })
})

describe('amendment entries of the tests in a pseudo-language', () => {
  // What writing then reading the entries must do with any vocabulary, given the functions that do it.
  function assertEntriesInPseudoLanguage(functions) {
    const reopening = functions.reopenTestsEntry(DATE, 'abc1234', 'x', { ai: true }, pseudoVocabulary)
    assert.equal(reopening, `${DATE} : [tests rouverts~] ([gel quitté~] : abc1234) ([Claude~]) : x`)
    const refreeze = functions.refreezeTestsEntry(DATE, 'def5678', pseudoVocabulary)
    assert.equal(refreeze, `${DATE} : [tests regelés~] : def5678`)
    assert.equal(functions.lastPendingReopening([reopening], pseudoVocabulary), reopening)
    assert.equal(functions.reopeningStartOf([reopening], pseudoVocabulary), 'abc1234')
    assert.equal(functions.isRefreeze([reopening], pseudoVocabulary), true)
    assert.equal(functions.isRefreeze([reopening, refreeze], pseudoVocabulary), false)
  }
  const functions = { reopenTestsEntry, refreezeTestsEntry, lastPendingReopening, reopeningStartOf, isRefreeze }

  it('les entrées de réouverture et de regel s’écrivent et se lisent avec un vocabulaire factice [FEAT-62 AC-15]', () => {
    assertEntriesInPseudoLanguage(functions)
  })

  it('un terme français en dur dans une seule de ces fonctions fait échouer l’écriture ou la lecture en pseudo-langue [FEAT-62 AC-15]', () => {
    assertEntriesInPseudoLanguage(functions) // so that each failure below comes from its fabricated fault
    const faults = {
      reopenTestsEntry: (date, commit, reason, options) => reopenTestsEntry(date, commit, reason, options, VOCABULARIES.fr),
      refreezeTestsEntry: (date, commit) => refreezeTestsEntry(date, commit, VOCABULARIES.fr),
      lastPendingReopening: (entries) => lastPendingReopening(entries, VOCABULARIES.fr),
      reopeningStartOf: (entries) => reopeningStartOf(entries, VOCABULARIES.fr),
      isRefreeze: (entries) => isRefreeze(entries, VOCABULARIES.fr),
    }
    for (const [name, fault] of Object.entries(faults)) {
      assert.throws(() => assertEntriesInPseudoLanguage({ ...functions, [name]: fault }), { code: 'ERR_ASSERTION' }, name)
    }
  })
})

describe('entry of decisions.md for a change of TDD, in the language of the work item', () => {
  it('set-tdd inscrit en anglais le TDD de la tranche en cours, marqué ou non [FEAT-147 AC-11]', () => {
    for (const [before, value, change, ai, marker] of [['yes', 'no', 'disabled', [], ''], ['yes', 'no', 'disabled', ['--ai'], ' (Claude)'], ['no', 'yes', 'enabled', [], '']]) {
      const { directory } = atSliceTwo({ plan: ENGLISH_PLAN, header: { language: 'en', slice_tdd: before } })
      atelierOk(directory, 'set-tdd', ...ai, value, 'visual rendering')
      const path = join(workItemDirectoryOf(directory, 'FEAT-20'), 'decisions.md')
      const [entry = '', ...others] = existsSync(path) ? entriesOfToday(readFileSync(path, 'utf8')) : []
      assert.deepEqual(others, [])
      const lines = entry.trim().split('\n').map((line) => line.replace(/^## \d{4}-\d{2}-\d{2}/, '## DATE'))
      assert.deepEqual(lines, [`## DATE${marker} : TDD of slice 2 : ${change}`, '- Reason : visual rendering'])
    }
  })
})
