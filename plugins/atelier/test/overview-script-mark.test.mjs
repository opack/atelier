import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { haltedWorkItems, isStale, markHalted } from '../lib/overview-script.mjs'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { modelOf, pageScripts } from './helpers-overview-page.mjs'
import { TEXTS as PAGE_TEXTS } from '../lib/overview-page.mjs'
import { embeddedModel } from './helpers-overview-page.mjs'

// The part of the script of the overview page that changes the page (FEAT-89 slice 5, OD19, OD22), run
// under node on a minimal document, and the agreement of the rule of age between the CLI and the page (OD20).

const DAY = 24 * 60 * 60 * 1000
const DISPLAYED_AT = '2026-12-20T12:00:00.000Z'
const before = (days) => new Date(Date.parse(DISPLAYED_AT) - days * DAY).toISOString()
const TEXTS = { before: ' (à l’arrêt : ', after: ' jours sans commit)' }

// A minimal element: attributes, children, textContent, hidden, and the few methods the script may use.
function element(attributes = {}, children = []) {
  const node = {
    attributes,
    children: [],
    parentNode: null,
    textContent: '',
    hidden: false,
    getAttribute: (name) => (name in attributes ? attributes[name] : null),
    hasAttribute: (name) => name in attributes,
    get firstChild() { return node.children[0] ?? null },
    get firstElementChild() { return node.children[0] ?? null },
    insertBefore(child, reference) {
      if (child.parentNode) {
        child.parentNode.children.splice(child.parentNode.children.indexOf(child), 1)
      }
      const index = reference ? node.children.indexOf(reference) : -1
      node.children.splice(index < 0 ? node.children.length : index, 0, child)
      child.parentNode = node
      return child
    },
    appendChild: (child) => node.insertBefore(child, null),
    querySelectorAll: (selector) => descendants(node).filter((candidate) => matches(candidate, selector)),
    querySelector: (selector) => descendants(node).find((candidate) => matches(candidate, selector)) ?? null,
  }
  for (const child of children) {
    node.appendChild(child)
  }
  return node
}
const descendants = (node) => node.children.flatMap((child) => [child, ...descendants(child)])
// Only `[name]` and `[name="value"]` selectors.
function matches(node, selector) {
  const match = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(selector)
  assert.ok(match, `sélecteur non pris en charge par le document de test : ${selector}`)
  return match[2] === undefined ? node.hasAttribute(match[1]) : node.getAttribute(match[1]) === match[2]
}

// A document with the none line and a list of started work items, in this order.
function documentOf(ids) {
  const none = element({ 'data-problems-none': '' })
  const items = ids.map((id) => element({ 'data-stale-id': id }, [element({ 'data-halted-mark': '' })]))
  const list = element({}, items)
  const root = element({}, [none, list])
  return { document: root, none, list, item: (id) => items[ids.indexOf(id)] }
}
const mark = (item) => item.querySelector('[data-halted-mark]').textContent
const order = (list) => list.children.map((child) => child.getAttribute('data-stale-id'))

describe('marking of the halted work items at display', () => {
  it('chaque chantier à l’arrêt reçoit son âge, les autres rien ; ils passent en tête, les plus anciens d’abord ; la ligne « aucune incohérence » est masquée [FEAT-89 AC-13, AC-2]', () => {
    const stale = [
      { id: 'FEAT-20', lastCommitAt: before(20), stale: true },
      { id: 'FEAT-21', lastCommitAt: before(3), stale: false },
      { id: 'FEAT-22', lastCommitAt: before(30), stale: true },
      { id: 'FEAT-23', lastCommitAt: before(5), stale: false },
    ]
    const page = documentOf(stale.map((entry) => entry.id))
    markHalted(page.document, haltedWorkItems(stale, 14, DISPLAYED_AT), TEXTS)
    assert.equal(mark(page.item('FEAT-22')), ' (à l’arrêt : 30 jours sans commit)')
    assert.equal(mark(page.item('FEAT-20')), ' (à l’arrêt : 20 jours sans commit)')
    assert.equal(mark(page.item('FEAT-21')), '')
    assert.equal(mark(page.item('FEAT-23')), '')
    assert.deepEqual(order(page.list), ['FEAT-22', 'FEAT-20', 'FEAT-21', 'FEAT-23'])
    assert.equal(page.none.hidden, true)
  })

  it('aucun chantier à l’arrêt à l’affichage : rien ne change, la ligne « aucune incohérence » reste visible [FEAT-89 AC-13, AC-2]', () => {
    const stale = [{ id: 'FEAT-21', lastCommitAt: before(3), stale: false }, { id: 'FEAT-23', lastCommitAt: before(5), stale: false }]
    const page = documentOf(['FEAT-21', 'FEAT-23'])
    markHalted(page.document, haltedWorkItems(stale, 14, DISPLAYED_AT), TEXTS)
    assert.deepEqual(order(page.list), ['FEAT-21', 'FEAT-23'])
    assert.equal(mark(page.item('FEAT-21')), '')
    assert.equal(page.none.hidden, false)
  })

  it('sans ligne « aucune incohérence » ni élément du chantier dans la page, le marquage ne plante pas [FEAT-89 AC-13]', () => {
    const page = documentOf(['FEAT-21'])
    page.document.children.splice(0, 1)
    markHalted(page.document, [{ id: 'FEAT-99', lastCommitAt: before(40), age: 40 }], TEXTS)
    assert.deepEqual(order(page.list), ['FEAT-21'])
  })

  it('la fonction tient seule, reconstruite depuis son texte, et la page l’embarque et l’appelle [FEAT-89 AC-13]', () => {
    const alone = new Function(`return (${String(markHalted)})`)()
    const page = documentOf(['FEAT-20'])
    alone(page.document, [{ id: 'FEAT-20', lastCommitAt: before(20), age: 20 }], TEXTS)
    assert.equal(mark(page.item('FEAT-20')), ' (à l’arrêt : 20 jours sans commit)')
    const [code] = pageScripts(renderOverviewPage(modelOf({})))
    assert.ok(code.includes(String(markHalted)), 'markHalted absente du script de la page')
    assert.match(code, /\bmarkHalted\s*\(\s*document\b/, 'le script de la page n’appelle pas markHalted')
  })
})

describe('one rule of age for the CLI and the page', () => {
  it('autour du seuil, isStale (CLI) et haltedWorkItems (page) jugent pareil [FEAT-89 AC-13]', () => {
    for (const staleDays of [14, 1, 30]) {
      for (const days of [staleDays - 0.1, staleDays, staleDays + 0.0001, staleDays + 1, 0]) {
        const lastCommitAt = before(days)
        const page = haltedWorkItems([{ id: 'FEAT-20', lastCommitAt, stale: false }], staleDays, DISPLAYED_AT).length === 1
        assert.equal(page, isStale(lastCommitAt, DISPLAYED_AT, staleDays), `${days} jours, seuil ${staleDays}`)
      }
    }
  })
})

// RD17 (review 1 of slice 5): the start of the page script, run as the browser runs it, on the model
// embedded in a rendered page. The display date is the clock of the run: ages are given in days from now.
describe('start of the page script', () => {
  it('le script de la page lit le modèle embarqué et marque les chantiers à l’arrêt à la date d’affichage [FEAT-89 AC-13, AC-2]', () => {
    const ago = (days) => new Date(Date.now() - days * DAY).toISOString()
    const stale = [
      { id: 'FEAT-20', lastCommitAt: ago(20.5), stale: true },
      { id: 'FEAT-21', lastCommitAt: ago(3.5), stale: false },
      { id: 'FEAT-22', lastCommitAt: ago(30.5), stale: true },
      { id: 'FEAT-23', code: 'branch-not-found' },
    ]
    const model = modelOf({ problems: { duplicates: [], stale, bypasses: [], epicPlans: [], staleDays: 14, warnings: [] } })
    const html = renderOverviewPage(model)
    const embedded = embeddedModel(html)
    const page = documentOf(['FEAT-20', 'FEAT-21', 'FEAT-22'])
    page.document.getElementById = (id) => (id === 'atelier-overview' ? { textContent: embedded } : null)
    const [code] = pageScripts(html)
    new Function('document', code)(page.document)
    assert.equal(mark(page.item('FEAT-22')), `${PAGE_TEXTS.problems.haltedBefore}30${PAGE_TEXTS.problems.haltedAfter}`)
    assert.equal(mark(page.item('FEAT-20')), `${PAGE_TEXTS.problems.haltedBefore}20${PAGE_TEXTS.problems.haltedAfter}`)
    assert.equal(mark(page.item('FEAT-21')), '')
    assert.deepEqual(order(page.list), ['FEAT-22', 'FEAT-20', 'FEAT-21'])
    assert.equal(page.none.hidden, true)
  })

  it('sans chantier à l’arrêt à la date d’affichage, le script de la page ne marque rien et laisse la ligne « aucune incohérence » [FEAT-89 AC-13, AC-2]', () => {
    const stale = [{ id: 'FEAT-21', lastCommitAt: new Date(Date.now() - 3.5 * DAY).toISOString(), stale: false }]
    const html = renderOverviewPage(modelOf({ problems: { duplicates: [], stale, bypasses: [], epicPlans: [], staleDays: 14, warnings: [] } }))
    const page = documentOf(['FEAT-21'])
    const embedded = embeddedModel(html)
    page.document.getElementById = (id) => (id === 'atelier-overview' ? { textContent: embedded } : null)
    new Function('document', pageScripts(html)[0])(page.document)
    assert.equal(mark(page.item('FEAT-21')), '')
    assert.equal(page.none.hidden, false)
  })
})
