import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { renderOverviewPage, TEXTS } from '../lib/overview-page.mjs'
import { PROJECT_LANGUAGES, UNREADABLE_CAUSES, mixedLanguagesRepository, setProjectLanguage } from './helpers-language.mjs'
import { overviewOf } from './helpers-overview.mjs'
import { modelOf, rowText, workItemOf } from './helpers-overview-page.mjs'

// `atelier overview` in a project whose work items are in several languages, some of them unknown.

const directory = mixedLanguagesRepository()

// What the model says of the readable work items: [id, step, slice] by number.
const READABLE_STEPS = [
  ['EPIC-1', 'epic-children', null],
  ['EPIC-2', 'epic-children', null],
  ['FEAT-10', 'tests', { current: 2, count: 3 }],
  ['FEAT-11', 'tests', { current: 1, count: 3 }],
  ['FEAT-12', 'tests', null],
  ['TEC-13', 'draft', null],
  ['TEC-14', 'draft', null],
  ['FEAT-20', 'done', null],
  ['FEAT-21', 'done', null],
]
const PARENTS = [['FEAT-10', 'EPIC-2'], ['FEAT-11', 'EPIC-1'], ['FEAT-30', 'EPIC-1']]
const FOLLOW_UPS = [['FEAT-20/F1', 'open', []], ['FEAT-21/F1', 'in-progress', ['FEAT-10']], ['FEAT-21/F3', 'open', []]]
// The EPICs cite one unknown work item each; the plan of EPIC-34, of unknown language, is not read.
const EPIC_PLANS = [['EPIC-1', 'unknown-work-item', 'FEAT-98'], ['EPIC-2', 'unknown-work-item', 'FEAT-99']]

function assertModel(label) {
  const { model } = overviewOf(directory)
  const readable = model.workItems.filter((item) => item.step !== 'unreadable')
  assert.deepEqual(readable.map(({ id, step, slice }) => [id, step, slice]), READABLE_STEPS, label)
  assert.deepEqual(model.relations.filter(({ relation }) => relation === 'parent').map(({ source, target }) => [source, target]), PARENTS, label)
  assert.deepEqual(model.followUps.map(({ id, state, by }) => [id, state, by.map((citer) => citer.id)]), FOLLOW_UPS, label)
  assert.deepEqual(model.problems.epicPlans.map(({ epic, code, workItem }) => [epic, code, workItem]), EPIC_PLANS, label)
}

describe('atelier overview --json across languages', () => {
  it('étapes, tranches, relations, suites et lots d’EPIC se lisent dans la langue de chaque chantier [FEAT-62 AC-9]', () => {
    assertModel()
  })

  it('la langue de la configuration, valide ou non, ne change rien au modèle [FEAT-62 AC-3, AC-9]', () => {
    try {
      for (const language of PROJECT_LANGUAGES) {
        setProjectLanguage(directory, language)
        assertModel(JSON.stringify(language))
      }
    } finally {
      setProjectLanguage(directory, undefined)
    }
  })

  it('un chantier de langue inconnue porte l’étape unreadable et sa cause, sans tranche ; les autres n’ont pas de cause [FEAT-62 AC-4]', () => {
    const { workItems } = overviewOf(directory).model
    const unreadable = workItems.filter((item) => item.step === 'unreadable')
    assert.deepEqual(unreadable.map((item) => [item.id, item.unreadable, item.slice]), UNREADABLE_CAUSES.map(([id, cause]) => [id, cause, null]))
    assert.deepEqual(workItems.filter((item) => 'unreadable' in item), unreadable)
  })

  it('le type déclaré porte l’étape unreadable et la cause, facultative [FEAT-62 AC-4]', () => {
    const types = readFileSync(new URL('../types/overview.d.ts', import.meta.url), 'utf8')
    const workItem = types.match(/^export type OverviewWorkItem = \{[^]*?^\}/m)[0]
    assert.match(workItem, /^ {2}step: .*'unreadable'/m)
    assert.match(workItem, /^ {2}unreadable\?:/m)
    assert.match(types, /\bfile: string\b[^}]*\bkey: [^}]*\bvalue: /)
  })
})

describe('page of the overview: work item of unknown language', () => {
  it('sa ligne montre l’étape illisible avec la clé et la valeur en cause, telle qu’écrite dans la spec [FEAT-62 AC-4]', () => {
    const cause = { file: 'docs/work-items/FEAT-30-x/spec.md', key: 'language', value: '<de>' }
    const row = rowText(renderOverviewPage(modelOf({ workItems: [workItemOf('FEAT-30', { step: 'unreadable', unreadable: cause })] })), 'FEAT-30')
    assert.match(TEXTS.steps.unreadable ?? '', /illisible/)
    for (const expected of [TEXTS.steps.unreadable, 'language', '<de>']) assert.ok(row.includes(expected), `« ${expected} » absent de ${row}`)
  })
})
