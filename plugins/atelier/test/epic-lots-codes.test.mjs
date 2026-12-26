import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { lotsOfPlan } from '../lib/epic-lots.mjs'
import { versionFacts } from '../lib/work-item-facts.mjs'

// Lots of an EPIC plan read in codes, for `atelier list --problems` (ADR 0024: no sentence in the
// model). `lotsOfPlan(planText)` gives
// - { kind: 'ok', lots: [{ order (integer), workItems (identifiers of the « Chantier » cell) }] },
//   in the order of the plan; an identifier cited twice is not a problem of the plan (the cross
//   check reports it);
// - { kind: 'invalid', problems: [{ code, order, workItems }] }, in the order of the plan: `order`
//   is the integer of the lot, null when it has none or not a positive integer; `workItems` the
//   identifiers of its cell, [] when it is malformed; codes: 'several-tables', 'empty-table'
//   (order null, workItems []), 'invalid-order', 'duplicate-order' (each lot after the first of
//   that order), 'malformed-cell', 'cell-count';
// - { kind: 'no-section' | 'no-table' | 'no-column' }: a plan that is not checked.

const header = '| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |\n|---|---|---|---|---|---|'
const row = (order, workItems) => `| ${order} | ${workItems} | lot ${order} | FEAT | — | AC-1 |`
const epicPlan = (rows, { table = header } = {}) =>
  `# Plan : EPIC-41 Titre\n\n## Approche\nTexte.\n\n## Lots\n${table}\n${rows.join('\n')}\n\n## Risques et points d'attention\n- aucun\n`

describe('lots of an EPIC plan, in codes', () => {
  it('plan valide : les lots dans l’ordre du plan, cellule vide ou à plusieurs identifiants séparés par « , » [FEAT-89 AC-18]', () => {
    const plan = epicPlan([row(1, ''), row(2, 'FEAT-12'), row(3, 'FEAT-88, FEAT-100')])
    assert.deepEqual(lotsOfPlan(plan), {
      kind: 'ok',
      lots: [
        { order: 1, workItems: [] },
        { order: 2, workItems: ['FEAT-12'] },
        { order: 3, workItems: ['FEAT-88', 'FEAT-100'] },
      ],
    })
    assert.deepEqual(lotsOfPlan(plan.replace(/\n/g, '\r\n')), lotsOfPlan(plan))
  })

  it('un chantier cité deux fois, dans un même lot ou dans deux lots, n’invalide pas le plan [FEAT-89 AC-17]', () => {
    const plan = epicPlan([row(1, 'FEAT-1'), row(2, 'FEAT-2, FEAT-2'), row(3, 'FEAT-1')])
    assert.deepEqual(lotsOfPlan(plan), {
      kind: 'ok',
      lots: [
        { order: 1, workItems: ['FEAT-1'] },
        { order: 2, workItems: ['FEAT-2', 'FEAT-2'] },
        { order: 3, workItems: ['FEAT-1'] },
      ],
    })
  })

  it('plan sans section « Lots », sans tableau ou sans colonne « Chantier » : non vérifié [FEAT-89 AC-19]', () => {
    assert.deepEqual(lotsOfPlan('# Plan : EPIC-41 Titre\n\n## Approche\nTexte.\n'), { kind: 'no-section' })
    assert.deepEqual(lotsOfPlan('# Plan\n\n## Lots\nAucun tableau.\n'), { kind: 'no-table' })
    const withoutColumn = epicPlan(['| 1 | lot 1 | FEAT |'], { table: '| Ordre | Lot | Type envisagé |\n|---|---|---|' })
    assert.deepEqual(lotsOfPlan(withoutColumn), { kind: 'no-column' })
    assert.deepEqual(lotsOfPlan(null), { kind: 'no-section' })
  })

  it('ordre absent, non entier ou en double, cellule mal formée, nombre de cellules faux : plan invalide, chaque problème en code avec son lot [FEAT-89 AC-19]', () => {
    const plan = epicPlan([
      row(1, 'FEAT-1'),
      row('', 'FEAT-2'),
      row('2b', ''),
      row(1, 'FEAT-3, TEC-4'),
      row(3, 'FEAT-5 FEAT-6'),
      `${row(4, 'FEAT-7')} en trop |`,
      '| 5 | FEAT-8 | lot 5 |',
    ])
    assert.deepEqual(lotsOfPlan(plan), {
      kind: 'invalid',
      problems: [
        { code: 'invalid-order', order: null, workItems: ['FEAT-2'] },
        { code: 'invalid-order', order: null, workItems: [] },
        { code: 'duplicate-order', order: 1, workItems: ['FEAT-3', 'TEC-4'] },
        { code: 'malformed-cell', order: 3, workItems: [] },
        { code: 'cell-count', order: 4, workItems: ['FEAT-7'] },
        { code: 'cell-count', order: 5, workItems: ['FEAT-8'] },
      ],
    })
  })

  it('plusieurs tableaux, ou un tableau sans ligne de lot : plan invalide [FEAT-89 AC-19]', () => {
    const several = epicPlan([row(1, 'FEAT-1'), '', header, row(2, 'FEAT-2')])
    assert.deepEqual(lotsOfPlan(several), { kind: 'invalid', problems: [{ code: 'several-tables', order: null, workItems: [] }] })
    assert.deepEqual(lotsOfPlan(epicPlan([])), { kind: 'invalid', problems: [{ code: 'empty-table', order: null, workItems: [] }] })
  })
})

describe('lots in the facts of a version', () => {
  it('les faits d’une version d’EPIC portent les lots de son plan, ceux d’un autre chantier null [FEAT-89 AC-17]', () => {
    const plan = epicPlan([row(1, 'FEAT-1'), row(2, '')])
    assert.deepEqual(versionFacts({ data: { id: 'EPIC-41', type: 'EPIC' }, specBody: '', planText: plan }).lots, lotsOfPlan(plan))
    assert.deepEqual(versionFacts({ data: { id: 'EPIC-41', type: 'EPIC' }, specBody: '', planText: null }).lots, { kind: 'no-section' })
    assert.equal(versionFacts({ data: { id: 'FEAT-1', type: 'FEAT' }, specBody: '', planText: plan }).lots, null)
  })
})

describe('lots of an EPIC plan without an order column', () => {
  it('colonne « Chantier » sans colonne « Ordre » : plan invalide, chaque lot en ordre absent avec ses identifiants (OD25) [FEAT-89 AC-19]', () => {
    const plan = epicPlan(['| FEAT-1 | lot a |', '| | lot b |', '| FEAT-2, TEC-3 | lot c |'], { table: '| Chantier | Lot |\n|---|---|' })
    assert.deepEqual(lotsOfPlan(plan), {
      kind: 'invalid',
      problems: [
        { code: 'invalid-order', order: null, workItems: ['FEAT-1'] },
        { code: 'invalid-order', order: null, workItems: [] },
        { code: 'invalid-order', order: null, workItems: ['FEAT-2', 'TEC-3'] },
      ],
    })
  })
})
