import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { shownText } from './helpers-overview-dom.mjs'
import { modelOf, workItemOf } from './helpers-overview-page.mjs'
import { openPage, tableReader } from './helpers-overview-table.mjs'

// The column « Branche » of the table of the work items: the name of the branch, and where the shown version was
// read when it is not in the current tree.

// What the cell of the branch of FEAT-20 shows, and the title that each of its elements gives on hover.
function branchCellOf(fields) {
  const document = openPage(modelOf({ workItems: [workItemOf('FEAT-20', fields)] }))
  const cell = tableReader(document, 'Identifiant').cell('FEAT-20', 'Branche')
  const titled = [...cell.querySelectorAll('[title]')]

  return { shown: shownText(cell), titles: titled.map((element) => [shownText(element), element.getAttribute('title')]) }
}

describe('page of the overview: branch of a work item', () => {
  it('lu dans une autre branche, le nom de sa branche seul, et l’emplacement au survol de ce nom, tel qu’écrit [FEAT-151 AC-41]', () => {
    for (const location of ['origin/feat/FEAT-20-x', 'origin/"><img src=x> & fin']) {
      const { shown, titles } = branchCellOf({ branch: 'feat/FEAT-20-x', location })
      const [[titledText, title] = []] = titles

      assert.equal(shown, 'feat/FEAT-20-x')
      assert.equal(titles.length, 1, 'un seul titre au survol')
      assert.equal(titledText, 'feat/FEAT-20-x')
      assert.ok(title.includes(location), title)
    }
  })

  it('lu dans l’arbre courant, le nom de la branche, sans rien au survol [FEAT-151 AC-41]', () => {
    assert.deepEqual(branchCellOf({ branch: 'feat/FEAT-20-x' }), { shown: 'feat/FEAT-20-x', titles: [] })
  })

  it('sans nom de branche, l’emplacement est montré [FEAT-151 AC-41]', () => {
    const { shown } = branchCellOf({ branch: null, location: 'origin/feat/FEAT-20-x' })

    assert.ok(shown.includes('origin/feat/FEAT-20-x'), shown)
  })
})
