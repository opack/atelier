import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { clickWithMouse } from './helpers-overview-dom.mjs'
import { openFollowUp } from './helpers-overview-follow-ups.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { focusOn, pressKey, removeFocus } from './helpers-overview-popup.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'
import { openTabOf } from './helpers-overview-window.mjs'

// The fields of the tables of the work items, of the follow-ups and of the relations: the list that each one opens,
// and the choice made in it with the mouse or the keyboard. Which rows a text keeps:
// overview-page-work-items-filters.test.mjs, overview-page-epic-field.test.mjs,
// overview-page-follow-ups-filters.test.mjs and overview-page-relations.test.mjs. The frame that holds a field:
// overview-page-column-filters.test.mjs. How the list looks is checked in a browser.

const TITLES = { 'FIX-8': 'Affichage', 'FEAT-91': 'Popup', 'FEAT-92': 'Tri', 'TEC-101': 'Mesure de la page' }
const ALL_CHOICES = Object.entries(TITLES)

const MODEL = modelOf({
  workItems: ALL_CHOICES.map(([id, title]) => workItemOf(id, { title })),
  followUps: Object.keys(TITLES).map((id) => openFollowUp(`${id}/F1`, 'texte', '2026-11-20')),
  relations: [
    { source: 'FEAT-91', relation: 'depends-on', target: 'FIX-8', targetKnown: true },
    { source: 'TEC-101', relation: 'replaces', target: 'FEAT-92', targetKnown: true },
  ],
})

// The tables that have the field, by the title of their first column, with the rows of FEAT-92.
const WORK_ITEMS = { firstColumn: 'Identifiant', label: 'Chantier', rowsOfFeat92: ['FEAT-92'] }
const FOLLOW_UPS = { firstColumn: 'Suite', label: 'Chantier d’origine', rowsOfFeat92: ['FEAT-92/F1'] }
const RELATIONS = { firstColumn: 'Chantier', label: 'Chantier', rowsOfFeat92: ['TEC-101'] }

function open({ firstColumn, label } = FOLLOW_UPS) {
  const document = openPage(MODEL)
  const table = tableReader(document, firstColumn)
  openTabOf(table.section)

  return { document, table, choices: table.choicesOf(label) }
}

describe('page of the overview: the list of the field of a work item', () => {
  it('fermée à l’ouverture de la page, elle s’ouvre par la flèche ou dès qu’on écrit, réduite à ce qui est écrit : identifiant incomplet, numéro ou mot du titre [FEAT-151 AC-30]', () => {
    const EXAMPLES = {
      'feat-9': ['FEAT-91', 'FEAT-92'],
      101: ['TEC-101'],
      affichage: ['FIX-8'],
      zzz: [],
    }

    for (const place of [FOLLOW_UPS, RELATIONS]) {
      const opened = open(place)
      assert.equal(opened.choices.isOpen(), false, place.label)
      opened.choices.pressArrow()
      assert.deepEqual(opened.choices.shownChoices(), ALL_CHOICES, place.label)

      for (const [typed, ids] of Object.entries(EXAMPLES)) {
        const { document, choices } = open(place)
        choices.type(typed)
        assert.deepEqual(choices.shownIds(), ids, `${place.label}, saisie « ${typed} »`)

        pressKey(document, 'Escape')
        choices.pressArrow()
        assert.deepEqual(choices.shownIds(), ids, `${place.label}, flèche après la saisie « ${typed} »`)
      }
    }
  })

  it('un choix au clic remplit le champ, filtre le tableau et ferme la liste [FEAT-151 AC-30]', () => {
    for (const place of [FOLLOW_UPS, RELATIONS]) {
      for (const openList of [(choices) => choices.pressArrow(), (choices) => choices.type('feat-9')]) {
        const { table, choices } = open(place)

        openList(choices)
        choices.choose('FEAT-92')
        assert.equal(choices.field.value, 'FEAT-92', place.label)
        assert.deepEqual(table.shownIds(), place.rowsOfFeat92, place.label)
        assert.equal(choices.isOpen(), false, place.label)
      }
    }
  })

  it('chaque choix se lit « identifiant · titre », et n’écrit que l’identifiant dans le champ [FEAT-151 AC-38]', () => {
    for (const place of [WORK_ITEMS, FOLLOW_UPS, RELATIONS]) {
      const { choices } = open(place)

      choices.pressArrow()
      assert.deepEqual(choices.shownTexts(), ALL_CHOICES.map(([id, title]) => `${id} · ${title}`), place.label)
      choices.choose('TEC-101')
      assert.equal(choices.field.value, 'TEC-101', place.label)
    }
  })

  it('au clavier, les flèches passent d’un choix à l’autre et Entrée prend celui qui est annoncé, le focus restant dans le champ [FEAT-151 AC-30]', () => {
    const { document, table, choices } = open()
    const STEPS = [
      ['ArrowDown', 'FEAT-91'],
      ['ArrowDown', 'FEAT-92'],
      ['ArrowUp', 'FEAT-91'],
      ['ArrowDown', 'FEAT-92'],
    ]

    choices.type('feat-9')
    assert.equal(choices.activeId(), null, 'choix annoncé avant toute flèche')
    for (const [key, id] of STEPS) {
      pressKey(document, key)
      assert.equal(choices.activeId(), id, `${key} vers ${id}`)
      assert.ok(document.activeElement === choices.field, 'focus sorti du champ')
    }

    pressKey(document, 'Enter')
    assert.equal(choices.field.value, 'FEAT-92')
    assert.deepEqual(table.shownIds(), ['FEAT-92/F1'])
    assert.equal(choices.isOpen(), false)
  })

  it('ouverte par la flèche, elle suit ce que le champ contient, après un choix comme après la remise à zéro du tableau [FEAT-151 AC-30]', () => {
    const { document, table, choices } = open()

    choices.type('feat-9')
    choices.choose('FEAT-92')
    choices.pressArrow()
    assert.deepEqual(choices.shownIds(), ['FEAT-92'])

    pressKey(document, 'Escape')
    table.reset()
    choices.pressArrow()
    assert.deepEqual(choices.shownChoices(), ALL_CHOICES)
  })

  it('écrire abandonne le choix annoncé par une flèche du clavier : Entrée garde ce qui est écrit, avec son filtre [FEAT-151 AC-30]', () => {
    const { document, table, choices } = open()

    choices.type('feat-9')
    pressKey(document, 'ArrowDown')
    assert.equal(choices.activeId(), 'FEAT-91')

    choices.type('tec')
    assert.equal(choices.activeId(), null)

    pressKey(document, 'Enter')
    assert.equal(choices.field.value, 'tec')
    assert.deepEqual(table.shownIds(), ['TEC-101/F1'])
  })

  it('la touche flèche bas ouvre la liste fermée, complète quand le champ est vide, et la rouvre après Échap [FEAT-151 AC-30]', () => {
    const { document, choices } = open()

    focusOn(choices.field)
    assert.equal(choices.isOpen(), false, 'ouverte par le seul focus')
    pressKey(document, 'ArrowDown')
    assert.equal(choices.isOpen(), true)
    assert.deepEqual(choices.shownChoices(), ALL_CHOICES)

    pressKey(document, 'Escape')
    assert.equal(choices.isOpen(), false, 'encore ouverte après Échap')
    pressKey(document, 'ArrowDown')
    assert.equal(choices.isOpen(), true, 'pas rouverte après Échap')
  })

  it('Échap, un clic ailleurs ou le focus parti du champ la ferment et gardent ce qui est écrit, avec son filtre [FEAT-151 AC-30]', () => {
    const EXAMPLES = {
      Échap: ({ document }) => pressKey(document, 'Escape'),
      'clic dans le tableau': ({ table }) => clickWithMouse(table.cell('FEAT-91/F1', 'Texte')),
      'focus parti': ({ document }) => removeFocus(document),
    }

    for (const [name, close] of Object.entries(EXAMPLES)) {
      const page = open()

      page.choices.type('feat')
      assert.equal(page.choices.isOpen(), true, `avant : ${name}`)
      close(page)
      assert.equal(page.choices.isOpen(), false, name)
      assert.equal(page.choices.field.value, 'feat', name)
      assert.deepEqual(page.table.shownIds(), ['FEAT-91/F1', 'FEAT-92/F1'], name)
    }
  })

  it('le champ est annoncé avec sa liste, ouverte ou fermée, et la flèche lui donne le focus [FEAT-151 AC-30]', () => {
    const { document, choices } = open()
    const { field } = choices
    assert.equal(field.getAttribute('role'), 'combobox')
    assert.equal(field.getAttribute('aria-expanded'), 'false')

    choices.pressArrow()
    assert.equal(field.getAttribute('aria-expanded'), 'true')
    assert.ok(document.activeElement === field, 'focus hors du champ')

    pressKey(document, 'Escape')
    assert.equal(field.getAttribute('aria-expanded'), 'false')
  })

  it('dans le tableau des chantiers, la flèche ouvre la même liste, écrire la réduit, et un choix, au clic ou au clavier, remplit le champ, filtre le tableau et rend le focus au bouton de filtre [FEAT-151 AC-34]', () => {
    const WAYS_TO_CHOOSE = {
      clic: ({ choices }) => choices.choose('FEAT-92'),
      clavier: ({ document }) => ['ArrowDown', 'ArrowDown', 'Enter'].forEach((key) => pressKey(document, key)),
    }

    for (const [name, chooseFeat92] of Object.entries(WAYS_TO_CHOOSE)) {
      const page = open(WORK_ITEMS)
      const { document, table, choices } = page
      choices.pressArrow()
      assert.deepEqual(choices.shownChoices(), ALL_CHOICES)

      choices.type('feat-9')
      assert.deepEqual(choices.shownIds(), ['FEAT-91', 'FEAT-92'])

      chooseFeat92(page)
      assert.equal(choices.field.value, 'FEAT-92', name)
      assert.deepEqual(table.shownIds(), WORK_ITEMS.rowsOfFeat92, name)
      assert.equal(choices.isOpen(), false, name)
      assert.ok(document.activeElement === table.filterButton('Identifiant'), `focus ailleurs que sur le bouton de filtre : ${name}`)
    }
  })
})
