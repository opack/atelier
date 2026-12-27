import assert from 'node:assert/strict'
import { decodeEntities } from './helpers-overview-page.mjs'

// A small document read from the HTML of the overview page, to run its script under node (ADR 0034: no
// test runs in a browser). What it offers behaves as in a browser; anything else fails and names what is
// missing. The script of the page uses only:
// - document: getElementById, querySelector, querySelectorAll;
// - element: getAttribute, hasAttribute, setAttribute, removeAttribute, hidden, textContent, parentNode,
//   firstChild, insertBefore, appendChild, closest, querySelector, querySelectorAll, addEventListener;
// - button, input, select and option only: disabled, value;
// - list given by querySelectorAll: index, length, forEach, iteration (not the other methods of an array);
// - event (click, input, change; they bubble): type, target, currentTarget.
// Selectors: tag, #id, .class, [name], [name="value"], combined, with spaces (descendants) and commas.
//
// For the tests: documentOf reads the page; click, chooseOption and typeText act as a reader does; isShown
// and shownText say what the reader sees.

const INTERNAL = Symbol('internal state of a node')
const VOID_TAGS = ['br', 'hr', 'img', 'input', 'link', 'meta']
const EVENT_TYPES = [
  'click',
  'input',
  'change',
]

// `target`, failing on each property that it does not have (an index beyond the end of a list has no value).
function onlyOffered(target, name) {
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
      return Reflect.set(target, key, value, receiver)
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

// ---------- Selectors ----------

const COMPOUND = /^(?:[a-z][\w-]*)?(?:#[\w-]+|\.[\w-]+|\[[\w-]+(?:="[^"]*")?\])*$/i

function matchesPart(element, part) {
  if (part.startsWith('#')) {
    return element.getAttribute('id') === part.slice(1)
  }
  if (part.startsWith('.')) {
    return (element.getAttribute('class') ?? '').split(/\s+/).includes(part.slice(1))
  }
  if (part.startsWith('[')) {
    const [, name, value] = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(part)
    return value === undefined ? element.hasAttribute(name) : element.getAttribute(name) === value
  }
  return element[INTERNAL].tag === part
}

function matchesCompound(element, compound) {
  assert.match(compound, COMPOUND, `sélecteur « ${compound} » pas offert par le document de test (helpers-overview-dom.mjs)`)
  return compound.match(/^[a-z][\w-]*|#[\w-]+|\.[\w-]+|\[[^\]]*\]/gi).every((part) => matchesPart(element, part))
}

// Whether `element` matches the last compound, and its ancestors the others, from the nearest to the farthest.
function matchesDescendant(element, compounds) {
  const others = compounds.slice(0, -1)
  if (!matchesCompound(element, compounds.at(-1))) {
    return false
  }

  for (let ancestor = element.parentNode; ancestor && others.length; ancestor = ancestor.parentNode) {
    if (matchesCompound(ancestor, others.at(-1))) {
      others.pop()
    }
  }
  return others.length === 0
}

function matches(element, selector) {
  const alternatives = selector.split(/,(?![^[]*\])/)
  return alternatives.some((alternative) => matchesDescendant(element, alternative.trim().split(/\s+(?![^[]*\])/)))
}

const isElement = (node) => node instanceof TestElement
const descendantsOf = (element) => element[INTERNAL].nodes.filter(isElement).flatMap((child) => [child, ...descendantsOf(child)])

// ---------- Nodes ----------

class TestText {
  constructor(text) {
    this.textContent = text
    this[INTERNAL] = { parent: null }
  }
}

class TestElement {
  constructor(tag, attributes) {
    this[INTERNAL] = { tag, attributes, parent: null, nodes: [], listeners: [] }
    return onlyOffered(this, `<${tag}>`)
  }

  getAttribute(name) { return this[INTERNAL].attributes.get(name) ?? null }
  hasAttribute(name) { return this[INTERNAL].attributes.has(name) }
  setAttribute(name, value) { this[INTERNAL].attributes.set(name, String(value)) }
  removeAttribute(name) { this[INTERNAL].attributes.delete(name) }

  get hidden() { return this.hasAttribute('hidden') }
  set hidden(value) { setFlag(this, 'hidden', value) }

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

  addEventListener(type, listener, options) {
    assert.ok(EVENT_TYPES.includes(type), `événement « ${type} » pas offert par le document de test (helpers-overview-dom.mjs)`)
    assert.equal(options, undefined, 'options d’addEventListener pas offertes par le document de test (helpers-overview-dom.mjs)')
    this[INTERNAL].listeners.push({ type, listener })
  }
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

const CLASS_OF_TAG = { button: TestControl, input: TestControl, option: TestControl, select: TestSelect }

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

  return onlyOffered({
    getElementById: (id) => root.querySelector(`[id="${id}"]`),
    querySelector: (selector) => root.querySelector(selector),
    querySelectorAll: (selector) => root.querySelectorAll(selector),
  }, 'document')
}

// ---------- The reader ----------

export function isShown(element) {
  return element.closest('[hidden]') === null
}

// The text that `node` shows, without the choices of the lists, its spaces collapsed.
export function shownText(node) {
  function textsOf(current) {
    if (!isElement(current)) {
      return current.textContent
    }
    const isSkipped = current.hidden || current[INTERNAL].tag === 'select'
    return isSkipped ? '' : current[INTERNAL].nodes.map(textsOf).join(' ')
  }

  return textsOf(node).replace(/\s+/g, ' ').trim()
}

function emit(target, type) {
  for (let element = target; element; element = element.parentNode) {
    const event = onlyOffered({ type, target, currentTarget: element }, 'l’événement')
    const listeners = element[INTERNAL].listeners.filter((entry) => entry.type === type)

    for (const { listener } of listeners) {
      listener.call(element, event)
    }
  }
}

// A click on a disabled button does nothing. As in a browser, the target of the event is what is under the
// pointer: an element inside the button when it has one, here the last one shown.
export function click(button) {
  assert.ok(isShown(button), `bouton masqué : ${button.textContent}`)
  if (!button.disabled) {
    const target = descendantsOf(button).filter(isShown).at(-1) ?? button
    emit(target, 'click')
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
