import assert from 'node:assert/strict'
import { clickInside, isShown } from './helpers-overview-dom.mjs'
import { listen, moveFocus, onlyOffered, pageOf, TestEvent } from './helpers-overview-nodes.mjs'

// The window of a document of helpers-overview-dom.mjs: its address, its history, and the links followed as in
// a browser. It offers: location (hash; pathname, read only), localStorage (getItem, setItem, removeItem),
// addEventListener, Event (type, bubbles), and its fixed size and scroll: innerWidth, innerHeight, scrollX, scrollY.
//
// For the tests: openWindow opens the document at an address; browserStorage is what the pages of one browser
// share; followLink, openTabOf and goBack act as a reader does; takeEffects says what was brought to the screen
// and what was highlighted.

const pageOfDocument = (document) => pageOf(document.querySelector('html'))

// A `localStorage` that holds `entries`, { key: text }.
export function browserStorage(entries = {}) {
  const texts = new Map(Object.entries(entries))

  return onlyOffered({
    getItem: (key) => texts.get(String(key)) ?? null,
    setItem: (key, text) => { texts.set(String(key), String(text)) },
    removeItem: (key) => { texts.delete(String(key)) },
  }, 'localStorage')
}

// The window of `document`, whose file is at `pathname`, opened at the anchor `hash` (`#…`, empty without one).
// `readStorage` gives its `localStorage` each time that the page reads it: it throws where a browser refuses it.
export function openWindow(document, { pathname, hash, readStorage }) {
  const page = pageOfDocument(document)
  page.addresses = [hash]
  page.navigate = (address) => goTo(page, address)

  const location = {
    get hash() { return page.addresses.at(-1) },
    set hash(address) { page.navigate(address.startsWith('#') ? address : `#${address}`) },
    get pathname() { return pathname },
  }
  page.window = onlyOffered({
    location: onlyOffered(location, 'location'),
    get localStorage() { return readStorage() },
    addEventListener: (...listening) => listen(page.windowListeners, ...listening),
    Event: TestEvent,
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

// Only a new address enters the history and sends `hashchange`. The browser first takes the focus away from the
// link (seen in Chromium): a script that wants it somewhere gives it afterwards.
function goTo(page, hash) {
  moveFocus(page, null)
  const isNew = hash !== page.addresses.at(-1)
  if (isNew) {
    page.addresses.push(hash)
  }

  scrollToAnchor(page.document)
  if (isNew) {
    sendHashChange(page)
  }
}

// Opens the tab of the section that holds `element`, or its sub-tab inside another section, when it is not shown,
// as a reader does to see it.
export function openTabOf(element) {
  const section = element.closest('section')
  if (section && !isShown(section)) {
    const tab = element.ownerDocument.querySelector(`[data-tabs] [href="#${section.getAttribute('id')}"]`)
    assert.ok(tab, `aucun onglet ne mène à la section de : ${element.textContent}`)
    followLink(tab)
  }
}

// A click on `link`, its tab open, then the navigation.
export function followLink(link) {
  openTabOf(link)
  assert.ok(isShown(link), `lien masqué : ${link.textContent}`)
  if (clickInside(link)) {
    goTo(pageOf(link), link.getAttribute('href'))
  }
}

// Back to the previous address. The browser then restores the former position of the view: it does not bring
// the target to the screen.
export function goBack(document) {
  const page = pageOfDocument(document)
  assert.ok(page.addresses.length > 1, 'aucune adresse précédente dans la page')

  page.addresses.pop()
  moveFocus(page, null)
  sendHashChange(page)
}

// Since the last call, the elements brought to the screen, `scrolled`, and those that received a class or an
// attribute, `highlighted`.
export function takeEffects(document) {
  const effects = pageOfDocument(document).effects.splice(0)
  const elementsOf = (kind) => effects.filter((effect) => effect.kind === kind).map(({ element }) => element)

  return { scrolled: elementsOf('scrolled'), highlighted: elementsOf('highlighted') }
}
