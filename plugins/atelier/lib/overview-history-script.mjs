// The panel of the history of the overview page. No import: the page embeds these functions as text
// (String(fn)), so each one stands alone, without free variables.

// Brings to life the panel `atelier-history` of `document`: shows the column `[data-history-column]`, whose
// buttons `[data-history]` open the block `[data-history-of]` of their work item, and close it when pressed
// again. Escape, unless the popup is open, and the button `[data-history-close]` close it and give the focus
// back to the button that opened it; a click outside of it, following a link and a new address close it
// and leave the focus.
export function startHistoryPanel(document) {
  const panel = document.getElementById('atelier-history')
  if (!panel) {
    return
  }
  const popup = document.getElementById('atelier-popup')
  const blocks = [...panel.querySelectorAll('[data-history-of]')]
  let opener = null

  // Opens the panel on the work item of `button`; null closes it.
  function show(button) {
    opener?.setAttribute('aria-expanded', 'false')
    opener = button
    const id = button?.getAttribute('data-history')
    for (const block of blocks) {
      block.hidden = block.getAttribute('data-history-of') !== id
    }
    panel.hidden = !button

    if (button) {
      button.setAttribute('aria-expanded', 'true')
      panel.setAttribute('aria-labelledby', 'atelier-history-' + id)
      panel.focus()
    }
  }

  function closeToOpener() {
    const button = opener
    show(null)
    button.focus()
  }

  for (const button of document.querySelectorAll('[data-history]')) {
    button.addEventListener('click', () => (button === opener ? closeToOpener() : show(button)))
  }
  panel.querySelector('[data-history-close]').addEventListener('click', closeToOpener)
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && opener && popup.hidden) {
      closeToOpener()
    }
  })
  // A click, not a press: taking the scrollbar of the page presses the mouse without clicking. The press
  // still tells where a text selection started, so one released outside keeps the panel.
  let pressedInside = false
  document.addEventListener('mousedown', (event) => {
    pressedInside = Boolean(event.target.closest('#atelier-history'))
  })
  document.addEventListener('click', (event) => {
    const opensElsewhere = event.ctrlKey || event.metaKey || event.shiftKey
    const followsLink = event.target.closest('a') && !opensElsewhere
    const clickedOutside = !event.target.closest('#atelier-history') && !event.target.closest('[data-history]')
    if (followsLink || (clickedOutside && !pressedInside)) {
      show(null)
    }
  })
  document.defaultView.addEventListener('hashchange', () => show(null))

  for (const element of document.querySelectorAll('[data-history-column]')) {
    element.hidden = false
  }
}
