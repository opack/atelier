// The rule of age shared by `atelier list --problems` and the overview page. No import: the page
// embeds these functions as text (String(fn)), so each one stands alone, without free variables.

// Days between the last commit and the generation (ISO 8601 dates); fractional.
export function ageInDays(lastCommitAt, generatedAt) {
  return (Date.parse(generatedAt) - Date.parse(lastCommitAt)) / (24 * 60 * 60 * 1000)
}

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

// Marks the halted work items on the page: `halted` comes from `haltedWorkItems`, `texts` is { before, after }
// (the mark is before + age + after, set by `textContent`). The halted items move to the head of their list,
// the oldest first, the others keep their order; with at least one, the element `[data-problems-none]` is hidden.
// An id of `halted` absent from the page is ignored. Stands alone: no free variable, no import.
export function markHalted(document, halted, texts) {
  var items = document.querySelectorAll('[data-stale-id]')
  var byId = {}
  for (var i = 0; i < items.length; i++) {
    byId[items[i].getAttribute('data-stale-id')] = items[i]
  }
  for (var j = halted.length - 1; j >= 0; j--) {
    var item = Object.prototype.hasOwnProperty.call(byId, halted[j].id) ? byId[halted[j].id] : null
    if (!item) {
      continue
    }
    var mark = item.querySelector('[data-halted-mark]')
    if (mark) {
      mark.textContent = texts.before + halted[j].age + texts.after
    }
    var parent = item.parentNode
    if (parent && parent.firstChild !== item) {
      parent.insertBefore(item, parent.firstChild)
    }
  }
  var none = document.querySelector('[data-problems-none]')
  if (none && halted.length > 0) {
    none.hidden = true
  }
}
