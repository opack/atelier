// The lists of the fields of the overview page: of a work item, of an EPIC or of an author. No import: the page
// embeds these functions as text (String(fn)), so each one stands alone, without free variables.

// Brings to life each field `[data-work-item-field]` of `document` as a `combobox`: its list, the one that it
// controls, opens by the arrow of its `[data-choices]`, by the arrow keys or as it is typed in, reduced to the
// choices `[data-choice]` whose words the field holds. A choice, by click or by the arrow keys and Enter, is
// written in the field, which then sends `input`; the cross `[data-clear]` empties it the same way and gives it
// the focus. Escape, or the focus leaving the field, closes the list.
// `helpers`: { matchesWords, normalize }, those of overview-rows-script.mjs.
export function startChoices(document, helpers) {
  function startField(field) {
    const list = document.getElementById(field.getAttribute('aria-controls'))
    const arrow = field.closest('[data-choices]').querySelector('button[aria-controls]')
    const cross = field.closest('[data-choices]').querySelector('[data-clear]')
    const options = [...list.querySelectorAll('[data-choice]')]
    let active = null

    // Announces `option` as the current choice; null announces none.
    function announce(option) {
      active?.setAttribute('aria-selected', 'false')
      active = option
      if (!option) {
        field.removeAttribute('aria-activedescendant')
        return
      }
      option.setAttribute('aria-selected', 'true')
      field.setAttribute('aria-activedescendant', option.getAttribute('id'))
      option.scrollIntoView({ block: 'nearest' })
    }

    function setOpen(open) {
      list.hidden = !open
      field.setAttribute('aria-expanded', String(open))
    }

    function close() {
      announce(null)
      setOpen(false)
    }

    // Shows the choices that the field asks for; the list stays closed without any.
    function open() {
      announce(null)
      for (const option of options) {
        option.hidden = !helpers.matchesWords(option.textContent, field.value, helpers.normalize)
      }
      setOpen(options.some((option) => !option.hidden))
    }

    function write(value) {
      field.value = value
      const { Event } = document.defaultView
      field.dispatchEvent(new Event('input', { bubbles: true }))
      close()
    }

    const choose = (option) => write(option.getAttribute('data-choice'))

    // Goes to the next choice shown (`step` 1) or to the previous one (-1), in a loop.
    function move(step) {
      const shown = options.filter((option) => !option.hidden)
      const current = shown.indexOf(active)
      const next = current === -1 && step < 0 ? shown.length - 1 : (current + step + shown.length) % shown.length
      announce(shown[next])
    }

    function actByKey(event) {
      const steps = { ArrowDown: 1, ArrowUp: -1 }
      // With a modifier, the key belongs to the browser: Shift and an arrow select text.
      const modified = event.ctrlKey || event.metaKey || event.shiftKey
      if (Object.hasOwn(steps, event.key) && !modified) {
        event.preventDefault()
        if (list.hidden) {
          open()
        } else {
          move(steps[event.key])
        }
      } else if (event.key === 'Enter' && active) {
        event.preventDefault()
        choose(active)
      } else if (event.key === 'Escape') {
        close()
      }
    }

    // A press of the mouse on a button or in the list leaves the focus in the field.
    for (const element of [arrow, cross, list]) {
      element.addEventListener('mousedown', (event) => event.preventDefault())
    }
    arrow.addEventListener('click', () => {
      field.focus()
      if (list.hidden) {
        open()
      } else {
        close()
      }
    })
    cross.addEventListener('click', () => {
      field.focus()
      write('')
    })
    list.addEventListener('click', (event) => {
      const option = event.target.closest('[data-choice]')
      if (option) {
        choose(option)
      }
    })
    field.addEventListener('input', open)
    field.addEventListener('keydown', actByKey)
    field.addEventListener('focusout', close)
  }

  document.querySelectorAll('[data-work-item-field]').forEach(startField)
}
