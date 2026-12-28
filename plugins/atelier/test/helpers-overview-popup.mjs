import assert from 'node:assert/strict'
import { emit, isShown, pageOf, shownTexts, underPointer } from './helpers-overview-dom.mjs'

// The popup of the identifiers of the overview page as its reader uses it: the pointer, the focus and the keys
// that open and close it, and what it shows. It is found by the `aria-describedby` of an identifier.

// ---------- Gestures ----------

const pageOfDocument = (document) => pageOf(document.querySelector('html'))

// Sends `left` from `previous` and `entered` from `next` (null: outside the page), each one naming the other.
function sendMove({ previous, next, left, entered }) {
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

function movePointer(page, target) {
  const previous = page.pointed
  page.pointed = target
  sendMove({ previous, next: target, left: 'mouseout', entered: 'mouseover' })
}

function moveFocus(page, target) {
  const previous = page.focused
  page.focused = target
  sendMove({ previous, next: target, left: 'focusout', entered: 'focusin' })
}

// Moves the pointer onto `element`, from where it was.
export function hover(element) {
  assert.ok(isShown(element), `élément masqué, impossible à survoler : ${element.textContent}`)
  movePointer(pageOf(element), underPointer(element))
}

// Moves the pointer out of the page.
export function movePointerOut(document) {
  movePointer(pageOfDocument(document), null)
}

// Gives the focus to `element`, a link or an element that the Tab key reaches.
export function focusOn(element) {
  const isLink = element.localName === 'a' && element.hasAttribute('href')
  const isReached = isLink || element.getAttribute('tabindex') === '0'
  assert.ok(isShown(element) && isReached, `élément qui ne reçoit pas le focus : ${element.textContent}`)
  moveFocus(pageOf(element), element)
}

// Takes the focus out of the page.
export function removeFocus(document) {
  moveFocus(pageOfDocument(document), null)
}

// Presses the key `key`, on what has the focus.
export function pressKey(document, key) {
  const target = pageOfDocument(document).focused ?? document.querySelector('body')
  emit(target, 'keydown', { key })
}

// ---------- What the popup shows ----------

const COLUMN_LABELS = ['Identifiant', 'Titre', 'EPIC', 'Lot', 'État', 'Avancement', 'Causes']
const RELATION_LABELS = ['dépend de', 'attendu par', 'a pour origine', 'à l’origine de', 'remplace', 'remplacé par']
const LABELS = [...COLUMN_LABELS, ...RELATION_LABELS]

// The popup that describes `identifier`.
export function popupOf(identifier) {
  const id = identifier.getAttribute('aria-describedby')
  const popup = id ? identifier.ownerDocument.getElementById(id) : null
  assert.ok(popup, `« ${identifier.textContent} » relié à aucune popup de la page`)
  return popup
}

// What `popup` shows, by label, or null when it is hidden: a text, or for a relation the list of its
// references. What is shown before any label is under ''.
export function popupContent(popup) {
  if (!isShown(popup)) {
    return null
  }

  const content = {}
  let label = ''
  for (const text of shownTexts(popup)) {
    const possibleLabel = text.replace(/\s*:$/, '').replaceAll("'", '’')
    if (LABELS.includes(possibleLabel)) {
      label = possibleLabel
      content[label] = ''
    } else {
      content[label] = [content[label], text].filter(Boolean).join(' ')
    }
  }

  for (const relation of RELATION_LABELS.filter((candidate) => candidate in content)) {
    content[relation] = content[relation].split(/[\s,;]+/)
  }
  return content
}
