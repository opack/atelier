import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'

// The table of the relations of the overview page, used as a reader does on the generated page: its rows, its
// sort, its filters and its search. Which relations it holds, and the graph under it: overview-graph.test.mjs;
// its links: overview-page-links.test.mjs. The colors themselves are checked in a browser.

const WORK_ITEM = 'Chantier'
const RELATION = 'Relation'
const LINKED_WORK_ITEM = 'Chantier lié'
// The label of the field above the table; each of the two columns has a field named after it in its header.
const EITHER_WORK_ITEM = 'Chantier ou chantier lié'

const relationOf = (source, relation, target, fields = {}) => ({ source, relation, target, targetKnown: true, ...fields })

// In an order that no column gives.
const RELATIONS = [
  relationOf('FEAT-74', 'parent', 'EPIC-7'),
  relationOf('FEAT-74', 'depends-on', 'FEAT-900', { targetKnown: false }),
  relationOf('FIX-8', 'origin', 'TEC-1', { followUp: 'F2' }),
  relationOf('TEC-101', 'replaces', 'FIX-8'),
  relationOf('TEC-1', 'depends-on', 'FEAT-9'),
]
const WORK_ITEMS = [
  workItemOf('TEC-101', { title: 'Mesure de la page' }),
  workItemOf('FEAT-74', { title: 'Onglets' }),
  workItemOf('FIX-8', { title: 'Affichage' }),
  workItemOf('TEC-1', { title: 'Durée des contrôles' }),
  workItemOf('FEAT-9', { title: 'Recherche par date' }),
  workItemOf('EPIC-7', { title: 'Vue exploitable', step: 'epic-children' }),
]

// What the row of each relation shows, in the order of the model.
const TO_PARENT = ['FEAT-74', 'a pour parent', 'EPIC-7']
const TO_MISSING = ['FEAT-74', 'dépend de', 'FEAT-900 (introuvable)']
const TO_ORIGIN = ['FIX-8', 'a pour origine', 'TEC-1 (suite F2)']
const TO_REPLACED = ['TEC-101', 'remplace', 'FIX-8']
const TO_DEPENDENCY = ['TEC-1', 'dépend de', 'FEAT-9']
const ALL_ROWS = [TO_PARENT, TO_MISSING, TO_ORIGIN, TO_REPLACED, TO_DEPENDENCY]

const relationsOf = (document) => tableReader(document, WORK_ITEM)
const openRelations = () => relationsOf(openPage(modelOf({ workItems: WORK_ITEMS, relations: RELATIONS })))

// Fails unless `table` shows `rows`, and their number out of the total.
function assertShown(table, rows, message) {
  assert.deepEqual(table.shownRows(), rows, message)
  assert.deepEqual(table.result(), [rows.length, ALL_ROWS.length], message)
}

describe('page of the overview: table of the relations', () => {
  it('une ligne par relation, dans l’ordre du modèle : le chantier, la relation en mots, le chantier lié, avec « introuvable » ou la suite d’origine à côté de lui [FEAT-151 AC-27]', () => {
    const table = openRelations()

    assert.deepEqual([...table.headers.keys()], [WORK_ITEM, RELATION, LINKED_WORK_ITEM])
    assertShown(table, ALL_ROWS)
  })

  it('les deux chantiers se trient par « N° » ou par « ID », la relation par son texte ; à égalité et au troisième clic, l’ordre par défaut [FEAT-151 AC-10, AC-27]', () => {
    const EXAMPLES = [
      {
        button: [WORK_ITEM, 'N°'],
        ascending: [TO_DEPENDENCY, TO_ORIGIN, TO_PARENT, TO_MISSING, TO_REPLACED],
        descending: [TO_REPLACED, TO_PARENT, TO_MISSING, TO_ORIGIN, TO_DEPENDENCY],
      },
      {
        button: [WORK_ITEM, 'ID'],
        ascending: [TO_PARENT, TO_MISSING, TO_ORIGIN, TO_DEPENDENCY, TO_REPLACED],
        descending: [TO_REPLACED, TO_DEPENDENCY, TO_ORIGIN, TO_PARENT, TO_MISSING],
      },
      {
        button: [LINKED_WORK_ITEM, 'N°'],
        ascending: [TO_ORIGIN, TO_PARENT, TO_REPLACED, TO_DEPENDENCY, TO_MISSING],
        descending: [TO_MISSING, TO_DEPENDENCY, TO_REPLACED, TO_PARENT, TO_ORIGIN],
      },
      {
        button: [LINKED_WORK_ITEM, 'ID'],
        ascending: [TO_PARENT, TO_DEPENDENCY, TO_MISSING, TO_REPLACED, TO_ORIGIN],
        descending: [TO_ORIGIN, TO_REPLACED, TO_MISSING, TO_DEPENDENCY, TO_PARENT],
      },
      {
        button: [RELATION],
        ascending: [TO_ORIGIN, TO_PARENT, TO_MISSING, TO_DEPENDENCY, TO_REPLACED],
        descending: [TO_REPLACED, TO_MISSING, TO_DEPENDENCY, TO_PARENT, TO_ORIGIN],
      },
    ]

    for (const { button, ascending, descending } of EXAMPLES) {
      const table = openRelations()
      for (const [click, rows] of [ascending, descending, ALL_ROWS].entries()) {
        table.sortBy(...button)
        assertShown(table, rows, `${button.join(', ')}, clic ${click + 1}`)
      }
    }
  })

  it('un seul bouton est annoncé comme actif, celui de la clé du tri, même quand l’autre chantier a la même clé [FEAT-151 AC-10]', () => {
    const table = openRelations()

    for (const button of [[WORK_ITEM, 'N°'], [LINKED_WORK_ITEM, 'N°'], [LINKED_WORK_ITEM, 'ID'], [WORK_ITEM, 'ID']]) {
      table.sortBy(...button)
      assert.deepEqual(table.activeSorts(), [button])
    }
  })

  it('dans l’en-tête de chacun des deux chantiers, « ID » précède « N° » [FEAT-151 AC-10]', () => {
    const table = openRelations()

    for (const column of [WORK_ITEM, LINKED_WORK_ITEM]) {
      assert.deepEqual(table.sortButtons(column).map((button) => button.textContent), ['ID', 'N°'], column)
    }
  })
})

describe('page of the overview: colors of the relations', () => {
  const CODES = ['parent', 'depends-on', 'origin', 'replaces']

  // The code of the relation whose class colors `element`: its own, or that of the nearest element around it.
  function coloringRelation(element) {
    let current = element
    while (current) {
      const [, code] = /(?:^|\s)relation-([\w-]+)/.exec(current.getAttribute('class') ?? '') ?? []
      if (code) {
        return code
      }
      current = current.parentNode
    }
    return null
  }

  it('la pastille de filtre, la ligne et la pastille de la colonne « Relation » portent la classe de leur relation, qui se lit aussi en mots [FEAT-151 AC-52]', () => {
    const table = openRelations()
    const counters = table.counters().map(({ label, button }) => [label, coloringRelation(button)])
    const rows = [...table.section.querySelectorAll('tbody tr')]
    const pills = [...table.section.querySelectorAll('tbody .pill')]

    assert.deepEqual(Object.fromEntries(counters), { 'A pour parent': 'parent', 'Dépend de': 'depends-on', 'A pour origine': 'origin', Remplace: 'replaces' })
    assert.deepEqual(rows.map(coloringRelation), RELATIONS.map(({ relation }) => relation))
    assert.deepEqual(pills.map((pill) => [pill.textContent, coloringRelation(pill)]), ALL_ROWS.map(([, words], index) => [words, RELATIONS[index].relation]))
  })

  // The values that `style` gives to the custom property `name` by the class of each relation, null without one.
  const valuesByRelation = (style, name) => CODES.map((code) => {
    const declaration = new RegExp(`\\.relation-${code}(?![\\w-])[^{}]*\\{[^{}]*${name}:([^;}]+)`)
    return declaration.exec(style)?.[1].trim() ?? null
  })

  it('le style de la page donne à chaque relation une couleur de pastille et une couleur de ligne qu’aucune autre n’a [FEAT-151 AC-52]', () => {
    const style = openPage(modelOf()).querySelector('style').textContent

    for (const name of ['--pill', '--row']) {
      const colors = valuesByRelation(style, name)
      assert.deepEqual(CODES.filter((_, index) => colors[index] === null), [], `relation sans ${name}`)
      assert.equal(new Set(colors).size, CODES.length, `${name} : ${colors.join(', ')}`)
    }
  })
})

describe('page of the overview: filters of the relations', () => {
  it('le champ « Chantier ou chantier lié » retient les relations où le chantier est d’un côté ou de l’autre : un identifiant exact, sinon des mots de l’identifiant et du titre d’un même chantier [FEAT-151 AC-27]', () => {
    const table = openRelations()
    const EXAMPLES = [
      ['TEC-1', [TO_ORIGIN, TO_DEPENDENCY]],
      ['tec-101', [TO_REPLACED]],
      ['TEC-10', []],
      ['FEAT-900', [TO_MISSING]],
      ['101', [TO_REPLACED]],
      ['affichage', [TO_ORIGIN, TO_REPLACED]],
      ['controles duree', [TO_ORIGIN, TO_DEPENDENCY]],
      // A word of each of the two work items of a same relation.
      ['duree recherche', []],
      ['', ALL_ROWS],
    ]

    for (const [typed, rows] of EXAMPLES) {
      table.typeIn(EITHER_WORK_ITEM, typed)
      assertShown(table, rows, `saisie « ${typed} »`)
    }
  })

  it('le champ « Chantier ou chantier lié » propose chaque chantier des relations montrées une fois, par numéro, avec son titre, vide pour un chantier introuvable [FEAT-151 AC-27]', () => {
    const closed = { status: 'done', step: 'done', closed: true }
    const withoutRelation = workItemOf('FEAT-3')
    const workItems = [...WORK_ITEMS, withoutRelation, workItemOf('FIX-30', closed), workItemOf('FIX-31', closed)]
    // The table does not show a relation between two closed work items.
    const relations = [...RELATIONS, relationOf('FIX-30', 'depends-on', 'FIX-31')]
    const table = relationsOf(openPage(modelOf({ workItems, relations })))

    assert.deepEqual(table.suggestions(EITHER_WORK_ITEM), [
      ['TEC-1', 'Durée des contrôles'],
      ['EPIC-7', 'Vue exploitable'],
      ['FIX-8', 'Affichage'],
      ['FEAT-9', 'Recherche par date'],
      ['FEAT-74', 'Onglets'],
      ['TEC-101', 'Mesure de la page'],
      ['FEAT-900', ''],
    ])
  })

  it('le champ de l’en-tête de « Chantier » ou de « Chantier lié » ne retient que les relations où le chantier est de ce côté [FEAT-151 AC-27]', () => {
    const EXAMPLES = [
      { typed: 'TEC-1', rows: { [WORK_ITEM]: [TO_DEPENDENCY], [LINKED_WORK_ITEM]: [TO_ORIGIN] } },
      { typed: 'tec-101', rows: { [WORK_ITEM]: [TO_REPLACED], [LINKED_WORK_ITEM]: [] } },
      { typed: 'FEAT-900', rows: { [WORK_ITEM]: [], [LINKED_WORK_ITEM]: [TO_MISSING] } },
      { typed: 'affichage', rows: { [WORK_ITEM]: [TO_ORIGIN], [LINKED_WORK_ITEM]: [TO_REPLACED] } },
      { typed: '', rows: { [WORK_ITEM]: ALL_ROWS, [LINKED_WORK_ITEM]: ALL_ROWS } },
    ]

    for (const column of [WORK_ITEM, LINKED_WORK_ITEM]) {
      const table = openRelations()
      for (const { typed, rows } of EXAMPLES) {
        table.typeIn(column, typed)
        assertShown(table, rows[column], `${column}, saisie « ${typed} »`)
      }
    }
  })

  it('les champs des deux en-têtes se croisent, entre eux et avec celui du dessus [FEAT-151 AC-27]', () => {
    const table = openRelations()

    table.typeIn(WORK_ITEM, 'FEAT-74')
    assertShown(table, [TO_PARENT, TO_MISSING])
    table.typeIn(LINKED_WORK_ITEM, 'EPIC-7')
    assertShown(table, [TO_PARENT])
    table.typeIn(EITHER_WORK_ITEM, 'FEAT-900')
    assertShown(table, [])
  })

  it('le champ d’un en-tête ne propose que les chantiers de sa colonne, chacun une fois, par numéro, avec son titre [FEAT-151 AC-27]', () => {
    const table = openRelations()

    assert.deepEqual(table.suggestions(WORK_ITEM), [
      ['TEC-1', 'Durée des contrôles'],
      ['FIX-8', 'Affichage'],
      ['FEAT-74', 'Onglets'],
      ['TEC-101', 'Mesure de la page'],
    ])
    assert.deepEqual(table.suggestions(LINKED_WORK_ITEM), [
      ['TEC-1', 'Durée des contrôles'],
      ['EPIC-7', 'Vue exploitable'],
      ['FIX-8', 'Affichage'],
      ['FEAT-9', 'Recherche par date'],
      ['FEAT-900', ''],
    ])
  })

  it('le filtre par relation, la recherche et le champ « Chantier ou chantier lié » se cumulent ; « Effacer les filtres » rend toutes les lignes [FEAT-151 AC-27]', () => {
    const byRelation = (table) => table.clickCounter('Dépend de')
    const byWords = (table) => table.search('feat')
    const byOtherWords = (table) => table.search('tec')
    const byWorkItem = (table) => table.typeIn(EITHER_WORK_ITEM, 'TEC-1')
    const EXAMPLES = [
      { filters: [byRelation], rows: [TO_MISSING, TO_DEPENDENCY] },
      { filters: [byWords], rows: [TO_PARENT, TO_MISSING, TO_DEPENDENCY] },
      { filters: [byOtherWords], rows: [TO_ORIGIN, TO_REPLACED, TO_DEPENDENCY] },
      { filters: [byRelation, byWorkItem], rows: [TO_DEPENDENCY] },
      { filters: [byWords, byWorkItem], rows: [TO_DEPENDENCY] },
      { filters: [byRelation, byOtherWords], rows: [TO_DEPENDENCY] },
    ]

    for (const [index, { filters, rows }] of EXAMPLES.entries()) {
      const table = openRelations()
      for (const apply of filters) {
        apply(table)
      }
      assertShown(table, rows, `exemple ${index + 1}`)

      table.reset()
      assertShown(table, ALL_ROWS, `exemple ${index + 1}, critères effacés`)
    }
  })

  it('un titre qui contient du HTML se lit tel quel dans les suggestions, sans rien d’interprété [FEAT-151 AC-23]', () => {
    const trap = '"></option></datalist><img src=x onerror="FEAT-9"> & FEAT-9'
    const workItems = [workItemOf('TEC-1', { title: trap }), workItemOf('FEAT-9')]
    const document = openPage(modelOf({ workItems, relations: [relationOf('TEC-1', 'depends-on', 'FEAT-9')] }))

    assert.deepEqual(relationsOf(document).suggestions(EITHER_WORK_ITEM), [['TEC-1', trap], ['FEAT-9', 'Titre de FEAT-9']])
    assert.equal(document.querySelectorAll('img, [onerror], [role="listbox"] a').length, 0)
  })
})
