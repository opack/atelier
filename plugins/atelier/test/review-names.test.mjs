import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { readWorkItem } from '../lib/cli/identifiers.mjs'
import { atelierOk, atelierRun, commit, completeBodies, git, makeRepository, reviewTextOf, temporaryDirectory, writeWorkItem } from './helpers.mjs'

// English file names of a work item (TEC-39): the review is read from review.md, the report and the
// review templates are named report and review; `revue.md` and `bilan.md` are no longer known.

const reviewWith = (point) => reviewTextOf([{ title: 'Revue 1 : tranche 1 : 2026-11-28', blocking: [[point, '`a.mjs`', '']] }])

describe('review.md et report.md', () => {
  // readWorkItem is the reading of the work item shared by status, close-check and review-ids.
  it('readWorkItem lit la revue dans review.md et ignore un revue.md [TEC-39 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec39-')
    const config = { ...DEFAULT_CONFIG, workItemsDir: 'docs/work-items' }
    const review = reviewWith('RB1. Dans review.md')
    writeWorkItem(directory, { id: 'TEC-30', files: { 'review.md': review, 'revue.md': reviewWith('RB9. Dans revue.md') } })
    writeWorkItem(directory, { id: 'TEC-31', files: { 'revue.md': reviewWith('RB9. Dans revue.md') } })
    assert.equal(readWorkItem(directory, config, 'TEC-30').reviewText, review)
    assert.equal(readWorkItem(directory, config, 'TEC-31').reviewText, null)
  })

  it('atelier review-ids lit les points de review.md, pas ceux d’un revue.md voisin [TEC-39 AC-2]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'tec/TEC-30-x')
    writeWorkItem(directory, {
      id: 'TEC-30',
      body: completeBodies.TEC,
      files: { 'review.md': reviewWith('RB1. Dans review.md'), 'revue.md': reviewWith('RB9. Dans revue.md') },
    })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [TEC-30] spec')
    const { next, open } = JSON.parse(atelierOk(directory, 'review-ids', '--json'))
    assert.deepEqual(open.map((point) => point.id), ['RB1'])
    assert.equal(next.RB, 2)
  })

  it('atelier template review et atelier template report rendent les templates [TEC-39 AC-3]', () => {
    const directory = makeRepository('main')
    assert.match(atelierOk(directory, 'template', 'review'), /^# Revue : \{\{ID\}\}/)
    assert.match(atelierOk(directory, 'template', 'report'), /^# Bilan : \{\{ID\}\}/)
  })

  it('atelier template revue et atelier template bilan échouent comme un template inconnu [TEC-39 AC-3]', () => {
    const directory = makeRepository('main')
    for (const name of ['revue', 'bilan']) {
      const result = atelierRun(directory, 'template', name)
      assert.notEqual(result.status, 0)
      assert.match(result.output, new RegExp(`Template inconnu : ${name}`))
    }
  })
})
