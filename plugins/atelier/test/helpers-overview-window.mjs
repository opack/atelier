import assert from 'node:assert/strict'
import { clickInside, isShown, listen, onlyOffered, pageOf } from './helpers-overview-dom.mjs'

// The window of a document of helpers-overview-dom.mjs: its address, its history, and the links followed as in
// a browser. It offers: location (hash, read only), addEventListener, and its fixed size and scroll:
// innerWidth, innerHeight, scrollX, scrollY.
//
// For the tests: openWindow opens the document at an address; followLink and goBack act as a reader does;
// takeEffects says what was brought to the screen and what was highlighted.

const pageOfDocument = (document) => pageOf(document.querySelector('html'))

// The window of `document`, opened at the anchor `hash` (`#…`, empty without one).
export function openWindow(document, hash) {
  const page = pageOfDocument(document)
  page.addresses = [hash]

  const location = {
    get hash() { return page.addresses.at(-1) },
  }
  page.window = onlyOffered({
    location: onlyOffered(location, 'location'),
    addEventListener: (...listening) => listen(page.windowListeners, ...listening),
    innerWidth: 1280,
    innerHeight: 720,
    scrollX: 0,
    scrollY: 0,
  }, 'window')
  return page.window
}

function sendHashChange({ window, windowListeners }) {
  const event = onlyOffered({ type: 'hashchange', target: window }, 'l’événement')

  for (const { listener } of windowListeners.filter(({ type }) => type === 'hashchange')) {
    listener.call(window, event)
  }
}

// The browser itself brings the target of the address to the screen, when it is shown.
export function scrollToAnchor(document) {
  const id = decodeURIComponent(document.defaultView.location.hash.slice(1))
  const target = id ? document.getElementById(id) : null
  if (target && isShown(target)) {
    target.scrollIntoView()
  }
}

// Only a new address enters the history and sends `hashchange`.
function goTo(page, hash) {
  const isNew = hash !== page.addresses.at(-1)
  if (isNew) {
    page.addresses.push(hash)
  }

  scrollToAnchor(page.document)
  if (isNew) {
    sendHashChange(page)
  }
}

// A click on `link`, then the navigation.
export function followLink(link) {
  assert.ok(isShown(link), `lien masqué : ${link.textContent}`)
  clickInside(link)
  goTo(pageOf(link), link.getAttribute('href'))
}

// Back to the previous address. The browser then restores the former position of the view: it does not bring
// the target to the screen.
export function goBack(document) {
  const page = pageOfDocument(document)
  assert.ok(page.addresses.length > 1, 'aucune adresse précédente dans la page')

  page.addresses.pop()
  sendHashChange(page)
}

// Since the last call, the elements brought to the screen, `scrolled`, and those that received a class or an
// attribute, `highlighted`.
export function takeEffects(document) {
  const effects = pageOfDocument(document).effects.splice(0)
  const elementsOf = (kind) => effects.filter((effect) => effect.kind === kind).map(({ element }) => element)

  return { scrolled: elementsOf('scrolled'), highlighted: elementsOf('highlighted') }
}
