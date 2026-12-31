import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { isShown, isShownInSection } from './helpers-overview-dom.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { focusOn, hover, movePointerOut, popupContent, popupOf, pressKey, removeFocus } from './helpers-overview-popup.mjs'
import { linksIn, openPage, tableReader } from './helpers-overview-table.mjs'
import { followLink } from './helpers-overview-window.mjs'

// The popup of the overview page: the identifiers that open it, and the pointer, the focus and the keys that
// open and close it. What it says: overview-page-popup.test.mjs.

const CITATION = 'voir FEAT-21, TEC-1/F2 et TEC-1'
const commit = { repository: 'project', hash: 'a'.repeat(40), committedAt: '2026-12-02T10:00:00.000Z', author: 'Zoé', subject: CITATION }
const bypass = { worktree: '.', branch: 'main', reason: CITATION, at: '2026-12-01T09:00:00Z', checkedOut: 'main', workItems: [], forgotten: null }

// Links in every section of the page. TEC-1 is closed: its row is hidden when the page opens. The branch of
// FEAT-20 bears the name of a work item.
const MODEL = modelOf({
  workItems: [
    workItemOf('FEAT-20', {
      title: 'Reprise de FEAT-21',
      parent: ['EPIC-7'],
      branch: 'FEAT-21',
      state: 'blocked',
      step: 'plan',
      causes: [{ cause: 'not-done', dependency: 'FEAT-21', status: 'signed' }],
    }),
    workItemOf('FEAT-21'),
    workItemOf('EPIC-7', { step: 'epic-children' }),
    workItemOf('TEC-1', { status: 'done', step: 'done', closed: true }),
  ],
  relations: [
    { source: 'FEAT-20', relation: 'depends-on', target: 'FEAT-21', targetKnown: true },
    { source: 'FEAT-20', relation: 'origin', target: 'TEC-1', followUp: 'F2', targetKnown: true },
  ],
  followUps: [{ id: 'TEC-1/F2', origin: 'TEC-1', text: CITATION, state: 'in-progress', closedAt: '2026-11-20', by: [{ id: 'FEAT-20', state: 'in-progress', branches: ['FEAT-21'] }] }],
  problems: { ...modelOf().problems, bypasses: [bypass] },
  history: { ...modelOf().history, workItems: [{ id: 'FEAT-20', decisions: [], bypasses: [], commits: [commit] }] },
})

const identifierOf = (workItems, id) => workItems.cell(id, 'Identifiant').querySelector('[aria-describedby]')
// The links to the rows, not the tabs.
const linksOf = (document) => [...document.querySelector('main').querySelectorAll('a')].filter((link) => !link.closest('[data-tabs]'))

// The page of MODEL: the identifiers of three rows, a place without identifier, and `shownId`, the work item
// that the popup shows, or null when it is hidden.
function open() {
  const document = openPage(MODEL)
  const workItems = tableReader(document, 'Identifiant')
  const [first, second, third] = ['FEAT-20', 'FEAT-21', 'EPIC-7'].map((id) => identifierOf(workItems, id))
  assert.ok(first, 'identifiant du tableau sans popup')

  const popup = popupOf(first)
  const shownId = () => popupContent(popup)?.Identifiant ?? null

  return { document, workItems, first, second, third, elsewhere: document.querySelector('thead'), popup, shownId }
}

describe('popup of the page of the overview: the identifiers that open it', () => {
  it('chaque lien de la page montre le chantier qu’il nomme, même masqué dans le tableau ; une suite, son chantier d’origine [FEAT-143 AC-15]', () => {
    const EXAMPLES = [MODEL, { ...MODEL, followUps: [], unavailable: [{ section: 'followUps', reason: 'no-reference-branch' }] }]

    for (const model of EXAMPLES) {
      const document = openPage(model)
      const links = linksOf(document).filter(isShownInSection)
      const texts = links.map((link) => link.textContent)
      const sections = new Set(links.map((link) => link.closest('section')))
      assert.equal(sections.size, 4 - model.unavailable.length, 'sections avec des liens')
      assert.ok(texts.includes('TEC-1') && texts.includes('TEC-1/F2'), 'liens vers un chantier clos et vers une suite')

      for (const link of links) {
        const [expectedId] = link.textContent.split('/')
        hover(link)
        assert.equal(popupContent(popupOf(link))?.Identifiant, expectedId, `lien « ${link.textContent} »`)
      }
    }
  })

  it('ni un nom de branche, ni le graphe ne l’ouvrent [FEAT-143 AC-15]', () => {
    const { document, workItems, first, shownId } = open()
    const branch = workItems.cell('FEAT-20', 'Branche')
    const node = document.querySelector('svg g')

    for (const element of [branch, node]) {
      hover(first)
      assert.equal(shownId(), 'FEAT-20')
      hover(element)
      assert.equal(shownId(), null, element.textContent)
    }
  })

  it('dans l’identifiant d’une suite, seule la partie chantier est un lien, vers la ligne de ce chantier, et ouvre sa popup au survol et au focus [FEAT-151 AC-26]', () => {
    const { document, elsewhere, shownId } = open()
    const reference = tableReader(document, 'Suite').cell('TEC-1/F2', 'Suite')
    const popupOpeners = [...reference.querySelectorAll('[aria-describedby]')]

    assert.equal(reference.textContent, 'TEC-1/F2')
    assert.deepEqual(linksIn(reference), [['TEC-1', 'TEC-1']])
    assert.deepEqual(popupOpeners.map((element) => element.textContent), ['TEC-1'])

    const link = reference.querySelector('a')
    hover(link)
    assert.equal(shownId(), 'TEC-1', 'survol')
    hover(elsewhere)
    assert.equal(shownId(), null, 'pointeur parti')
    focusOn(link)
    assert.equal(shownId(), 'TEC-1', 'focus')
  })

  it('chaque identifiant de la colonne Identifiant reçoit le focus et, comme chaque lien, est relié à la même popup [FEAT-143 AC-22]', () => {
    const document = openPage(MODEL, { withScript: false })
    const workItems = tableReader(document, 'Identifiant')
    const identifiers = workItems.shownIds().map((id) => identifierOf(workItems, id))
    assert.ok(identifiers.length > 0 && identifiers.every((identifier) => identifier !== null), 'identifiant sans popup')

    const popup = popupOf(identifiers[0])
    assert.equal(popup.getAttribute('role'), 'tooltip')
    for (const identifier of identifiers) {
      focusOn(identifier)
    }
    for (const element of [...identifiers, ...linksOf(document)]) {
      assert.ok(popupOf(element) === popup, `« ${element.textContent} » relié à un autre élément`)
    }
  })

  it('elle est masquée à l’ouverture de la page, et le reste sans JavaScript [FEAT-143 AC-15]', () => {
    for (const withScript of [true, false]) {
      const document = openPage(MODEL, { withScript })
      const [link] = linksOf(document)
      assert.equal(isShown(popupOf(link)), false, `script : ${withScript}`)
    }
  })
})

describe('popup of the page of the overview: pointer and focus', () => {
  it('elle s’ouvre au survol, suit le pointeur d’un identifiant à l’autre et se ferme quand il les quitte, dans la page ou hors d’elle [FEAT-143 AC-15]', () => {
    const { document, first, second, elsewhere, shownId } = open()

    hover(first)
    assert.equal(shownId(), 'FEAT-20')
    hover(second)
    assert.equal(shownId(), 'FEAT-21')
    hover(elsewhere)
    assert.equal(shownId(), null)

    hover(first)
    assert.equal(shownId(), 'FEAT-20')
    movePointerOut(document)
    assert.equal(shownId(), null)
  })

  it('elle s’ouvre au focus, le suit et se ferme quand il est perdu [FEAT-143 AC-15]', () => {
    const { document, first, shownId } = open()
    const link = linksOf(document).find((candidate) => candidate.textContent === 'EPIC-7')

    focusOn(first)
    assert.equal(shownId(), 'FEAT-20')
    focusOn(link)
    assert.equal(shownId(), 'EPIC-7')
    removeFocus(document)
    assert.equal(shownId(), null)
  })

  it('l’identifiant survolé l’emporte sur celui qui a le focus, dans les deux ordres, et le focus reprend quand le pointeur s’en va [FEAT-143 AC-15]', () => {
    const { document, first, second, third, elsewhere, shownId } = open()

    focusOn(first)
    hover(second)
    assert.equal(shownId(), 'FEAT-21', 'survol après le focus')
    hover(elsewhere)
    assert.equal(shownId(), 'FEAT-20', 'pointeur parti')

    hover(second)
    focusOn(third)
    assert.equal(shownId(), 'FEAT-21', 'focus après le survol')
    removeFocus(document)
    assert.equal(shownId(), 'FEAT-21', 'focus perdu')
    hover(elsewhere)
    assert.equal(shownId(), null, 'ni survol ni focus')
  })

  it('le pointeur passe sur la popup sans la fermer, puis la ferme en la quittant, sauf vers son identifiant [FEAT-143 AC-15]', () => {
    const { first, second, elsewhere, popup, shownId } = open()

    hover(first)
    hover(popup)
    assert.equal(shownId(), 'FEAT-20', 'sur la popup')
    hover(first)
    assert.equal(shownId(), 'FEAT-20', 'de retour sur l’identifiant')
    hover(popup)
    hover(elsewhere)
    assert.equal(shownId(), null, 'hors de la popup')

    focusOn(second)
    hover(first)
    hover(popup)
    assert.equal(shownId(), 'FEAT-20', 'sur la popup, un autre identifiant ayant le focus')
    hover(elsewhere)
    assert.equal(shownId(), 'FEAT-21', 'hors de la popup, un autre identifiant ayant le focus')
  })
})

describe('popup of the page of the overview: closing with Escape', () => {
  it('Échap la ferme, ouverte au survol, au focus ou sous le pointeur ; une autre touche la laisse ouverte [FEAT-143 AC-15]', () => {
    const EXAMPLES = {
      survol: ({ first }) => hover(first),
      focus: ({ first }) => focusOn(first),
      'pointeur sur la popup': ({ first, popup }) => {
        hover(first)
        hover(popup)
      },
    }

    for (const [name, openPopup] of Object.entries(EXAMPLES)) {
      const page = open()

      openPopup(page)
      pressKey(page.document, 'Shift')
      assert.equal(page.shownId(), 'FEAT-20', name)
      pressKey(page.document, 'Escape')
      assert.equal(page.shownId(), null, name)
    }
  })

  it('fermée par Échap, elle le reste quand le pointeur s’en va, jusqu’au prochain survol ou focus, même du même identifiant [FEAT-143 AC-15]', () => {
    const { document, first, second, elsewhere, shownId } = open()

    focusOn(first)
    hover(second)
    pressKey(document, 'Escape')
    assert.equal(shownId(), null, 'Échap')
    hover(elsewhere)
    assert.equal(shownId(), null, 'pointeur parti')

    hover(second)
    assert.equal(shownId(), 'FEAT-21', 'nouveau survol')
    pressKey(document, 'Escape')
    hover(elsewhere)
    removeFocus(document)
    focusOn(first)
    assert.equal(shownId(), 'FEAT-20', 'nouveau focus')

    const focusLost = open()
    focusOn(focusLost.first)
    hover(focusLost.second)
    pressKey(focusLost.document, 'Escape')
    removeFocus(focusLost.document)
    assert.equal(focusLost.shownId(), null, 'focus perdu, le pointeur restant')

    const focusGiven = open()
    hover(focusGiven.second)
    pressKey(focusGiven.document, 'Escape')
    focusOn(focusGiven.first)
    assert.equal(focusGiven.shownId(), 'FEAT-20', 'nouveau focus, le pointeur restant')
  })

  it('fermée par Échap sous le pointeur, elle ne se rouvre pas sur l’identifiant qu’elle découvre, mais au survol suivant [FEAT-143 AC-15]', () => {
    const { document, first, second, elsewhere, popup, shownId } = open()

    hover(first)
    hover(popup)
    pressKey(document, 'Escape')
    // The pointer does not move: the browser says that it is now on what the popup covered.
    hover(second)
    assert.equal(shownId(), null, 'identifiant découvert')

    hover(elsewhere)
    hover(second)
    assert.equal(shownId(), 'FEAT-21', 'survol suivant')
  })
})

describe('popup of the page of the overview: closing by a link, and what a closed popup holds', () => {
  it('suivre un lien la ferme, qu’il soit survolé, qu’il ait le focus ou les deux [FEAT-143 AC-15]', () => {
    const EXAMPLES = {
      survol: [hover],
      focus: [focusOn],
      'survol et focus': [hover, focusOn],
    }

    for (const [name, gestures] of Object.entries(EXAMPLES)) {
      const { document, shownId } = open()
      const link = linksOf(document).find((candidate) => candidate.textContent === 'EPIC-7')

      for (const gesture of gestures) {
        gesture(link)
      }
      assert.equal(shownId(), 'EPIC-7', name)
      followLink(link)
      assert.equal(shownId(), null, name)
    }
  })

  // A screen reader reads an element tied by `aria-describedby` even when it is hidden.
  it('fermée, elle n’a plus aucune valeur du chantier qu’elle montrait [FEAT-143 AC-15]', () => {
    const EXAMPLES = {
      'pointeur parti': { openPopup: hover, closePopup: ({ elsewhere }) => hover(elsewhere) },
      'pointeur hors de la page': { openPopup: hover, closePopup: ({ document }) => movePointerOut(document) },
      'focus perdu': { openPopup: focusOn, closePopup: ({ document }) => removeFocus(document) },
      Échap: { openPopup: hover, closePopup: ({ document }) => pressKey(document, 'Escape') },
    }

    for (const [name, { openPopup, closePopup }] of Object.entries(EXAMPLES)) {
      const page = open()

      openPopup(page.first)
      const values = Object.values(popupContent(page.popup)).flat()
      assert.ok(values.includes('FEAT-20') && values.includes('TEC-1/F2'), 'valeurs lues dans la ligne et dans les relations')

      closePopup(page)
      assert.equal(page.shownId(), null, name)
      const remaining = values.filter((value) => page.popup.textContent.includes(value))
      assert.deepEqual(remaining, [], name)
    }
  })
})
