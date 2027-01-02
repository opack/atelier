import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { checkPlanValues, noCodeSlices, planProblems, planSliceCount, planSlices, sliceCriteria, sliceDeclaredNoCode, sliceIsDeclaredNoCode, sliceResumed, sliceState } from '../lib/slices.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { atSliceTwo, atelierOk, atelierRun, commitFiles, makeSlicedRepository, planNotAccepted, slicedWorkItem, slicesSection, specData, specFileText } from './helpers.mjs'
import { assertLine } from './helpers.mjs'
import { pseudoVocabulary } from './helpers-language.mjs'

const SLICES = [{ criteria: ['AC-1', 'AC-2'] }, { criteria: ['AC-3'], tdd: 'no', supervision: 'light' }, { criteria: ['AC-4'], tdd: 'no', supervision: 'minimal', noCode: true }]
const planIn = (language, slices = SLICES) => `# Plan : FEAT-20\n\n${slicesSection(slices, { language })}`
const [ENGLISH_PLAN, FRENCH_PLAN] = ['en', 'fr'].map((language) => planIn(language))
const EXPECTED = [
  { number: 1, criteria: ['AC-1', 'AC-2'], tdd: 'yes', supervision: 'full' },
  { number: 2, criteria: ['AC-3'], tdd: 'no', supervision: 'light' },
  { number: 3, criteria: ['AC-4'], tdd: 'no', supervision: 'minimal' },
]
const CRITERIA = [1, 2, 3, 4].map((number) => `- [ ] AC-${number} : criterion ${number}.\n`).join('')

// The ways of writing the space before a colon, applied to a text written with an ordinary space.
const COLONS = [' :', ':', '\u00a0:']
const withColon = (text, colon) => text.replaceAll(' :', colon)
// What a message quotes between « », in order.
const quotedIn = (message) => [...message.matchAll(/« (.*?) »/g)].map(([, quoted]) => quoted)

// A signed work item whose spec body holds the criteria of the plan, under `title`, then `amendments`.
function workItemWithCriteria(data, { plan, title, amendments = '' }) {
  const workItem = slicedWorkItem(data, { plan })
  return { ...workItem, spec: { ...workItem.spec, body: `# FEAT-20\n\n## 3. ${title}\n${CRITERIA}${amendments}` } }
}
const englishWorkItem = (data = {}, { plan = ENGLISH_PLAN, amendments } = {}) => (
  workItemWithCriteria({ language: 'en', ...data }, { plan, title: 'Acceptance criteria', amendments })
)

describe('slices of a plan read in its language', () => {
  it('un plan anglais se lit avec ses mots-clés anglais [FEAT-62 AC-5]', () => {
    assert.deepEqual(planSlices(ENGLISH_PLAN, VOCABULARIES.en), EXPECTED)
    assert.equal(planSliceCount(ENGLISH_PLAN, VOCABULARIES.en), 3)
    assert.deepEqual(noCodeSlices(ENGLISH_PLAN, VOCABULARIES.en), [3])
    assert.deepEqual([2, 3].map((number) => sliceDeclaredNoCode(ENGLISH_PLAN, number, VOCABULARIES.en)), [false, true])
  })

  it('un plan ne se lit que dans la langue demandée : ni titre ni mot-clé de l’autre langue [FEAT-62 AC-5]', () => {
    assert.deepEqual(planSlices(FRENCH_PLAN, VOCABULARIES.en), [])
    assert.deepEqual(planSlices(ENGLISH_PLAN, VOCABULARIES.fr), [])
    const frenchTables = FRENCH_PLAN.replace('## Tranches', '## Slices')
    const frenchFields = frenchTables.replaceAll('| Champ | Valeur | Détail |', '| Field | Value | Detail |')
    for (const [label, plan] of [['tableaux français', frenchTables], ['champs français sous un en-tête anglais', frenchFields]]) {
      const configured = planSlices(plan, VOCABULARIES.en).filter(({ criteria, tdd }) => criteria.length || tdd)
      assert.deepEqual(configured, [], label)
      assert.deepEqual(noCodeSlices(plan, VOCABULARIES.en), [], label)
    }
  })

  it('la tranche en cours d’un chantier anglais suit son plan anglais, et sa revue d’ensemble garde la valeur d’en-tête work-item [FEAT-62 AC-5]', () => {
    assert.deepEqual(sliceState(englishWorkItem()), { model: 'sliced', slice: 1, sliceCount: 3 })
    assert.deepEqual(sliceState(englishWorkItem({ slice: 'work-item' })), { model: 'sliced', slice: 'work-item', sliceCount: 3 })
    assert.equal(sliceIsDeclaredNoCode(DEFAULT_CONFIG, englishWorkItem({ slice: '2' })), false)
    assert.equal(sliceIsDeclaredNoCode(DEFAULT_CONFIG, englishWorkItem({ slice: '3' })), true)
  })

  it('les critères de la tranche en cours d’un chantier anglais sont ceux que son plan anglais lui attribue [FEAT-62 AC-5]', () => {
    assert.deepEqual(sliceCriteria(englishWorkItem()), ['AC-1', 'AC-2'])
    assert.deepEqual(sliceCriteria(englishWorkItem({ slice: '2' })), ['AC-3'])
  })
})

describe('check-plan in the language of the work item', () => {
  it('un plan anglais correct n’a aucun problème, un plan anglais fautif a ceux d’un plan français [FEAT-62 AC-5]', () => {
    assert.deepEqual(planProblems(englishWorkItem()), [])
    const faultySlices = [{ criteria: ['AC-1', 'AC-2'], tdd: null }, { tdd: 'no' }, { criteria: ['AC-7'], tdd: 'no', noCode: true }]
    const problems = planProblems(englishWorkItem({}, { plan: planIn('en', faultySlices) }))
    const expected = [/^Tranche 1 : TDD non déclaré/, /^AC-7 : .*absent de la spec/, /^AC-3 : couvert par aucune tranche/, /^AC-4 : couvert par aucune tranche/]
    assert.equal(problems.length, expected.length, problems.join('\n'))
    expected.forEach((pattern, index) => assert.match(problems[index], pattern))
  })

  it('une consigne sur le TDD d’une tranche cite les mots-clés de la langue du plan, en anglais comme en français [FEAT-62 AC-5]', () => {
    const faultySlices = [{ criteria: ['AC-1'], tdd: null }, { criteria: [], tdd: 'yes' }, { criteria: ['AC-2', 'AC-3', 'AC-4'], tdd: 'yes', noCode: true }]
    const quotedInProblems = (workItem) => planProblems(workItem).map((problem) => [problem.split(' : ')[0], ...quotedIn(problem)])
    assert.deepEqual(quotedInProblems(englishWorkItem({}, { plan: planIn('en', faultySlices) })), [
      ['Tranche 1', 'TDD : yes', 'TDD : no'],
      ['Tranche 2', 'TDD : yes', 'TDD : no'],
      ['Tranche 3', 'TDD : yes', 'Deliverable : no code', 'TDD : no'],
    ])
    assert.deepEqual(quotedInProblems(workItemWithCriteria({}, { plan: planIn('fr', faultySlices), title: "Critères d'acceptation" })), [
      ['Tranche 1', 'TDD : oui', 'TDD : non'],
      ['Tranche 2', 'TDD : oui', 'TDD : non'],
      ['Tranche 3', 'TDD : oui', 'Livrable : sans code', 'TDD : non'],
    ])
  })

  it('un critère couvert par aucune tranche cite le champ à compléter, dans la langue de la spec [FEAT-62 AC-5]', () => {
    const slices = [{ criteria: ['AC-3', 'AC-4'] }]
    const cases = [
      [englishWorkItem({}, { plan: planIn('en', slices) }), 'ACs covered'],
      [workItemWithCriteria({}, { plan: planIn('fr', slices), title: "Critères d'acceptation" }), 'AC couverts'],
    ]
    for (const [workItem, label] of cases) {
      const problems = planProblems(workItem)
      for (const id of ['AC-1', 'AC-2']) {
        const problem = problems.find((text) => text.startsWith(`${id} : `))
        assert.ok(problem, `${id} non couvert, attendu dans :\n${problems.join('\n')}`)
        assert.deepEqual(quotedIn(problem), [label], problem)
      }
    }
  })

  it('un problème de forme d’un plan anglais cite les titres, champs et valeurs anglais, et les mots français y sont refusés [FEAT-134 AC-3, AC-4]', () => {
    const planEndingWith = (title, row) => `${ENGLISH_PLAN}\n### ${title}\n\n| Field | Value | Detail |\n|---|---|---|\n${row}\n`
    const cases = [
      ['champ français', ENGLISH_PLAN.replace('| ACs covered | AC-3 |', '| AC couverts | AC-3 |'), [/tranche 2/i, /AC couverts/, /ACs covered/, /Deliverable/]],
      ['valeur française', ENGLISH_PLAN.replace('| no code |', '| sans code |'), [/tranche 3/i, /Deliverable/, /sans code/, /no code/]],
      ['titre français', planEndingWith('Revue du chantier', '| Agent `reviewer` | `opus` | |'), [/Revue du chantier/]],
      ['champ refusé dans la revue du chantier', planEndingWith('Review of the work item', '| TDD | no | |'), [/Review of the work item/, /TDD/, /Agent/]],
    ]
    for (const [label, plan, patterns] of cases) {
      assertLine(planProblems(englishWorkItem({}, { plan })).join('\n'), patterns, label)
    }
  })

  it('check-plan écrit le TDD de la tranche 1 d’un plan anglais et l’affiche en français, et refuse un plan au titre français en citant le titre anglais attendu [FEAT-62 AC-5, AC-6]', () => {
    const directory = makeSlicedRepository({ plan: ENGLISH_PLAN, header: { language: 'en', ...planNotAccepted } })
    const folder = 'docs/work-items/FEAT-20-x'
    const spec = specFileText(directory, 'FEAT-20')
    commitFiles(directory, { [`${folder}/spec.md`]: `${spec}\n## 3. Acceptance criteria\n${CRITERIA}` }, 'docs: spec')
    assert.match(atelierOk(directory, 'check-plan'), /TDD de la tranche 1 : oui/)
    const { slice_tdd: sliceTdd, slice_supervision: sliceSupervision } = specData(directory, 'FEAT-20')
    assert.deepEqual({ sliceTdd, sliceSupervision }, { sliceTdd: 'yes', sliceSupervision: 'full' })

    commitFiles(directory, { [`${folder}/plan.md`]: ENGLISH_PLAN.replace('## Slices', '## Tranches') }, 'docs: plan')
    const { status, output } = atelierRun(directory, 'check-plan')
    assert.equal(status, 2, output)
    assert.match(output, /« ## Slices »/)
    assert.doesNotMatch(output, /« ## Tranches »/)
  })

  it('check-plan n’écrit pas un TDD « no » tant que des tests rouverts, tracés en anglais, ne sont pas regelés ; il l’écrit dans la tranche suivante [FEAT-62 AC-5]', () => {
    assert.deepEqual(checkPlanValues(englishWorkItem(planNotAccepted)), { slice_tdd: 'yes', slice_supervision: 'full' })
    const reopened = '- 2026-12-10 : tests reopened (previous freeze : abc1234) : missing case\n'
    const refrozen = '- 2026-12-10 : tests refrozen : def5678\n'
    const plan = planIn('en', [{ ...SLICES[0], tdd: 'no' }, ...SLICES.slice(1)])
    for (const colon of COLONS) {
      const values = (data, entries) => checkPlanValues(englishWorkItem({ ...planNotAccepted, ...data }, { plan, amendments: `\n## Amendments\n${withColon(entries, colon)}` }))
      assert.deepEqual(values({}, reopened), { slice_supervision: 'full' }, `${JSON.stringify(colon)}, tests rouverts`)
      assert.deepEqual(values({ slice: '2' }, reopened + refrozen), { slice_tdd: 'no', slice_supervision: 'light' }, `${JSON.stringify(colon)}, tests regelés en tranche 1`)
    }
  })
})

describe('resumed slice read in the language of the spec', () => {
  it('en français, une réouverture marquée (Claude) et un regel se lisent avec ou sans espace avant les deux-points [FEAT-62 AC-5]', () => {
    const specWith = (...entries) => `---\nid: FEAT-20\nstatus: signed\n---\n\n# FEAT-20\n\n## Amendements\n${entries.map((entry) => `- ${entry}\n`).join('')}`
    const reopenedByAi = '2026-12-10 : tests rouverts (gel quitté : abc1234) (Claude) : RD3 cas oublié'
    const refrozen = '2026-12-10 : tests regelés : def5678'
    for (const colon of COLONS) {
      const now = (...entries) => specWith(...entries.map((entry) => withColon(entry, colon)))
      assert.equal(sliceResumed(specWith(), now(reopenedByAi, refrozen)), false, JSON.stringify(colon))
      assert.equal(sliceResumed(specWith(), now(reopenedByAi.replace(' (Claude)', ''))), true, `${JSON.stringify(colon)}, réouverture non marquée`)
    }
  })

  it('en anglais, une entrée antérieure à la tranche ne la rend reprise que si elle a changé [FEAT-62 AC-5]', () => {
    const specWith = (...entries) => `---\nid: FEAT-20\nstatus: signed\nlanguage: en\n---\n\n# FEAT-20\n\n## Amendments\n${entries.map((entry) => `- ${entry}\n`).join('')}`
    const earlier = '2026-12-09 : AC-2 clarified'
    const reopenedByAi = '2026-12-10 : tests reopened (previous freeze : abc1234) (Claude) : RD3 missing case'
    const refrozen = '2026-12-10 : tests refrozen : def5678'
    assert.equal(sliceResumed(specWith(earlier), specWith(earlier, reopenedByAi, refrozen)), false, 'réouverture marquée puis regel après une entrée ancienne')
    assert.equal(sliceResumed(specWith(earlier), specWith('2026-12-09 : other text')), true, 'entrée ancienne changée')
  })

  it('en anglais, status --json ne dit la tranche reprise qu’après une entrée décidée par l’utilisateur [FEAT-62 AC-5]', () => {
    const { directory } = atSliceTwo({ plan: ENGLISH_PLAN, header: { language: 'en' } })
    const resumedSlice = () => JSON.parse(atelierOk(directory, 'status', '--json')).workItem.resumedSlice
    const append = (text) => commitFiles(directory, { 'docs/work-items/FEAT-20-x/spec.md': `${specFileText(directory, 'FEAT-20').trimEnd()}\n${text}` }, 'docs: amend spec')
    append('\n## Amendments\n- 2026-12-10 : tests reopened (previous freeze : abc1234) (Claude) : RD3 missing case\n- 2026-12-10: tests refrozen: def5678\n')
    assert.equal(resumedSlice(), false, 'réouverture marquée puis regel')
    append('- 2026-12-10: AC-2 clarified\n')
    assert.equal(resumedSlice(), true, 'amendement')
  })
})

describe('plan in a pseudo-language', () => {
  // What reading a plan must do with any vocabulary, given the functions that do it.
  function assertPlanInPseudoLanguage(functions) {
    const header = ['| [Champ~] | [Valeur~] | [Détail~] |', '|---|---|---|']
    const plan = [
      '# Plan', '', '## [Tranches~]',
      '### 1. Uno', ...header, '| [AC couverts~] | AC-1, AC-2 | |', '| [TDD~] | sí | |', '| [Supervision~] | full | |',
      '### 2. Dos', ...header, '| [AC couverts~] | AC-3 | |', '| [TDD~] | SÍ | lógica |', '| [Supervision~] | light | lógica |',
      '### 3. Tres', ...header, '| [AC couverts~] | AC-4 | |', '| [TDD~] | [non~] | |', '| [Supervision~] | minimal | |', '| [Livrable~] | [sans code~] | |',
      '',
    ].join('\n')
    const expected = [['AC-1', 'AC-2'], ['AC-3'], ['AC-4']].map((criteria, index) => ({ number: index + 1, criteria, tdd: index === 2 ? 'no' : 'yes', supervision: ['full', 'light', 'minimal'][index] }))
    assert.deepEqual(functions.planSlices(plan, pseudoVocabulary), expected)
    assert.equal(functions.planSliceCount(plan, pseudoVocabulary), 3)
    assert.deepEqual(functions.noCodeSlices(plan, pseudoVocabulary), [3])
    assert.equal(functions.sliceDeclaredNoCode(plan, 3, pseudoVocabulary), true)
    assert.deepEqual(functions.planSlices(FRENCH_PLAN, pseudoVocabulary), [])
  }
  const functions = { planSlices, planSliceCount, noCodeSlices, sliceDeclaredNoCode }

  it('un plan se lit avec un vocabulaire factice [FEAT-62 AC-15]', () => {
    assertPlanInPseudoLanguage(functions)
  })

  it('un terme français en dur fait échouer la lecture du plan en pseudo-langue [FEAT-62 AC-15]', () => {
    assertPlanInPseudoLanguage(functions) // so that each failure below comes from its fabricated fault
    const faults = {
      'titre et mots-clés français en dur': { planSlices: (text) => planSlices(text, VOCABULARIES.fr) },
      'nombre de tranches lu en français': { planSliceCount: (text) => planSliceCount(text, VOCABULARIES.fr) },
      'tranche sans code lue en français': { noCodeSlices: (text) => noCodeSlices(text, VOCABULARIES.fr) },
    }
    for (const [label, fault] of Object.entries(faults)) {
      assert.throws(() => assertPlanInPseudoLanguage({ ...functions, ...fault }), { code: 'ERR_ASSERTION' }, label)
    }
  })
})
