import assert from 'node:assert/strict'
import { clickWithMouse, isShown, typeText } from './helpers-overview-dom.mjs'
import { focusOn } from './helpers-overview-popup.mjs'

// The field of a work item or of an EPIC of the overview page as its reader uses it: its arrow and the list of
// what it proposes, tied to it by `aria-controls` (ARIA pattern `combobox`), and its cross, the other button of its
// `[data-choices]`, which empties it. A field may be in the frame that the filter button of a column opens: that
// button controls the frame.

const textOf = (element) => element.textContent.replace(/\s+/g, ' ').trim()

// What the option of a work item says: [identifier, title], whatever separates them.
function choiceOf(option) {
  const text = textOf(option)
  const [id] = text.split(' ')
  return [id, text.slice(id.length).replace(/^[\s:·–—]+/, '')]
}

// The fields of the frame that `button` controls: none for a button that opens something else.
export function fieldsOpenedBy(button) {
  const frame = button.ownerDocument.getElementById(button.getAttribute('aria-controls'))
  return [...(frame?.querySelectorAll('input') ?? [])]
}

// Shows `field`, its tab open: a reader opens its frame first when it is closed.
export function showField(field) {
  if (!isShown(field)) {
    const buttons = [...field.ownerDocument.querySelectorAll('button[aria-controls]')]
    const button = buttons.find((candidate) => fieldsOpenedBy(candidate).includes(field))
    assert.ok(button, 'champ masqué, sans bouton de filtre qui l’ouvre')
    clickWithMouse(button)
  }
}

// `field`: the input. What is under a tab is read once that tab is open.
export function choicesReader(field) {
  const document = field.ownerDocument
  const listId = field.getAttribute('aria-controls')
  const list = listId ? document.getElementById(listId) : null
  assert.equal(list?.getAttribute('role'), 'listbox', 'champ de chantier sans liste « listbox » reliée par aria-controls')

  const shownOptions = () => [...list.querySelectorAll('[role="option"]')].filter(isShown)

  function arrow() {
    const button = [...document.querySelectorAll('button')].find((candidate) => candidate.getAttribute('aria-controls') === listId)
    assert.ok(button, 'champ de chantier sans bouton de flèche relié à sa liste')
    return button
  }

  function cross() {
    const buttons = [...field.closest('[data-choices]').querySelectorAll('button')].filter((button) => button !== arrow())
    assert.equal(buttons.length, 1, 'une croix attendue à côté de la flèche du champ')
    return buttons[0]
  }

  function optionOf(id) {
    const option = shownOptions().find((candidate) => choiceOf(candidate)[0] === id)
    assert.ok(option, `choix « ${id} » absent : ${shownOptions().map((candidate) => candidate.textContent).join(' | ')}`)
    return option
  }

  // The identifier of the choice that a screen reader announces as the current one, or null.
  function activeId() {
    const active = shownOptions().find((option) => option.hasAttribute('id') && option.getAttribute('id') === field.getAttribute('aria-activedescendant'))
    return active ? choiceOf(active)[0] : null
  }

  return {
    field,
    isOpen: () => isShown(list),
    shownChoices: () => shownOptions().map(choiceOf),
    // The choices as they read.
    shownTexts: () => shownOptions().map(textOf),
    shownIds: () => shownOptions().map((option) => choiceOf(option)[0]),
    activeId,
    cross,

    pressArrow: () => {
      showField(field)
      clickWithMouse(arrow())
    },
    choose: (id) => clickWithMouse(optionOf(id)),
    type: (text) => {
      showField(field)
      focusOn(field)
      typeText(field, text)
    },
  }
}
