import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { openFollowUp } from './helpers-overview-follow-ups.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'

// The field « EPIC » of the tables of the work items and of the follow-ups: the rows that it keeps, and what it
// proposes. The frame that holds it: overview-page-column-filters.test.mjs; how its list opens and is chosen from:
// overview-page-choices.test.mjs.

const DELIVERED = { status: 'done', step: 'done', closed: true }

// EPIC-73 starts with the text of EPIC-7 and is not in the model: it has no title.
const WORK_ITEMS = [
  workItemOf('EPIC-7', { title: 'Vue exploitable', step: 'epic-children' }),
  workItemOf('EPIC-9', { title: 'Compagnon', step: 'epic-children' }),
  workItemOf('FEAT-20', { title: 'Tri', parent: ['EPIC-7'] }),
  workItemOf('FEAT-21', { title: 'Vue du compagnon', parent: ['EPIC-9'] }),
  workItemOf('FEAT-22', { title: 'Couleurs', parent: ['EPIC-73'] }),
  workItemOf('FEAT-23', { title: 'Page', parent: ['EPIC-9', 'EPIC-7'] }),
  workItemOf('FEAT-24', { ...DELIVERED, title: 'Lots', parent: ['EPIC-7'] }),
  workItemOf('FIX-25', { title: 'Affichage' }),
]
// Each one named after the work item that it comes from.
const FOLLOW_UPS = ['FEAT-20', 'FEAT-21', 'FEAT-22', 'FEAT-23', 'FIX-25'].map((origin) => openFollowUp(`${origin}/F1`, 'texte', '2026-11-20'))
const MODEL = modelOf({ workItems: WORK_ITEMS, followUps: FOLLOW_UPS })

const TABLES = [
  { firstColumn: 'Identifiant', rowOf: (id) => id },
  { firstColumn: 'Suite', rowOf: (id) => `${id}/F1` },
]

describe('page of the overview: field « EPIC »', () => {
  it('un identifiant ne montre que les lignes de cet EPIC, un numéro ou des mots celles des EPIC qui les portent, sans les chantiers clos ; vidé, il ne filtre plus [FEAT-151 AC-38]', () => {
    const EXAMPLES = [
      ['EPIC-7', ['FEAT-20', 'FEAT-23']],
      ['epic-73', ['FEAT-22']],
      ['EPIC-1', []],
      ['9', ['FEAT-21', 'FEAT-23']],
      ['exploitable', ['FEAT-20', 'FEAT-23']],
      ['vue epic', ['FEAT-20', 'FEAT-23']],
      ['epic', ['FEAT-20', 'FEAT-21', 'FEAT-22', 'FEAT-23']],
      // A word of the title of the row itself, not of its EPIC.
      ['tri', []],
    ]

    for (const { firstColumn, rowOf } of TABLES) {
      const table = tableReader(openPage(MODEL), firstColumn)
      const atOpening = table.shownIds()

      for (const [typed, ids] of EXAMPLES) {
        table.typeIn('EPIC', typed)
        assert.deepEqual(table.shownIds(), ids.map(rowOf), `${firstColumn}, saisie « ${typed} »`)
      }
      table.typeIn('EPIC', '')
      assert.deepEqual(table.shownIds(), atOpening, firstColumn)
    }
  })

  it('les clos d’un EPIC se montrent par le compteur de leur état [FEAT-151 AC-38]', () => {
    const table = tableReader(openPage(MODEL), 'Identifiant')

    table.typeIn('EPIC', 'EPIC-7')
    table.clickCounter('Ouverts')
    table.clickCounter('Livré')
    assert.deepEqual(table.shownIds(), ['FEAT-24'])
  })

  it('sans aucun compteur choisi, il montre toutes les lignes de l’EPIC, closes comprises [FEAT-151 AC-38]', () => {
    const table = tableReader(openPage(MODEL), 'Identifiant')

    table.typeIn('EPIC', 'EPIC-7')
    table.clickCounter('Ouverts')
    assert.deepEqual(table.shownIds(), ['FEAT-20', 'FEAT-23', 'FEAT-24'])
  })

  it('il propose par numéro chaque EPIC des lignes du tableau, une fois, avec son titre ; un choix n’écrit que l’identifiant et filtre le tableau [FEAT-151 AC-38]', () => {
    for (const { firstColumn, rowOf } of TABLES) {
      const table = tableReader(openPage(MODEL), firstColumn)
      const choices = table.choicesOf('EPIC')

      choices.pressArrow()
      assert.deepEqual(choices.shownChoices(), [['EPIC-7', 'Vue exploitable'], ['EPIC-9', 'Compagnon'], ['EPIC-73', '']], firstColumn)
      assert.equal(choices.shownTexts()[0], 'EPIC-7 · Vue exploitable')

      choices.choose('EPIC-9')
      assert.equal(choices.field.value, 'EPIC-9', firstColumn)
      assert.deepEqual(table.shownIds(), ['FEAT-21', 'FEAT-23'].map(rowOf), firstColumn)
    }
  })

  it('le titre d’un EPIC qui contient du HTML se lit tel quel dans la liste, sans rien d’interprété [FEAT-151 AC-38]', () => {
    const trap = '"></li><img src=x onerror="FEAT-9"> & FEAT-9'
    const document = openPage(modelOf({ workItems: [workItemOf('EPIC-7', { title: trap }), workItemOf('FEAT-20', { parent: ['EPIC-7'] })] }))

    assert.deepEqual(tableReader(document, 'Identifiant').suggestions('EPIC'), [['EPIC-7', trap]])
    assert.equal(document.querySelectorAll('img, [onerror]').length, 0)
  })
})
