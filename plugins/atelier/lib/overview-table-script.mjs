// The live tables of the overview page: sort, filters, search and followed links. No import: the page embeds these
// functions as text (String(fn)), so each one stands alone, without free variables.

// Brings to life the table inside `element` (`[data-table]`): sort by the buttons `[data-sort]` of the headers
// `[data-column]`, counters `[data-counter]` (named after their filter), fields `[data-work-item-field]` (their
// `data-field` naming what they ask: the rows list it under that name in `data-named`), search
// `[data-search]` and buttons `[data-reset]` and `[data-clear-sorts]`. A table may have no counter, field, search
// nor `[data-reset]`. A filled field shows its cross `[data-clear]` and, in a header, marks the filter button of
// its column. The button `[data-reset]` clears what filters above the table (counters, search, fields outside the
// headers); `[data-clear-sorts]`, the sort and the fields of the headers. Each one is only shown when there is
// something to clear. Each counter gives the number of rows that it would show. A `change` sent from a row has its
// values read again; the row moves only if what the table is sorted by changed, and the control that sent the
// event keeps the focus. The filter bar `[data-filters]` and the buttons, inactive without this script, are
// activated. The counter `[data-opening]`, if any, is chosen when the table starts; it and the other counters
// of its group `[data-gathering]` replace each other. A link to a row of the table (`#` and its id), from
// anywhere in the document or from the address of the page, shows the row, brings it to the screen and gives it
// the class `reached`. `helpers`: the functions exported by overview-rows-script.mjs.
export function startTable(element, helpers) {
  const headers = [...element.querySelectorAll('[data-column]')]
  const counters = [...element.querySelectorAll('[data-counter]')]
  const searchField = element.querySelector('[data-search]')
  const fields = [...element.querySelectorAll('[data-work-item-field]')]
  const headerFields = [...element.querySelectorAll('[data-column-filter] [data-work-item-field]')]
  // What filters above the table.
  const controlsAbove = [searchField, ...fields.filter((field) => !headerFields.includes(field))].filter(Boolean)
  const resetButton = element.querySelector('[data-reset]')
  const clearSortsButton = element.querySelector('[data-clear-sorts]')
  const shownCount = element.querySelector('[data-shown]')
  const noResult = element.querySelector('[data-no-result]')

  const columnOf = (header) => header.getAttribute('data-column')
  const counterKeyOf = (counter) => counter.getAttribute('data-counter')
  const isChosen = (counter) => counter.getAttribute('aria-pressed') === 'true'
  const choose = (counter, chosen) => counter.setAttribute('aria-pressed', String(chosen))
  const isOpening = (counter) => counter.hasAttribute('data-opening')
  const openingCounter = counters.find(isOpening)
  const filterKeys = counters.map(counterKeyOf)

  // The sort buttons of the headers. Each one gives the order `name`: its column, then its key.
  const sortButtons = headers.flatMap((header, index) => [...header.querySelectorAll('[data-sort]')].map((button) => {
    const key = button.getAttribute('data-sort')
    return { button, header, index, key, name: columnOf(header) + '/' + key }
  }))

  // What a cell is sorted by for the key `key`: its rank when it has one, else its text; null when it is empty.
  function sortValue(cell, key) {
    const rank = cell.getAttribute('data-sort-' + key)
    if (rank !== null) {
      return rank === '' ? null : Number(rank)
    }
    const text = cell.textContent.trim()
    return text === '' ? null : text
  }

  function readFilterValues(rowElement) {
    const valuesOf = (key) => (rowElement.getAttribute('data-filter-' + key) ?? '').split(' ').filter(Boolean)

    return Object.fromEntries(filterKeys.map((key) => [key, valuesOf(key)]))
  }

  // What the row is sorted by, by order (see `sortButtons`).
  function readSortValues(rowElement) {
    const cells = [...rowElement.querySelectorAll('td')]
    const values = {}
    const tieValues = {}
    for (const { index, key, name } of sortButtons) {
      values[name] = sortValue(cells[index], key)
      const tie = cells[index].getAttribute('data-tie-value')
      tieValues[name] = tie ? Number(tie) : null
    }

    return { values, tieValues }
  }

  function readRow(rowElement, position) {
    const cells = [...rowElement.querySelectorAll('td')]
    const { values, tieValues } = readSortValues(rowElement)
    const filterValues = readFilterValues(rowElement)
    const searchedCells = cells.filter((cell) => cell.hasAttribute('data-searched'))
    const searchedText = searchedCells.map((cell) => cell.textContent).join(' ')
    const named = JSON.parse(rowElement.getAttribute('data-named') ?? '{}')

    return { element: rowElement, position, values, tieValues, filterValues, searchedText, named }
  }

  const rows = [...element.querySelectorAll('[data-row]')].map(readRow)
  const rowsByHash = new Map(rows.map((row) => ['#' + row.element.getAttribute('id'), row]))
  const page = element.ownerDocument
  const view = page.defaultView
  let sort = null
  // The page may have removed rows that it was written with.
  element.querySelector('[data-total]').textContent = String(rows.length)

  // What the counters and the fields ask for.
  function askedDisplay() {
    const filters = Object.fromEntries(filterKeys.map((key) => [key, []]))
    for (const counter of counters.filter(isChosen)) {
      filters[counterKeyOf(counter)].push(counter.value)
    }
    const typed = Object.fromEntries(fields.map((field) => [field.getAttribute('data-field'), field.value]))

    return { filters, query: searchField?.value ?? '', typed }
  }

  // The number of a counter leaves out the choices of its group. At zero it is inactive, unless it is chosen:
  // it can still be released.
  function showCount(counter, display) {
    const filters = { ...display.filters, [counterKeyOf(counter)]: [counter.value] }
    const count = rows.filter((row) => helpers.isRowShown(row, { ...display, filters }, helpers)).length

    counter.querySelector('[data-badge]').textContent = String(count)
    counter.setAttribute('data-count', String(count))
    counter.disabled = count === 0 && !isChosen(counter)
  }

  // A filled field shows its cross; the filter button of its column is marked, and names what it holds.
  function markField(field) {
    field.closest('[data-choices]').querySelector('[data-clear]').hidden = field.value === ''

    const button = field.closest('[data-column-filter]')?.querySelector('[data-filter-button]')
    if (!button) {
      return
    }
    const name = button.getAttribute('data-name')
    if (field.value === '') {
      button.removeAttribute('data-filtering')
      button.setAttribute('aria-label', name)
    } else {
      button.setAttribute('data-filtering', '')
      button.setAttribute('aria-label', name + ' : ' + field.value)
    }
  }

  function showRows() {
    const display = askedDisplay()

    let count = 0
    for (const row of rows) {
      const shown = helpers.isRowShown(row, display, helpers)
      row.element.hidden = !shown
      count += shown ? 1 : 0
    }
    shownCount.textContent = String(count)
    noResult.hidden = count > 0

    for (const counter of counters) {
      showCount(counter, display)
    }
    for (const field of fields) {
      markField(field)
    }
    // Each button that clears is shown when it has something to clear.
    if (resetButton) {
      resetButton.hidden = !controlsAbove.some((control) => control.value !== '') && !counters.some(isChosen)
    }
    clearSortsButton.hidden = sort === null && headerFields.every((field) => field.value === '')
  }

  function readChangedRow(event) {
    const rowElement = event.target.closest('[data-row]')
    const changed = rows.find((row) => row.element === rowElement)
    if (changed) {
      const sortedValue = changed.values[sort?.column]
      Object.assign(changed, readSortValues(rowElement), { filterValues: readFilterValues(rowElement) })
      showRows()
      if (changed.values[sort?.column] !== sortedValue) {
        sortBy(sort)
        // Moving the row takes the focus away from the control that sent the event.
        event.target.focus({ preventScroll: true })
      }
    }
  }

  function sortBy(newSort) {
    sort = newSort
    for (const row of helpers.sortRows(rows, sort)) {
      row.element.parentNode.appendChild(row.element)
    }

    for (const header of headers) {
      header.setAttribute('aria-sort', 'none')
    }
    // Only a header with several keys announces on its buttons which one is active.
    for (const { button, header, name } of sortButtons) {
      const active = sort?.column === name
      if (active) {
        header.setAttribute('aria-sort', sort.direction)
      }
      if (button.hasAttribute('aria-pressed')) {
        button.setAttribute('aria-pressed', String(active))
      }
    }
    showRows()
  }

  function empty(controls) {
    for (const control of controls) {
      control.value = ''
    }
  }

  function clearCriteria() {
    for (const counter of counters) {
      choose(counter, false)
    }
    empty(controlsAbove)
  }

  function reset() {
    clearCriteria()
    showRows()
  }

  // The default order, and the fields of the headers empty; what filters above the table stays.
  function clearSorts() {
    empty(headerFields)
    sortBy(null)
  }

  // The opening counter and those that it gathers, written with it in its group, replace each other.
  function toggle(counter) {
    const chosen = !isChosen(counter)
    choose(counter, chosen)
    const group = counter.closest('[data-gathering]')
    if (!chosen || !group) {
      return
    }
    for (const other of group.querySelectorAll('[data-counter]')) {
      if (other !== counter && (isOpening(counter) || isOpening(other))) {
        choose(other, false)
      }
    }
  }

  // Under the filter of the opening counter, chooses the first counter that shows `row`: the opening one, written
  // first, else that of the value of the row.
  function chooseCounterShowing(row) {
    if (!openingCounter) {
      return
    }
    const key = counterKeyOf(openingCounter)
    const showing = counters.find((counter) => counterKeyOf(counter) === key && row.filterValues[key].includes(counter.value))
    choose(showing, true)
  }

  function highlight(rowElement) {
    rowElement.classList.remove('reached')
    // Reading the layout between the two changes restarts the animation of a row already highlighted.
    void rowElement.offsetWidth
    rowElement.classList.add('reached')
  }

  // Brings to the screen, shown and highlighted, the row that `hash` leads to, if it is one of this table;
  // the sort stays.
  function reachRow(hash) {
    const row = rowsByHash.get(hash)
    if (!row) {
      return
    }
    if (row.element.hidden) {
      // The fields of the headers too: the row must be shown.
      clearCriteria()
      empty(headerFields)
      chooseCounterShowing(row)
      showRows()
    }
    highlight(row.element)
    row.element.scrollIntoView()
  }

  function reachAddressedRow() {
    reachRow(view.location.hash)
  }

  // A link to another address is followed by the browser, then by `hashchange`. A link to the current one
  // sends no such event: a click on it is followed here.
  function followLinkToSameAddress(event) {
    const link = event.target.closest('a')
    const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey
    if (link && !opensElsewhere && link.hash === view.location.hash) {
      reachRow(link.hash)
    }
  }

  for (const { button, name } of sortButtons) {
    button.addEventListener('click', () => sortBy(helpers.nextSort(sort, name)))
    button.disabled = false
  }
  for (const counter of counters) {
    counter.addEventListener('click', () => {
      toggle(counter)
      showRows()
    })
  }
  element.addEventListener('change', readChangedRow)
  searchField?.addEventListener('input', showRows)
  for (const field of fields) {
    field.addEventListener('input', showRows)
  }
  resetButton?.addEventListener('click', reset)
  clearSortsButton.addEventListener('click', clearSorts)
  // Once ended, the highlight is removed: a row shown again would play it again.
  element.addEventListener('animationend', (event) => event.target.classList.remove('reached'))
  page.addEventListener('click', followLinkToSameAddress)
  view.addEventListener('hashchange', reachAddressedRow)

  const filterBar = element.querySelector('[data-filters]')
  if (filterBar) {
    filterBar.hidden = false
  }
  if (openingCounter) {
    choose(openingCounter, true)
  }
  // The browser may have kept the values of the fields.
  showRows()
  reachAddressedRow()
}
