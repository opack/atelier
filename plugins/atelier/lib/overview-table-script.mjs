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

// The sort that a click on the header of `column` gives, after `sort`: ascending, descending, then null,
// the default order. A sort is { column, direction }, `direction` being a value of `aria-sort`.
export function nextSort(sort, column) {
  if (sort?.column !== column) {
    return { column, direction: 'ascending' }
  }
  if (sort.direction === 'ascending') {
    return { column, direction: 'descending' }
  }
  return null
}

// A new list of the rows { position, values } in the order of `sort`; null gives the default order, the one
// of `position`. The values of a column are numbers or texts, or null for an empty cell; the numbers inside
// texts are compared as numbers. Empty cells stay last in both directions, and equal rows keep the default
// order.
export function sortRows(rows, sort) {
  const byPosition = (a, b) => a.position - b.position

  function byColumn(a, b) {
    const first = a.values[sort.column]
    const second = b.values[sort.column]
    if (first === null || second === null) {
      return (first === null) - (second === null) || byPosition(a, b)
    }

    const ascendingOrder = typeof first === 'number'
      ? first - second
      : first.localeCompare(second, undefined, { sensitivity: 'base', numeric: true })
    const order = sort.direction === 'descending' ? -ascendingOrder : ascendingOrder
    return order || byPosition(a, b)
  }

  return [...rows].sort(sort ? byColumn : byPosition)
}

// Whether a row { filterValues, searchedText, closed } is shown by `display` { filters, query, closedShown }.
// `filterValues` gives the list of values of the row by filter; a filter whose value is '' filters nothing.
// A closed row is hidden unless the closed ones are shown, a state is chosen or words are searched.
// `helpers`: { matchesWords, normalize }, the functions above.
export function isRowShown(row, display, helpers) {
  const { filters, query, closedShown } = display

  const searchesWords = /[\p{L}\p{N}]/u.test(query)
  const hiddenAsClosed = row.closed && !closedShown && !filters.state && !searchesWords
  if (hiddenAsClosed) {
    return false
  }

  const passesFilters = Object.entries(filters).every(([key, value]) => value === '' || row.filterValues[key].includes(value))
  return passesFilters && helpers.matchesWords(row.searchedText, query, helpers.normalize)
}

// Brings to life the table inside `element` (`[data-table]`): sort by the headers `[data-column]`, lists
// `[data-filter]`, search `[data-search]`, counters `[data-counter]` (named after a filter), and the buttons
// `[data-show-closed]` and `[data-reset]`. A table may have no counter and no `[data-show-closed]`. The
// filter bar `[data-filters]` and the buttons, inactive without this script, are activated. A link to a row
// of the table (`#` and its id), from anywhere in the document or from the address of the page, shows the
// row, brings it to the screen and gives it the class `reached`. `helpers`: the functions exported by this
// module.
export function startTable(element, helpers) {
  const headers = [...element.querySelectorAll('[data-column]')]
  const selects = [...element.querySelectorAll('[data-filter]')]
  const counters = [...element.querySelectorAll('[data-counter]')]
  const searchField = element.querySelector('[data-search]')
  const closedButton = element.querySelector('[data-show-closed]')
  const resetButton = element.querySelector('[data-reset]')
  const shownCount = element.querySelector('[data-shown]')
  const noResult = element.querySelector('[data-no-result]')

  const columnOf = (header) => header.getAttribute('data-column')
  const filterKeyOf = (select) => select.getAttribute('data-filter')

  // What a cell is sorted by: its rank when it has one, else its text; null when it is empty.
  function sortValue(cell) {
    const rank = cell.getAttribute('data-sort-value')
    if (rank !== null) {
      return rank === '' ? null : Number(rank)
    }
    const text = cell.textContent.trim()
    return text === '' ? null : text
  }

  function readRow(rowElement, position) {
    const cells = [...rowElement.querySelectorAll('td')]
    const values = {}
    headers.forEach((header, index) => {
      values[columnOf(header)] = sortValue(cells[index])
    })

    const filterValues = {}
    for (const select of selects) {
      const key = filterKeyOf(select)
      filterValues[key] = (rowElement.getAttribute('data-filter-' + key) ?? '').split(' ').filter(Boolean)
    }

    const searchedCells = cells.filter((cell) => cell.hasAttribute('data-searched'))
    const searchedText = searchedCells.map((cell) => cell.textContent).join(' ')
    const closed = rowElement.hasAttribute('data-closed')

    return { element: rowElement, position, values, filterValues, searchedText, closed }
  }

  const rows = [...element.querySelectorAll('[data-row]')].map(readRow)
  const rowsByHash = new Map(rows.map((row) => ['#' + row.element.getAttribute('id'), row]))
  const page = element.ownerDocument
  const view = page.defaultView
  let sort = null
  let closedShown = false

  function showRows() {
    const filters = {}
    for (const select of selects) {
      filters[filterKeyOf(select)] = select.value
    }
    const display = { filters, query: searchField.value, closedShown }

    let count = 0
    for (const row of rows) {
      const shown = helpers.isRowShown(row, display, helpers)
      row.element.hidden = !shown
      count += shown ? 1 : 0
    }
    shownCount.textContent = String(count)
    noResult.hidden = count > 0

    for (const counter of counters) {
      const pressed = filters[counter.getAttribute('data-counter')] === counter.value
      counter.setAttribute('aria-pressed', String(pressed))
    }
    closedButton?.setAttribute('aria-pressed', String(closedShown))
  }

  function sortBy(newSort) {
    sort = newSort
    for (const row of helpers.sortRows(rows, sort)) {
      row.element.parentNode.appendChild(row.element)
    }

    for (const header of headers) {
      const sorted = sort?.column === columnOf(header)
      header.setAttribute('aria-sort', sorted ? sort.direction : 'none')
    }
  }

  function clearFilters() {
    for (const select of selects) {
      select.value = ''
    }
    searchField.value = ''
  }

  function reset() {
    clearFilters()
    closedShown = false

    sortBy(null)
    showRows()
  }

  // A counter chooses its state in the list of the same name, or releases it when it is already chosen.
  function toggleCounter(counter) {
    const key = counter.getAttribute('data-counter')
    const select = selects.find((candidate) => filterKeyOf(candidate) === key)
    select.value = select.value === counter.value ? '' : counter.value
    showRows()
  }

  function toggleClosed() {
    closedShown = !closedShown
    showRows()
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
      clearFilters()
      if (row.closed) {
        closedShown = true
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
  // sends no such event: a click on it is followed here, instead of by the browser.
  function followLinkToSameAddress(event) {
    const link = event.target.closest('a')
    const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey
    if (!link || opensElsewhere || link.hash !== view.location.hash) {
      return
    }
    if (rowsByHash.has(link.hash)) {
      event.preventDefault()
      reachRow(link.hash)
    }
  }

  for (const header of headers) {
    const button = header.querySelector('button')
    button.addEventListener('click', () => sortBy(helpers.nextSort(sort, columnOf(header))))
    button.disabled = false
  }
  for (const counter of counters) {
    counter.addEventListener('click', () => toggleCounter(counter))
    counter.disabled = counter.getAttribute('data-count') === '0'
  }
  for (const select of selects) {
    select.addEventListener('change', showRows)
  }
  searchField.addEventListener('input', showRows)
  closedButton?.addEventListener('click', toggleClosed)
  resetButton.addEventListener('click', reset)
  // Once ended, the highlight is removed: a row shown again would play it again.
  element.addEventListener('animationend', (event) => event.target.classList.remove('reached'))
  page.addEventListener('click', followLinkToSameAddress)
  view.addEventListener('hashchange', reachAddressedRow)

  element.querySelector('[data-filters]').hidden = false
  // The browser may have kept the values of the lists and of the search.
  showRows()
  reachAddressedRow()
}
