// The filter buttons of the headers of the overview page and the frames that they open. No import: the page
// embeds these functions as text (String(fn)), so each one stands alone, without free variables.

// Brings to life each `[data-column-filter]` of `document`: its button `[data-filter-button]` opens and closes
// the frame that it controls, whose field takes the focus. A choice made in the list, or Escape once the list is
// closed, closes the frame and gives the focus back to the button; a click outside closes it and leaves the
// focus. What the field holds stays. To be started before `startChoices`, whose listeners close the list on the
// same keys.
export function startColumnFilters(document) {
  function startColumnFilter(columnFilter) {
    const button = columnFilter.querySelector('[data-filter-button]')
    const frame = document.getElementById(button.getAttribute('aria-controls'))
    const field = frame.querySelector('[data-work-item-field]')
    // The list of the field as a key found it, before it acted on it.
    let listWasOpen = false
    let choiceWasAnnounced = false
    let pressedInside = false

    const isInside = (event) => event.target.closest('[data-column-filter]') === columnFilter

    function setOpen(open) {
      frame.hidden = !open
      button.setAttribute('aria-expanded', String(open))
    }

    function closeToButton() {
      setOpen(false)
      button.focus()
    }

    button.addEventListener('click', () => {
      setOpen(frame.hidden)
      if (!frame.hidden) {
        field.focus()
      }
    })
    field.addEventListener('keydown', () => {
      listWasOpen = field.getAttribute('aria-expanded') === 'true'
      choiceWasAnnounced = field.hasAttribute('aria-activedescendant')
    })
    columnFilter.addEventListener('keydown', (event) => {
      const leaves = event.key === 'Escape' && !listWasOpen
      const chooses = event.key === 'Enter' && choiceWasAnnounced
      if (!frame.hidden && (leaves || chooses)) {
        closeToButton()
      }
      listWasOpen = false
      choiceWasAnnounced = false
    })
    columnFilter.addEventListener('click', (event) => {
      if (event.target.closest('[data-choice]')) {
        closeToButton()
      }
    })
    // A text selected from the field may be released outside: the press tells where the click started.
    document.addEventListener('mousedown', (event) => {
      pressedInside = isInside(event)
    })
    document.addEventListener('click', (event) => {
      if (!isInside(event) && !pressedInside) {
        setOpen(false)
      }
      pressedInside = false
    })
    button.disabled = false
  }

  document.querySelectorAll('[data-column-filter]').forEach(startColumnFilter)
}
