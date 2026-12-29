import assert from 'node:assert/strict'
import vm from 'node:vm'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { choicesReader } from './helpers-overview-choices.mjs'
import { chooseOption, chosenOption, click, documentOf, isShownInSection, shownText, shownTexts, typeText } from './helpers-overview-dom.mjs'
import { pageScripts } from './helpers-overview-page.mjs'
import { openTabOf, openWindow, scrollToAnchor } from './helpers-overview-window.mjs'

// A table of the overview page as its reader uses it: what is shown, and the counters, the sort buttons, the
// lists, the fields and the search found by their texts; and the links of the page, by the row they lead to.
// A gesture opens the tab of the table first; a reading says what the table shows once its tab is open.

// The document of the page of `model`, opened at the anchor `hash`, its script run with the window and the
// document alone, unless `withScript` is false.
export function openPage(model, { withScript = true, hash = '' } = {}) {
  const html = renderOverviewPage(model)
  const document = documentOf(html)
  const window = openWindow(document, hash)

  for (const code of withScript ? pageScripts(html) : []) {
    vm.runInNewContext(code, { window, document })
  }
  scrollToAnchor(document)
  return document
}

const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()

// The title of a column: the first text of its header, which its sort buttons may follow. A header hidden
// without the script has no such button.
const titleOf = (header) => shownTexts(header)[0] ?? textOf(header)
const isPressed = (button) => button.getAttribute('aria-pressed') === 'true'

// The name of the row that holds `element`: the text of its first cell, or null outside the rows of a table.
export function rowNameOf(element) {
  const row = element.closest('tbody tr')
  return row ? textOf(row.querySelector('td')) : null
}

// The links inside `element`, in order: [text, name of the row that the link leads to].
export function linksIn(element) {
  return [...element.querySelectorAll('a')].map((link) => {
    const href = link.getAttribute('href') ?? ''
    const target = href.startsWith('#') ? element.ownerDocument.getElementById(decodeURIComponent(href.slice(1))) : null
    assert.ok(target, `lien « ${link.textContent} » sans cible dans la page : ${href}`)
    return [link.textContent, rowNameOf(target)]
  })
}

// The label of `control`: its <label>, around it or tied by `for`, else its `aria-label`.
function labelOf(control, section) {
  const label = control.closest('label') ?? section.querySelector(`label[for="${control.getAttribute('id')}"]`)
  const text = label ? shownText(label) : control.getAttribute('aria-label') ?? ''
  return text.replace(/\s*:\s*$/, '').trim()
}

function only(elements, name) {
  assert.equal(elements.length, 1, `${name} : 1 attendu, ${elements.length} trouvé(s)`)
  return elements[0]
}

// The table whose first header reads `firstColumn`, with the counters and the filters of its section.
export function tableReader(document, firstColumn) {
  const tables = [...document.querySelectorAll('table')]
  const table = only(tables.filter((candidate) => titleOf(candidate.querySelector('th') ?? candidate) === firstColumn), `tableau « ${firstColumn} »`)
  const section = table.closest('section')

  const headers = new Map([...table.querySelectorAll('thead th')].map((header) => [titleOf(header), header]))
  const buttonsOutsideTable = () => [...section.querySelectorAll('button')].filter((button) => !button.closest('table'))
  // A counter is shown and reads the label of its state and a number, in any order.
  const counters = () => buttonsOutsideTable()
    .filter((button) => isShownInSection(button) && /\d/.test(textOf(button)))
    .map((button) => ({ button, label: textOf(button).replace(/[\d\s:()]+/g, ' ').trim(), count: Number(/\d+/.exec(textOf(button))[0]) }))

  const list = (label) => only([...section.querySelectorAll('select')].filter((select) => labelOf(select, section) === label), `liste « ${label} »`)
  const inputs = () => [...section.querySelectorAll('input')]
  const isWorkItemField = (input) => input.hasAttribute('data-work-item-field')
  const searchField = () => only(inputs().filter((input) => !isWorkItemField(input)), 'champ de recherche')
  const suggestionField = (label) => only(inputs().filter((input) => isWorkItemField(input) && labelOf(input, section) === label), `champ à suggestions « ${label} »`)
  const counter = (label) => only(counters().filter((candidate) => candidate.label === label), `compteur « ${label} »`)
  const button = (text) => only(buttonsOutsideTable().filter((candidate) => textOf(candidate) === text), `bouton « ${text} »`)
  // Its text is free: the only button that is neither a counter, nor « Montrer les clos », nor the arrow of a field.
  const isArrow = (candidate) => candidate.hasAttribute('aria-controls')
  const resetButton = () => only(buttonsOutsideTable().filter((candidate) => !/\d|Montrer les clos/.test(textOf(candidate)) && !isArrow(candidate)), 'bouton de remise à zéro')

  function assertColumn(column) {
    assert.ok(headers.has(column), `colonne « ${column} » absente : ${[...headers.keys()].join(' | ')}`)
  }

  function sortButtons(column) {
    assertColumn(column)
    return [...headers.get(column).querySelectorAll('button')]
  }

  // `key`: the text of the button; the title of the column when it has only one.
  const sortButton = (column, key = column) => only(sortButtons(column).filter((candidate) => textOf(candidate) === key), `bouton de tri « ${key} » de « ${column} »`)
  const liveRegion = () => only([...section.querySelectorAll('[aria-live]')].filter(isShownInSection), 'zone aria-live montrée')

  // The rows that fill every column (not a message), in the order of the page.
  const cellsOfShownRows = () => [...table.querySelectorAll('tbody tr')]
    .filter(isShownInSection)
    .map((row) => [...row.querySelectorAll('td')])
    .filter((cells) => cells.length === headers.size)

  // The cell of the column `column` in the row whose first cell reads `id`, shown or not.
  function cell(id, column) {
    assertColumn(column)
    const row = only([...table.querySelectorAll('tbody tr')].filter((candidate) => rowNameOf(candidate) === id), `ligne « ${id} »`)
    return row.querySelectorAll('td')[[...headers.keys()].indexOf(column)]
  }

  // What each cell of the shown row whose first cell reads `id` shows, by column.
  function cellsOf(id) {
    const cells = only(cellsOfShownRows().filter(([first]) => textOf(first) === id), `ligne « ${id} »`)
    return Object.fromEntries([...headers.keys()].map((column, index) => [column, shownText(cells[index])]))
  }

  // The suggestions of the field `label`, in order, once its arrow has opened them: [identifier, title].
  function suggestions(label) {
    openTabOf(section)
    const choices = choicesReader(suggestionField(label))
    choices.pressArrow()
    return choices.shownChoices()
  }

  // `act` as the reader does it: once the tab of the table is open.
  const gesture = (act) => (...values) => {
    openTabOf(section)
    act(...values)
  }

  return {
    section,
    headers,
    counters,
    counter,
    button,
    resetButton,
    sortButtons,
    list,
    searchField,
    suggestionField,
    suggestions,
    // The list of the field `label` and its gestures, once the tab of the table is open.
    choicesOf: (label) => choicesReader(suggestionField(label)),

    shownIds: () => cellsOfShownRows().map((cells) => textOf(cells[0])),
    // What the shown rows show: the text of each cell.
    shownRows: () => cellsOfShownRows().map((cells) => cells.map(shownText)),
    cellsOf,
    cell,
    // The numbers of the live region: the rows shown, and the total.
    result: () => (textOf(liveRegion()).match(/\d+/g) ?? []).map(Number),
    saysNoResult: () => /\baucun/i.test(shownText(table.closest('[data-table]'))),
    sorts: () => [...headers.values()].map((header) => header.getAttribute('aria-sort')),
    // The sort buttons announced as active: [column, key].
    activeSorts: () => [...headers.keys()].flatMap((column) => sortButtons(column).filter(isPressed).map((active) => [column, textOf(active)])),
    pressedCounters: () => counters().filter((candidate) => candidate.button.getAttribute('aria-pressed') === 'true').map(({ label }) => label),
    choices: (label) => [...list(label).querySelectorAll('option')].map(textOf),
    chosen: (label) => textOf(chosenOption(list(label))),
    label: (control) => labelOf(control, section),
    // All that the reader can change.
    display: () => ({
      ids: cellsOfShownRows().map((cells) => textOf(cells[0])),
      result: textOf(liveRegion()),
      sorts: [...headers.values()].map((header) => header.getAttribute('aria-sort')),
      choices: [...section.querySelectorAll('select')].map((select) => textOf(chosenOption(select))),
      typed: inputs().map((input) => input.value),
      pressedButtons: [...section.querySelectorAll('[aria-pressed="true"]')].map(textOf),
    }),

    sortBy: gesture((column, key) => click(sortButton(column, key))),
    clickCounter: gesture((label) => click(counter(label).button)),
    press: gesture((text) => click(button(text))),
    reset: gesture(() => click(resetButton())),
    choose: gesture((label, option) => chooseOption(list(label), option)),
    // Back to the first option, which filters nothing.
    release: gesture((label) => chooseOption(list(label), textOf(list(label).querySelector('option')))),
    typeIn: gesture((label, text) => typeText(suggestionField(label), text)),
    search: gesture((text) => typeText(searchField(), text)),
  }
}

export const openWorkItems = (model) => tableReader(openPage(model), 'Identifiant')
