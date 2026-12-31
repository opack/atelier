import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { click, clickWithMouse, isShown } from './helpers-overview-dom.mjs'
import { openFollowUp } from './helpers-overview-follow-ups.mjs'
import { accessibleName, commitOf, historyModelOf } from './helpers-overview-history.mjs'
import { workItemOf } from './helpers-overview-page.mjs'
import { focusOn, pressKey } from './helpers-overview-popup.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'
import { followLink, openTabOf } from './helpers-overview-window.mjs'

// The filter button in the header of a column of the overview page, and the small frame that it opens on the field
// of that column. What a field keeps and proposes: overview-page-choices.test.mjs and the tests of the filters of
// each table. How the button and the frame look is checked in a browser.

// FEAT-20 waits for FEAT-21, which resumes its follow-up. Zoé committed once without any work item, and Yann too.
const blockedBy = (dependency) => ({ state: 'blocked', step: 'plan', causes: [{ cause: 'not-done', dependency, status: 'signed' }] })
const MODEL = historyModelOf({
  unattachedCommits: [
    commitOf('2026-12-07T10:00:00.000Z', { author: 'Zoé', kind: 'other' }),
    commitOf('2026-12-06T10:00:00.000Z', { author: 'Yann', kind: 'other' }),
  ],
}, {
  workItems: [
    workItemOf('EPIC-7', { title: 'Vue exploitable', step: 'epic-children' }),
    workItemOf('FEAT-20', { parent: ['EPIC-7'], ...blockedBy('FEAT-21') }),
    workItemOf('FEAT-21', blockedBy('FEAT-90')),
  ],
  followUps: [
    { ...openFollowUp('FEAT-20/F1', 'texte', '2026-11-20'), state: 'blocked', by: [{ id: 'FEAT-21', state: 'blocked', branches: [] }] },
    openFollowUp('FEAT-21/F1', 'texte', '2026-11-20'),
  ],
  relations: [
    { source: 'FEAT-20', relation: 'parent', target: 'EPIC-7', targetKnown: true },
    { source: 'FEAT-21', relation: 'depends-on', target: 'FEAT-90', targetKnown: false },
  ],
})

// The columns that have a field, by table: its label, a text that keeps the row `keptRow` alone, and the choice
// that this text proposes.
const COLUMNS = [
  { firstColumn: 'Identifiant', column: 'Identifiant', label: 'Chantier', typed: 'feat-20', choice: 'FEAT-20', keptRow: 'FEAT-20' },
  { firstColumn: 'Identifiant', column: 'EPIC', label: 'EPIC', typed: 'exploitable', choice: 'EPIC-7', keptRow: 'FEAT-20' },
  { firstColumn: 'Identifiant', column: 'Causes', label: 'Causes', typed: 'feat-21', choice: 'FEAT-21', keptRow: 'FEAT-20' },
  { firstColumn: 'Suite', column: 'Suite', label: 'Chantier d’origine', typed: 'feat-20', choice: 'FEAT-20', keptRow: 'FEAT-20/F1' },
  { firstColumn: 'Suite', column: 'EPIC', label: 'EPIC', typed: 'exploitable', choice: 'EPIC-7', keptRow: 'FEAT-20/F1' },
  { firstColumn: 'Suite', column: 'Traitée par', label: 'Traitée par', typed: 'feat-21', choice: 'FEAT-21', keptRow: 'FEAT-20/F1' },
  { firstColumn: 'Chantier', column: 'Chantier', label: 'Chantier', typed: 'feat-20', choice: 'FEAT-20', keptRow: 'FEAT-20' },
  { firstColumn: 'Chantier', column: 'Chantier lié', label: 'Chantier lié', typed: 'exploitable', choice: 'EPIC-7', keptRow: 'FEAT-20' },
  { firstColumn: 'Date', column: 'Auteur', label: 'Auteur', typed: 'zoe', choice: 'Zoé', keptRow: '2026-12-07' },
]
// A column of each table whose cells have no link.
const COLUMN_WITHOUT_LINK = new Map([['Identifiant', 'État'], ['Suite', 'État'], ['Chantier', 'Relation'], ['Date', 'Type']])

// The filter of a column, its tab open: its button and its field, shown when its frame is open.
function openColumn({ firstColumn, column, label }, options) {
  const document = openPage(MODEL, options)
  const table = tableReader(document, firstColumn)
  openTabOf(table.section)

  return { document, table, button: table.filterButton(column), field: table.suggestionField(label) }
}

// `button` announces whether its frame is open, and is marked when its field is filled.
const isExpanded = (button) => button.getAttribute('aria-expanded') === 'true'
const isMarked = (button) => button.hasAttribute('data-filtering')

describe('page of the overview: field in the header of a column', () => {
  it('le bouton de filtre d’une colonne ouvre son champ, fermé à l’ouverture de la page, et lui donne le focus [FEAT-151 AC-39]', () => {
    for (const place of COLUMNS) {
      const { document, button, field } = openColumn(place)
      const name = `${place.firstColumn}, ${place.column}`
      assert.deepEqual([isShown(field), isExpanded(button)], [false, false], name)
      assert.notEqual(accessibleName(button), '', name)

      clickWithMouse(button)
      assert.deepEqual([isShown(field), isExpanded(button)], [true, true], name)
      assert.ok(document.activeElement === field, `focus hors du champ : ${name}`)
    }
  })

  it('Échap, un choix ou un clic en dehors ferme le champ sans retirer son filtre ; Échap et un choix rendent le focus au bouton [FEAT-151 AC-39]', () => {
    const WAYS_TO_CLOSE = {
      // The first one closes the list that typing opened.
      Échap: { close: ({ document }) => ['Escape', 'Escape'].forEach((key) => pressKey(document, key)), refocuses: true },
      'choix au clic': { close: ({ choices }, { choice }) => choices.choose(choice), chooses: true, refocuses: true },
      'choix au clavier': { close: ({ document }) => ['ArrowDown', 'Enter'].forEach((key) => pressKey(document, key)), chooses: true, refocuses: true },
      'clic dans le tableau': { close: ({ table }, { firstColumn, keptRow }) => clickWithMouse(table.cell(keptRow, COLUMN_WITHOUT_LINK.get(firstColumn))) },
      'clic au-dessus du tableau': { close: ({ table }) => clickWithMouse(table.section.querySelector('[aria-live]')) },
    }

    for (const place of COLUMNS) {
      for (const [name, { close, chooses = false, refocuses = false }] of Object.entries(WAYS_TO_CLOSE)) {
        const opened = openColumn(place)
        const { document, table, button, field } = opened
        const choices = table.choicesOf(place.label)
        const step = `${place.firstColumn}, ${place.column}, ${name}`

        choices.type(place.typed)
        assert.deepEqual([isShown(field), table.shownIds()], [true, [place.keptRow]], `avant : ${step}`)

        close({ ...opened, choices }, place)
        assert.deepEqual([isShown(field), isExpanded(button)], [false, false], step)
        assert.equal(field.value, chooses ? place.choice : place.typed, step)
        assert.deepEqual(table.shownIds(), [place.keptRow], step)
        assert.equal(document.activeElement === button, refocuses, `focus : ${step}`)
      }
    }
  })

  it('Échap ferme d’abord la liste ouverte, puis le champ [FEAT-151 AC-39]', () => {
    for (const place of COLUMNS) {
      const { document, table, field } = openColumn(place)
      const choices = table.choicesOf(place.label)

      choices.pressArrow()
      assert.equal(choices.isOpen(), true, place.column)
      pressKey(document, 'Escape')
      assert.deepEqual([choices.isOpen(), isShown(field)], [false, true], place.column)
      assert.ok(document.activeElement === field, `focus sorti du champ : ${place.column}`)

      pressKey(document, 'Escape')
      assert.equal(isShown(field), false, place.column)
    }
  })

  it('ouvrir le champ d’une colonne ferme celui de l’autre, dont le filtre reste [FEAT-151 AC-39]', () => {
    const { table } = openColumn(COLUMNS[0])
    const [itemField, epicField] = ['Chantier', 'EPIC'].map(table.suggestionField)

    table.typeIn('Chantier', 'feat')
    clickWithMouse(table.filterButton('EPIC'))
    assert.deepEqual([itemField, epicField].map(isShown), [false, true])
    assert.equal(itemField.value, 'feat')
    assert.deepEqual(table.shownIds(), ['FEAT-20', 'FEAT-21'])
  })

  it('au clavier, le bouton reçoit le focus et ouvre le champ [FEAT-151 AC-39]', () => {
    const { document, button, field } = openColumn(COLUMNS[0])

    focusOn(button)
    click(button)
    assert.equal(isShown(field), true)
    assert.ok(document.activeElement === field, 'focus hors du champ')
  })

  it('sans aucune ligne qui corresponde, l’en-tête et son bouton restent, et vider le champ rend les lignes [FEAT-151 AC-39]', () => {
    for (const place of COLUMNS) {
      const { document, table, button } = openColumn(place)
      const atOpening = table.shownIds()

      table.typeIn(place.label, 'zzz')
      pressKey(document, 'Escape')
      assert.deepEqual([table.shownIds(), isShown(button)], [[], true], place.column)

      table.typeIn(place.label, '')
      assert.deepEqual(table.shownIds(), atOpening, place.column)
    }
  })

  it('sans le script, les boutons de filtre sont inactifs et leurs champs masqués [FEAT-151 AC-39]', () => {
    for (const place of COLUMNS) {
      const { button, field } = openColumn(place, { withScript: false })

      assert.deepEqual([button.disabled, isShown(field)], [true, false], place.column)
      assert.equal(openColumn(place).button.disabled, false, place.column)
    }
  })

  it('dans « Relations », le champ qui cherche dans les deux colonnes est au-dessus du tableau, montré sans rien ouvrir [FEAT-151 AC-39]', () => {
    const table = tableReader(openPage(MODEL), 'Chantier')
    openTabOf(table.section)
    const field = table.suggestionField('Chantier ou chantier lié')

    assert.equal(isShown(field), true)
    assert.equal(field.closest('table'), null)
  })
})

describe('page of the overview: mark of a column that filters', () => {
  it('tant que son champ est rempli, le bouton est marqué et son nom donne la saisie, à jour ; elle seule est marquée [FEAT-151 AC-39]', () => {
    for (const place of COLUMNS) {
      const { table, button } = openColumn(place)
      const nameWithoutFilter = accessibleName(button)
      const otherColumns = COLUMNS.filter(({ firstColumn, column }) => firstColumn === place.firstColumn && column !== place.column).map(({ column }) => column)
      assert.equal(isMarked(button), false, place.column)

      for (const typed of ['fea', place.typed]) {
        table.typeIn(place.label, typed)
        assert.equal(isMarked(button), true, `${place.column}, « ${typed} »`)
        assert.ok(accessibleName(button).includes(typed), accessibleName(button))
        assert.deepEqual(otherColumns.filter((column) => isMarked(table.filterButton(column))), [], `marquées avec ${place.column}`)
      }

      table.choicesOf(place.label).choose(place.choice)
      assert.ok(accessibleName(button).includes(place.choice), accessibleName(button))

      table.typeIn(place.label, '')
      assert.deepEqual([isMarked(button), accessibleName(button)], [false, nameWithoutFilter], place.column)
    }
  })

  it('gardé par « Effacer les filtres », le champ marque toujours son bouton ; vidé par un lien suivi vers une ligne masquée, il ne le marque plus [FEAT-151 AC-39]', () => {
    const { table } = openColumn(COLUMNS[0])
    const buttons = ['Identifiant', 'EPIC'].map(table.filterButton)
    const namesWithoutFilter = buttons.map(accessibleName)
    const linkToEpic = table.cell('FEAT-20', 'EPIC').querySelector('a')

    table.typeIn('Chantier', 'feat')
    table.typeIn('EPIC', 'EPIC-7')
    table.search('titre')
    table.reset()
    assert.deepEqual(table.shownIds(), ['FEAT-20'])
    assert.deepEqual(buttons.map(isMarked), [true, true])

    followLink(linkToEpic)
    assert.deepEqual(table.shownIds(), ['FEAT-20', 'FEAT-21', 'EPIC-7'])
    assert.deepEqual(buttons.map(isMarked), [false, false])
    assert.deepEqual(buttons.map(accessibleName), namesWithoutFilter)
  })

  it('vidé par « Effacer les tris », le champ ne marque plus son bouton, qui retrouve son nom, et n’a plus de croix [FEAT-151 AC-51]', () => {
    for (const place of COLUMNS) {
      const { table, button } = openColumn(place)
      const nameWithoutFilter = accessibleName(button)

      table.typeIn(place.label, place.typed)
      assert.equal(isMarked(button), true, place.column)

      table.clearSorts()
      assert.deepEqual([isMarked(button), accessibleName(button)], [false, nameWithoutFilter], place.column)
      assert.equal(isShown(table.choicesOf(place.label).cross()), false, place.column)
    }
  })
})
