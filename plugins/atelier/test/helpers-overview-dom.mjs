import assert from 'node:assert/strict'
import {
  chosenOption,
  descendantsOf,
  emit,
  INTERNAL,
  isElement,
  isFocusable,
  isShown,
  isShownInSection,
  moveFocus,
  NO_MODIFIER_KEY,
  onlyOffered,
  pageOf,
  TestControl,
  TestElement,
  TestLink,
  TestSelect,
  TestText,
} from './helpers-overview-nodes.mjs'
import { decodeEntities } from './helpers-overview-page.mjs'

export { chosenOption, isShown, isShownInSection }

// A small document read from the HTML of the overview page, to run its script under node (ADR 0034: no
// test runs in a browser). What it offers behaves as in a browser; anything else fails and names what is
// missing. It offers:
// - document: getElementById, querySelector, querySelectorAll, addEventListener, activeElement, defaultView
//   (the window, see helpers-overview-window.mjs);
// - element: getAttribute, hasAttribute, setAttribute, removeAttribute, classList (add, remove), hidden,
//   textContent, localName, parentNode, firstChild, ownerDocument, insertBefore, appendChild, closest,
//   querySelector, querySelectorAll, addEventListener, dispatchEvent (an `Event` of the window), scrollIntoView,
//   focus, click, and to place it, without any layout here: offsetWidth, getBoundingClientRect (all zeros), style
//   (left and top, apart from the attribute);
// - button, input, select and option only: disabled, value; link only: hash, read only;
// - list given by querySelectorAll: index, length, forEach, iteration (not the other methods of an array);
// - event: type, target, preventDefault; for a click, a press of the mouse or a key, altKey, ctrlKey, metaKey and
//   shiftKey, not pressed; for the pointer and the focus, relatedTarget; for a key, key. It bubbles up to the window.
// Selectors: those of helpers-overview-selectors.mjs. The nodes and the events: helpers-overview-nodes.mjs.
//
// For the tests: documentOf reads the page; click, clickWithMouse, chooseOption and typeText act as a reader
// does, as do the gestures of helpers-overview-popup.mjs and helpers-overview-window.mjs; isShown, shownText and
// shownTexts say what the reader sees, isShownInSection what a tab shows once open.

const VOID_TAGS = ['br', 'hr', 'img', 'input', 'link', 'meta']

// ---------- Reading of the HTML ----------

const CLASS_OF_TAG = { a: TestLink, button: TestControl, input: TestControl, option: TestControl, select: TestSelect }

function elementOf(tag, attributesHtml) {
  assert.match(attributesHtml, /^(?:\s+[^\s="'/]+(?:="[^"]*")?)*\s*\/?$/, `attributs de <${tag}> non lus par le document de test`)
  const attributes = [...attributesHtml.matchAll(/([^\s="/]+)(?:="([^"]*)")?/g)].map(([, name, value = '']) => [name, decodeEntities(value)])
  const ElementClass = CLASS_OF_TAG[tag] ?? TestElement
  return new ElementClass(tag, new Map(attributes))
}

// The document of `html`, whose tags are all closed and whose attributes are between double quotes.
export function documentOf(html) {
  const root = new TestElement('document', new Map())
  // The content of a script or of a style, a tag, or a text.
  const token = /<(script|style)\b([^>]*)>([\s\S]*?)<\/\1>|<!doctype[^>]*>|<(\/?)([a-z][\w-]*)([^>]*)>|([^<]+)/gi
  let parent = root
  let readLength = 0

  for (const [whole, rawTag, rawAttributes, rawText, slash, tag, attributes, text] of html.matchAll(token)) {
    readLength += whole.length
    if (text !== undefined) {
      parent.appendChild(new TestText(decodeEntities(text)))
    } else if (rawTag) {
      parent.appendChild(elementOf(rawTag, rawAttributes)).textContent = rawText
    } else if (slash) {
      assert.equal(parent[INTERNAL].tag, tag, `</${tag}> ferme <${parent[INTERNAL].tag}>`)
      parent = parent.parentNode
    } else if (tag) {
      const element = parent.appendChild(elementOf(tag, attributes))
      const isLeaf = VOID_TAGS.includes(tag) || attributes.endsWith('/')
      parent = isLeaf ? parent : element
    }
  }
  assert.equal(readLength, html.length, 'HTML non lu en entier par le document de test')
  assert.ok(parent === root, `<${parent[INTERNAL].tag}> non refermé`)

  const page = { window: null, windowListeners: [], effects: [], pointed: null, focused: null }
  const document = onlyOffered({
    getElementById: (id) => root.querySelector(`[id="${id}"]`),
    querySelector: (selector) => root.querySelector(selector),
    querySelectorAll: (selector) => root.querySelectorAll(selector),
    addEventListener: (...listening) => root.addEventListener(...listening),
    get activeElement() { return page.focused ?? root.querySelector('body') },
    get defaultView() { return page.window },
  }, 'document')

  page.document = document
  root[INTERNAL].page = page
  return document
}

// ---------- The reader ----------

// The text that `node` shows, without the choices of its lists, its spaces collapsed. As in a browser, a link
// or a span adds no space to the text around it.
export function shownText(node) {
  function textOf(current) {
    if (!isElement(current)) {
      return current.textContent
    }
    const { tag, nodes } = current[INTERNAL]
    if (current.hidden || tag === 'select' || current.getAttribute('role') === 'listbox') {
      return ' '
    }
    const text = nodes.map(textOf).join('')
    return ['a', 'span'].includes(tag) ? text : ` ${text} `
  }

  return textOf(node).replace(/\s+/g, ' ').trim()
}

// The texts that `node` shows, one for each text of the HTML, in order, their spaces collapsed.
export function shownTexts(node) {
  if (isElement(node)) {
    return node.hidden ? [] : node[INTERNAL].nodes.flatMap(shownTexts)
  }
  const text = node.textContent.replace(/\s+/g, ' ').trim()
  return text === '' ? [] : [text]
}

// What is under the pointer placed on `element`: an element inside it when it has one, here the last one shown.
export function underPointer(element) {
  return descendantsOf(element).filter(isShown).at(-1) ?? element
}

// Returns whether the browser then follows the link, if there is one (see `emit`).
export function clickInside(element) {
  return emit(underPointer(element), 'click', NO_MODIFIER_KEY)
}

// A click on a disabled button does nothing.
export function click(button) {
  assert.ok(isShown(button), `bouton masqué : ${button.textContent}`)
  if (!button.disabled) {
    clickInside(button)
  }
}

// A whole click with the mouse on `element`. Pressing it first gives the focus to what can have it around it, or
// takes the focus out of the page, unless a listener prevents it; what then hides `element` prevents the click.
export function clickWithMouse(element) {
  assert.ok(isShown(element), `élément masqué, impossible à cliquer : ${element.textContent}`)
  const pressed = underPointer(element)

  if (emit(pressed, 'mousedown', NO_MODIFIER_KEY)) {
    let focusable = pressed
    while (focusable && !isFocusable(focusable)) {
      focusable = focusable.parentNode
    }
    moveFocus(pageOf(pressed), focusable)
  }
  if (isShown(pressed)) {
    emit(pressed, 'click', NO_MODIFIER_KEY)
  }
}

// Choosing the option that is already chosen does nothing.
export function chooseOption(select, text) {
  const options = [...select.querySelectorAll('option')]
  const option = options.find((candidate) => candidate.textContent.trim() === text)
  assert.ok(option, `option « ${text} » absente : ${options.map((candidate) => candidate.textContent).join(' | ')}`)
  assert.ok(isShown(select) && !select.disabled && !option.disabled, `option « ${text} » masquée ou désactivée`)

  if (option !== chosenOption(select)) {
    select[INTERNAL].chosen = option
    emit(select, 'input')
    emit(select, 'change')
  }
}

// Replaces the text of `input`, which stays focused: no `change`.
export function typeText(input, text) {
  assert.ok(isShown(input) && !input.disabled, 'champ masqué ou désactivé')
  input.value = text
  emit(input, 'input')
}
