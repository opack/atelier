import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { clickWithMouse, isShown } from './helpers-overview-dom.mjs'
import { openFollowUp } from './helpers-overview-follow-ups.mjs'
import { accessibleName, commitOf, historyModelOf } from './helpers-overview-history.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { focusOn, pressKey, removeFocus } from './helpers-overview-popup.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'
import { followLink, openTabOf } from './helpers-overview-window.mjs'

// The fields of the tables of the work items, of the follow-ups and of the relations, and « Auteur » in « Sans
// chantier »: the list that each one opens, the choice made in it with the mouse or the keyboard, and the cross that
// empties it. Which rows a text keeps: overview-page-work-items-filters.test.mjs, overview-page-epic-field.test.mjs,
// overview-page-follow-ups-filters.test.mjs, overview-page-relations.test.mjs and overview-page-unattached.test.mjs.
// The frame that holds a field: overview-page-column-filters.test.mjs. How the list looks is checked in a browser.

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
const RELATIONS = { firstColumn: 'Chantier', label: 'Chantier ou chantier lié', rowsOfFeat92: ['TEC-101'] }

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

  it('ouverte par la flèche, elle suit ce que le champ contient, après un choix comme après « Effacer les filtres », qui vide un champ placé au-dessus du tableau [FEAT-151 AC-30]', () => {
    const { document, table, choices } = open(RELATIONS)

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

describe('page of the overview: the cross of a field', () => {
  // Every row is of FEAT-20 or of FIX-8, and names one EPIC of its own; FIX-8 waits for FEAT-20, which resumes its
  // follow-up. Those of the commits without any work item are of Zoé or of Yann.
  const waitingForFeat20 = { state: 'blocked', step: 'plan', causes: [{ cause: 'not-done', dependency: 'FEAT-20', status: 'signed' }] }
  const resumedByFeat20 = { state: 'in-progress', by: [{ id: 'FEAT-20', state: 'in-progress', branches: [] }] }
  const unattachedCommits = [
    commitOf('2026-12-07T10:00:00.000Z', { author: 'Zoé', kind: 'other' }),
    commitOf('2026-12-06T10:00:00.000Z', { author: 'Yann', kind: 'other' }),
  ]
  const model = historyModelOf({ unattachedCommits }, {
    workItems: [workItemOf('FEAT-20', { parent: ['EPIC-7'] }), workItemOf('FIX-8', { parent: ['EPIC-12'], ...waitingForFeat20 })],
    followUps: [openFollowUp('FEAT-20/F1', 'texte', '2026-11-20'), { ...openFollowUp('FIX-8/F1', 'texte', '2026-11-20'), ...resumedByFeat20 }],
    relations: [
      { source: 'FEAT-20', relation: 'parent', target: 'EPIC-7', targetKnown: false },
      { source: 'FIX-8', relation: 'parent', target: 'EPIC-12', targetKnown: false },
    ],
  })
  // `typed` keeps the row `keptRow` alone; `filterColumn`: the column whose header holds the field, if one does.
  const FIELDS = [
    { firstColumn: 'Identifiant', label: 'Chantier', typed: 'fix-8', keptRow: 'FIX-8', filterColumn: 'Identifiant' },
    { firstColumn: 'Identifiant', label: 'EPIC', typed: 'epic-12', keptRow: 'FIX-8', filterColumn: 'EPIC' },
    { firstColumn: 'Identifiant', label: 'Causes', typed: 'feat-20', keptRow: 'FIX-8', filterColumn: 'Causes' },
    { firstColumn: 'Suite', label: 'Chantier d’origine', typed: 'fix-8', keptRow: 'FIX-8/F1', filterColumn: 'Suite' },
    { firstColumn: 'Suite', label: 'EPIC', typed: 'epic-12', keptRow: 'FIX-8/F1', filterColumn: 'EPIC' },
    { firstColumn: 'Suite', label: 'Traitée par', typed: 'feat-20', keptRow: 'FIX-8/F1', filterColumn: 'Traitée par' },
    { firstColumn: 'Chantier', label: 'Chantier ou chantier lié', typed: 'fix-8', keptRow: 'FIX-8' },
    { firstColumn: 'Chantier', label: 'Chantier', typed: 'fix-8', keptRow: 'FIX-8', filterColumn: 'Chantier' },
    { firstColumn: 'Chantier', label: 'Chantier lié', typed: 'epic-12', keptRow: 'FIX-8', filterColumn: 'Chantier lié' },
    { firstColumn: 'Date', label: 'Auteur', typed: 'zoe', keptRow: '2026-12-07', filterColumn: 'Auteur' },
  ]

  it('elle n’est montrée que si le champ est rempli ; activée, elle le vide, retire son filtre et y laisse le focus [FEAT-151 AC-46]', () => {
    for (const { firstColumn, label, typed, keptRow, filterColumn } of FIELDS) {
      const document = openPage(model)
      const table = tableReader(document, firstColumn)
      const atOpening = table.shownIds()
      const choices = table.choicesOf(label)
      const place = `${firstColumn}, ${label}`
      assert.equal(isShown(choices.cross()), false, `champ vide : ${place}`)
      assert.match(accessibleName(choices.cross()), /\p{L}/u, place)

      choices.type(typed)
      assert.deepEqual([isShown(choices.cross()), table.shownIds()], [true, [keptRow]], `champ rempli : ${place}`)

      clickWithMouse(choices.cross())
      assert.equal(choices.field.value, '', place)
      assert.deepEqual(table.shownIds(), atOpening, place)
      assert.ok(isShown(choices.field) && document.activeElement === choices.field, `focus hors du champ : ${place}`)
      assert.equal(isShown(choices.cross()), false, `champ vidé : ${place}`)
      if (filterColumn) {
        assert.equal(table.filterButton(filterColumn).hasAttribute('data-filtering'), false, `bouton encore marqué : ${place}`)
      }
    }
  })

  it('elle suit le champ : montrée après un choix dans la liste, masquée quand « Effacer les filtres » le vide [FEAT-151 AC-46]', () => {
    const { table, choices } = open(RELATIONS)

    choices.pressArrow()
    choices.choose('FEAT-92')
    assert.equal(isShown(choices.cross()), true)

    table.reset()
    assert.equal(isShown(choices.cross()), false)
  })

  it('vidé par un lien suivi vers une ligne masquée, le champ n’a plus de croix [FEAT-151 AC-46]', () => {
    const document = openPage(model)
    const workItems = tableReader(document, 'Identifiant')
    const linkToFeat20 = tableReader(document, 'Chantier').cell('FEAT-20', 'Chantier').querySelector('a')

    workItems.typeIn('Chantier', 'fix-8')
    followLink(linkToFeat20)
    const choices = workItems.choicesOf('Chantier')
    assert.equal(choices.field.value, '')
    assert.equal(isShown(choices.cross()), false)
  })
})
