import assert from 'node:assert/strict'
import { isShown, shownTexts, underPointer } from './helpers-overview-dom.mjs'
import { emit, isReachedByTab, moveFocus, NO_MODIFIER_KEY, pageOf, sendMove } from './helpers-overview-nodes.mjs'
import { openTabOf } from './helpers-overview-window.mjs'

// The popup of the identifiers of the overview page as its reader uses it: the pointer, the focus and the keys
// that open and close it, and what it shows. It is found by the `aria-describedby` of an identifier.

// ---------- Gestures ----------

const pageOfDocument = (document) => pageOf(document.querySelector('html'))

function movePointer(page, target) {
  const previous = page.pointed
  page.pointed = target
  sendMove({ previous, next: target, left: 'mouseout', entered: 'mouseover' })
}

// Moves the pointer onto `element`, its tab open, from where it was.
export function hover(element) {
  openTabOf(element)
  assert.ok(isShown(element), `élément masqué, impossible à survoler : ${element.textContent}`)
  movePointer(pageOf(element), underPointer(element))
}

// Moves the pointer out of the page.
export function movePointerOut(document) {
  movePointer(pageOfDocument(document), null)
}

// Gives the focus to `element`, its tab open, with the Tab key.
export function focusOn(element) {
  openTabOf(element)
  assert.ok(isReachedByTab(element), `élément qui ne reçoit pas le focus : ${element.textContent}`)
  moveFocus(pageOf(element), element)
}

// Takes the focus out of the page.
export function removeFocus(document) {
  moveFocus(pageOfDocument(document), null)
}

// Presses the key `key`, on what has the focus. Returns whether the browser then does what it does by itself
// for this key, such as scrolling the page.
export function pressKey(document, key) {
  const target = pageOfDocument(document).focused ?? document.querySelector('body')
  return emit(target, 'keydown', { ...NO_MODIFIER_KEY, key })
}

// ---------- What the popup shows ----------

const COLUMN_LABELS = ['Identifiant', 'Titre', 'EPIC', 'Lot', 'État', 'Avancement', 'Causes']
const RELATION_LABELS = ['Dépend de', 'Attendu par', 'A pour origine', 'À l’origine de', 'Remplace', 'Remplacé par']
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
