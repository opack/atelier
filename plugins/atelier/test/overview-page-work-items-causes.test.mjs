import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderOverviewPage, TEXTS } from '../lib/overview-page.mjs'
import { shownText } from './helpers-overview-dom.mjs'
import { descendantsOf } from './helpers-overview-nodes.mjs'
import { modelOf, workItemCell, workItemOf } from './helpers-overview-page.mjs'
import { openWorkItems } from './helpers-overview-table.mjs'

// The column « Causes » of the table of the work items: what blocks each one, in sentences.

const inState = (state, id, fields = {}) => workItemOf(id, { state, step: 'plan', ...fields })
const pageOf = (workItems) => renderOverviewPage(modelOf({ workItems }))

describe('page of the overview: causes of a blocked work item', () => {
  it('chaque cause en phrase dans la ligne du chantier bloqué, sans code de cause ni de raison [FEAT-87 AC-5]', () => {
    const causes = [
      { cause: 'not-found', dependency: 'FEAT-90' },
      { cause: 'abandoned', dependency: 'FEAT-91', status: 'abandoned' },
      { cause: 'not-done', dependency: 'FEAT-92', status: 'signed' },
      { cause: 'not-in-base', dependency: 'FEAT-93', status: 'done', branches: ['feat/FEAT-93-z'], uncommitted: true },
      { cause: 'base-unavailable', branch: 'epic/EPIC-7-w', reason: 'missing' },
      { cause: 'base-unavailable', branch: 'epic/EPIC-8-v', reason: 'diverged' },
    ]
    const html = pageOf([inState('ready', 'FEAT-50'), inState('blocked', 'FEAT-51', { causes })])

    assert.equal(workItemCell(html, 'FEAT-50', 'Causes'), '')
    const text = workItemCell(html, 'FEAT-51', 'Causes')
    for (const expected of ['FEAT-90', 'FEAT-91', 'FEAT-92', 'FEAT-93', 'feat/FEAT-93-z', 'epic/EPIC-7-w', 'epic/EPIC-8-v']) {
      assert.ok(text.includes(expected), `« ${expected} » absent des causes : ${text}`)
    }
    for (const code of ['not-found', 'not-done', 'not-in-base', 'base-unavailable', 'missing', 'diverged', 'uncommitted']) {
      assert.ok(!text.includes(code), `code « ${code} » affiché au lieu d’une phrase`)
    }
  })

  it('chaque cause est à la ligne dans la cellule, sans liste à puces, et la recherche trouve les mots de l’une et de l’autre [FEAT-151 AC-54]', () => {
    const causes = [{ cause: 'not-found', dependency: 'FEAT-90' }, { cause: 'not-done', dependency: 'FIX-91', status: 'signed' }]
    const sentences = causes.map((cause) => TEXTS.causes[cause.cause](cause))
    const table = openWorkItems(modelOf({ workItems: [inState('ready', 'FEAT-50'), inState('blocked', 'FEAT-51', { causes })] }))
    const cell = table.cell('FEAT-51', 'Causes')
    // An inline element does not put its text on a line of its own.
    const blocks = descendantsOf(cell).filter(({ localName }) => !['a', 'span'].includes(localName))
    const blockTexts = blocks.map((element) => element.textContent.trim())

    assert.equal(cell.querySelectorAll('ul, ol, li').length, 0, 'liste à puces')
    assert.deepEqual(sentences.filter((sentence) => !blockTexts.includes(sentence)), [], 'cause sans ligne à elle')
    assert.equal(shownText(cell), sentences.join(' '))

    // The first word of the second cause follows the last one of the first.
    for (const typed of ['introuvable', 'fix-91', 'livree', 'introuvable signed']) {
      table.search(typed)
      assert.deepEqual(table.shownIds(), ['FEAT-51'], `recherche « ${typed} »`)
    }
  })
})
