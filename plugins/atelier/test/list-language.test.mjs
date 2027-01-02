import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertLine, atelierRun, listed } from './helpers.mjs'
import { PROJECT_LANGUAGES, UNREADABLE_CAUSES, mixedLanguagesRepository, setProjectLanguage } from './helpers-language.mjs'

// `atelier list` in a project whose work items are in several languages, some of them unknown.

const directory = mixedLanguagesRepository()

// [id, step, label] of the readable work items, by number.
const READABLE_STEPS = [
  ['EPIC-1', 'epic-children', '2 enfant(s) ouvert(s)'],
  ['EPIC-2', 'epic-children', '1 enfant(s) ouvert(s)'],
  ['FEAT-10', 'tests', 'Tranche 2/3 : tests d’abord'],
  ['FEAT-11', 'tests', 'Tranche 1/3 : tests d’abord'],
  ['FEAT-12', 'tests', 'tests d’abord'],
  ['TEC-13', 'draft', 'brouillon'],
  ['TEC-14', 'draft', 'brouillon'],
  ['FEAT-20', 'done', 'clos'],
  ['FEAT-21', 'done', 'clos'],
]

function assertReadableSteps(label) {
  const readable = listed(directory, '--all').filter((item) => item.step !== 'unreadable')
  assert.deepEqual(readable.map(({ id, step, stepLabel }) => [id, step, stepLabel]), READABLE_STEPS, label)
}

describe('atelier list across languages', () => {
  it('l’étape de chaque chantier se lit dans la langue de sa spec : tranches du plan, tests rouverts, enfants d’un EPIC [FEAT-62 AC-9]', () => {
    assertReadableSteps()
  })

  it('la langue de la configuration, valide ou non, ne change aucune étape [FEAT-62 AC-3, AC-9]', () => {
    try {
      for (const language of PROJECT_LANGUAGES) {
        setProjectLanguage(directory, language)
        assertReadableSteps(JSON.stringify(language))
      }
    } finally {
      setProjectLanguage(directory, undefined)
    }
  })
})

describe('atelier list on work items of unknown language', () => {
  it('--json leur donne l’étape unreadable et sa cause quel que soit leur statut, dans l’arbre courant ou sur une autre branche ; les autres n’ont pas de cause [FEAT-62 AC-4]', () => {
    const items = listed(directory, '--all')
    const unreadable = items.filter((item) => item.step === 'unreadable')
    assert.deepEqual(unreadable.map((item) => [item.id, item.unreadable]), UNREADABLE_CAUSES)
    assert.deepEqual(items.filter((item) => 'unreadable' in item), unreadable)
  })

  it('la sortie texte montre le chantier illisible avec la clé et la valeur en cause [FEAT-62 AC-4]', () => {
    const { status, stdout, output } = atelierRun(directory, 'list')
    assert.equal(status, 0, output)
    assertLine(stdout, [/^FEAT-30 /, /illisible/, /language/, /["«]\s*de\s*["»]/])
    assertLine(stdout, [/^FEAT-11 /, /Tranche 1\/3/])
  })

  it('--ready les signale sur la sortie d’erreur, n’en propose aucun comme prêt et laisse les brouillons, lisibles ou non, parmi les brouillons [FEAT-62 AC-4]', () => {
    const { status, stdout, stderr } = atelierRun(directory, 'list', '--ready', '--json')
    assert.equal(status, 0, stderr)
    const { ready, blocked, drafts } = JSON.parse(stdout)
    assert.deepEqual([ready, blocked, drafts].map((items) => items?.map((item) => item.id)), [[], [], ['TEC-13', 'TEC-14', 'FEAT-31', 'TEC-35']])
    assertLine(stderr, [/docs\/work-items\/FEAT-30-x\/spec\.md/, /language/, /["«]\s*de\s*["»]/])
    assertLine(stderr, [/docs\/work-items\/FEAT-31-x\/spec\.md/, /language/])
  })
})
