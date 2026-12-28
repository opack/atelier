import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { epicPlanProblems, lotOrderOf, lotsOfPlan, missingLotWarning, readLotsTable, withAddedLot, withWorkItemInLot } from '../lib/epic-lots.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { assertLine, atelierOk, atelierRun, commitFiles, listed, makeSlicedRepository, makeWorkItemsRepository, specText, workItemDirectoryOf } from './helpers.mjs'
import { EPIC_PLAN_TERMS, epicPlanIn, lotRow, mixedLanguagesRepository, pseudoVocabulary } from './helpers-language.mjs'

// The table of the lots of an EPIC, read and written in the language of the EPIC. The terms are written in full,
// never taken from the vocabulary under test.
const { en, fr } = VOCABULARIES
const added = { id: 'TEC-64', objective: 'Pilot', type: 'TEC' }

// `text` where the single occurrence of `from` becomes `to`.
function replacedOnce(text, from, to) {
  assert.equal(text.split(from).length, 2, `« ${from} » doit apparaître une seule fois`)
  return text.replace(from, to)
}

describe('lots of an EPIC plan read and written in its language', () => {
  const plan = epicPlanIn('en', ['FEAT-12, TEC-80', ''])

  it('un plan d’EPIC anglais se lit avec sa section et ses colonnes anglaises, un plan français non [FEAT-62 AC-5]', () => {
    assert.deepEqual(epicPlanProblems(plan, en), [])
    assert.deepEqual(lotsOfPlan(plan, en), { kind: 'ok', lots: [{ order: 1, workItems: ['FEAT-12', 'TEC-80'] }, { order: 2, workItems: [] }] })
    assert.equal(lotOrderOf(plan, 'TEC-80', en), '1')
    assert.deepEqual(lotsOfPlan(epicPlanIn('fr', ['FEAT-12']), en), { kind: 'no-section' })
  })

  it('un chantier s’inscrit et un lot s’ajoute dans un tableau anglais, sans autre changement [FEAT-62 AC-5]', () => {
    assert.equal(withWorkItemInLot(plan, '2', 'TEC-64', [], en), replacedOnce(plan, lotRow(2, ''), lotRow(2, 'TEC-64')))
    assert.equal(withAddedLot(plan, added, en), replacedOnce(plan, `${lotRow(2, '')}\n`, `${lotRow(2, '')}\n| 3 | TEC-64 | Pilot | TEC | — | — |\n`))
  })

  it('un titre ou une colonne en français dans un plan anglais est refusé en citant le terme anglais attendu [FEAT-62 AC-6]', () => {
    for (const [french, english, expected] of [['## Lots', '## Batches', '« ## Batches »'], ['| Chantier |', '| Work item |', '« Work item »'], ['| Ordre |', '| Order |', '« Order »']]) {
      const problems = epicPlanProblems(replacedOnce(plan, english, french), en)
      assert.equal(problems.length, 1, problems.join('\n'))
      assert.ok(problems[0].includes(expected), problems[0])
    }
  })

  it('une consigne sur la colonne des chantiers la cite dans la langue du plan [FEAT-62 AC-5]', () => {
    const [malformed] = epicPlanProblems(epicPlanIn('en', ['—']), en)
    assert.ok(malformed.includes('« Work item »'), malformed)
    const warning = missingLotWarning({ epic: 'EPIC-41', id: 'TEC-64', planText: plan }, en)
    assert.ok(warning.includes('« Work item »'), warning)
  })
})

describe('atelier check-plan on an EPIC in English', () => {
  it('accepte un plan anglais et refuse un plan français en citant la section anglaise attendue [FEAT-62 AC-5, AC-6]', () => {
    const directory = makeSlicedRepository({ id: 'EPIC-41', tdd: 'no', plan: epicPlanIn('en', ['FEAT-12', '']), header: { language: 'en' } })
    atelierOk(directory, 'check-plan')
    commitFiles(directory, { 'docs/work-items/EPIC-41-x/plan.md': epicPlanIn('fr', ['FEAT-12', '']) }, 'docs: plan')
    const { status, output } = atelierRun(directory, 'check-plan')
    assert.equal(status, 2, output)
    assert.match(output, /« ## Batches »/)
  })
})

describe('commands on the lots of an EPIC in another language than its child', () => {
  const planPathOf = (directory) => join(workItemDirectoryOf(directory, 'EPIC-41'), 'plan.md')

  // EPIC-41 in the language `epicLanguage`, FEAT-12 (in its lot 1) and TEC-64 (in none) in the other one.
  function repository(epicLanguage, plan = epicPlanIn(epicLanguage, ['FEAT-12', ''])) {
    const headerOf = (language) => (language === 'en' ? { language } : {})
    const child = { ...headerOf(epicLanguage === 'en' ? 'fr' : 'en'), rel_parent: 'EPIC-41' }
    return makeWorkItemsRepository({
      main: [
        { id: 'EPIC-41', relations: headerOf(epicLanguage), files: { 'plan.md': plan } },
        { id: 'FEAT-12', relations: child },
        { id: 'TEC-64', relations: child },
      ],
    })
  }

  it('epic-lot liste les lots, inscrit l’enfant et ajoute un lot dans la langue de l’EPIC [FEAT-62 AC-5, AC-9]', () => {
    for (const language of ['en', 'fr']) {
      const directory = repository(language)
      const plan = epicPlanIn(language, ['FEAT-12', ''])
      const { lots, inLot } = JSON.parse(atelierOk(directory, 'epic-lot', '--json', 'FEAT-12'))
      assert.deepEqual([lots.map((lot) => lot.workItems), inLot], [[['FEAT-12'], []], 1], language)

      atelierOk(directory, 'epic-lot', '2', 'TEC-64')
      assert.equal(readFileSync(planPathOf(directory), 'utf8'), replacedOnce(plan, lotRow(2, ''), lotRow(2, 'TEC-64')), language)

      writeFileSync(planPathOf(directory), plan)
      atelierOk(directory, 'epic-lot', '--add', 'Pilot', 'TEC-64')
      assert.equal(readFileSync(planPathOf(directory), 'utf8'), replacedOnce(plan, `${lotRow(2, '')}\n`, `${lotRow(2, '')}\n| 3 | TEC-64 | Pilot | TEC | — | — |\n`), language)
    }
  })

  it('epic-lot --add refuse un tableau anglais dont une colonne à remplir est en français, en citant la colonne anglaise [FEAT-62 AC-6]', () => {
    const plan = replacedOnce(replacedOnce(epicPlanIn('en', ['FEAT-12']), '| Batch |', '| Lot |'), '| Planned type |', '| Type envisagé |')
    const directory = repository('en', plan)
    const { status, output } = atelierRun(directory, 'epic-lot', '--add', 'Pilot', 'TEC-64')
    assert.notEqual(status, 0, output)
    assertLine(output, [/« Batch »/, /« Planned type »/])
    assert.equal(readFileSync(planPathOf(directory), 'utf8'), plan)
  })

  it('epic-lot refuse un EPIC de langue inconnue sans rien écrire, en nommant sa spec et la valeur [FEAT-62 AC-4]', () => {
    const directory = repository('fr')
    const plan = readFileSync(planPathOf(directory), 'utf8')
    writeFileSync(join(workItemDirectoryOf(directory, 'EPIC-41'), 'spec.md'), specText({ id: 'EPIC-41', relations: { language: 'de' } }))
    const { status, output } = atelierRun(directory, 'epic-lot', '2', 'TEC-64')
    assert.notEqual(status, 0, output)
    assertLine(output, [/docs\/work-items\/EPIC-41-x\/spec\.md/, /language/, /["«]\s*de\s*["»]/, /\bfr\b.{1,6}\ben\b/])
    assert.equal(readFileSync(planPathOf(directory), 'utf8'), plan)
  })

  it('check-spec n’avertit que pour l’enfant absent du plan, en citant la colonne dans la langue de l’EPIC [FEAT-62 AC-9]', () => {
    for (const [language, column] of [['en', '« Work item »'], ['fr', '« Chantier »']]) {
      const directory = repository(language)
      const outputOf = (id) => atelierRun(directory, 'check-spec', join(workItemDirectoryOf(directory, id), 'spec.md')).output
      assert.doesNotMatch(outputOf('FEAT-12'), /EPIC-41/, language)
      assertLine(outputOf('TEC-64'), [/TEC-64/, /EPIC-41/, new RegExp(column)], language)
    }
  })

  it('list --problems contrôle le plan de chaque EPIC dans sa langue et ne juge pas celui d’un EPIC illisible [FEAT-62 AC-9]', () => {
    const { epicPlans } = listed(mixedLanguagesRepository(), '--problems')
    assert.deepEqual(epicPlans, [
      { epic: 'EPIC-1', code: 'unknown-work-item', workItem: 'FEAT-98', orders: [2] },
      { epic: 'EPIC-2', code: 'unknown-work-item', workItem: 'FEAT-99', orders: [2] },
    ])
  })
})

describe('lots of an EPIC in a pseudo-language', () => {
  // The French plan, its terms marked as the pseudo-vocabulary marks them.
  const [section, columns] = EPIC_PLAN_TERMS.fr
  const marked = columns.split(' | ').map((name) => `[${name}~]`).join(' | ')
  const planOf = (cells) => epicPlanIn('fr', cells).replace(`## ${section}`, `## [${section}~]`).replace(columns, marked)

  // What reading, checking and writing the lots must do with any vocabulary, given the functions that do it.
  function assertLotsInPseudoLanguage(functions) {
    const plan = planOf(['FEAT-12', ''])
    assert.equal(functions.readLotsTable(plan, pseudoVocabulary).kind, 'ok')
    assert.deepEqual(functions.lotsOfPlan(plan, pseudoVocabulary).lots, [{ order: 1, workItems: ['FEAT-12'] }, { order: 2, workItems: [] }])
    assert.deepEqual(functions.lotsOfPlan(epicPlanIn('fr', ['FEAT-12']), pseudoVocabulary), { kind: 'no-section' })
    assert.deepEqual(functions.epicPlanProblems(plan, pseudoVocabulary), [])
    assert.ok(functions.epicPlanProblems(planOf(['—']), pseudoVocabulary)[0].includes('« [Chantier~] »'))
    assert.equal(functions.lotOrderOf(plan, 'FEAT-12', pseudoVocabulary), '1')
    assert.ok(functions.missingLotWarning({ epic: 'EPIC-41', id: 'TEC-64', planText: plan }, pseudoVocabulary).includes('« [Chantier~] »'))
    assert.equal(functions.withWorkItemInLot(plan, '2', 'TEC-64', [], pseudoVocabulary), planOf(['FEAT-12', 'TEC-64']))
    assert.equal(functions.withAddedLot(plan, added, pseudoVocabulary), plan.replace(`${lotRow(2, '')}\n`, `${lotRow(2, '')}\n| 3 | TEC-64 | Pilot | TEC | [—~] | [—~] |\n`))
  }
  const functions = { readLotsTable, lotsOfPlan, epicPlanProblems, lotOrderOf, missingLotWarning, withWorkItemInLot, withAddedLot }

  it('les lots se lisent, se contrôlent et s’écrivent avec un vocabulaire factice [FEAT-62 AC-15]', () => {
    assertLotsInPseudoLanguage(functions)
  })

  it('un terme français laissé en dur fait échouer les lots en pseudo-langue [FEAT-62 AC-15]', () => {
    assertLotsInPseudoLanguage(functions) // so that each failure below comes from its fabricated fault
    const faults = {
      'tableau lu en français': { readLotsTable: (text) => readLotsTable(text, fr) },
      'lots lus en français': { lotsOfPlan: (text) => lotsOfPlan(text, fr) },
      'plan contrôlé en français': { epicPlanProblems: (text) => epicPlanProblems(text, fr) },
      'colonne citée en français': { missingLotWarning: (facts) => missingLotWarning({ ...facts, planText: epicPlanIn('fr', ['']) }, fr) },
      'cellule vide écrite en français': { withAddedLot: (...given) => withAddedLot(...given).replaceAll('[—~]', '—') },
    }
    for (const [label, fault] of Object.entries(faults)) {
      assert.throws(() => assertLotsInPseudoLanguage({ ...functions, ...fault }), { code: 'ERR_ASSERTION' }, label)
    }
  })
})
