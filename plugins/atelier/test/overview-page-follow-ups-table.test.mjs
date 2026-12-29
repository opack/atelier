import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { TEXTS } from '../lib/overview-page.mjs'
import { isShown } from './helpers-overview-dom.mjs'
import { ALL_IDS, assertShown, COLUMNS, displayOf, FOLLOW_UPS, followUpsInStates, followUpsOf, MODEL, openFollowUp, openFollowUps, WORK_ITEMS } from './helpers-overview-follow-ups.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'

// The table of the open follow-ups: its content, used as a reader does on the generated page, beside the table
// of the work items. Its sort: overview-page-follow-ups-sort.test.mjs; its filters:
// overview-page-follow-ups-filters.test.mjs.

const LISTS = ['EPIC', 'État']
const SORT_BUTTONS = ['N°', 'ID', 'EPIC', 'Texte', 'État', 'Créée le']

const workItemsOf = (document) => tableReader(document, 'Identifiant')

// The class that gives its colors to `pill`: its own, or that of the nearest element around it.
function colorClassOf(pill) {
  for (let element = pill; element; element = element.parentNode) {
    const [, stateClass] = /(?:^|\s)(state-[\w-]+)/.exec(element.getAttribute('class') ?? '') ?? []
    if (stateClass) {
      return stateClass
    }
  }
  return null
}

// The pills inside `element`, in order: [text, class that gives its colors].
const pillsIn = (element) => [...element.querySelectorAll('.pill')].map((pill) => [pill.textContent, colorClassOf(pill)])

// The background that `style` gives to the row of the cell `cell` by its state, null when it gives none.
function rowColorOf(cell, style) {
  const stateClass = colorClassOf(cell.closest('tr'))
  const colorRule = new RegExp(`\\.${stateClass}(?![\\w-])[^{}]*\\{[^{}]*--row:([^;}]+)`)

  return colorRule.exec(style)?.[1] ?? null
}

describe('page of the overview: content of the table of the follow-ups', () => {
  it('une ligne par suite, une seule fois, dans l’ordre du modèle, avec l’EPIC de son origine, son texte et sa date [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const sectionText = table.section.textContent
    const shownRows = table.shownIds().map((id) => {
      const cells = table.cellsOf(id)
      return [id, cells.EPIC, cells.Texte, cells['Créée le']]
    })

    assert.deepEqual([...table.headers.keys()], COLUMNS)
    assert.deepEqual(shownRows, [
      ['FIX-22/F10', 'EPIC-12', 'Zone de recherche trop étroite', '2026-11-20'],
      ['TEC-1/F2', '', 'mesurer la durée des contrôles', 'date inconnue'],
      ['FIX-22/F2', 'EPIC-12', 'aide à la recherche', '2026-12-01'],
      ['FEAT-9/F1', 'EPIC-5', 'Recherche par date', '2026-10-05'],
      ['SPIKE-30/F1', '', 'comparer les navigateurs', '2026-11-02'],
      ['FEAT-14/F1', 'EPIC-12', 'Élargir la recherche', '2026-11-12'],
      ['FIX-22/F3', 'EPIC-12', 'couleur des titres', '2026-11-20'],
    ])
    for (const { id, text } of FOLLOW_UPS) {
      assert.equal(sectionText.split(text).length - 1, 1, `${id} : texte montré une seule fois`)
    }
  })

  it('l’état d’une suite en cours nomme chaque chantier qui la traite, sans ses branches [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const stateOf = (id) => table.cellsOf(id)['État']

    assert.equal(stateOf('FEAT-9/F1'), 'Ouverte')
    assert.match(stateOf('FIX-22/F2'), /^En cours\b.*FEAT-41\b/)
    assert.match(stateOf('TEC-1/F2'), /^En cours\b.*FEAT-40\b.*FEAT-41\b/)
    for (const id of ['FIX-22/F2', 'TEC-1/F2']) {
      assert.doesNotMatch(stateOf(id), /feat\/|branche de référence/)
    }
  })

  it('l’état d’une suite reprise porte le libellé de celui du chantier, « Ouverte » pour celle que personne ne reprend [FEAT-151 AC-17]', () => {
    const LABELS = {
      open: 'Ouverte',
      draft: 'Brouillon',
      signed: 'Signé',
      blocked: 'Bloqué',
      ready: 'Prêt',
      'in-progress': 'En cours',
      done: 'Clos',
      delivered: 'Livré',
    }
    const followUps = followUpsInStates(Object.keys(LABELS))
    const table = followUpsOf(openPage(modelOf({ followUps })))

    for (const { id, state } of followUps) {
      // Not `\b`, which does not see the end of a word after « é ».
      assert.match(table.cellsOf(id)['État'], new RegExp(`^${LABELS[state]}( |$)`), state)
    }
  })

  it('l’état est une pastille, puis le chantier qui reprend la suite, sans sa branche ; à plusieurs, une liste à puces où chacun a la sienne [FEAT-151 AC-17]', () => {
    const DRAFT = { id: 'FEAT-50', state: 'draft', branches: ['feat/FEAT-50-x'] }
    const IN_PROGRESS = { id: 'FEAT-51', state: 'in-progress', branches: [] }
    const DRAFT_PILL = ['Brouillon', 'state-draft']
    const IN_PROGRESS_PILL = ['En cours', 'state-in-progress']
    const table = followUpsOf(openPage(modelOf({
      workItems: [workItemOf('FEAT-50', { status: 'draft', step: 'draft' }), workItemOf('FEAT-51')],
      followUps: [
        openFollowUp('FIX-1/F1', 'texte', '2026-11-20'),
        { ...openFollowUp('FIX-1/F2', 'texte', '2026-11-20'), state: 'draft', by: [DRAFT] },
        { ...openFollowUp('FIX-1/F3', 'texte', '2026-11-20'), state: 'in-progress', by: [DRAFT, IN_PROGRESS] },
      ],
    })))
    const [open, resumedByOne, resumedByTwo] = ['FIX-1/F1', 'FIX-1/F2', 'FIX-1/F3'].map((id) => table.cell(id, 'État'))
    const listItems = [...resumedByTwo.querySelectorAll('li')].map((item) => [item.querySelector('a').textContent, pillsIn(item)])

    assert.deepEqual(pillsIn(open), [['Ouverte', 'state-open']])
    assert.deepEqual(pillsIn(resumedByOne), [DRAFT_PILL])
    assert.equal(table.cellsOf('FIX-1/F2')['État'], 'Brouillon FEAT-50')
    assert.deepEqual(pillsIn(resumedByTwo), [IN_PROGRESS_PILL, DRAFT_PILL, IN_PROGRESS_PILL])
    assert.deepEqual(listItems, [['FEAT-50', [DRAFT_PILL]], ['FEAT-51', [IN_PROGRESS_PILL]]])

    assert.equal(open.querySelectorAll('li').length + resumedByOne.querySelectorAll('li').length, 0, 'liste à puces sans plusieurs chantiers')
    assert.doesNotMatch(table.section.textContent, /feat\//)
  })

  it('la feuille de style donne une couleur à l’état « Ouverte », que les chantiers n’ont pas [FEAT-151 AC-17]', () => {
    const style = openPage(MODEL).querySelector('style').textContent
    const openStateColorRule = /\.state-open(?![\w-])[^{}]*\{[^{}]*(?<![\w-])(?:background(?:-color)?|color|--[\w-]+)\s*:\s*[^\s;{}]/

    assert.match(style, openStateColorRule)
  })

  it('la ligne d’une suite reprise a la couleur des chantiers du même état, celle d’une suite ouverte n’en a pas [FEAT-151 AC-25]', () => {
    const RESUMED_STATES = ['draft', 'signed', 'blocked', 'ready', 'in-progress', 'done', 'delivered']
    const workItems = RESUMED_STATES.map((state, index) => workItemOf(`TEC-${index + 1}`, { state }))
    const followUps = followUpsInStates(['open', ...RESUMED_STATES])
    const document = openPage(modelOf({ workItems, followUps }))
    const style = document.querySelector('style').textContent
    const colorsIn = (table, firstColumn, items) => items.map(({ id }) => rowColorOf(table.cell(id, firstColumn), style))

    const workItemColors = colorsIn(workItemsOf(document), 'Identifiant', workItems)
    assert.ok(workItemColors.every((color) => color !== null), 'chantier sans couleur de ligne')
    assert.deepEqual(colorsIn(followUpsOf(document), 'Suite', followUps), [null, ...workItemColors])
  })

  it('un état qui contient du HTML se lit tel quel dans les pastilles, sans rien interpréter [FEAT-151 AC-23]', () => {
    const trap = '"></span><img src=x onerror="FEAT-86"> & fin'
    const document = openPage(modelOf({
      followUps: [{ ...openFollowUp('FIX-1/F1', 'texte', '2026-11-20'), state: trap, by: ['FEAT-50', 'FEAT-51'].map((id) => ({ id, state: trap, branches: [] })) }],
    }))
    const pillTexts = pillsIn(followUpsOf(document).cell('FIX-1/F1', 'État')).map(([text]) => text)

    assert.deepEqual(pillTexts, [trap, trap, trap])
    assert.equal(document.querySelectorAll('img, [onerror]').length, 0)
  })

  it('toutes les suites sont montrées à l’ouverture, sans compteur ni bouton « Montrer les clos » [FEAT-143 AC-12]', () => {
    const table = openFollowUps()
    const buttonTexts = [...table.section.querySelectorAll('button')].map((button) => button.textContent.trim())

    assertShown(table, ALL_IDS)
    assert.deepEqual(table.counters(), [])
    assert.ok(!buttonTexts.includes('Montrer les clos'), buttonTexts.join(' | '))
  })
})

describe('page of the overview: the table of the follow-ups beside the one of the work items', () => {
  it('trier, filtrer ou remettre à zéro un tableau ne change pas l’autre [FEAT-143 AC-12]', () => {
    const document = openPage(MODEL)
    const followUps = followUpsOf(document)
    const workItems = workItemsOf(document)

    const workItemsAtOpening = displayOf(workItems)
    followUps.sortBy('EPIC')
    followUps.choose('EPIC', 'EPIC-12')
    followUps.search('recherche')
    assertShown(followUps, ['FIX-22/F10', 'FIX-22/F2', 'FEAT-14/F1'])
    assert.deepEqual(displayOf(workItems), workItemsAtOpening)

    const followUpsFiltered = displayOf(followUps)
    workItems.sortBy('Titre')
    workItems.choose('EPIC', 'EPIC-7')
    workItems.search('mesure')
    assert.deepEqual(workItems.shownIds(), ['FEAT-40'])
    assert.deepEqual(displayOf(followUps), followUpsFiltered)

    workItems.reset()
    assert.deepEqual(displayOf(workItems), workItemsAtOpening)
    assert.deepEqual(displayOf(followUps), followUpsFiltered)
  })

  it('sans chantier, le tableau des suites marche [FEAT-143 AC-12]', () => {
    const table = followUpsOf(openPage(modelOf({ followUps: FOLLOW_UPS })))

    table.sortBy('Suite', 'N°')
    table.search('recherche')
    assertShown(table, ['FEAT-9/F1', 'FEAT-14/F1', 'FIX-22/F2', 'FIX-22/F10'])
  })

  it('sans suite ou sans branche de référence, ni tableau des suites ni commande, et celui des chantiers marche [FEAT-143 AC-12]', () => {
    const unavailable = [{ section: 'followUps', reason: 'no-reference-branch' }]
    const hasFollowUpsTable = (document) => [...document.querySelectorAll('th')].some((header) => /^Suite\b/.test(header.textContent.trim()))
    assert.ok(hasFollowUpsTable(openPage(MODEL)), 'tableau des suites absent de la page qui en a')

    for (const fields of [{}, { unavailable }]) {
      const document = openPage(modelOf({ workItems: WORK_ITEMS, ...fields }))
      const workItems = workItemsOf(document)

      assert.ok(!hasFollowUpsTable(document), 'tableau des suites sans suite')
      assert.equal(document.querySelectorAll('[type="search"]').length, 1, 'une seule recherche, celle des chantiers')
      workItems.search('mesure')
      assert.deepEqual(workItems.shownIds(), ['FEAT-40'])
    }
  })

  it('les chantiers à l’arrêt sont marqués dans la page aux deux tableaux [FEAT-143 AC-12]', () => {
    const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
    const stale = [{ id: 'FEAT-40', lastCommitAt: daysAgo(3.5), stale: false }, { id: 'FEAT-41', lastCommitAt: daysAgo(20.5), stale: true }]
    const document = openPage({ ...MODEL, problems: { ...MODEL.problems, stale } })
    const markOf = (id) => document.querySelector(`[data-stale-id="${id}"] [data-halted-mark]`).textContent

    assert.deepEqual(followUpsOf(document).shownIds(), ALL_IDS)
    assert.deepEqual(workItemsOf(document).shownIds(), ['FEAT-40', 'FEAT-41'])
    assert.equal(markOf('FEAT-41'), `${TEXTS.problems.haltedBefore}20${TEXTS.problems.haltedAfter}`)
    assert.equal(markOf('FEAT-40'), '')
  })
})

describe('page of the overview: table of the follow-ups with and without its script', () => {
  const readWith = (withScript) => followUpsOf(openPage(MODEL, { withScript }))
  const barOf = (table) => [...LISTS.map(table.list), table.suggestionField('Chantier d’origine'), table.searchField(), table.resetButton()]

  it('sans le script, toutes les suites sont là, sans texte d’absence de résultat [FEAT-143 AC-12]', () => {
    const table = readWith(false)

    assertShown(table, ALL_IDS)
    assert.equal(table.saysNoResult(), false)
  })

  it('la barre de filtres est masquée et les boutons de tri désactivés tant que le script n’a pas tourné [FEAT-143 AC-12]', () => {
    for (const withScript of [false, true]) {
      const table = readWith(withScript)
      const activeButtons = COLUMNS.flatMap(table.sortButtons).filter((button) => !button.disabled).map((button) => button.textContent.trim())
      const shownControls = barOf(table).filter(isShown)

      assert.deepEqual(activeButtons, withScript ? SORT_BUTTONS : [])
      assert.equal(shownControls.length, withScript ? LISTS.length + 3 : 0)
    }
  })

  it('chaque liste, le champ d’origine et la recherche ont une étiquette, et aucun id n’est en double dans la page [FEAT-143 AC-12]', () => {
    const document = openPage({ ...MODEL, relations: [{ source: 'FEAT-40', relation: 'depends-on', target: 'FEAT-41', targetKnown: true }] })
    const table = followUpsOf(document)
    const listLabels = [...table.section.querySelectorAll('select')].map(table.label)
    const fieldLabels = [...table.section.querySelectorAll('input')].map(table.label)
    const ids = [...document.querySelectorAll('[id]')].map((element) => element.getAttribute('id'))

    assert.deepEqual(listLabels.sort(), [...LISTS].sort())
    assert.ok(fieldLabels.includes('Chantier d’origine'), fieldLabels.join(' | '))
    assert.notEqual(table.label(table.searchField()), '')
    assert.deepEqual(ids.filter((id, index) => ids.indexOf(id) !== index), [])
  })
})
