import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isShown } from './helpers-overview-dom.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { hover, popupContent, popupOf } from './helpers-overview-popup.mjs'
import { linksIn, openPage, tableReader } from './helpers-overview-table.mjs'

// What the popup of an identifier of the overview page says of its work item. Where and when it opens:
// overview-page-popup-opening.test.mjs. Its place on the screen is checked in a browser.

const relationOf = (source, relation, target, followUp) => ({ source, relation, target, ...(followUp && { followUp }), targetKnown: true })

const BLOCKED = workItemOf('FEAT-20', {
  title: 'Reprise de FEAT-21',
  parent: ['EPIC-7'],
  lot: 2,
  state: 'blocked',
  step: 'plan',
  causes: [{ cause: 'not-done', dependency: 'FEAT-21', status: 'signed' }, { cause: 'not-done', dependency: 'FIX-22', status: 'draft' }],
})
const IN_PROGRESS = workItemOf('FEAT-21', { title: 'Couleurs', parent: ['EPIC-7'], lot: 10, slice: { current: 2, count: 5 } })
const BARE = workItemOf('FEAT-23', { title: 'Nettoyage', state: 'ready', step: 'plan' })

const MODEL = modelOf({
  workItems: [
    BLOCKED,
    IN_PROGRESS,
    BARE,
    workItemOf('FIX-22', { title: 'Affichage', status: 'draft', step: 'draft' }),
    workItemOf('EPIC-7', { title: 'Vue exploitable', step: 'epic-children' }),
    workItemOf('TEC-30', { title: 'Durée des tests', status: 'done', step: 'done', closed: true, awaitingDelivery: true }),
    ...['FEAT-31', 'FEAT-40', 'FEAT-41', 'FEAT-42', 'FIX-43'].map((id) => workItemOf(id)),
  ],
  relations: [
    relationOf('FEAT-20', 'parent', 'EPIC-7'),
    relationOf('FEAT-20', 'depends-on', 'FEAT-21'),
    relationOf('FEAT-20', 'depends-on', 'FIX-22'),
    relationOf('FEAT-20', 'origin', 'TEC-30', 'F2'),
    relationOf('FEAT-20', 'origin', 'TEC-30', 'F10'),
    relationOf('FEAT-20', 'replaces', 'FEAT-31'),
    relationOf('FEAT-21', 'parent', 'EPIC-7'),
    relationOf('FEAT-40', 'depends-on', 'FEAT-20'),
    relationOf('FEAT-41', 'depends-on', 'FEAT-20'),
    relationOf('FEAT-41', 'origin', 'FEAT-20'),
    relationOf('FEAT-42', 'replaces', 'FEAT-20'),
    relationOf('FIX-43', 'origin', 'FEAT-20', 'F1'),
  ],
})

const CONTENT = {
  'FEAT-20': {
    Identifiant: 'FEAT-20',
    Titre: 'Reprise de FEAT-21',
    EPIC: 'EPIC-7',
    Lot: '2',
    État: 'Bloqué',
    Causes: ['FEAT-21 : pas livrée (statut : signed)', 'FIX-22 : pas livrée (statut : draft)'],
    'Dépend de': ['FEAT-21', 'FIX-22'],
    'Attendu par': ['FEAT-40', 'FEAT-41'],
    'A pour origine': ['TEC-30/F2', 'TEC-30/F10'],
    'À l’origine de': ['FEAT-41', 'FIX-43'],
    Remplace: ['FEAT-31'],
    'Remplacé par': ['FEAT-42'],
  },
  'FEAT-21': {
    Identifiant: 'FEAT-21',
    Titre: 'Couleurs',
    EPIC: 'EPIC-7',
    Lot: '10',
    État: 'En cours',
    Avancement: 'implémentation, tranche 2/5',
    'Attendu par': ['FEAT-20'],
  },
  'FEAT-23': { Identifiant: 'FEAT-23', Titre: 'Nettoyage', État: 'Prêt' },
}

// The page of `model`, with its table of work items; `hoverRow` puts the pointer on the identifier of a row
// and returns the popup.
function open(model = MODEL) {
  const workItems = tableReader(openPage(model), 'Identifiant')

  function hoverRow(id) {
    const identifier = workItems.cell(id, 'Identifiant').querySelector('[aria-describedby]')
    assert.ok(identifier, `identifiant ${id} sans popup`)
    hover(identifier)
    return popupOf(identifier)
  }

  return { document: workItems.section.ownerDocument, workItems, hoverRow }
}

// Fails unless `popup` shows `expected` and nothing else. `Causes`: the sentences expected, however separated.
function assertContent(popup, { Causes: causes = [], ...expected }) {
  const content = popupContent(popup)
  assert.ok(content, `popup de ${expected.Identifiant} masquée`)

  const { Causes: shownCauses, ...shown } = content
  assert.deepEqual(shown, expected)
  assert.equal(shownCauses !== undefined, causes.length > 0, `causes de ${expected.Identifiant} : ${shownCauses}`)

  let remainder = shownCauses ?? ''
  for (const cause of causes) {
    assert.ok(remainder.includes(cause), `cause « ${cause} » absente : ${shownCauses}`)
    remainder = remainder.replace(cause, () => '')
  }
  assert.doesNotMatch(remainder, /[\p{L}\p{N}]/u, 'texte de trop dans les causes')
}

describe('popup of an identifier: what it says of a work item', () => {
  it('un chantier bloqué : identifiant, titre, EPIC, lot, état, toutes ses causes et ses six relations [FEAT-143 AC-15]', () => {
    assertContent(open().hoverRow('FEAT-20'), CONTENT['FEAT-20'])
  })

  it('chaque cause d’un chantier bloqué y est sur sa propre ligne [FEAT-151 AC-54]', () => {
    const popup = open().hoverRow('FEAT-20')
    const causes = popup.querySelector('[data-popup-column="causes"] dd').textContent

    assert.deepEqual(causes.split('\n').map((line) => line.trim()), CONTENT['FEAT-20'].Causes)
  })

  it('un chantier en cours montre son avancement ; un chantier illisible, sa mention [FEAT-143 AC-15]', () => {
    const unreadable = workItemOf('FEAT-24', {
      title: 'Bandeau',
      state: 'signed',
      step: 'unreadable',
      unreadable: { file: 'spec.md', key: 'slice', value: 'trois' },
    })
    const { hoverRow } = open({ ...MODEL, workItems: [...MODEL.workItems, unreadable] })

    assertContent(hoverRow('FEAT-21'), CONTENT['FEAT-21'])
    assertContent(hoverRow('FEAT-24'), {
      Identifiant: 'FEAT-24',
      Titre: 'Bandeau',
      État: 'Signé',
      Avancement: 'illisible (slice : « trois »)',
    })
  })

  it('chaque relation se lit aussi depuis l’autre chantier, nommé une seule fois même s’il reprend plusieurs suites ; un EPIC n’énumère pas ses enfants [FEAT-143 AC-15]', () => {
    const { hoverRow } = open()
    const EXAMPLES = {
      'FIX-22': { 'Attendu par': ['FEAT-20'] },
      'TEC-30': { 'À l’origine de': ['FEAT-20'] },
      'FEAT-31': { 'Remplacé par': ['FEAT-20'] },
      'FEAT-40': { 'Dépend de': ['FEAT-20'] },
      'FEAT-41': { 'Dépend de': ['FEAT-20'], 'A pour origine': ['FEAT-20'] },
      'FEAT-42': { Remplace: ['FEAT-20'] },
      'FIX-43': { 'A pour origine': ['FEAT-20/F1'] },
    }

    for (const [id, expected] of Object.entries(EXAMPLES)) {
      const lines = Object.entries(popupContent(hoverRow(id)))
      const relations = lines.filter(([, value]) => Array.isArray(value))
      assert.deepEqual(Object.fromEntries(relations), expected, id)
    }
    assertContent(hoverRow('EPIC-7'), {
      Identifiant: 'EPIC-7',
      Titre: 'Vue exploitable',
      État: 'En cours',
      Avancement: 'en attente de ses enfants',
    })
  })

  it('sans EPIC, lot, cause ni relation, rien de vide n’est montré, et rien ne reste du chantier précédent [FEAT-143 AC-15]', () => {
    const { hoverRow } = open()

    for (const id of ['FEAT-20', 'FEAT-23', 'FEAT-21', 'FEAT-20']) {
      assertContent(hoverRow(id), CONTENT[id])
    }
  })

  it('chaque libellé, ceux des relations compris, commence par une majuscule [FEAT-151 AC-19]', () => {
    const labels = [...open().hoverRow('FEAT-20').querySelectorAll('dt')].filter(isShown).map((label) => label.textContent)
    const withoutCapital = labels.filter((label) => !/^\p{Lu}/u.test(label))

    assert.equal(labels.length, Object.keys(CONTENT['FEAT-20']).length)
    assert.deepEqual(withoutCapital, [])
  })

  it('elle n’a ni lien ni bouton, même quand la ligne du chantier a des liens [FEAT-143 AC-15]', () => {
    const { workItems, hoverRow } = open()
    assert.equal(linksIn(workItems.cell('FEAT-20', 'Titre')).length, 1)

    const popup = hoverRow('FEAT-20')
    assert.ok(popupContent(popup), 'popup masquée')
    assert.equal(popup.querySelectorAll('a, button, input, select, [tabindex]').length, 0)
  })
})

describe('popup of an identifier: trapped texts', () => {
  it('titre, branche, valeur illisible et suite piégés : la popup les montre tels quels, sans rien interpréter [FEAT-143 AC-16]', () => {
    const trap = '</script> "FEAT-21" & <FEAT-21> &amp; <img src=x onerror="FEAT-21">'
    const { document, hoverRow } = open(modelOf({
      workItems: [
        workItemOf('FEAT-20', { title: trap, state: 'blocked', step: 'plan', causes: [{ cause: 'base-unavailable', branch: trap, reason: 'missing' }] }),
        workItemOf('FEAT-21', { title: 'Couleurs', step: 'unreadable', unreadable: { file: 'spec.md', key: 'slice', value: trap } }),
        workItemOf('FIX-5', { title: trap, status: 'done', step: 'done', closed: true }),
      ],
      followUps: [{ id: 'FIX-5/F1', origin: 'FIX-5', text: trap, state: 'open', closedAt: '2026-11-20', by: [] }],
    }))

    const popup = hoverRow('FEAT-20')
    const { Titre: title, Causes: causes } = popupContent(popup)
    assert.equal(title, trap)
    assert.ok(causes.includes(trap), causes)

    const progress = popupContent(hoverRow('FEAT-21')).Avancement
    assert.ok(progress.includes(trap), progress)

    const trappedFollowUp = tableReader(document, 'Suite').cell('FIX-5/F1', 'Texte')
    hover(trappedFollowUp.querySelector('a'))
    assert.equal(popupContent(popup).Identifiant, 'FEAT-21')

    assert.equal(document.querySelectorAll('img, [onerror]').length, 0)
    assert.equal(popup.querySelectorAll('a, script').length, 0)
  })
})
