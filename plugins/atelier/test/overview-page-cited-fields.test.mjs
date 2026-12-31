import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { openFollowUp } from './helpers-overview-follow-ups.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'

// The fields of the columns that cite work items, « Causes » in the table of the work items and « Traitée par » in
// that of the follow-ups: the rows that each one keeps, and what it proposes. The frame that holds a field:
// overview-page-column-filters.test.mjs; its list and its cross: overview-page-choices.test.mjs.

const waitingFor = (...dependencies) => ({
  state: 'blocked',
  step: 'plan',
  causes: dependencies.map((dependency) => ({ cause: 'not-done', dependency, status: 'signed' })),
})
const resumedBy = (id, ...citers) => ({
  ...openFollowUp(id, 'texte', '2026-11-20'),
  state: 'in-progress',
  by: citers.map((citer) => ({ id: citer, state: 'in-progress', branches: [] })),
})

// FEAT-91 starts with the text of FEAT-9 and is not in the model: it has no title.
const MODEL = modelOf({
  workItems: [
    workItemOf('FEAT-9', { title: 'Recherche par date' }),
    workItemOf('TEC-3', { title: 'Mesure de la page' }),
    workItemOf('FEAT-20', { title: 'Tri', ...waitingFor('FEAT-9') }),
    workItemOf('FEAT-21', { title: 'Popup', ...waitingFor('FEAT-91') }),
    workItemOf('FEAT-22', { title: 'Couleurs', ...waitingFor('TEC-3', 'FEAT-9') }),
    // Its cause names a branch, not a work item.
    workItemOf('FEAT-23', { title: 'Lots', state: 'blocked', step: 'plan', causes: [{ cause: 'base-unavailable', branch: 'epic/EPIC-7-vue', reason: 'missing' }] }),
  ],
  followUps: [
    openFollowUp('FIX-1/F1', 'texte', '2026-11-20'),
    resumedBy('FIX-1/F2', 'FEAT-9'),
    resumedBy('FIX-1/F3', 'FEAT-91'),
    resumedBy('FIX-1/F4', 'FEAT-9', 'TEC-3'),
  ],
})

// The rows of each table by the work item that they cite.
const TABLES = [
  { firstColumn: 'Identifiant', label: 'Causes', citingFeat9: ['FEAT-20', 'FEAT-22'], citingFeat91: ['FEAT-21'], citingTec3: ['FEAT-22'] },
  { firstColumn: 'Suite', label: 'Traitée par', citingFeat9: ['FIX-1/F2', 'FIX-1/F4'], citingFeat91: ['FIX-1/F3'], citingTec3: ['FIX-1/F4'] },
]

describe('page of the overview: fields « Causes » and « Traitée par »', () => {
  it('un identifiant ne montre que les lignes qui citent ce chantier, seul ou parmi d’autres ; des mots, celles qui citent un chantier dont l’identifiant ou le titre les porte ; vidé, il ne filtre plus [FEAT-151 AC-55]', () => {
    for (const { firstColumn, label, citingFeat9, citingFeat91, citingTec3 } of TABLES) {
      const table = tableReader(openPage(MODEL), firstColumn)
      const atOpening = table.shownIds()
      const EXAMPLES = [
        ['FEAT-9', citingFeat9],
        ['feat-91', citingFeat91],
        ['TEC-3', citingTec3],
        ['91', citingFeat91],
        ['recherche', citingFeat9],
        ['page mesure', citingTec3],
        ['FEAT-90', []],
        // Read in the row, but not in a work item that it cites: its own title, its text, a branch.
        ['tri', []],
        ['texte', []],
        ['vue', []],
        ['', atOpening],
      ]

      for (const [typed, ids] of EXAMPLES) {
        table.typeIn(label, typed)
        assert.deepEqual(table.shownIds(), ids, `${label}, saisie « ${typed} »`)
      }
    }
  })

  it('il propose par numéro les seuls chantiers cités dans sa colonne, chacun une fois, avec son titre, vide pour un chantier absent de la page [FEAT-151 AC-55]', () => {
    for (const { firstColumn, label } of TABLES) {
      const suggestions = tableReader(openPage(MODEL), firstColumn).suggestions(label)

      assert.deepEqual(suggestions, [['TEC-3', 'Mesure de la page'], ['FEAT-9', 'Recherche par date'], ['FEAT-91', '']], label)
    }
  })

  it('il se croise avec les autres champs de son tableau [FEAT-151 AC-55]', () => {
    const table = tableReader(openPage(MODEL), 'Identifiant')

    table.typeIn('Causes', 'FEAT-9')
    table.typeIn('Chantier', 'FEAT-20')
    assert.deepEqual(table.shownIds(), ['FEAT-20'])

    table.typeIn('Chantier', 'FEAT-9')
    assert.deepEqual(table.shownIds(), [])
  })
})
