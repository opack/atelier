import assert from 'node:assert/strict'
import { clickWithMouse, isShown, typeText } from './helpers-overview-dom.mjs'
import { focusOn } from './helpers-overview-popup.mjs'

// The field of a work item of the overview page as its reader uses it: its arrow and the list of the work items that
// it proposes, tied to it by `aria-controls` (ARIA pattern `combobox`).

// What the option of a work item says: [identifier, title], whatever separates them.
function choiceOf(option) {
  const text = option.textContent.replace(/\s+/g, ' ').trim()
  const [id] = text.split(' ')
  return [id, text.slice(id.length).replace(/^[\s:·–—]+/, '')]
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
    shownIds: () => shownOptions().map((option) => choiceOf(option)[0]),
    activeId,

    pressArrow: () => clickWithMouse(arrow()),
    choose: (id) => clickWithMouse(optionOf(id)),
    type: (text) => {
      focusOn(field)
      typeText(field, text)
    },
  }
}
