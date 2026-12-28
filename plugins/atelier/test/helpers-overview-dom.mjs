import assert from 'node:assert/strict'
import { decodeEntities } from './helpers-overview-page.mjs'
import { matches } from './helpers-overview-selectors.mjs'

// A small document read from the HTML of the overview page, to run its script under node (ADR 0034: no
// test runs in a browser). What it offers behaves as in a browser; anything else fails and names what is
// missing. It offers:
// - document: getElementById, querySelector, querySelectorAll, addEventListener, defaultView (the window, see
//   helpers-overview-window.mjs);
// - element: getAttribute, hasAttribute, setAttribute, removeAttribute, classList (add, remove), hidden,
//   textContent, localName, parentNode, firstChild, ownerDocument, insertBefore, appendChild, closest,
//   querySelector, querySelectorAll, addEventListener, scrollIntoView, and to place it, without any layout here:
//   offsetWidth, getBoundingClientRect (all zeros), style (left and top, apart from the attribute);
// - button, input, select and option only: disabled, value; link only: hash, read only;
// - list given by querySelectorAll: index, length, forEach, iteration (not the other methods of an array);
// - event: type, target; for a click, ctrlKey, metaKey and shiftKey, not pressed; for the pointer and the focus,
//   relatedTarget; for a key, key. It bubbles up to the window.
// Selectors: those of helpers-overview-selectors.mjs.
//
// For the tests: documentOf reads the page; click, chooseOption and typeText act as a reader does, as do the
// gestures of helpers-overview-popup.mjs and helpers-overview-window.mjs; isShown, shownText and shownTexts
// say what the reader sees.

const INTERNAL = Symbol('internal state of a node')
const VOID_TAGS = ['br', 'hr', 'img', 'input', 'link', 'meta']
const EVENT_TYPES = [
  'click',
  'input',
  'change',
  'hashchange',
  'animationend',
  'mouseover',
  'mouseout',
  'focusin',
  'focusout',
  'keydown',
]
// Attributes whose change highlights nothing.
const NOT_A_HIGHLIGHT = /^(?:hidden|tabindex|aria-.*)$/

// `target`, failing on each property that it does not have (an index beyond the end of a list has no value).
export function onlyOffered(target, name) {
  function check(key) {
    const isMissing = typeof key === 'string' && !(key in target) && !/^\d+$/.test(key)
    assert.ok(!isMissing, `« ${String(key)} » de ${name} : pas offert par le document de test (helpers-overview-dom.mjs)`)
  }

  return new Proxy(target, {
    get(_, key, receiver) {
      check(key)
      return Reflect.get(target, key, receiver)
    },
    set(_, key, value, receiver) {
      check(key)
      const isWritten = Reflect.set(target, key, value, receiver)
      assert.ok(isWritten, `écriture de « ${String(key)} » de ${name} : pas offerte par le document de test (helpers-overview-dom.mjs)`)
      return true
    },
  })
}

function nodeList(elements) {
  const list = {
    ...elements,
    length: elements.length,
    forEach: (visit) => elements.forEach((element, index) => visit(element, index)),
    [Symbol.iterator]: () => elements.values(),
  }
  return onlyOffered(list, 'la liste de querySelectorAll')
}

// ---------- Nodes ----------

const isElement = (node) => node instanceof TestElement
const descendantsOf = (element) => element[INTERNAL].nodes.filter(isElement).flatMap((child) => [child, ...descendantsOf(child)])

class TestText {
  constructor(text) {
    this.textContent = text
    this[INTERNAL] = { parent: null }
  }
}

class TestElement {
  constructor(tag, attributes) {
    const style = onlyOffered({ left: '', top: '' }, 'style')
    this[INTERNAL] = { tag, attributes, style, parent: null, nodes: [], listeners: [] }
    return onlyOffered(this, `<${tag}>`)
  }

  getAttribute(name) { return this[INTERNAL].attributes.get(name) ?? null }
  hasAttribute(name) { return this[INTERNAL].attributes.has(name) }
  setAttribute(name, value) {
    const previous = this.getAttribute(name)
    this[INTERNAL].attributes.set(name, String(value))
    if (addsHighlight(name, previous, String(value))) {
      noteEffect(this, 'highlighted')
    }
  }
  removeAttribute(name) { this[INTERNAL].attributes.delete(name) }

  get classList() {
    const names = (this.getAttribute('class') ?? '').split(/\s+/).filter(Boolean)
    const write = (kept) => this.setAttribute('class', kept.join(' '))
    return onlyOffered({
      add: (...added) => write([...new Set([...names, ...added])]),
      remove: (...removed) => write(names.filter((name) => !removed.includes(name))),
    }, 'classList')
  }

  get hidden() { return this.hasAttribute('hidden') }
  set hidden(value) { setFlag(this, 'hidden', value) }

  get offsetWidth() { return 0 }
  getBoundingClientRect() { return onlyOffered({ left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, 'getBoundingClientRect') }
  get style() { return this[INTERNAL].style }
  scrollIntoView() { noteEffect(this, 'scrolled') }

  get localName() { return this[INTERNAL].tag }
  get ownerDocument() { return pageOf(this)?.document ?? null }
  get parentNode() { return this[INTERNAL].parent }
  get firstChild() { return this[INTERNAL].nodes[0] ?? null }

  get textContent() { return this[INTERNAL].nodes.map((node) => node.textContent).join('') }
  set textContent(value) {
    for (const node of [...this[INTERNAL].nodes]) {
      detach(node)
    }
    this.appendChild(new TestText(String(value)))
  }

  appendChild(node) { return this.insertBefore(node, null) }
  insertBefore(node, reference) {
    if (node === reference) {
      return node
    }
    detach(node)

    const { nodes } = this[INTERNAL]
    const index = reference === null ? nodes.length : nodes.indexOf(reference)
    assert.notEqual(index, -1, 'insertBefore : le nœud de référence n’est pas un enfant de l’élément')

    nodes.splice(index, 0, node)
    node[INTERNAL].parent = this
    return node
  }

  closest(selector) {
    let element = this
    while (element && !matches(element, selector)) {
      element = element.parentNode
    }
    return element
  }

  querySelectorAll(selector) { return nodeList(descendantsOf(this).filter((element) => matches(element, selector))) }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null }

  addEventListener(...listening) { listen(this[INTERNAL].listeners, ...listening) }
}

class TestLink extends TestElement {
  get hash() { return this.getAttribute('href') ?? '' }
}

// A button, an input or an option.
class TestControl extends TestElement {
  get disabled() { return this.hasAttribute('disabled') }
  set disabled(value) { setFlag(this, 'disabled', value) }

  get value() {
    const { tag, typedText } = this[INTERNAL]
    const textWithoutValue = tag === 'option' ? this.textContent.trim() : ''
    return typedText ?? this.getAttribute('value') ?? textWithoutValue
  }

  // What is typed in an input does not change its attribute.
  set value(value) {
    if (this[INTERNAL].tag === 'input') {
      this[INTERNAL].typedText = String(value)
    } else {
      this.setAttribute('value', value)
    }
  }
}

// Its value is the one of its chosen option: at first the one marked `selected`, else the first one.
class TestSelect extends TestControl {
  get value() { return chosenOption(this)?.value ?? '' }
  set value(value) {
    const options = [...this.querySelectorAll('option')]
    this[INTERNAL].chosen = options.find((option) => option.value === String(value)) ?? null
  }
}

function setFlag(element, name, value) {
  if (value) {
    element.setAttribute(name, '')
  } else {
    element.removeAttribute(name)
  }
}

export function listen(listeners, type, listener, options) {
  assert.ok(EVENT_TYPES.includes(type), `événement « ${type} » pas offert par le document de test (helpers-overview-dom.mjs)`)
  assert.equal(options, undefined, 'options d’addEventListener pas offertes par le document de test (helpers-overview-dom.mjs)')
  listeners.push({ type, listener })
}

// The page that holds `node`: { document, window, windowListeners, effects, pointed, focused }, where `effects`
// lists what was done to the view, { kind: 'scrolled' or 'highlighted', element }, and where `pointed` and
// `focused` are the elements that have the pointer and the focus, or null; undefined for a node outside the
// document. The window and its `addresses` are given by helpers-overview-window.mjs.
export function pageOf(node) {
  let root = node
  while (root[INTERNAL].parent) {
    root = root[INTERNAL].parent
  }
  return root[INTERNAL].page
}

// Whether the attribute `name`, going from `previous` to `value`, may highlight: a new class or a new value.
function addsHighlight(name, previous, value) {
  if (name === 'class') {
    const previousClasses = (previous ?? '').split(/\s+/)
    return value.split(/\s+/).some((added) => added !== '' && !previousClasses.includes(added))
  }
  return !NOT_A_HIGHLIGHT.test(name) && value !== previous
}

// A hidden element is not brought to the screen.
function noteEffect(element, kind) {
  if (kind === 'highlighted' || isShown(element)) {
    pageOf(element)?.effects.push({ kind, element })
  }
}

function detach(node) {
  const siblings = node[INTERNAL].parent?.[INTERNAL].nodes
  if (siblings) {
    siblings.splice(siblings.indexOf(node), 1)
    node[INTERNAL].parent = null
  }
}

export function chosenOption(select) {
  const { chosen } = select[INTERNAL]
  return chosen === undefined ? select.querySelector('option[selected]') ?? select.querySelector('option') : chosen
}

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
    get defaultView() { return page.window },
  }, 'document')

  page.document = document
  root[INTERNAL].page = page
  return document
}

// ---------- The reader ----------

export function isShown(element) {
  return element.closest('[hidden]') === null
}

// The text that `node` shows, without the choices of lists and suggestions, its spaces collapsed. As in a browser, a link
// or a span adds no space to the text around it.
export function shownText(node) {
  function textOf(current) {
    if (!isElement(current)) {
      return current.textContent
    }
    const { tag, nodes } = current[INTERNAL]
    if (current.hidden || ['select', 'datalist'].includes(tag)) {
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

const PLAIN_CLICK = { ctrlKey: false, metaKey: false, shiftKey: false }

// Sends an event from `target` up to the window; `fields`: those of its type, such as `key`.
export function emit(target, type, fields = {}) {
  const { document, window, windowListeners } = pageOf(target)
  const path = []
  for (let element = target; element; element = element.parentNode) {
    path.push({ current: element.parentNode ? element : document, listeners: element[INTERNAL].listeners })
  }
  path.push({ current: window, listeners: windowListeners })

  for (const { current, listeners } of path) {
    const event = onlyOffered({ ...fields, type, target }, 'l’événement')

    for (const { listener } of listeners.filter((entry) => entry.type === type)) {
      listener.call(current, event)
    }
  }
}

// What is under the pointer placed on `element`: an element inside it when it has one, here the last one shown.
export function underPointer(element) {
  return descendantsOf(element).filter(isShown).at(-1) ?? element
}

export function clickInside(element) {
  emit(underPointer(element), 'click', PLAIN_CLICK)
}

// A click on a disabled button does nothing.
export function click(button) {
  assert.ok(isShown(button), `bouton masqué : ${button.textContent}`)
  if (!button.disabled) {
    clickInside(button)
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
