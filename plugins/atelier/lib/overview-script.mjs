// The rule of age shared by `atelier list --problems` and the overview page. No import: the page
// embeds these functions as text (String(fn)), so each one stands alone, without free variables.

// Whether a work item is stale: its last commit is more than `staleDays` days older than `generatedAt`.
export function isStale(lastCommitAt, generatedAt, staleDays) {
  return (Date.parse(generatedAt) - Date.parse(lastCommitAt)) / (24 * 60 * 60 * 1000) > staleDays
}

// The work items to show as halted at `displayedAt`, the oldest first: those of `stale` (entries of the
// model, without those whose branch was not found) whose last commit is more than `staleDays` days
// before `displayedAt`, with their age in whole days. The judgement is made here, never on `stale`.
export function haltedWorkItems(stale, staleDays, displayedAt) {
  const day = 24 * 60 * 60 * 1000
  return stale
    .filter((entry) => !entry.code && (Date.parse(displayedAt) - Date.parse(entry.lastCommitAt)) / day > staleDays)
    .sort((a, b) => Date.parse(a.lastCommitAt) - Date.parse(b.lastCommitAt))
    .map((entry) => ({ id: entry.id, lastCommitAt: entry.lastCommitAt, age: Math.floor((Date.parse(displayedAt) - Date.parse(entry.lastCommitAt)) / day) }))
}

// Brings the table of the signed work items to the date of display: `halted` comes from `haltedWorkItems`,
// `texts` is { before, after, afterOne } (the mark is before + age + after, `afterOne` for one day, set by
// `textContent`). The halted ones move to the head, the oldest first, the others keep their order; the dated ones
// that advance are removed, from the table (`[data-stale-id]`) and from the list of its field
// (`[data-stale-choice]`). Without a row left, `[data-halted-table]` gives way to `[data-halted-none]`. An id of
// `halted` absent from the page is ignored. To be called before `startTable`, which counts the rows.
export function markHalted(document, halted, texts) {
  const rows = [...document.querySelectorAll('[data-stale-id]')]
  const rowsById = new Map(rows.map((row) => [row.getAttribute('data-stale-id'), row]))

  // The youngest first, each one put at the head.
  for (const { id, age } of [...halted].reverse()) {
    const row = rowsById.get(id)
    if (!row) {
      continue
    }
    row.querySelector('[data-halted-mark]').textContent = texts.before + age + (age === 1 ? texts.afterOne : texts.after)
    if (row.parentNode.firstChild !== row) {
      row.parentNode.insertBefore(row, row.parentNode.firstChild)
    }
  }

  const haltedIds = new Set(halted.map(({ id }) => id))
  const choices = [...document.querySelectorAll('[data-stale-choice]')]
  const isAdvancing = (element) => !haltedIds.has(element.getAttribute('data-stale-id') ?? element.getAttribute('data-stale-choice'))
  for (const element of [...rows, ...choices].filter(isAdvancing)) {
    element.remove()
  }

  const table = document.querySelector('[data-halted-table]')
  if (table && !table.querySelector('[data-row]')) {
    table.remove()
    document.querySelector('[data-halted-none]').hidden = false
  }
}
