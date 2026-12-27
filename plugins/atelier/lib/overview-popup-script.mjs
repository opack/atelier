// The popup of the identifiers of the overview page: what it says of a work item, and when and where it
// opens. No import: the page embeds these functions as text (String(fn)), so each one stands alone, without
// free variables.

// The relations of the work item `id`, in both directions: for each kind, the references that it names, in
// the order of `relations`. An origin that is a follow-up reads `TEC-1/F2`; a work item that takes up
// several follow-ups of `id` is named once. The parent is not one of them.
export function relationsOf(relations, id) {
  const found = { dependsOn: [], awaitedBy: [], origin: [], originOf: [], replaces: [], replacedBy: [] }
  const directions = { 'depends-on': ['dependsOn', 'awaitedBy'], origin: ['origin', 'originOf'], replaces: ['replaces', 'replacedBy'] }

  for (const { source, relation, target, followUp } of relations) {
    if (!Object.hasOwn(directions, relation)) {
      continue
    }
    const [forward, backward] = directions[relation]
    if (source === id) {
      found[forward].push(followUp ? target + '/' + followUp : target)
    }
    if (target === id && !found[backward].includes(source)) {
      found[backward].push(source)
    }
  }
  return found
}

// Brings to life the popup `atelier-popup` of `document`, on the elements that it describes
// (`aria-describedby`): it opens for the one under the pointer, else for the one that has the focus, until
// Escape or a click on a link. The pointer may go onto it. Its lines `[data-popup-column]` are read in the
// row of the work item, its lines `[data-popup-relation]` in `relations`; an empty line is hidden.
// `helpers`: the functions exported by this module.
export function startPopup(document, relations, helpers) {
  const popup = document.getElementById('atelier-popup')
  if (!popup) {
    return
  }
  const view = document.defaultView
  const columnLines = [...popup.querySelectorAll('[data-popup-column]')]
  const relationLines = [...popup.querySelectorAll('[data-popup-relation]')]
  let hovered = null
  let focused = null

  const triggerOf = (element) => element.closest('[aria-describedby="atelier-popup"]')
  const isInPopup = (element) => Boolean(element?.closest('[id="atelier-popup"]'))

  function fillLine(line, value) {
    line.querySelector('dd').textContent = value
    line.hidden = value === ''
  }

  // A cell that lists its values gives one line for each.
  function cellText(cell) {
    const items = [...cell.querySelectorAll('li')]
    return items.length ? items.map((item) => item.textContent).join('\n') : cell.textContent
  }

  function fill(id, row) {
    const headers = [...row.closest('table').querySelectorAll('[data-column]')]
    const cells = [...row.querySelectorAll('td')]
    const columns = headers.map((header) => header.getAttribute('data-column'))
    for (const line of columnLines) {
      const cell = cells[columns.indexOf(line.getAttribute('data-popup-column'))]
      fillLine(line, cellText(cell))
    }

    const related = helpers.relationsOf(relations, id)
    for (const line of relationLines) {
      fillLine(line, related[line.getAttribute('data-popup-relation')].join(', '))
    }
  }

  // Against the trigger, without a gap that would lose the pointer: on its right, where the identifiers
  // above and below stay reachable; without room there, under it, or over it at the bottom of the window.
  function place(trigger) {
    // Room left for a scroll bar.
    const margin = 20
    const maxRight = view.innerWidth - margin
    const maxBottom = view.innerHeight - margin
    const anchor = trigger.getBoundingClientRect()
    const size = popup.getBoundingClientRect()

    let left = anchor.right
    let top = Math.max(anchor.bottom - size.height, Math.min(anchor.top, maxBottom - size.height))
    if (left + size.width > maxRight) {
      left = Math.max(0, Math.min(anchor.left, maxRight - size.width))
      top = anchor.bottom + size.height > maxBottom ? anchor.top - size.height : anchor.bottom
    }

    popup.style.left = left + view.scrollX + 'px'
    popup.style.top = top + view.scrollY + 'px'
  }

  function show() {
    const trigger = hovered ?? focused
    // A reference of follow-up shows its work item.
    const id = trigger?.textContent.split('/')[0]
    const row = id ? document.getElementById('atelier-' + id) : null
    popup.hidden = !row
    if (row) {
      fill(id, row)
      place(trigger)
    }
  }

  function close() {
    hovered = null
    focused = null
    show()
  }

  document.addEventListener('mouseover', (event) => {
    // A popup closed under the pointer uncovers an element that the reader did not move to.
    const isUncovered = popup.hidden && isInPopup(event.relatedTarget)
    if (!isInPopup(event.target) && !isUncovered) {
      hovered = triggerOf(event.target)
      show()
    }
  })
  document.addEventListener('mouseout', (event) => {
    // The pointer leaves the page.
    if (!event.relatedTarget) {
      hovered = null
      show()
    }
  })
  document.addEventListener('focusin', (event) => {
    focused = triggerOf(event.target)
    show()
  })
  document.addEventListener('focusout', () => {
    focused = null
    show()
  })
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      close()
    }
  })
  // A followed link takes the view away from the popup.
  document.addEventListener('click', (event) => {
    if (event.target.closest('a')) {
      close()
    }
  })
}
