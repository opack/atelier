import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { epicPlanProblems } from '../lib/epic-lots.mjs'
import { atelierRun, commitFiles, makeSlicedRepository, specData, template, workItemDirectoryOf } from './helpers.mjs'

// Cells of a Markdown table row, without the outer pipes, trimmed.
const cellsOf = (row) => row.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((cell) => cell.trim())

describe('EPIC plan template', () => {
  it('le tableau des lots du template plan-epic a une colonne « Chantier » juste après « Ordre », vide dans les lignes d’exemple [FEAT-108 AC-1]', () => {
    const rows = template('plan-epic').split('\n').filter((line) => line.trim().startsWith('|'))
    const header = cellsOf(rows[0])
    assert.equal(header[0], 'Ordre')
    assert.equal(header[1], 'Chantier')
    const examples = rows.slice(2)
    assert.ok(examples.length > 0, 'des lignes d’exemple')
    for (const row of examples) {
      assert.equal(cellsOf(row).length, header.length, row)
      assert.equal(cellsOf(row)[1], '', row)
    }
  })
})

// An EPIC plan whose "Lots" section holds `rows` (each an array of cells after the order) under
// the template's columns; `before` goes between the section title and the table.
const header = '| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |\n|---|---|---|---|---|---|'
const row = (order, workItems, lot = `lot ${order}`) => `| ${order} | ${workItems} | ${lot} | FEAT | — | AC-1 |`
const epicPlan = (rows, { before = '', after = '' } = {}) =>
  `# Plan : EPIC-41 Titre\n\n## Approche\nTexte.\n\n## Lots\n${before}${header}\n${rows.join('\n')}\n${after}\n## Risques et points d'attention\n- aucun\n`
const commentedTable = '<!-- Un lot = un chantier enfant.\n| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |\n|---|---|---|---|---|---|\n| 1 | | <lot> | FEAT | — | AC-1 |\n| 1 | FEAT-12 | <lot> | TEC | lot 1 | AC-2 | -->\n'
const validPlan = epicPlan([row(1, ''), row(2, 'FEAT-12'), row(3, 'TEC-80, FIX-104, EPIC-14'), row(4, '  ')], { before: commentedTable })

// The problem that names the lot of order `order` (written as in the plan).
const namesLot = (order) => new RegExp(`lot\\W+${order}(?![\\w-])`, 'i')

describe('EPIC plan problems (check-plan)', () => {
  it('un plan d’EPIC à colonne « Chantier » vide ou à identifiants bien formés, un par cellule ou séparés par « , », ne produit aucun problème, en LF comme en CRLF ; le tableau commenté est ignoré [FEAT-108 AC-2]', () => {
    assert.deepEqual(epicPlanProblems(validPlan), [])
    assert.deepEqual(epicPlanProblems(validPlan.replace(/\n/g, '\r\n')), [])
  })

  it('signale un plan sans section « Lots », sans tableau, avec un tableau vide, avec deux tableaux, ou sans colonne « Chantier » [FEAT-108 AC-2]', () => {
    const withoutLots = '# Plan : EPIC-41 Titre\n\n## Approche\nTexte.\n\n## Risques et points d\'attention\n- aucun\n'
    const withoutTable = '# Plan : EPIC-41 Titre\n\n## Lots\nÀ venir.\n\n## Risques\n- aucun\n'
    const onlyCommented = `# Plan : EPIC-41 Titre\n\n## Lots\n${commentedTable}\n## Risques\n- aucun\n`
    const withoutColumn = '# Plan : EPIC-41 Titre\n\n## Lots\n| Ordre | Lot | Type envisagé |\n|---|---|---|\n| 1 | lot 1 | FEAT |\n\n## Risques\n- aucun\n'
    const cases = {
      'sans section Lots': [withoutLots, /Lots/],
      'sans tableau': [withoutTable, /tableau/i],
      'seul tableau commenté': [onlyCommented, /tableau/i],
      'tableau vide': [epicPlan([]), /tableau/i],
      'deux tableaux': [epicPlan([row(1, '')], { after: `\n${header}\n${row(2, '')}\n` }), /tableau/i],
      'sans colonne Chantier': [withoutColumn, /Chantier/],
    }
    for (const [name, [plan, pattern]] of Object.entries(cases)) {
      const problems = epicPlanProblems(plan)
      assert.equal(problems.length, 1, `${name} : ${problems.join('\n')}`)
      assert.match(problems[0], pattern, name)
    }
  })

  it('signale un ordre non entier, nul ou en double, en nommant le lot [FEAT-108 AC-2]', () => {
    for (const [name, rows, order] of [
      ['non entier', [row(1, ''), row('2b', '')], '2b'],
      ['nul', [row(0, ''), row(1, '')], '0'],
      ['en double', [row(1, ''), row(2, ''), row(2, '')], '2'],
    ]) {
      const problems = epicPlanProblems(epicPlan(rows))
      assert.equal(problems.length, 1, `${name} : ${problems.join('\n')}`)
      assert.match(problems[0], namesLot(order), name)
    }
  })

  it('signale une cellule « Chantier » qui n’est pas une liste d’identifiants bien formés, en nommant le lot [FEAT-108 AC-2]', () => {
    for (const cell of ['—', 'feat-12', 'FOO-12', 'FEAT-', 'FEAT-12; FIX-13', 'FEAT-12,FIX-13', 'FEAT-12 / FIX-13', 'FEAT-12 (en cours)', 'voir FEAT-12', 'FEAT-12,', 'FEAT-12, , FIX-13']) {
      const problems = epicPlanProblems(epicPlan([row(1, 'TEC-80'), row(2, cell)]))
      assert.equal(problems.length, 1, `« ${cell} » : ${problems.join('\n')}`)
      assert.match(problems[0], namesLot(2), cell)
    }
  })

  it('signale un identifiant cité deux fois dans le plan, par deux lots ou dans la même cellule [FEAT-108 AC-2]', () => {
    const twoLots = epicPlanProblems(epicPlan([row(1, 'FEAT-12'), row(2, 'TEC-80'), row(3, 'FIX-13, FEAT-12')]))
    assert.equal(twoLots.length, 1, twoLots.join('\n'))
    assert.match(twoLots[0], /FEAT-12/)
    assert.match(twoLots[0], namesLot(3))
    const sameCell = epicPlanProblems(epicPlan([row(1, 'FEAT-12, FEAT-12')]))
    assert.equal(sameCell.length, 1, sameCell.join('\n'))
    assert.match(sameCell[0], /FEAT-12/)
    assert.match(sameCell[0], namesLot(1))
  })

  it('nomme chaque problème avec son lot quand plusieurs lots en ont [FEAT-108 AC-2]', () => {
    const problems = epicPlanProblems(epicPlan([row(1, '—'), row(2, 'FEAT-12'), row(3, 'feat-13')]))
    assert.equal(problems.length, 2, problems.join('\n'))
    assert.ok(problems.some((problem) => namesLot(1).test(problem)), problems.join('\n'))
    assert.ok(problems.some((problem) => namesLot(3).test(problem)), problems.join('\n'))
  })
})

describe('atelier check-plan on an EPIC', () => {
  it('atelier check-plan sur l’EPIC actif : 0 sur un plan valide sans écrire slice_tdd, 2 en nommant chaque problème avec son lot [FEAT-108 AC-2]', () => {
    const directory = makeSlicedRepository({ id: 'EPIC-41', tdd: 'no', plan: validPlan })
    const ok = atelierRun(directory, 'check-plan')
    assert.equal(ok.status, 0, ok.output)
    assert.equal(specData(directory, 'EPIC-41').slice_tdd ?? '', '')
    assert.doesNotMatch(ok.output, /[Cc]ommite la spec/)

    const planPath = `${workItemDirectoryOf(directory, 'EPIC-41')}/plan.md`.slice(directory.length + 1)
    commitFiles(directory, { [planPath]: epicPlan([row(1, 'FEAT-12'), row(2, '—'), row(3, 'FEAT-12')]) }, 'docs: plan')
    const broken = atelierRun(directory, 'check-plan')
    assert.equal(broken.status, 2, broken.output)
    assert.match(broken.output, namesLot(2))
    assert.match(broken.output, /FEAT-12/)
    assert.equal(specData(directory, 'EPIC-41').slice_tdd ?? '', '')
  })
})
