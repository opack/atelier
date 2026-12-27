// Sort and search of the tables of the overview page, also used by the CLI. No import: the page embeds
// these functions as text (String(fn)), so each one stands alone, without free variables.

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
// of `position`. The values of a column are numbers or texts, or null for an empty cell. Empty cells stay
// last in both directions, and equal rows keep the default order.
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
      : first.localeCompare(second, undefined, { sensitivity: 'base' })
    const order = sort.direction === 'descending' ? -ascendingOrder : ascendingOrder
    return order || byPosition(a, b)
  }

  return [...rows].sort(sort ? byColumn : byPosition)
}
