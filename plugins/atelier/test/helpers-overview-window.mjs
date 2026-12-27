import assert from 'node:assert/strict'
import { clickInside, isShown, listen, onlyOffered, pageOf } from './helpers-overview-dom.mjs'

// The window of a document of helpers-overview-dom.mjs: its address, its history, and the links followed as in
// a browser. The script of the page uses only: document, location (hash), addEventListener, matchMedia (no query
// matches), requestAnimationFrame (runs at once), setTimeout and clearTimeout (the time does not pass).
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
    set hash(value) { goTo(page, `#${String(value).replace(/^#/, '')}`) },
  }
  page.window = onlyOffered({
    document,
    location: onlyOffered(location, 'location'),
    addEventListener: (...listening) => listen(page.windowListeners, ...listening),
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (callback) => callback(),
    setTimeout: () => 0,
    clearTimeout: () => {},
  }, 'window')
  return page.window
}

function sendHashChange({ window, windowListeners }) {
  const event = onlyOffered({ type: 'hashchange', target: window, currentTarget: window }, 'l’événement')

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

// A click on `link`, then the navigation, unless the script prevented it.
export function followLink(link) {
  assert.ok(isShown(link), `lien masqué : ${link.textContent}`)
  const isPrevented = clickInside(link)
  if (!isPrevented) {
    goTo(pageOf(link), link.getAttribute('href'))
  }
}

// Back to the previous address. The browser then restores the former position of the view: it does not bring
// the target to the screen.
export function goBack(document) {
  const page = pageOfDocument(document)
  assert.ok(page.addresses.length > 1, 'aucune adresse précédente dans la page')

  page.addresses.pop()
  sendHashChange(page)
}

// Since the last call, the elements brought to the screen, `scrolled`, and those that received a class, an
// attribute or an animation, `highlighted`.
export function takeEffects(document) {
  const effects = pageOfDocument(document).effects.splice(0)
  const elementsOf = (kind) => effects.filter((effect) => effect.kind === kind).map(({ element }) => element)

  return { scrolled: elementsOf('scrolled'), highlighted: elementsOf('highlighted') }
}
