import assert from 'node:assert/strict'
import { appendFileSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { decisionRecords } from '../lib/decisions.mjs'
import { reopeningRecords, reopeningsOf, workItemReviewRecords } from '../lib/decisions-frozen-tests.mjs'
import { oneOffProofs } from '../lib/decisions-proofs.mjs'
import { slicesBeforeHistory, sliceRecords } from '../lib/decisions-slices.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { assertLine, atelierRun, commitFiles, commitSpec, git, headOf, reviewTextOf, setHeader, workItemDirectoryOf } from './helpers.mjs'
import { commitDocuments, decisionsOf, decisionsRepository, entryOf, inTdd, journalEntry, journalOf, planOfSlices, withoutTdd } from './helpers-decisions.mjs'
import { englishReviewTextOf, pseudoVocabulary } from './helpers-language.mjs'

// `atelier decisions` reads the documents of a work item in its language (FEAT-62). What it does with them is tested
// in the other files of the domain. Contract of the JSON: see helpers-decisions.mjs; in English, the references are
// « slice N », « previous freeze : <hash> » and, composed by the command (no document holds them), « review of the work
// item » and « TDD dropped at signature : slices 1, 2 » (« slice 1 » for a single one).

const ID = 'FEAT-20'
const ONE = 'test/one.test.mjs'
const TWO = 'test/two.test.mjs'
const PROOF = 'test/old.test.mjs › old name is gone'
const FILE = '`src/a.mjs`'

// The terms are written in full, never taken from the vocabulary under test.
const DOCUMENTS = {
  fr: {
    header: {},
    proofs: `\n## Preuves ponctuelles\n- Ancien nom : \`${PROOF}\`\n`,
    amendments: (frozen, refrozen) => `\n## Amendements\n- 2026-01-03 : tests rouverts (gel quitté : ${frozen}) (Claude) : calcul faux\n- 2026-01-03 : tests regelés : ${refrozen}\n`,
    review: (contests) => reviewTextOf([{ title: 'Revue 1 : chantier : 2026-01-10', blocking: [['RB1. Fuite', FILE, 'écarté (Claude, faux positif)'], ['RB2. Panne', FILE, 'corrigé (aaa1111)']], discuss: contests }]),
    contest: 'Contestation de',
    composed: { review: 'revue du chantier', one: 'TDD écarté à la signature : tranche 1', several: 'TDD écarté à la signature : tranches 1, 2' },
    fixed: 'corrigé',
    journal: journalOf(journalEntry('contrôleur', ['OB1 : écarté (Claude, voulu)', 'OB2 : corrigé (bbb2222)']), journalEntry('cache', ['Écarté : un fichier'], { marker: true })),
  },
  en: {
    header: { language: 'en' },
    proofs: `\n## One-off proofs\n- Old name : \`${PROOF}\`\n`,
    amendments: (frozen, refrozen) => `\n## Amendments\n- 2026-01-03 : tests reopened (previous freeze : ${frozen}) (Claude) : wrong total\n- 2026-01-03 : tests refrozen : ${refrozen}\n`,
    review: (contests) => englishReviewTextOf([{ title: 'Review 1 : work item : 2026-01-10', blocking: [['RB1. Leak', FILE, 'dismissed (Claude, false positive)'], ['RB2. Crash', FILE, 'fixed (aaa1111)']], discuss: contests }]),
    contest: 'Challenge to',
    composed: { review: 'review of the work item', one: 'TDD dropped at signature : slice 1', several: 'TDD dropped at signature : slices 1, 2' },
    fixed: 'fixed',
    journal: journalOf(journalEntry('checker', ['OB1 : dismissed (Claude, intended)', 'OB2 : fixed (bbb2222)']), journalEntry('cache', ['Rejected : a file'], { marker: true })),
  },
}

// The plan of two slices in `language`: the first one as `firstSlice`, the second without TDD.
const planIn = (language, firstSlice = inTdd) => `${planOfSlices([firstSlice, withoutTdd('script')], { language })}${DOCUMENTS[language].proofs}`

// Work item in `language` with a decision of each kind: its tests reopened in slice 1 (ONE lost a line), then its slice 2
// without TDD (TWO lost a line). `frozen`: the hash its reopening left.
function repositoryIn(language) {
  const { header, amendments, review, journal } = DOCUMENTS[language]
  const directory = decisionsRepository({ signed: false, drafted: { 'plan.md': planIn(language) } })
  const shortHead = () => git(directory, 'rev-parse', '--short', 'HEAD').trim()
  setHeader(directory, ID, { ...header, status: 'signed', signed_by: 'Test', signed_at: '2026-01-02', slice_tdd: 'yes' })
  commitFiles(directory, { [ONE]: 'line a\nline b\n', [TWO]: 'line c\nline d\n' }, 'test: one')
  const frozen = shortHead()
  commitFiles(directory, { [ONE]: 'line a\n' }, 'test: change')
  appendFileSync(join(workItemDirectoryOf(directory, ID), 'spec.md'), amendments(frozen, shortHead()))
  commitSpec(directory)
  setHeader(directory, ID, { slice: '2', slice_base: headOf(directory), slice_tdd: 'no' })
  commitFiles(directory, { 'src/two.mjs': 'export const two = 2\n', [TWO]: 'line c\n' }, 'feat: two')
  commitDocuments(directory, 5, { 'review.md': review([]), 'decisions.md': journal })
  return { directory, frozen }
}

// The rows of review.md that contest `references`, from RD20, and the ids of those that contest `reference`.
const contestRows = (language, references) => references.map((reference, index) => [`RD${index + 20}. ${DOCUMENTS[language].contest} ${reference} : redo`, FILE, `${DOCUMENTS[language].fixed} (ccc3333)`])
const contestedOnce = (references) => (reference) => [`RD${references.indexOf(reference) + 20}`]

describe('atelier decisions: the documents of an English work item', () => {
  it('chaque décision y figure sous sa référence anglaise, sans autre défaut que la preuve que rien ne cite, et les points corrigés n’y figurent pas [FEAT-62 AC-5]', () => {
    const { directory, frozen } = repositoryIn('en')
    const { entries, unmarkedCount } = decisionsOf(directory)
    const reopening = `previous freeze : ${frozen}`
    const expected = [[1, 'OB1'], [1, 'RB1'], [2, reopening], [2, 'slice 2'], [3, 'slice 2'], [4, '2026-01-05 : cache'], [4, PROOF]]
    assert.deepEqual(entries.map(({ category, reference }) => [category, reference]).sort(), expected)
    for (const { reference, problems } of entries) {
      if (reference === PROOF) assert.match(problems.join('\n'), /non marqué Claude/)
      else assert.deepEqual(problems, [], reference)
    }
    const [reopened, slice] = entries.filter(({ category }) => category === 2)
    for (const text of ['wrong total', ONE]) assert.ok(reopened.reason.includes(text), reopened.reason)
    assert.ok(!reopened.reason.includes(TWO), `perdu après le regel : ${reopened.reason}`)
    for (const text of ['script', TWO]) assert.ok(slice.reason.includes(text), slice.reason)
    assert.equal(unmarkedCount, 1)
  })

  it('chaque entrée se conteste par « Challenge to » et sa référence [FEAT-62 AC-5]', () => {
    const { directory } = repositoryIn('en')
    const references = [...new Set(decisionsOf(directory).entries.map(({ reference }) => reference))]
    commitDocuments(directory, 6, { 'review.md': DOCUMENTS.en.review(contestRows('en', references)) })
    const { entries } = decisionsOf(directory)
    assert.deepEqual(entries.map(({ contestedBy }) => contestedBy), entries.map(({ reference }) => contestedOnce(references)(reference)))
  })

  it('un titre ou un traitement qui n’est pas écrit en anglais est signalé, jamais omis ; une raison absente cite la colonne anglaise à remplir [FEAT-62 AC-6]', () => {
    const { directory } = repositoryIn('en')
    const review = englishReviewTextOf([{ title: 'Review 1 : work item : 2026-01-10', blocking: [['RB1. Leak', FILE, 'dismissed (Claude, false positive)']], discuss: [['RD1. Name', FILE, 'écarté (Claude, lisible)']] }])
    commitDocuments(directory, 6, {
      'review.md': review.replace('### Blocking', '### Bloquant'),
      'plan.md': planOfSlices([inTdd, withoutTdd()], { language: 'en' }),
    })
    const decisions = decisionsOf(directory)
    // The title of the table is shown in place of the points it hides.
    assert.equal(entryOf(decisions, 'Bloquant').category, 1)
    assert.match(entryOf(decisions, 'Bloquant').problems.join('\n'), /illisible/)
    assert.match(entryOf(decisions, 'RD1').problems.join('\n'), /traitement.*écarté/)
    const slice = decisions.entries.find(({ category }) => category === 3)
    assert.match(slice.problems.join('\n'), /raison.*« Detail »/, 'colonne anglaise attendue')
  })
})

describe('atelier decisions: the references that no document holds', () => {
  for (const language of ['en', 'fr']) {
    it(`sans TDD à la signature, la revue du chantier et les tranches groupées ont une référence dans la langue du chantier, et se contestent par elle quelle que soit l’espace avant les deux-points, chantier ${language} [FEAT-62 AC-5]`, () => {
      const { header, composed, review } = DOCUMENTS[language]
      const directory = decisionsRepository({ signed: false, drafted: { 'plan.md': planIn(language, withoutTdd()) } })
      // The other entries come from the review and the plan.
      const shown = (key) => decisionsOf(directory).entries.filter(({ category }) => [2, 3].includes(category)).map((entry) => entry[key])
      setHeader(directory, ID, { ...header, status: 'signed', signed_by: 'Test', signed_at: '2026-01-02', tdd: 'no', slice_tdd: 'no' })
      commitFiles(directory, { 'src/one.mjs': 'export const one = 1\n', [ONE]: 'line a\nline b\n' }, 'feat: one')
      assert.deepEqual(shown('reference'), [composed.one], 'une seule tranche')
      setHeader(directory, ID, { slice: '2', slice_base: headOf(directory), slice_tdd: 'no' })
      commitFiles(directory, { 'src/two.mjs': 'export const two = 2\n' }, 'feat: two')
      setHeader(directory, ID, { slice: 'work-item', last_slice: '2', slice_base: headOf(directory), slice_tdd: '' })
      commitFiles(directory, { [ONE]: 'line a\n' }, 'fix: review')
      const references = [composed.review, composed.several]
      assert.deepEqual(shown('reference'), references)
      for (const [index, colon] of [' :', ':', '\u00a0:'].entries()) {
        commitDocuments(directory, 5 + index, { 'review.md': review(contestRows(language, references)).replaceAll(' :', colon) })
        assert.deepEqual(shown('contestedBy'), references.map(contestedOnce(references)), JSON.stringify(colon))
      }
    })
  }
})

describe('atelier decisions: the space before a colon', () => {
  for (const language of ['en', 'fr']) {
    it(`le dossier est le même sans espace ou avec une espace insécable avant les deux-points, contestations comprises, chantier ${language} [FEAT-62 AC-5]`, () => {
      const { directory } = repositoryIn(language)
      const references = [...new Set(decisionsOf(directory).entries.map(({ reference }) => reference))]
      commitDocuments(directory, 6, { 'review.md': DOCUMENTS[language].review(contestRows(language, references)) })
      // The reasons quote the documents: only the space before their colons may differ.
      const dossier = () => decisionsOf(directory).entries.map(({ category, reference, reason, problems, contestedBy }) => ({ category, reference, reason: reason.replace(/\s:/g, ':'), problems, contestedBy }))
      const expected = dossier()
      for (const { reference, contestedBy } of expected) assert.deepEqual(contestedBy, contestedOnce(references)(reference), `témoin : ${reference}`)
      const names = ['spec.md', 'plan.md', 'review.md', 'decisions.md']
      const written = names.map((name) => [name, readFileSync(join(workItemDirectoryOf(directory, ID), name), 'utf8')])
      for (const [index, colon] of [':', '\u00a0:'].entries()) {
        commitDocuments(directory, 7 + index, Object.fromEntries(written.map(([name, text]) => [name, text.replaceAll(' :', colon)])))
        assert.deepEqual(dossier(), expected, JSON.stringify(colon))
      }
    })
  }
})

describe('atelier decisions: an unreadable work item', () => {
  it('langue inconnue ou vide, ou valeur de slice inconnue : refuse sans rendre de dossier, en nommant la spec, la clé, la valeur et les valeurs admises [FEAT-62 AC-4]', () => {
    for (const [key, value, accepted] of [['language', 'de', /\bfr\b.{1,6}\ben\b/], ['language', '', /\bfr\b.{1,6}\ben\b/], ['slice', 'chantier', /\bwork-item\b/]]) {
      const directory = decisionsRepository()
      setHeader(directory, ID, { [key]: value })
      for (const options of [[], ['--json']]) {
        const label = [`${key}: ${value}`, ...options].join(' ')
        const { status, stdout, stderr } = atelierRun(directory, 'decisions', ...options)
        assert.equal(status, 2, `${label}\n${stdout}${stderr}`)
        assert.equal(stdout, '', label)
        assertLine(stderr, [/FEAT-20-x\/spec\.md/, new RegExp(`« ${key} »`), new RegExp(`"${value}"`), accepted], label)
      }
    }
  })
})

describe('decisions in a pseudo-language', () => {
  const CONFIGURATION = ['| [Champ~] | [Valeur~] | [Détail~] |', '|---|---|---|', '| [AC couverts~] | AC-1 | |']
  const PLAN = [
    '# x', '', '## [Tranches~]',
    '### 1. Uno', ...CONFIGURATION, '| [TDD~] | [non~] | medida |',
    '### 2. Dos', ...CONFIGURATION, '| [TDD~] | [non~] | |',
    '### 3. Tres', ...CONFIGURATION, '| [TDD~] | sí | |',
    '', '## [Preuves ponctuelles~]', '- Uno : `test/a.test.mjs › uno`', '- Dos : `test/a.test.mjs › dos`', '',
  ].join('\n')
  const SPEC = [
    '# x', '', '## [Amendements~]',
    '- 2026-01-03 : [tests rouverts~] ([gel quitté~] : abc1234) ([Claude~]) : x',
    '- 2026-01-03 : [tests regelés~] : def5678',
    '- 2026-01-04: [tests rouverts~] ([gel quitté~]: 1234567): y', '',
  ].join('\n')
  const REVIEW = [
    '# x', '', '## [Revue~] 1 : [chantier~]', '',
    '### [Bloquant~]', '| [Point~] | [Fichier~] | [Traitement~] |', '|---|---|---|',
    '| RB1. Uno | a | [écarté~] ([Claude~], x) |', '| RB2. Dos | a | corrigió (abc1234) |', '',
    '### [À discuter~]', '| [Point~] | [Fichier~] | [Traitement~] |', '|---|---|---|',
    '| RD1. Tres | a | [test ajouté~] |', '| RD2. [Contestation de~] RB1 : x | a | [reporté~] |', '',
  ].join('\n')
  const JOURNAL = [
    '# x', '', '## 2026-01-05 ([Claude~]) : cuatro', '- `test/a.test.mjs › uno`', '',
    '## 2026-01-05 : cinco', '- OB1 : corrigió', '- OB2 : [écarté~] ([Claude~], x)', '- OB3 : écarté ([Claude~], x)', '',
  ].join('\n')

  // What reading the documents must do with any vocabulary, given the functions that do it.
  function assertDecisionsInPseudoLanguage(functions) {
    const proofs = functions.oneOffProofs(PLAN, '', pseudoVocabulary)
    assert.deepEqual([proofs.file, proofs.proofs.map(({ reference }) => reference)], ['plan.md', ['test/a.test.mjs › uno', 'test/a.test.mjs › dos']])
    assert.equal(functions.oneOffProofs('# x\n\n## Tranches\n', PLAN, pseudoVocabulary).file, 'spec.md', 'plan sans section des tranches')

    const reopenings = functions.reopeningsOf(SPEC, pseudoVocabulary)
    assert.deepEqual(reopenings.map(({ leftFreeze, refrozen, marked }) => [leftFreeze, refrozen, marked]), [['abc1234', 'def5678', true], ['1234567', null, false]])
    const frozenTests = functions.reopeningRecords(reopenings.map((reopening) => ({ ...reopening, unknown: true, lost: [] })), pseudoVocabulary)
    assert.deepEqual(frozenTests.map(({ reference, problems }) => [reference, problems.length]), [['[gel quitté~] : abc1234', 1], ['[gel quitté~] : 1234567', 2]])
    assert.ok(frozenTests[1].problems[0].includes('([Claude~])'), frozenTests[1].problems[0])

    assert.deepEqual(functions.slicesBeforeHistory([{ slice: '3' }], PLAN, pseudoVocabulary).map(({ number }) => number), [1, 2])
    const slices = functions.sliceRecords({ slices: [1, 2].map((number) => ({ number, unknown: false, lost: [] })), planText: PLAN, signedWithoutTdd: false, signatureLine: 1 }, pseudoVocabulary)
    assert.deepEqual(slices.map(({ reference, reason, lines }) => [reference, reason, lines]), [['[tranche~] 1', 'medida', [8]], ['[tranche~] 2', '', [13]]], 'lignes « TDD » du plan')
    assert.deepEqual(slices[0].problems, [])
    assert.ok(slices[1].problems.join('\n').includes('« [Détail~] »'), slices[1].problems.join('\n'))

    // The references that no document holds: which terms compose them is free, but none is written out of the vocabulary.
    const [review] = functions.workItemReviewRecords([{ file: 'test/a.test.mjs' }], pseudoVocabulary)
    const grouped = [[1], [1, 2]].map((numbers) => functions.sliceRecords({ slices: numbers.map((number) => ({ number, unknown: false, lost: [] })), planText: PLAN, signedWithoutTdd: true, signatureLine: 1 }, pseudoVocabulary)[0])
    for (const { reference } of [review, ...grouped]) {
      assert.match(reference, /\[[^\]]+~\]/)
      assert.match(reference.replace(/\[[^\]]+~\]/g, ''), /^[\s:,\d]*$/, `terme hors du vocabulaire : ${reference}`)
    }

    const { records, unmarkedCount } = functions.decisionRecords({ reviewText: REVIEW, decisionsText: JOURNAL, signedDecisionsText: null, frozenTests: [], slices: [], proofs }, pseudoVocabulary)
    assert.deepEqual(records.map(({ category, reference, problems, contestedBy }) => [category, reference, problems.length, contestedBy]).sort(), [
      [1, 'OB2', 0, []],
      [1, 'OB3', 1, []],
      [1, 'RB1', 0, ['RD2']],
      [4, '2026-01-05 : cuatro', 0, []],
      [4, 'RD2', 1, []],
      [4, 'test/a.test.mjs › dos', 1, []],
    ])
    assert.equal(unmarkedCount, 1)
  }
  const functions = { decisionRecords, oneOffProofs, reopeningRecords, reopeningsOf, slicesBeforeHistory, sliceRecords, workItemReviewRecords }

  it('la revue, decisions.md, le plan et les réouvertures se lisent avec un vocabulaire factice [FEAT-62 AC-15]', () => {
    assertDecisionsInPseudoLanguage(functions)
  })

  it('un terme français en dur dans une seule de ces fonctions fait échouer la lecture en pseudo-langue [FEAT-62 AC-15]', () => {
    assertDecisionsInPseudoLanguage(functions) // so that each failure below comes from its fabricated fault
    for (const [name, read] of Object.entries(functions)) {
      const inFrench = (...values) => read(...values.slice(0, -1), VOCABULARIES.fr)
      assert.throws(() => assertDecisionsInPseudoLanguage({ ...functions, [name]: inFrench }), { code: 'ERR_ASSERTION' }, name)
    }
  })
})
