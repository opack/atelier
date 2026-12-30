import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, commitFiles, headOf, makeSlicedRepository, reviewTextOf, setHeader } from './helpers.mjs'

// `atelier review-ids --json` (FEAT-77): next to `next` and `open`, unchanged, the validation of the
// review under way: scope, reviewCount, waiting, validation ('ai', 'user' or null), validationReason.
// The supervision is the level in force of the slice (`slice_supervision`).

const DATE = '2026-12-09'
const REVIEW_PATH = 'docs/work-items/FEAT-20-x/review.md'
const reviewIds = (directory) => JSON.parse(atelierOk(directory, 'review-ids', '--json'))

// A work item with three slices on its branch, header `header`, review.md `reviewText` committed.
function repositoryWith(header, reviewText) {
  const directory = makeSlicedRepository({ header })
  commitFiles(directory, { [REVIEW_PATH]: reviewText }, 'docs(work-items): [FEAT-20] review')
  return directory
}

const sliceTwoReview = (treatment) => reviewTextOf([
  { title: `Revue 1 : tranche 1 : ${DATE}`, blocking: [['RB1. Ancien', '`a.mjs`', 'corrigé (aaa1111)']] },
  { title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD1. Point', '`b.mjs`', treatment]] },
])

describe('atelier review-ids --json and the validation', () => {
  it('en light, une revue de tranche sans point en attente : l’IA valide, la portée et le nombre de revues sont donnés [FEAT-77 AC-1, AC-3]', () => {
    const ids = reviewIds(repositoryWith({ slice_supervision: 'light', slice: '2' }, sliceTwoReview('corrigé (bbb2222)')))
    assert.equal(ids.validation, 'ai')
    assert.deepEqual(ids.waiting, [])
    assert.equal(ids.scope, 'slice 2')
    assert.equal(ids.reviewCount, 1)
    assert.deepEqual(ids.next, { RB: 2, RD: 2, SB: 1, SD: 1, OB: 1, OD: 1, AB: 1, AD: 1 })
    assert.deepEqual(ids.open, [])
  })

  it('en light, un point écarté de la tranche : l’utilisateur valide et le point est listé [FEAT-77 AC-1]', () => {
    const ids = reviewIds(repositoryWith({ slice_supervision: 'light', slice: '2' }, sliceTwoReview('écarté : hors sujet')))
    assert.equal(ids.validation, 'user')
    assert.deepEqual(ids.waiting.map((entry) => entry.id), ['RD1'])
  })

  it('sans revue de la tranche en cours consignée : validation vide, avec la raison [FEAT-77 AC-1, AC-3]', () => {
    const reviewText = reviewTextOf([{ title: `Revue 1 : tranche 1 : ${DATE}`, discuss: [['RD1. Point', '`b.mjs`', 'corrigé (bbb2222)']] }])
    const ids = reviewIds(repositoryWith({ slice_supervision: 'light', slice: '2' }, reviewText))
    assert.equal(ids.validation, null)
    assert.equal(ids.reviewCount, 0)
    assert.ok(ids.validationReason?.trim())
  })

  it('une supervision invalide dans la spec : validation vide, le problème est donné [FEAT-77 AC-2]', () => {
    const ids = reviewIds(repositoryWith({ slice_supervision: 'max', slice: '2' }, sliceTwoReview('corrigé (bbb2222)')))
    assert.equal(ids.validation, null)
    assert.ok(ids.validationReason?.includes('max'), ids.validationReason)
  })

  it('hors d’une revue (spec non signée, revue enregistrée) : validation vide, next inchangé [FEAT-77 AC-2]', () => {
    const workItemReview = reviewTextOf([{ title: `Revue 1 : chantier : ${DATE}`, discuss: [['RD1. Point', '`b.mjs`', 'corrigé (bbb2222)']] }])
    assert.equal(reviewIds(repositoryWith({ slice_supervision: 'light', slice: 'work-item' }, workItemReview)).validation, 'user', 'revue du chantier non enregistrée')
    const recorded = repositoryWith({ slice_supervision: 'light', slice: 'work-item' }, workItemReview)
    setHeader(recorded, 'FEAT-20', { reviewed_commit: headOf(recorded) })
    for (const [label, directory, nextRB] of [['spec non signée', repositoryWith({ status: 'draft', slice_supervision: 'light', slice: '2' }, sliceTwoReview('corrigé (bbb2222)')), 2], ['revue enregistrée à jour', recorded, 1]]) {
      const ids = reviewIds(directory)
      assert.equal(ids.validation, null, label)
      assert.deepEqual(ids.next, { RB: nextRB, RD: 2, SB: 1, SD: 1, OB: 1, OD: 1, AB: 1, AD: 1 }, label)
    }
  })

  it('revue enregistrée devenue obsolète (code commité depuis, commit revu introuvable) : l’utilisateur valide la revue refaite [FEAT-77 AC-2]', () => {
    const workItemReview = reviewTextOf([{ title: `Revue 1 : chantier : ${DATE}`, discuss: [['RD1. Point', '`b.mjs`', 'corrigé (bbb2222)']] }])
    const codeAfter = repositoryWith({ slice_supervision: 'light', slice: 'work-item' }, workItemReview)
    setHeader(codeAfter, 'FEAT-20', { reviewed_commit: headOf(codeAfter) })
    commitFiles(codeAfter, { 'src/after.mjs': 'export const after = 1\n' }, 'feat: after')
    const unknown = repositoryWith({ slice_supervision: 'light', slice: 'work-item', reviewed_commit: 'f'.repeat(40) }, workItemReview)
    for (const [label, directory] of [['code commité depuis', codeAfter], ['commit revu introuvable', unknown]]) {
      const ids = reviewIds(directory)
      assert.equal(ids.validation, 'user', label)
      assert.equal(ids.scope, 'work-item', label)
    }
  })
})

describe('atelier review-ids --json and the level of the slice', () => {
  it('l’utilisateur valide une tranche en full, l’IA une tranche en light ou minimal, quels que soient les autres tranches et le défaut du projet [FEAT-147 AC-8]', () => {
    const planOfLevels = (levels) => `# Plan : FEAT-20\n\n## Tranches\n${levels.map((level, index) => `${index + 1}. Étape ${index + 1} — AC couverts : AC-${index + 1} — TDD : oui — Supervision : ${level}\n`).join('')}`
    const reviewText = reviewTextOf([{ title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD1. Un', '`a.mjs`', 'corrigé (bbb2222)'], ['RD2. Deux', '`b.mjs`', 'test ajouté (ccc3333)']] }])
    for (const [level, others, projectDefault, expected] of [
      ['full', 'minimal', 'minimal', 'user'],
      ['light', 'full', 'full', 'ai'],
      ['minimal', 'full', 'full', 'ai'],
    ]) {
      const directory = makeSlicedRepository({ plan: planOfLevels([others, level, others]), header: { slice: '2', slice_supervision: level } })
      commitFiles(directory, {
        [REVIEW_PATH]: reviewText,
        '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', supervision: projectDefault }),
      }, 'docs(work-items): [FEAT-20] review')
      const { validation, waiting } = reviewIds(directory)
      assert.deepEqual({ validation, waiting }, { validation: expected, waiting: [] }, `tranche en ${level}, les autres en ${others}`)
    }
  })
})

describe('atelier review-ids --json with a valid spec and an invalid configuration', () => {
  it('la spec garde son niveau : l’IA valide en light, et le problème de configuration n’est pas cité [FEAT-77 AC-2]', () => {
    const directory = repositoryWith({ slice_supervision: 'light', slice: '2' }, sliceTwoReview('corrigé (bbb2222)'))
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', supervision: 'max' }))
    const ids = reviewIds(directory)
    assert.equal(ids.validation, 'ai')
    assert.ok(!ids.validationReason.includes('atelier.json'), ids.validationReason)
  })
})

describe('atelier review-ids --json in minimal supervision', () => {
  const settled = { blocking: [['RB2. Bloquant', '`b.mjs`', 'corrigé (bbb2222)']], discuss: [['RD1. Point', '`b.mjs`', 'écarté (Claude, doublon)']] }

  it('une revue de tranche dont chaque point est traité, bloquant compris : l’IA valide, là où light renvoie à l’utilisateur [FEAT-82 AC-1]', () => {
    const reviewText = reviewTextOf([{ title: `Revue 1 : tranche 2 : ${DATE}`, ...settled }])
    const ids = reviewIds(repositoryWith({ slice_supervision: 'minimal', slice: '2' }, reviewText))
    assert.equal(ids.validation, 'ai')
    assert.deepEqual(ids.waiting, [])
    assert.equal(reviewIds(repositoryWith({ slice_supervision: 'light', slice: '2' }, reviewText)).validation, 'user')
  })

  it('la revue du chantier et celle d’un chantier à tranche unique reviennent à l’utilisateur, même sans aucun point [FEAT-82 AC-3]', () => {
    const unsettled = { ...settled, discuss: [['RD1. Point', '`b.mjs`', '']] }
    for (const [label, points, waiting] of [['sans point', {}, []], ['points tous traités', settled, []], ['un point sans traitement', unsettled, ['RD1']]]) {
      const reviewText = reviewTextOf([{ title: `Revue 1 : chantier : ${DATE}`, ...points }])
      const single = makeSlicedRepository({ plan: null, header: { slice_supervision: 'minimal' } })
      commitFiles(single, { [REVIEW_PATH]: reviewText }, 'docs(work-items): [FEAT-20] review')
      for (const [scope, directory] of [['revue du chantier', repositoryWith({ slice_supervision: 'minimal', slice: 'work-item', last_slice: '3' }, reviewText)], ['tranche unique', single]]) {
        const ids = reviewIds(directory)
        assert.equal(ids.validation, 'user', `${scope}, ${label}`)
        assert.equal(ids.reviewCount, 1, `${scope}, ${label}`)
        assert.deepEqual(ids.waiting.map((entry) => entry.id), waiting, `${scope}, ${label}`)
      }
    }
  })
})

describe('atelier review-ids --json and the review pass limit', () => {
  const directory = repositoryWith({ slice: '2' }, sliceTwoReview('corrigé (bbb2222)'))
  const limitWith = (configuration) => {
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...configuration }))
    const { maxReviewPasses, maxReviewPassesProblem } = reviewIds(directory)
    return { maxReviewPasses, maxReviewPassesProblem }
  }

  it('sans clé dans la configuration, la limite est de 2 [FEAT-150 AC-1]', () => {
    assert.deepEqual(limitWith({}), { maxReviewPasses: 2, maxReviewPassesProblem: null })
  })

  it('une limite déclarée d’au moins 1 est rendue telle quelle [FEAT-150 AC-2]', () => {
    for (const value of [1, 5]) {
      assert.deepEqual(limitWith({ maxReviewPasses: value }), { maxReviewPasses: value, maxReviewPassesProblem: null })
    }
  })

  it('une limite invalide vaut null, avec un problème qui nomme la clé, le fichier et les valeurs admises [FEAT-150 AC-3]', () => {
    for (const value of [0, -1, 1.5, '2', null]) {
      const { maxReviewPasses, maxReviewPassesProblem } = limitWith({ maxReviewPasses: value })
      assert.equal(maxReviewPasses, null, JSON.stringify(value))
      for (const named of ['maxReviewPasses', '.claude/atelier.json', 'un entier d’au moins 1']) {
        assert.ok(maxReviewPassesProblem?.includes(named), `${JSON.stringify(value)} : ${maxReviewPassesProblem}`)
      }
    }
  })
})
