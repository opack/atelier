// How the tables of the overview page search, filter and sort their rows; `normalize` is also used by the CLI.
// No import: the page embeds these functions as text (String(fn)), so each one stands alone, without free
// variables.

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

// Whether a row { filterValues, searchedText, named } is shown by `display` { filters, query, typed }.
// `filterValues` gives the list of values of the row by filter, and `filters` the chosen ones: the row needs one
// of them, and a filter with none filters nothing. `typed` gives the text of each field by its name, which asks
// for one of the [identifier, title] that `named` lists under that name. `query` is searched in `searchedText`.
// `helpers`: { matchesIdentifier, matchesWords, normalize }, the functions above.
export function isRowShown(row, display, helpers) {
  const { filters, query, typed } = display

  const hasWords = (text) => /[\p{L}\p{N}]/u.test(text)
  const isNamed = ([field, asked]) => !hasWords(asked) || row.named[field].some(([id, title]) => helpers.matchesIdentifier(id, title, asked, helpers))
  const passesFilters = Object.entries(filters).every(([key, chosen]) => chosen.length === 0 || chosen.some((value) => row.filterValues[key].includes(value)))
  return Object.entries(typed).every(isNamed) && passesFilters && helpers.matchesWords(row.searchedText, query, helpers.normalize)
}
