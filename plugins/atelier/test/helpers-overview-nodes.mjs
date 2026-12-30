import assert from 'node:assert/strict'
import { matches } from './helpers-overview-selectors.mjs'

// The nodes of the small document of helpers-overview-dom.mjs, which lists what they offer, and the events
// and the focus that they receive.

export const INTERNAL = Symbol('internal state of a node')
const EVENT_TYPES = [
  'click',
  'input',
  'change',
  'hashchange',
  'animationend',
  'mouseover',
  'mouseout',
  'mousedown',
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

export const isElement = (node) => node instanceof TestElement
export const descendantsOf = (element) => element[INTERNAL].nodes.filter(isElement).flatMap((child) => [child, ...descendantsOf(child)])

export class TestText {
  constructor(text) {
    this.textContent = text
    this[INTERNAL] = { parent: null }
  }
}

export class TestElement {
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

  // As in a browser, an element that cannot have the focus leaves it where it is.
  focus() {
    if (isFocusable(this)) {
      moveFocus(pageOf(this), this)
    }
  }

  click() { emit(this, 'click', NO_MODIFIER_KEY) }
  dispatchEvent({ type, bubbles }) { return emit(this, type, {}, bubbles) }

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

export class TestLink extends TestElement {
  // The part of its address from `#`: empty for a link to a file.
  get hash() { return /#.*$/.exec(this.getAttribute('href') ?? '')?.[0] ?? '' }

  click() {
    if (emit(this, 'click', NO_MODIFIER_KEY)) {
      pageOf(this).navigate(this.hash)
    }
  }
}

// A button, an input or an option.
export class TestControl extends TestElement {
  get disabled() { return this.hasAttribute('disabled') }
  set disabled(value) { setFlag(this, 'disabled', value) }

  click() {
    if (!this.disabled) {
      super.click()
    }
  }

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
export class TestSelect extends TestControl {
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
// document. The window, its `addresses` and `navigate`, which goes to one of them, are given by
// helpers-overview-window.mjs.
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

export function isShown(element) {
  return element.closest('[hidden]') === null
}

// Whether `element` is shown once the tab of its section is open.
export function isShownInSection(element) {
  const hiddenAncestor = element.closest('[hidden]')
  return hiddenAncestor === null || hiddenAncestor.localName === 'section'
}

// ---------- Events and focus ----------

export const NO_MODIFIER_KEY = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false }

// What a script gives to `dispatchEvent`. As in a browser, it stays on its target unless it is told to bubble.
export class TestEvent {
  constructor(type, { bubbles = false } = {}) {
    this.type = type
    this.bubbles = bubbles
  }
}

// Sends an event from `target` up to the window, or to `target` alone when it does not bubble; `fields`: those of
// its type, such as `key`. Returns whether the browser then does what it does by itself: false when a listener
// prevented it.
export function emit(target, type, fields = {}, bubbles = true) {
  const { document, window, windowListeners } = pageOf(target)
  const path = []
  for (let element = target; element; element = element.parentNode) {
    path.push({ current: element.parentNode ? element : document, listeners: element[INTERNAL].listeners })
  }
  path.push({ current: window, listeners: windowListeners })
  let isPrevented = false
  const preventDefault = () => { isPrevented = true }

  for (const { current, listeners } of bubbles ? path : path.slice(0, 1)) {
    const event = onlyOffered({ ...fields, type, target, preventDefault }, 'l’événement')

    for (const { listener } of listeners.filter((entry) => entry.type === type)) {
      listener.call(current, event)
    }
  }
  return !isPrevented
}

// Sends `left` from `previous` and `entered` from `next` (null: outside the page), each one naming the other.
export function sendMove({ previous, next, left, entered }) {
  if (previous === next) {
    return
  }
  if (previous) {
    emit(previous, left, { relatedTarget: next })
  }
  if (next) {
    emit(next, entered, { relatedTarget: previous })
  }
}

// Gives the focus to `target`; null takes it out of the page.
export function moveFocus(page, target) {
  const previous = page.focused
  page.focused = target
  sendMove({ previous, next: target, left: 'focusout', entered: 'focusin' })
}

const FOCUSABLE_TAGS = ['button', 'input', 'select', 'summary']

export function isFocusable(element) {
  const isActive = isShown(element) && !element.hasAttribute('disabled')
  const isLink = element.localName === 'a' && element.hasAttribute('href')
  return isActive && (isLink || FOCUSABLE_TAGS.includes(element.localName) || element.hasAttribute('tabindex'))
}

// Whether the Tab key reaches `element`.
export function isReachedByTab(element) {
  return isFocusable(element) && !element.getAttribute('tabindex')?.startsWith('-')
}
