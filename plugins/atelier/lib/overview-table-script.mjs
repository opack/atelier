// Sort, search, filters and followed links of the tables of the overview page; `normalize` is also used by
// the CLI. No import: the page embeds these functions as text (String(fn)), so each one stands alone, without
// free variables.

// `text` as it is compared: without accents, case or surrounding spaces.
export function normalize(text) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

// Whether each word of `query` starts a word of `text`, in any order; true when `query` has no word.
// Every character other than a letter or a digit separates two words. `normalize` is the function above.
export function matchesWords(text, query, normalize) {
  const separator = /[^\p{L}\p{N}]+/u
  const wordsOf = (value) => normalize(value).split(separator).filter((word) => word !== '')

  const textWords = wordsOf(text)
  return wordsOf(query).every((typed) => textWords.some((word) => word.startsWith(typed)))
}

// Whether the work item `id`, of title `title`, is one that `query` asks for. A query shaped as an
// identifier names that work item only (`TEC-1`, not `TEC-101`); any other one follows the rule of
// `matchesWords` on the identifier and the title. `helpers`: { matchesWords, normalize }, the functions above.
export function matchesIdentifier(id, title, query, helpers) {
  const typed = helpers.normalize(query)
  const identifierShape = /^[a-z]+-\d+$/
  if (identifierShape.test(typed)) {
    return typed === helpers.normalize(id)
  }
  return helpers.matchesWords(id + ' ' + title, query, helpers.normalize)
}

// The sort that a click on the button of the order `column` gives, after `sort`: ascending, descending, then
// null, the default order. A sort is { column, direction }, `direction` being a value of `aria-sort`.
export function nextSort(sort, column) {
  if (sort?.column !== column) {
    return { column, direction: 'ascending' }
  }
  if (sort.direction === 'ascending') {
    return { column, direction: 'descending' }
  }
  return null
}

// A new list of the rows { position, values, tieValues } in the order of `sort`; null gives the default
// order, the one of `position`. The values of a column are numbers or texts, or null for an empty cell; the
// numbers inside texts are compared as numbers. Empty cells stay last in both directions. Rows of equal
// values follow their `tieValues` (numbers, optional), ascending in both directions, those without one last,
// then the default order.
export function sortRows(rows, sort) {
  const byPosition = (a, b) => a.position - b.position

  function byTie(a, b) {
    const first = a.tieValues?.[sort.column] ?? null
    const second = b.tieValues?.[sort.column] ?? null
    if (first === null || second === null) {
      return (first === null) - (second === null)
    }
    return first - second
  }

  const amongEquals = (a, b) => byTie(a, b) || byPosition(a, b)

  function byColumn(a, b) {
    const first = a.values[sort.column]
    const second = b.values[sort.column]
    if (first === null || second === null) {
      return (first === null) - (second === null) || amongEquals(a, b)
    }

    const ascendingOrder = typeof first === 'number'
      ? first - second
      : first.localeCompare(second, undefined, { sensitivity: 'base', numeric: true })
    const order = sort.direction === 'descending' ? -ascendingOrder : ascendingOrder
    return order || amongEquals(a, b)
  }

  return [...rows].sort(sort ? byColumn : byPosition)
}

// Whether a row { filterValues, searchedText, closed, workItems, epics } is shown by `display` { filters,
// query, workItem, epic }. `filterValues` gives the list of values of the row by filter, and `filters` the
// chosen ones: the row needs one of them, and a filter with none filters nothing. `workItem` is the text of the
// field of a work item, which asks for one of the [identifier, title] of `workItems`; `epic`, that of the field
// « EPIC », for one of `epics`. A closed row is hidden unless a state or the favorites are chosen, or words are
// searched or typed in the field of a work item. `helpers`: { matchesIdentifier, matchesWords, normalize }, the
// functions above.
export function isRowShown(row, display, helpers) {
  const { filters, query, workItem, epic } = display

  const hasWords = (text) => /[\p{L}\p{N}]/u.test(text)
  const showsClosed = filters.state?.length || filters.favorite?.length || hasWords(query) || hasWords(workItem)
  if (row.closed && !showsClosed) {
    return false
  }

  const isNamed = (typed, named) => !hasWords(typed) || named.some(([id, title]) => helpers.matchesIdentifier(id, title, typed, helpers))
  const passesFilters = Object.entries(filters).every(([key, chosen]) => chosen.length === 0 || chosen.some((value) => row.filterValues[key].includes(value)))
  return isNamed(workItem, row.workItems) && isNamed(epic, row.epics) && passesFilters && helpers.matchesWords(row.searchedText, query, helpers.normalize)
}

// Brings to life the table inside `element` (`[data-table]`): sort by the buttons `[data-sort]` of the headers
// `[data-column]`, counters `[data-counter]` (named after their filter), fields `[data-work-item-field]` (their
// `data-field` naming what they ask: the rows name it in `data-work-items` or `data-epics`), search
// `[data-search]` and buttons `[data-reset]` and `[data-clear-sorts]`. A table may have no counter, field, search
// nor `[data-reset]`. A filled field shows its cross `[data-clear]` and, in a header, marks the filter button of
// its column. The button `[data-reset]` clears what filters above the table (counters, search, fields outside the
// headers); `[data-clear-sorts]`, the sort and the fields of the headers. Each one is only shown when there is
// something to clear. Each counter gives the number of rows that it would show. A `change` sent from a row has its
// values read again; the row moves only if what the table is sorted by changed, and the control that sent the
// event keeps the focus. The filter bar `[data-filters]` and the buttons, inactive without this script, are
// activated. A link to a row of the table (`#` and its id), from anywhere in the document or from the address of
// the page, shows the row, brings it to the screen and gives it the class `reached`. `helpers`: the functions
// exported by this module.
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
    const closed = rowElement.hasAttribute('data-closed')

    const workItems = JSON.parse(rowElement.getAttribute('data-work-items') ?? '[]')
    const epics = JSON.parse(rowElement.getAttribute('data-epics') ?? '[]')

    return { element: rowElement, position, values, tieValues, filterValues, searchedText, closed, workItems, epics }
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

    return { filters, query: searchField?.value ?? '', workItem: '', epic: '', ...typed }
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

  // A closed row is shown by the counter of its state.
  function chooseStateOf(row) {
    for (const counter of counters) {
      if (counterKeyOf(counter) === 'state' && row.filterValues.state.includes(counter.value)) {
        choose(counter, true)
      }
    }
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
      if (row.closed) {
        chooseStateOf(row)
      }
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
      choose(counter, !isChosen(counter))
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
  // The browser may have kept the values of the fields.
  showRows()
  reachAddressedRow()
}
