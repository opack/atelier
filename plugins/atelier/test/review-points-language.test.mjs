import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { escapeRegExp } from '../lib/common.mjs'
import { isPostponedToSlice, isTreatment, nextReviewIds, parseReviewPoints, reviewPointProblems } from '../lib/review-points.mjs'
import { reviewValidation } from '../lib/review-points-validation.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { atelierOk, commitFiles, makeSlicedRepository, reviewTextOf, slicedWorkItem } from './helpers.mjs'
import { englishPlan, englishReviewTextOf, pseudoVocabulary } from './helpers-language.mjs'

// The terms are written in full, never taken from the vocabulary under test.
const ENGLISH_TREATMENTS = ['fixed', 'test added', 'spec amended', 'accepted exception', 'dismissed', 'postponed', 'reclassified', 'not applicable']
const FRENCH_TREATMENTS = ['corrigé', 'test ajouté', 'spec amendée', 'exception acceptée', 'écarté', 'reporté', 'requalifié', 'sans objet']
const DATE = '2026-12-23'
const FILE = '`a.mjs`'

const problemsOf = (text, options = {}, vocabulary = VOCABULARIES.en) => reviewPointProblems(parseReviewPoints(text, vocabulary), options, vocabulary)
const rowsOf = (text, vocabulary) => parseReviewPoints(text, vocabulary).sections.flatMap((section) => section.rows)

// Two reviews without any problem: every way of writing a point and every treatment that closes one.
const TREATED_REVIEW = englishReviewTextOf([
  {
    title: `Review 1 : slice 1 : ${DATE}`,
    blocking: [['RB1. Open, then fixed', FILE, '']],
    discuss: [
      ['RD1. More serious', FILE, 'reclassified (RB2)'],
      ['RD2. Test', FILE, 'test added (abc1234)'],
      ['RD3. Spec', FILE, 'Spec amended'],
      ['RD4. Exception', FILE, 'accepted exception (cost)'],
      ['RD5. Duplicate', FILE, 'dismissed: duplicate'],
      ['RD6. Later', FILE, 'postponed (FEAT-90)'],
      ['RD7. Code removed', FILE, 'not applicable'],
    ],
  },
  { title: `Review 2 : slice 1 : ${DATE}`, blocking: [['RB1 (carried over). Open, then fixed', FILE, 'fixed (abc1234)'], ['RB2 (ex-RD1). More serious', FILE, 'Fixed']], discuss: [['None', '', '']] },
])

describe('review points read in the language of the review', () => {
  it('une revue anglaise se lit avec ses titres, colonnes, marqueurs et traitements anglais, sans problème [FEAT-62 AC-5]', () => {
    const { sections } = parseReviewPoints(TREATED_REVIEW, VOCABULARIES.en)
    assert.deepEqual(sections.map(({ commit, rows, nearTables, strays }) => ({ commit, rows: rows.length, nearTables, strays })), [
      { commit: 'abc1234', rows: 8, nearTables: [], strays: [] },
      { commit: 'abc1234', rows: 2, nearTables: [], strays: [] },
    ])
    assert.deepEqual(sections[1].rows.map(({ id, title, table, file, treatment }) => [id, title, table, file, treatment]), [
      ['RB1', 'Open, then fixed', 'Blocking', FILE, 'fixed (abc1234)'],
      ['RB2', 'More serious', 'Blocking', FILE, 'Fixed'],
    ])
    assert.deepEqual(problemsOf(TREATED_REVIEW), [])
  })

  it('le commit revu se lit avec ou sans espace avant les deux-points, en anglais comme en français [FEAT-62 AC-5]', () => {
    for (const [label, vocabulary] of [['Reviewed commit', VOCABULARIES.en], ['Commit revu', VOCABULARIES.fr]]) {
      for (const colon of [' :', ':', '\u00a0:']) {
        const [section] = parseReviewPoints(`## x\n- ${label}${colon} \`def5678\`, note\n`, vocabulary).sections
        assert.equal(section.commit, 'def5678', JSON.stringify(label + colon))
      }
    }
  })

  it('une revue ne se lit que dans la langue demandée : ni titre, ni traitement, ni commit revu de l’autre langue [FEAT-62 AC-5]', () => {
    const section = { title: 'x', blocking: [['RB1. Point', FILE, '']] }
    for (const [text, vocabulary] of [[reviewTextOf([section]), VOCABULARIES.en], [englishReviewTextOf([section]), VOCABULARIES.fr]]) {
      assert.deepEqual(rowsOf(text, vocabulary), [])
      assert.equal(parseReviewPoints(text, vocabulary).sections[0].commit, null)
    }
    const recognized = (treatments, vocabulary) => treatments.filter((treatment) => isTreatment(treatment, vocabulary))
    assert.deepEqual(recognized([...ENGLISH_TREATMENTS, ...FRENCH_TREATMENTS], VOCABULARIES.en), ENGLISH_TREATMENTS)
    assert.deepEqual(recognized([...ENGLISH_TREATMENTS, ...FRENCH_TREATMENTS], VOCABULARIES.fr), FRENCH_TREATMENTS)
  })

  it('un report à une tranche se reconnaît en anglais et bloque la clôture, pas un report à un autre chantier [FEAT-62 AC-5]', () => {
    const postponed = { 'postponed (slice 3)': true, 'Postponed to slice 3': true, 'postponed (slice 2, with AC-6)': true, 'postponed (FEAT-90)': false, 'fixed, postponed from slice 1': false }
    for (const [treatment, expected] of Object.entries(postponed)) {
      assert.equal(isPostponedToSlice(treatment, VOCABULARIES.en), expected, treatment)
      const text = englishReviewTextOf([{ title: 'x', discuss: [['RD1. Point', FILE, treatment]] }])
      assert.deepEqual(problemsOf(text), [], treatment)
      assert.equal(problemsOf(text, { atClose: true }).length, expected ? 1 : 0, `${treatment}, à la clôture`)
    }
  })

  it('le problème d’un point d’une revue anglaise cite les titres, colonnes et mots-clés anglais à écrire [FEAT-62 AC-5]', () => {
    const inBlocking = (...rows) => englishReviewTextOf([{ title: 'x', blocking: rows }])
    const inDiscuss = (...rows) => englishReviewTextOf([{ title: 'x', discuss: rows }])
    const cases = [
      ['sans traitement', inBlocking(['RB1. Point', FILE, '']), ['Resolution', ENGLISH_TREATMENTS.join(', ')]],
      ['mauvais tableau', inDiscuss(['RB1. Point', FILE, 'fixed']), ['« To discuss »', '« Blocking »']],
      ['titre de tableau approché', inBlocking().replace('### Blocking', '### Blocking points'), ['« Blocking »', '« To discuss »']],
      ['repris sans occurrence plus haut', inDiscuss(['RD4 (carried over). Point', FILE, 'fixed']), ['« (carried over) »']],
      ['requalifié sans identifiant', inDiscuss(['RD1. Point', FILE, 'reclassified']), ['« reclassified (<ID>) »', '« <ID> (ex-RD1). … »']],
      ['nouveau dans deux sections', `${inDiscuss(['RD1. Point', FILE, 'fixed'])}\n${inDiscuss(['RD1. Point', FILE, 'fixed'])}`, ['« RD1 (carried over). … »']],
    ]
    for (const [label, text, terms] of cases) {
      const problems = problemsOf(text)
      assert.equal(problems.length, 1, `${label}\n${problems.join('\n')}`)
      for (const term of terms) assert.ok(problems[0].includes(term), `${label} : ${term} attendu dans\n${problems[0]}`)
    }
  })

  it('le refus d’une cellule Point mal formée cite les marques et le mot de tableau vide admis dans la langue de la revue [FEAT-62 AC-5]', () => {
    const cases = [
      [VOCABULARIES.en, englishReviewTextOf, ['Aucun', 'RB1 (repris). A'], ['(carried over)', '(ex-', 'None']],
      [VOCABULARIES.fr, reviewTextOf, ['None', 'RB1 (carried over). A'], ['(repris)', '(ex-', 'Aucun']],
    ]
    for (const [vocabulary, textOf, cells, forms] of cases) {
      for (const cell of cells) {
        const problems = problemsOf(textOf([{ title: 'x', blocking: [[cell, '', '']] }]), {}, vocabulary)
        assert.equal(problems.length, 1, `${cell}\n${problems.join('\n')}`)
        for (const form of forms) assert.ok(problems[0].includes(form), `${cell} : ${form} attendu dans\n${problems[0]}`)
      }
    }
  })

  it('un titre, une colonne ou un traitement français dans une revue anglaise est refusé en citant le terme anglais attendu [FEAT-62 AC-6]', () => {
    const text = englishReviewTextOf([{ title: 'x', blocking: [['RB1. Point', FILE, 'fixed']], discuss: [['RD1. Point', FILE, 'fixed']] }])
    const tables = ['Blocking', 'To discuss']
    const cases = [
      ['titre Bloquant', text.replace('### Blocking', '### Bloquant'), tables],
      ['titre À discuter', text.replace('### To discuss', '### À discuter'), tables],
      ['colonnes', text.replace('| Point | File | Resolution |', '| Point | Fichier | Traitement |'), ['Point, File, Resolution']],
      ['traitement', text.replace('| fixed |', '| corrigé |'), [ENGLISH_TREATMENTS.join(', ')]],
    ]
    for (const [label, faulty, terms] of cases) {
      const problems = problemsOf(faulty)
      assert.ok(problems.some((problem) => terms.every((term) => problem.includes(term))), `${label} : ${terms.join(' et ')} attendus dans\n${problems.join('\n')}`)
    }
  })

  it('un tableau au titre français est refusé même sans aucun point, en citant les titres anglais attendus [FEAT-62 AC-6]', () => {
    const empty = englishReviewTextOf([{ title: 'x', blocking: [['None', '', '']], discuss: [['None', '', '']] }])
    assert.deepEqual(problemsOf(empty), [])
    for (const [english, french] of [['### Blocking', '### Bloquant'], ['### To discuss', '### À discuter']]) {
      const problems = problemsOf(empty.replace(english, french))
      assert.equal(problems.length, 1, `${french}\n${problems.join('\n')}`)
      for (const title of ['Blocking', 'To discuss']) assert.ok(problems[0].includes(title), problems[0])
    }
  })

  it('un report anglais qui garde le mot « tranche » devant son numéro est refusé en citant la forme attendue [FEAT-62 AC-6]', () => {
    const problemsWith = (treatment, textOf, vocabulary) => problemsOf(textOf([{ title: 'x', discuss: [['RD1. Point', FILE, treatment]] }]), {}, vocabulary)
    for (const accepted of ['postponed (slice 3)', 'postponed (FEAT-90)', 'fixed, postponed from tranche 1']) {
      assert.deepEqual(problemsWith(accepted, englishReviewTextOf, VOCABULARIES.en), [], accepted)
    }
    for (const accepted of ['reporté (tranche 3)', 'reporté (slice 3)']) {
      assert.deepEqual(problemsWith(accepted, reviewTextOf, VOCABULARIES.fr), [], accepted)
    }
    for (const refused of ['postponed (tranche 3)', 'Postponed to tranche 3', 'postponed (tranche 2, with AC-6)']) {
      const problems = problemsWith(refused, englishReviewTextOf, VOCABULARIES.en)
      assert.equal(problems.length, 1, `${refused}\n${problems.join('\n')}`)
      for (const term of ['RD1', 'postponed (slice N)']) assert.ok(problems[0].includes(term), `${refused} : ${term} attendu dans\n${problems[0]}`)
    }
  })
})

describe('validation of the review of an English work item', () => {
  // `review`: the sections of the review, or its whole text.
  const validationOf = (review, data = {}) => reviewValidation({
    workItem: { ...slicedWorkItem({ language: 'en', slice: '2', slice_base: 'abc1234', ...data }, { plan: englishPlan }), reviewText: typeof review === 'string' ? review : englishReviewTextOf(review) },
    supervision: 'light',
    supervisionProblem: null,
  })
  const waitingIds = ({ waiting }) => waiting.map((entry) => entry.id)

  it('l’IA valide quand tous les points de la tranche sont corrigés ou ont un test ajouté [FEAT-62 AC-5]', () => {
    const result = validationOf([
      { title: `Review 1 : slice 1 : ${DATE}`, blocking: [['RB1. Earlier', FILE, 'fixed']], discuss: [['RD1. Next slice', FILE, 'postponed (slice 3)'], ['RD2. This slice', FILE, 'postponed (slice 2)']] },
      { title: `Review 1: slice 2: ${DATE}`, discuss: [['RD2 (carried over). This slice', FILE, 'Fixed (abc1234), postponed from slice 1'], ['RD3. Case', FILE, 'test added']] },
    ])
    assert.deepEqual([result.validation, result.reviewCount, result.waiting], ['ai', 1, []])
  })

  it('en supervision minimal, l’IA valide une revue dont chaque point a un traitement anglais reconnu, bloquants compris [FEAT-62 AC-5]', () => {
    const reviewText = englishReviewTextOf([{
      title: `Review 1 : slice 2 : ${DATE}`,
      blocking: [['RB1. Blocking', FILE, 'fixed (abc1234)']],
      discuss: [['RD1. Duplicate', FILE, 'dismissed (Claude, duplicate)'], ['RD2. Cost', FILE, 'accepted exception (Claude, cost)'], ['RD3. Spec', FILE, 'spec amended (Claude)']],
    }])
    const workItem = { ...slicedWorkItem({ language: 'en', slice: '2', slice_base: 'abc1234' }, { plan: englishPlan }), reviewText }
    const result = reviewValidation({ workItem, supervision: 'minimal', supervisionProblem: null })
    assert.deepEqual([result.validation, result.reviewCount, result.waiting], ['ai', 1, []])
  })

  it('un bloquant, un point écarté et un report à cette tranche non repris attendent l’utilisateur [FEAT-62 AC-5]', () => {
    const result = validationOf([
      { title: `Review 1 : slice 1 : ${DATE}`, discuss: [['RD1. Not carried over', FILE, 'postponed (slice 2)']] },
      { title: `Review 1 : slice 2 : ${DATE}`, blocking: [['RB1. Blocking', FILE, 'fixed']], discuss: [['RD2. Dismissed', FILE, 'dismissed: duplicate'], ['RD3. Fixed', FILE, 'fixed']] },
    ])
    assert.equal(result.validation, 'user')
    assert.deepEqual(waitingIds(result), ['RD1', 'RB1', 'RD2'])
    const { reason } = result.waiting[2]
    for (const keyword of ['« fixed »', '« test added »']) assert.ok(reason.includes(keyword), reason)
  })

  it('la revue du chantier, titrée work item, est reconnue et va à l’utilisateur [FEAT-62 AC-5]', () => {
    const result = validationOf([
      { title: `Review 1 : slice 3 : ${DATE}`, discuss: [['RD1. Point', FILE, 'fixed']] },
      { title: `Review 1 : work item : ${DATE}`, discuss: [['RD2. Point', FILE, 'fixed']] },
    ], { slice: 'work-item', last_slice: '3' })
    assert.deepEqual([result.validation, result.reviewCount, result.waiting], ['user', 1, []])
  })

  it('une section au titre français n’est pas lue comme une revue et attend l’utilisateur, avec le titre anglais attendu [FEAT-62 AC-6]', () => {
    const result = validationOf([{ title: `Revue 1 : tranche 2 : ${DATE}` }])
    assert.deepEqual([result.validation, result.reviewCount, waitingIds(result)], ['user', 0, [null]])
    assert.ok(result.waiting[0].reason.includes('« Review N : slice 2 : <date> »'), result.waiting[0].reason)
  })

  it('un tableau au titre français ou un point hors tableau attend l’utilisateur, avec les titres de tableaux anglais [FEAT-62 AC-6]', () => {
    const text = englishReviewTextOf([{ title: `Review 1 : slice 2 : ${DATE}`, blocking: [['None', '', '']], discuss: [['RD1. Point', FILE, 'fixed']] }])
    assert.equal(validationOf(text).validation, 'ai')
    const cases = [
      ['titre Bloquant, tableau vide', text.replace('### Blocking', '### Bloquant')],
      ['point avant le premier tableau', text.replace('### Blocking', `| RD2. Stray | ${FILE} | fixed |\n\n### Blocking`)],
    ]
    for (const [label, faulty] of cases) {
      const result = validationOf(faulty)
      assert.deepEqual([result.validation, waitingIds(result)], ['user', [null]], label)
      const { reason } = result.waiting[0]
      for (const title of ['Blocking', 'To discuss']) assert.ok(reason.includes(title), `${label} : ${title} attendu dans\n${reason}`)
    }
  })

  it('review-ids rend les prochains identifiants, les points ouverts et la validation d’une revue anglaise [FEAT-62 AC-5]', () => {
    const directory = makeSlicedRepository({ plan: englishPlan, header: { language: 'en', slice: '2', slice_supervision: 'light' } })
    const idsWith = (treatment) => {
      const reviewText = englishReviewTextOf([{ title: `Review 1 : slice 2 : ${DATE}`, discuss: [['RD1. Fixed', FILE, 'fixed'], ['RD2. Second', FILE, treatment]] }])
      commitFiles(directory, { 'docs/work-items/FEAT-20-x/review.md': reviewText }, 'docs: review')
      return JSON.parse(atelierOk(directory, 'review-ids', '--json'))
    }
    const open = idsWith('')
    assert.deepEqual([open.next.RB, open.next.RD, open.open.map(({ id }) => id), open.validation], [1, 3, ['RD2'], 'user'])
    const closed = idsWith('test added')
    assert.deepEqual([closed.next.RD, closed.open, closed.validation], [3, [], 'ai'])
  })
})

describe('review points in a pseudo-language', () => {
  const PSEUDO_REVIEW = [
    '# x', '',
    '## [Revue~] 1 : [tranche~] 1',
    '- [Commit revu~]: def5678', '',
    '### [Bloquant~]', '| [Point~] | [Traitement~] | [Fichier~] |', '|---|---|---|',
    '| RB1. Uno | corrigió (abc1234) | a |', '| RB2 ([ex-~]RD1). Dos | | b |', '',
    '### [À discuter~]', '| [Point~] | [Fichier~] | [Traitement~] |', '|---|---|---|',
    '| RD1. Dos | b | [requalifié~] (RB2) |', '| RD2. Tres | c | [reporté~] ([tranche~] 2) |', '',
    '## [Revue~] 1 : [tranche~] 2', '',
    '### [Bloquant~]', '| [Aucun~]. | | |', '',
    '### [À discuter~]', '| RD2 ([repris~]). Tres | c | corrigió |', '',
  ].join('\n')

  // What reading the points must do with any vocabulary, given the functions that do it.
  function assertPointsInPseudoLanguage(functions) {
    const parsed = functions.parseReviewPoints(PSEUDO_REVIEW, pseudoVocabulary)
    assert.deepEqual(parsed.sections.map(({ commit }) => commit), ['def5678', null])
    assert.deepEqual(parsed.sections.map(({ rows }) => rows.map(({ id, file, treatment }) => [id, file, treatment])), [
      [['RB1', 'a', 'corrigió (abc1234)'], ['RB2', 'b', ''], ['RD1', 'b', '[requalifié~] (RB2)'], ['RD2', 'c', '[reporté~] ([tranche~] 2)']],
      [['RD2', 'c', 'corrigió']],
    ])
    const problems = functions.reviewPointProblems(parsed, {}, pseudoVocabulary)
    assert.equal(problems.length, 1, problems.join('\n'))
    for (const term of ['RB2', '[Traitement~]', 'corrigió, [test ajouté~]']) assert.ok(problems[0].includes(term), problems[0])

    assert.deepEqual(['corrigió', 'Corrigió (abc1234)', 'corrigio', 'corrigé'].map((cell) => functions.isTreatment(cell, pseudoVocabulary)), [true, true, false, false])
    assert.deepEqual(['[reporté~] ([tranche~] 2)', '[reporté~] (FEAT-90)', 'reporté (tranche 2)'].map((cell) => functions.isPostponedToSlice(cell, pseudoVocabulary)), [true, false, false])

    const { next, open } = functions.nextReviewIds({ reviewText: PSEUDO_REVIEW, spec: null, decisions: null }, pseudoVocabulary)
    assert.deepEqual([next.RB, next.RD, open.map(({ id }) => id)], [3, 3, ['RB2']])
  }
  const functions = { parseReviewPoints, reviewPointProblems, isTreatment, isPostponedToSlice, nextReviewIds }

  it('les points d’une revue se lisent avec un vocabulaire factice [FEAT-62 AC-15]', () => {
    assertPointsInPseudoLanguage(functions)
  })

  it('un terme français en dur ou une frontière de mot sans accents fait échouer la lecture des points en pseudo-langue [FEAT-62 AC-15]', () => {
    assertPointsInPseudoLanguage(functions) // so that each failure below comes from its fabricated fault
    const { fixed, postponed } = pseudoVocabulary.review.treatments
    const faults = {
      'revue lue en français': { parseReviewPoints: (text) => parseReviewPoints(text, VOCABULARIES.fr) },
      'problèmes écrits en français': { reviewPointProblems: (parsed, options) => reviewPointProblems(parsed, options, VOCABULARIES.fr) },
      'traitement lu en français': { isTreatment: (cell) => isTreatment(cell, VOCABULARIES.fr) },
      'report lu en français': { isPostponedToSlice: (cell) => isPostponedToSlice(cell, VOCABULARIES.fr) },
      'identifiants lus en français': { nextReviewIds: (texts) => nextReviewIds(texts, VOCABULARIES.fr) },
      'traitement suivi de \\b': { isTreatment: (cell) => new RegExp(`^${escapeRegExp(fixed)}\\b`, 'i').test(cell) },
      'tranche précédée de \\b': { isPostponedToSlice: (cell) => new RegExp(`^${escapeRegExp(postponed)}.*\\b${escapeRegExp(pseudoVocabulary.review.postponedSlice)} \\d`).test(cell) },
    }
    for (const [label, fault] of Object.entries(faults)) {
      assert.throws(() => assertPointsInPseudoLanguage({ ...functions, ...fault }), { code: 'ERR_ASSERTION' }, label)
    }
  })
})
