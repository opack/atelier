import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import path, { join } from 'node:path'
import { describe, it } from 'node:test'
import { commit, workItemDirectoryOf, atelierRun, specData, makeSlicedRepository, commitFiles, headOf, setHeader, specFileText, atelierOk, tracedSlice, reviewTextOf } from './helpers.mjs'

describe('refusing open review points in the CLI', () => {
  const reviewPath = (directory) => join(workItemDirectoryOf(directory, 'FEAT-20'), 'review.md')
  const openPoint = reviewTextOf([{ title: 'Revue : tranche 2 : 2026-11-22', blocking: [['RB1. Push non vérifié', '`src/now.mjs`', '']], discuss: [['RD1. Nom peu clair', '`src/now.mjs`', 'écarté : convention du projet']] }])
  const allTreated = reviewTextOf([{ title: 'Revue : tranche 2 : 2026-11-22', blocking: [['RB1. Push non vérifié', '`src/now.mjs`', 'corrigé (abc1234)']], discuss: [['RD1. Nom peu clair', '`src/now.mjs`', 'écarté : convention du projet']] }])
  const postponed = reviewTextOf([{ title: 'Revue : tranche 1 : 2026-11-21', blocking: [['RB1. Push non vérifié', '`src/now.mjs`', 'corrigé (abc1234)']], discuss: [['RD1. Message d’erreur vague', '`src/now.mjs`', 'reporté (tranche 2)']] }, { title: 'Revue : tranche 2 : 2026-11-22' }])

  // Code and review.md committed, then the review recorded at that commit (spec committed after it).
  function reviewedWithReviewText(reviewText) {
    const directory = makeSlicedRepository({ tdd: 'no' })
    commitFiles(directory, { 'src/a.mjs': 'code\n', [path.relative(directory, reviewPath(directory))]: reviewText }, 'feat: a')
    setHeader(directory, 'FEAT-20', { slice: 'work-item', last_slice: '3', reviewed_commit: headOf(directory) })
    return directory
  }

  for (const [label, options] of [['revue de tranche', { slice: 2 }], ['revue du chantier', { slice: 'work-item', extra: { last_slice: '3' } }]]) {
    it(`set-reviewed refuse un point ouvert de la copie de travail de review.md (${label}), sans rien écrire dans la spec [TEC-15 AC-8]`, () => {
      const { directory } = tracedSlice(options)
      writeFileSync(reviewPath(directory), openPoint.replace('tranche 2', options.slice === 'work-item' ? 'chantier' : 'tranche 2'))
      const before = specFileText(directory, 'FEAT-20')
      const { status, output } = atelierRun(directory, 'set-reviewed')
      assert.notEqual(status, 0, output)
      assert.match(output, /RB1\b.*Push non vérifié/)
      assert.doesNotMatch(output, /RD1\b/, 'un point traité n’est pas listé')
      assert.equal(specFileText(directory, 'FEAT-20'), before)
    })
  }

  it('set-reviewed enregistre la revue quand tous les points de la copie de travail sont traités [TEC-15 AC-8]', () => {
    const { directory } = tracedSlice({ slice: 2 })
    writeFileSync(reviewPath(directory), allTreated)
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, 'FEAT-20').slice, '3')
  })

  for (const command of [['close-check'], ['set-status', 'done']]) {
    it(`${command.join(' ')} refuse la clôture avec un point ouvert dans un review.md commité [TEC-15 AC-9]`, () => {
      const directory = reviewedWithReviewText(openPoint)
      const before = specFileText(directory, 'FEAT-20')
      const { status, output } = atelierRun(directory, ...command)
      assert.notEqual(status, 0, output)
      assert.match(output, /RB1\b.*Push non vérifié/)
      assert.equal(specFileText(directory, 'FEAT-20'), before)
    })

    it(`${command.join(' ')} refuse la clôture quand review.md a des modifications non commitées [TEC-15 AC-9]`, () => {
      const directory = reviewedWithReviewText(allTreated)
      writeFileSync(reviewPath(directory), `${allTreated}\n- Note ajoutée après coup.\n`)
      const { status, output } = atelierRun(directory, ...command)
      assert.notEqual(status, 0, output)
      assert.match(output, /review\.md/)
    })
  }

  it('close-check accepte la clôture avec un review.md commité dont tous les points sont traités [TEC-15 AC-9]', () => {
    const { status, output } = atelierRun(reviewedWithReviewText(allTreated), 'close-check')
    assert.equal(status, 0, output)
  })

  it('un point reporté (tranche 2) ne bloque pas set-reviewed [TEC-15 AC-16]', () => {
    const { directory } = tracedSlice({ slice: 2 })
    writeFileSync(reviewPath(directory), postponed)
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, 'FEAT-20').slice, '3')
  })

  it('un point dont la dernière occurrence est reporté (tranche 2) bloque la clôture et est listé [TEC-15 AC-16]', () => {
    const { status, output } = atelierRun(reviewedWithReviewText(postponed), 'close-check')
    assert.notEqual(status, 0, output)
    assert.match(output, /RD1\b.*Message d’erreur vague/)
  })
})
