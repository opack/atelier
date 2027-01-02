import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { setReviewedRefusal } from '../lib/review.mjs'
import { reviewSectionRefusal, reviewTitleScope } from '../lib/review-sections.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { assertLine, atelierOk, atelierRun, atSliceTwo, commitFiles, headOf, reviewTextOf, setHeader, slicedWorkItem, specData, specFileText, tracedSlice, workItemDirectoryOf } from './helpers.mjs'
import { englishPlan, englishReviewTextOf, pseudoVocabulary } from './helpers-language.mjs'
import { listed, threeSlices } from './helpers.mjs'
import { overviewOf } from './helpers-overview.mjs'

// The terms are written in full, never taken from the vocabulary under test.
const DATE = '2026-12-23'

// The ways of writing the space before a colon, applied to a text written with an ordinary space.
const COLONS = [' :', ':', '\u00a0:']
const withColon = (text, colon) => text.replaceAll(' :', colon)

// Slice `slice` of an English work item, implemented and ready to be reviewed.
const englishSlice = (slice, extra = {}) => tracedSlice({ slice, plan: englishPlan, extra: { language: 'en', ...extra } }).directory

function writeReviewText(directory, text) {
  writeFileSync(join(workItemDirectoryOf(directory, 'FEAT-20'), 'review.md'), text)
}

// Asserts that `atelier set-reviewed` is refused, the spec left as it was; returns the message.
function assertRefused(directory, label) {
  const before = specFileText(directory, 'FEAT-20')
  const { status, output } = atelierRun(directory, 'set-reviewed')
  assert.equal(status, 2, `${label}\n${output}`)
  assert.equal(specFileText(directory, 'FEAT-20'), before, label)
  return output
}

describe('review section of the scope under review, in the language of the work item', () => {
  const sliced = (data, reviewText) => ({ ...slicedWorkItem({ language: 'en', ...data }, { plan: englishPlan }), reviewText })
  const single = (reviewText) => ({ ...slicedWorkItem({ language: 'en' }, { plan: null }), reviewText })
  const epic = (reviewText) => ({ ...slicedWorkItem({ language: 'en', epic_delivery: 'whole', branch: 'epic/EPIC-20-x' }, { plan: null, type: 'EPIC', tdd: 'no' }), reviewText })
  // Each scope under review: the work item, its English words, the French ones.
  const scopes = [
    ['tranche 2', (text) => sliced({ slice: '2' }, text), 'slice 2', 'tranche 2'],
    ['revue du chantier', (text) => sliced({ slice: 'work-item', last_slice: '3' }, text), 'work item', 'chantier'],
    ['chantier à tranche unique', single, 'work item', 'chantier'],
    ['revue d’ensemble d’un EPIC', epic, 'overall', 'ensemble'],
  ]

  it('le titre anglais de chaque portée est reconnu, avec ou sans espace avant les deux-points [FEAT-62 AC-5]', () => {
    for (const [label, workItem, scope] of scopes) {
      for (const colon of COLONS) {
        const title = withColon(`Review 1 : ${scope} : ${DATE}`, colon)
        assert.equal(reviewSectionRefusal(workItem(englishReviewTextOf([{ title }]))), null, `${label}, « ${title} »`)
      }
    }
  })

  it('un titre français se lit avec ou sans espace avant les deux-points [FEAT-62 AC-5]', () => {
    for (const colon of COLONS) {
      const title = withColon(`Revue 1 : tranche 2 : ${DATE}`, colon)
      assert.equal(reviewSectionRefusal({ ...slicedWorkItem({ slice: '2' }), reviewText: reviewTextOf([{ title }]) }), null, title)
    }
  })

  it('un titre français, ou une portée française sous un titre anglais, est refusé en citant le titre anglais attendu [FEAT-62 AC-6]', () => {
    for (const [label, workItem, scope, french] of scopes) {
      const whole = reviewSectionRefusal(workItem(englishReviewTextOf([{ title: `Revue 1 : ${french} : ${DATE}` }])))
      assert.ok(whole?.includes(`« ## Review N : ${scope} : <date> »`), `${label}\n${whole}`)
      const scopeOnly = reviewSectionRefusal(workItem(englishReviewTextOf([{ title: `Review 1 : ${french} : ${DATE}` }])))
      assert.match(scopeOnly ?? '', /« ## Review N : <[^>]+> : <date> »/, label)
      for (const expected of ['slice N', 'work item', 'overall']) assert.ok(scopeOnly.includes(expected), `${label} : ${expected}\n${scopeOnly}`)
    }
  })

  it('un titre français est refusé même à côté d’une section anglaise de la portée en cours, en citant le titre anglais attendu [FEAT-62 AC-6]', () => {
    const english = { title: `Review 1 : slice 2 : ${DATE}` }
    const refusalOf = (...sections) => reviewSectionRefusal(sliced({ slice: '2' }, englishReviewTextOf(sections)))
    assert.equal(refusalOf(english), null)
    const refusal = refusalOf(english, { title: `Revue 2 : tranche 2 : ${DATE}` })
    assert.ok(refusal?.includes('« ## Review N : slice 2 : <date> »'), refusal ?? 'aucun refus')
  })

  it('une tranche déclarée sans code et restée vide est refusée en citant la déclaration dans la langue du plan [FEAT-62 AC-5]', () => {
    for (const [language, declaration] of [[{ language: 'en' }, 'Deliverable : no code'], [{}, 'Livrable : sans code']]) {
      const refusal = setReviewedRefusal({
        workItem: slicedWorkItem({ slice: '3', slice_tdd: 'no', ...language }),
        uncommittedCode: [], specUncommitted: false, changedTests: [], sliceDeliveredFiles: [], declaredNoCode: true,
      })
      assert.ok(refusal?.includes(`« ${declaration} »`), refusal)
    }
  })
})

describe('atelier set-reviewed on an English work item', () => {
  it('la revue d’une tranche passe à la suivante avec le TDD que déclare le plan anglais [FEAT-62 AC-5]', () => {
    const directory = englishSlice(2)
    writeReviewText(directory, englishReviewTextOf([{ title: `Review 1 : slice 2 : ${DATE}`, blocking: [['RB1. Point', '`a.mjs`', 'fixed']], discuss: [['None', '', '']] }]))
    atelierOk(directory, 'set-reviewed')
    const { slice, slice_tdd: sliceTdd } = specData(directory, 'FEAT-20')
    assert.deepEqual({ slice, sliceTdd }, { slice: '3', sliceTdd: 'no' })
  })

  it('la revue de la dernière tranche écrit work-item dans l’en-tête slice, comme en français [FEAT-62 AC-5]', () => {
    const directory = englishSlice(3)
    writeReviewText(directory, englishReviewTextOf([{ title: `Review 1 : slice 3 : ${DATE}` }]))
    atelierOk(directory, 'set-reviewed')
    const { slice, last_slice: lastSlice } = specData(directory, 'FEAT-20')
    assert.deepEqual({ slice, lastSlice }, { slice: 'work-item', lastSlice: '3' })
  })

  it('la revue du chantier s’enregistre, puis une revue périmée exige une section dont le « Reviewed commit » est postérieur [FEAT-62 AC-5]', () => {
    const directory = englishSlice('work-item', { last_slice: '3' })
    const reviewed = headOf(directory)
    const first = englishReviewTextOf([{ title: `Review 1: work item: ${DATE}`, commit: reviewed }])
    writeReviewText(directory, first)
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, 'FEAT-20').reviewed_commit, reviewed)

    commitFiles(directory, { 'src/later.mjs': 'export const later = 1\n' }, 'feat: later')
    const second = (line) => `${first}\n## Review 2: work item: ${DATE}\n${line}\n`
    // The label of the other language is not read: the section then gives no reviewed commit.
    writeReviewText(directory, second(`- Commit revu : ${headOf(directory)}`))
    const output = assertRefused(directory, 'libellé français')
    for (const expected of ['« work item »', '« - Reviewed commit : »']) assert.ok(output.includes(expected), output)

    writeReviewText(directory, second(`- Reviewed commit: ${headOf(directory)}`))
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, 'FEAT-20').reviewed_commit, headOf(directory))
  })

  it('un point anglais sans traitement ou un tableau au titre français est refusé en citant les termes anglais [FEAT-62 AC-5, AC-6]', () => {
    const directory = englishSlice(2)
    const reviewWith = (treatment) => englishReviewTextOf([{ title: `Review 1 : slice 2 : ${DATE}`, blocking: [['RB1. Point', '`a.mjs`', treatment]] }])
    writeReviewText(directory, reviewWith(''))
    assertLine(assertRefused(directory, 'sans traitement'), [/RB1\. Point/, /Resolution/, /fixed, test added/])
    writeReviewText(directory, reviewWith('fixed').replace('### Blocking', '### Bloquant'))
    assertLine(assertRefused(directory, 'titre français'), [/Blocking/, /To discuss/])
  })

  it('la revue du chantier propose un sujet de commit dans la langue du chantier : review work item [FEAT-62 AC-5]', () => {
    const directory = englishSlice('work-item', { last_slice: '3' })
    writeReviewText(directory, englishReviewTextOf([{ title: `Review 1 : work item : ${DATE}`, commit: headOf(directory) }]))
    assert.match(atelierOk(directory, 'set-reviewed'), /: \[FEAT-20\] review work item\s*$/)
  })
})

describe('codes of the scope under review, the same in every language', () => {
  const languages = [
    ['fr', {}, threeSlices, reviewTextOf([{ title: `Revue 1 : tranche 3 : ${DATE}` }])],
    ['en', { language: 'en' }, englishPlan, englishReviewTextOf([{ title: `Review 1 : slice 3 : ${DATE}` }])],
  ]
  const scopeOf = (directory) => JSON.parse(atelierOk(directory, 'review-ids', '--json')).scope

  it('la dernière tranche revue, le chantier passe à slice: work-item : étape work-item-review dans list et overview, portée slice N puis work-item dans review-ids [FEAT-62 AC-13, AC-14]', () => {
    for (const [language, header, plan, reviewText] of languages) {
      const { directory } = tracedSlice({ slice: 3, plan, extra: header })
      writeReviewText(directory, reviewText)
      assert.equal(scopeOf(directory), 'slice 3', language)
      atelierOk(directory, 'set-reviewed')
      assert.equal(specData(directory, 'FEAT-20').slice, 'work-item', language)
      assert.equal(scopeOf(directory), 'work-item', language)
      for (const [command, items] of [['list', listed(directory)], ['overview', overviewOf(directory).model.workItems]]) {
        assert.deepEqual(items.map(({ id, step }) => [id, step]), [['FEAT-20', 'work-item-review']], `${command}, ${language}`)
      }
    }
  })
})

describe('review commands on a work item in an unknown language', () => {
  // The language is changed by hand after the signature: only it stops a command otherwise ready.
  function assertUnknownLanguageRefused(directory, command) {
    setHeader(directory, 'FEAT-20', { language: 'de' })
    const before = specFileText(directory, 'FEAT-20')
    const { status, output } = atelierRun(directory, ...command)
    assert.equal(status, 2, `${command.join(' ')}\n${output}`)
    assert.equal(specFileText(directory, 'FEAT-20'), before, command.join(' '))
    assertLine(output, [/spec\.md/, /language/, /["«]\s*de\s*["»]/, /\bfr\b.{1,6}\ben\b/], command.join(' '))
  }

  it('set-reviewed refuse avant toute écriture, en nommant la spec, la valeur et les valeurs admises [FEAT-62 AC-4]', () => {
    const { directory } = tracedSlice({ slice: 2 })
    writeReviewText(directory, reviewTextOf([{ title: `Revue 1 : tranche 2 : ${DATE}`, commit: headOf(directory) }]))
    assertUnknownLanguageRefused(directory, ['set-reviewed'])
  })

  it('record-review refuse de même, pour les tests comme pour l’implémentation [FEAT-62 AC-4]', () => {
    assertUnknownLanguageRefused(atSliceTwo().directory, ['record-review', 'test-reviewer'])
    assertUnknownLanguageRefused(tracedSlice({ slice: 2 }).directory, ['record-review', 'overfit-checker'])
  })

  it('review-ids --json refuse de même [FEAT-62 AC-4]', () => {
    const { directory } = tracedSlice({ slice: 2 })
    writeReviewText(directory, reviewTextOf([{ title: `Revue 1 : tranche 2 : ${DATE}`, commit: headOf(directory) }]))
    assertUnknownLanguageRefused(directory, ['review-ids', '--json'])
  })
})

describe('review section titles in a pseudo-language', () => {
  // What reading a title must do with any vocabulary, given the function that does it.
  function assertTitlesInPseudoLanguage(read) {
    const scopeOf = (title) => read(title, pseudoVocabulary)
    assert.deepEqual(scopeOf(`[Revue~] 1 : [tranche~] 2 : ${DATE}`), { scope: '[tranche~] 2' })
    assert.deepEqual(scopeOf('[Revue~]: [chantier~]'), { scope: '[chantier~]' })
    assert.deepEqual(scopeOf('[Revue~] : [ensemble~]'), { scope: '[ensemble~]' })
    assert.deepEqual(scopeOf('[Revue~] 1 : tranche 2'), { malformed: true })
    assert.equal(scopeOf('Revue 1 : tranche 2'), null)
  }

  it('un titre de section se lit avec un vocabulaire factice, et un terme français en dur fait échouer sa lecture [FEAT-62 AC-15]', () => {
    assertTitlesInPseudoLanguage(reviewTitleScope)
    assert.throws(() => assertTitlesInPseudoLanguage((title) => reviewTitleScope(title, VOCABULARIES.fr)), { code: 'ERR_ASSERTION' })
  })
})
