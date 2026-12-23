import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { nextReviewIds } from '../lib/review-points.mjs'
import { git, commit, makeRepository, completeBodies, writeWorkItem, atelierOk, reviewTextOf } from './helpers.mjs'

describe('numbering the review points', () => {
  const noFiles = { reviewText: null, spec: null, decisions: null }
  const allOnes = { RB: 1, RD: 1, SB: 1, SD: 1, OB: 1, OD: 1, AB: 1, AD: 1 }

  it('le prochain numéro suit le plus grand de chaque série, toutes sections confondues [TEC-15 AC-1]', () => {
    const reviewText = reviewTextOf([
      { title: 'Revue : tranche 1 : 2026-11-21', blocking: [['RB1. Un', '`a.mjs`', 'corrigé (abc1234)']], discuss: [['RD1. Un', '`a.mjs`', 'écarté : doublon'], ['RD7. Sept', '`b.mjs`', 'écarté : doublon']] },
      { title: 'Revue : tranche 2 : 2026-11-22', blocking: [['RB3. Trois', '`c.mjs`', 'corrigé (def5678)']], discuss: [['RD2. Deux', '`d.mjs`', 'écarté : doublon']] },
    ])
    const { next } = nextReviewIds({ ...noFiles, reviewText })
    assert.equal(next.RB, 4)
    assert.equal(next.RD, 8)
  })

  it('un identifiant cité seulement dans une référence ex- compte aussi [TEC-15 AC-1]', () => {
    const reviewText = reviewTextOf([{ title: 'Revue : tranche 1 : 2026-11-21', blocking: [['RB2 (ex-RD9). Requalifié', '`a.mjs`', 'corrigé (abc1234)']], discuss: [['RD1. Un', '`b.mjs`', 'écarté : doublon']] }])
    const { next } = nextReviewIds({ ...noFiles, reviewText })
    assert.equal(next.RB, 3)
    assert.equal(next.RD, 10)
  })

  it('sans aucun fichier, tous les numéros sont à 1 et aucun point n’est ouvert [TEC-15 AC-2]', () => {
    assert.deepEqual(nextReviewIds(noFiles), { next: allOnes, open: [] })
  })

  it('un review.md sans point donne RB1 et RD1, sans point ouvert [TEC-15 AC-2]', () => {
    for (const reviewText of [reviewTextOf([{ title: 'Revue : tranche 1 : 2026-11-21' }]), reviewTextOf([{ title: 'Revue : tranche 1 : 2026-11-21', blocking: [['Aucun', '', '']], discuss: [['aucun.', '', '']] }])]) {
      assert.deepEqual(nextReviewIds({ ...noFiles, reviewText }), { next: allOnes, open: [] })
    }
  })

  it('le prochain RD tient compte d’un RD requalifié, le prochain RB du RB qui le reprend [TEC-15 AC-13]', () => {
    const reviewText = reviewTextOf([
      { title: 'Revue : tranche 1 : 2026-11-21', discuss: [['RD3. Commit non signé', '`a.mjs`', 'requalifié (RB4)']] },
      { title: 'Revue : tranche 1 : 2026-11-22', blocking: [['RB4 (ex-RD3). Commit non signé', '`a.mjs`', 'corrigé (abc1234)']] },
    ])
    const { next, open } = nextReviewIds({ ...noFiles, reviewText })
    assert.equal(next.RD, 4)
    assert.equal(next.RB, 5)
    assert.deepEqual(open, [])
  })

  it('SB, SD, OB, OD suivent le plus grand numéro cité dans spec.md et decisions.md [TEC-15 AC-10]', () => {
    const spec = '---\nid: TEC-30\n---\n\n# TEC-30\n\nAmendement : SD2 retenu, OD3 écarté. Mot collé : XSB9.\n'
    const decisions = '# Décisions\n\n- OB1 accepté.\n- OD5 reporté.\n- SD1 écarté.\n'
    const { next } = nextReviewIds({ reviewText: null, spec, decisions })
    assert.deepEqual(next, { RB: 1, RD: 1, SB: 1, SD: 3, OB: 2, OD: 6, AB: 1, AD: 1 })
  })

  it('les points ouverts sont ceux dont la dernière occurrence n’a pas de traitement, avec leur intitulé et leur section [TEC-15 AC-10]', () => {
    const reviewText = reviewTextOf([
      { title: 'Revue : tranche 1 : 2026-11-21', blocking: [['RB1. Premier', '`a.mjs`', ''], ['RB2. Second', '`b.mjs`', 'corrigé (abc1234)']], discuss: [['RD1. Discuté', '`c.mjs`', 'À corriger au build']] },
      { title: 'Revue : tranche 2 : 2026-11-22', blocking: [['RB1 (repris). Premier', '`a.mjs`', 'corrigé (def5678)'], ['RB2 (repris). Second encore', '`b.mjs`', '']] },
    ])
    assert.deepEqual(nextReviewIds({ ...noFiles, reviewText }).open, [
      { id: 'RD1', title: 'Discuté', section: 'Revue : tranche 1 : 2026-11-21' },
      { id: 'RB2', title: 'Second encore', section: 'Revue : tranche 2 : 2026-11-22' },
    ])
  })

  it('atelier review-ids --json lit review.md, spec.md et decisions.md du chantier actif [TEC-15 AC-10]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'tec/TEC-30-x')
    const reviewText = reviewTextOf([
      { title: 'Revue : tranche 1 : 2026-11-21', blocking: [['RB1. Un', '`a.mjs`', 'corrigé (abc1234)'], ['RB2. Deux', '`b.mjs`', 'corrigé (abc1234)']], discuss: [['RD1. Un', '`c.mjs`', 'écarté : doublon']] },
      { title: 'Revue : tranche 2 : 2026-11-22', blocking: [['RB2 (repris). Deux', '`b.mjs`', '']] },
    ])
    writeWorkItem(directory, {
      id: 'TEC-30',
      body: `${completeBodies.TEC}\n## Amendements\n- 2026-11-21 : précisé (SD2 de la relecture de spec)\n`,
      files: { 'review.md': reviewText, 'decisions.md': '# Décisions\n\n- OB1 accepté : coût.\n' },
    })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [TEC-30] spec')
    const { next, open } = JSON.parse(atelierOk(directory, 'review-ids', '--json'))
    assert.deepEqual(next, { RB: 3, RD: 2, SB: 1, SD: 3, OB: 2, OD: 1, AB: 1, AD: 1 })
    assert.deepEqual(open, [{ id: 'RB2', title: 'Deux', section: 'Revue : tranche 2 : 2026-11-22' }])
  })

  it('AB et AD suivent le plus grand numéro cité dans spec.md et decisions.md, comme SB et SD [FEAT-53 AC-14]', () => {
    const spec = '---\nid: FEAT-60\n---\n\n# FEAT-60\n\nAmendement : AD4 de la relecture de l’ADR 0014 retenu. Mot collé : XAB9.\n'
    const decisions = '# Décisions\n\n## 2026-12-03 : ADR 0014 acceptée par Opack\n- AB2 corrigé, AD1 écarté.\n- SD2 écarté.\n'
    const { next, open } = nextReviewIds({ reviewText: null, spec, decisions })
    assert.deepEqual(next, { RB: 1, RD: 1, SB: 1, SD: 3, OB: 1, OD: 1, AB: 3, AD: 5 })
    assert.deepEqual(open, [])
  })

  it('atelier review-ids --json donne AB et AD à la suite des numéros du chantier [FEAT-53 AC-14]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'tec/TEC-30-x')
    writeWorkItem(directory, {
      id: 'TEC-30',
      body: `${completeBodies.TEC}\n## Amendements\n- 2026-12-03 : précisé (AD3 de la relecture de l’ADR 0014)\n`,
      files: { 'decisions.md': '# Décisions\n\n## 2026-12-03 : ADR 0014 acceptée par Opack\n- AB1 corrigé : deux options écartées ajoutées.\n' },
    })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [TEC-30] spec')
    const { next } = JSON.parse(atelierOk(directory, 'review-ids', '--json'))
    assert.equal(next.AB, 2)
    assert.equal(next.AD, 4)
  })
})
