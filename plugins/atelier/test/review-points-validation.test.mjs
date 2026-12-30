import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { reviewValidation } from '../lib/review-points-validation.mjs'
import { planOf, reviewTextOf, slicedWorkItem } from './helpers.mjs'

// Who validates a review (FEAT-77): reviewValidation({ workItem, supervision, supervisionProblem })
// reads `workItem.reviewText` (review.md) and gives, for the scope under review, { scope,
// reviewCount, waiting, validation, validationReason }. `validation` is 'ai', 'user' or null;
// `waiting` lists what waits for the user, each entry { id, section, reason }, `id` null for a
// `## ` title that is not a review title.

const DATE = '2026-12-09'
const sliceTwo = (reviewText, data = {}) => ({ ...slicedWorkItem({ slice: '2', slice_base: 'abc1234', ...data }), reviewText })
const light = (workItem) => reviewValidation({ workItem, supervision: 'light', supervisionProblem: null })
const waitingIds = (result) => result.waiting.map((entry) => entry.id)

// A review of slice 1 with a blocking point fixed and a point dismissed: an earlier scope.
const sliceOneReview = { title: `Revue 1 : tranche 1 : ${DATE}`, blocking: [['RB1. Ancien', '`a.mjs`', 'corrigé (aaa1111)']], discuss: [['RD1. Ancien', '`a.mjs`', 'écarté : doublon']] }

describe('validation of a slice review in light supervision', () => {
  it('points à discuter tous corrigés ou test ajouté, ou aucun point : l’IA valide, rien n’attend [FEAT-77 AC-1]', () => {
    const reviewText = reviewTextOf([
      sliceOneReview,
      { title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD2. Casse', '`b.mjs`', 'Corrigé (bbb2222)'], ['RD3. Cas oublié', '`b.mjs`', 'test ajouté'], ['RD4. Repris', '`c.mjs`', 'corrigé (ccc3333), reporté de la tranche 1']] },
      { title: `Revue 2 : tranche 2 : ${DATE}`, blocking: [['Aucun', '', '']], discuss: [['Aucun', '', '']] },
    ])
    const result = light(sliceTwo(reviewText))
    assert.equal(result.validation, 'ai')
    assert.deepEqual(result.waiting, [])
  })

  it('seule la dernière occurrence d’un point compte : sans traitement puis corrigé, il n’attend plus [FEAT-77 AC-1]', () => {
    const reviewText = reviewTextOf([
      { title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD2. Ouvert', '`b.mjs`', '']] },
      { title: `Revue 2 : tranche 2 : ${DATE}`, discuss: [['RD2 (repris). Ouvert', '`b.mjs`', 'corrigé (bbb2222)']] },
    ])
    assert.equal(light(sliceTwo(reviewText)).validation, 'ai')
  })

  it('une seule revue de la tranche, sans aucun point : l’IA valide [FEAT-77 AC-1]', () => {
    const reviewText = reviewTextOf([sliceOneReview, { title: `Revue 1 : tranche 2 : ${DATE}`, blocking: [['Aucun', '', '']], discuss: [['Aucun', '', '']] }])
    const result = light(sliceTwo(reviewText))
    assert.equal(result.validation, 'ai')
    assert.deepEqual(result.waiting, [])
    assert.equal(result.reviewCount, 1)
  })

  it('seule la dernière occurrence d’un point compte : corrigé puis écarté, il attend l’utilisateur [FEAT-77 AC-1]', () => {
    const reviewText = reviewTextOf([
      { title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD2. Point', '`b.mjs`', 'corrigé (bbb2222)']] },
      { title: `Revue 2 : tranche 2 : ${DATE}`, discuss: [['RD2 (repris). Point', '`b.mjs`', 'écarté : finalement inutile']] },
    ])
    const result = light(sliceTwo(reviewText))
    assert.equal(result.validation, 'user')
    assert.deepEqual(waitingIds(result), ['RD2'])
  })

  it('un point de la portée traité autrement que corrigé ou test ajouté, ou sans traitement, attend l’utilisateur [FEAT-77 AC-1]', () => {
    for (const treatment of ['écarté : doublon', 'exception acceptée (Opack, coût)', 'reporté (FEAT-90)', 'reporté (tranche 3)', 'requalifié (RB9)', 'spec amendée (AC-2)', 'sans objet', '', 'à voir']) {
      const reviewText = reviewTextOf([
        sliceOneReview,
        { title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD2. Corrigé', '`b.mjs`', 'corrigé (bbb2222)'], ['RD3. Autre', '`b.mjs`', treatment]] },
      ])
      const result = light(sliceTwo(reviewText))
      assert.equal(result.validation, 'user', treatment)
      assert.deepEqual(waitingIds(result), ['RD3'], treatment)
      assert.ok(result.waiting[0].reason, treatment)
    }
  })

  it('un bloquant de la portée attend l’utilisateur, même corrigé ; ceux des autres portées non [FEAT-77 AC-1]', () => {
    for (const treatment of ['corrigé (bbb2222)', 'test ajouté']) {
      const reviewText = reviewTextOf([
        sliceOneReview,
        { title: `Revue 1 : tranche 2 : ${DATE}`, blocking: [['RB2. Bloquant', '`b.mjs`', treatment]], discuss: [['RD2. Corrigé', '`b.mjs`', 'corrigé (bbb2222)']] },
      ])
      const result = light(sliceTwo(reviewText))
      assert.equal(result.validation, 'user', treatment)
      assert.deepEqual(waitingIds(result), ['RB2'], treatment)
    }
  })

  it('un point reporté vers cette tranche ou une tranche passée, non repris, attend l’utilisateur ; vers une tranche future, non [FEAT-77 AC-1]', () => {
    const reviewText = reviewTextOf([
      { title: `Revue 1 : tranche 1 : ${DATE}`, discuss: [['RD1. Vers la 2', '`a.mjs`', 'reporté (tranche 2)'], ['RD2. Vers la 1', '`a.mjs`', 'reporté (tranche 1)'], ['RD3. Vers la 3', '`a.mjs`', 'reporté (tranche 3)']] },
      { title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD4. Corrigé', '`b.mjs`', 'corrigé (bbb2222)']] },
    ])
    const result = light(sliceTwo(reviewText))
    assert.equal(result.validation, 'user')
    assert.deepEqual(waitingIds(result).sort(), ['RD1', 'RD2'])
  })

  it('les reports écrits autrement vers cette tranche attendent ; un report vers la tranche 12 n’est pas lu comme la 1 [FEAT-77 AC-1]', () => {
    const reviewText = reviewTextOf([
      { title: `Revue 1 : tranche 1 : ${DATE}`, discuss: [['RD1. En tranche 2', '`a.mjs`', 'reporté en tranche 2'], ['RD2. Avec AC', '`a.mjs`', 'reporté (tranche 2, avec AC-6)'], ['RD3. Vers la 12', '`a.mjs`', 'reporté (tranche 12)']] },
      { title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD4. Corrigé', '`b.mjs`', 'corrigé (bbb2222)']] },
    ])
    const workItem = { ...slicedWorkItem({ slice: '2', slice_base: 'abc1234' }, { plan: planOf(Array.from({ length: 12 }, (_, index) => index + 1)) }), reviewText }
    const result = light(workItem)
    assert.equal(result.validation, 'user')
    assert.deepEqual(waitingIds(result).sort(), ['RD1', 'RD2'])
  })

  it('un point reporté vers cette tranche et repris corrigé dans sa revue n’attend plus [FEAT-77 AC-1]', () => {
    const reviewText = reviewTextOf([
      { title: `Revue 1 : tranche 1 : ${DATE}`, discuss: [['RD1. Vers la 2', '`a.mjs`', 'reporté (tranche 2)']] },
      { title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD1 (repris). Vers la 2', '`a.mjs`', 'corrigé (bbb2222), reporté de la tranche 1']] },
    ])
    const result = light(sliceTwo(reviewText))
    assert.equal(result.validation, 'ai')
    assert.deepEqual(result.waiting, [])
  })

  it('un titre ## qui n’est pas un titre de revue reconnu renvoie à l’utilisateur et est listé [FEAT-77 AC-1]', () => {
    for (const title of ['Notes de relecture', 'Revue 1 : tranche 2 : 2026-13-45', `Revue 1 : tranche ? : ${DATE}`]) {
      const reviewText = `${reviewTextOf([{ title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD2. Corrigé', '`b.mjs`', 'corrigé (bbb2222)']] }])}\n## ${title}\n\n- texte\n`
      const result = light(sliceTwo(reviewText))
      assert.equal(result.validation, 'user', title)
      const entry = result.waiting.find((candidate) => candidate.id === null)
      assert.ok(entry, `${title} : ${JSON.stringify(result.waiting)}`)
      assert.equal(entry.section, title)
      assert.ok(entry.reason, title)
    }
  })

  it('sans aucune revue de la tranche consignée, la validation est vide, avec la raison [FEAT-77 AC-1]', () => {
    for (const reviewText of [null, reviewTextOf([sliceOneReview])]) {
      const result = light(sliceTwo(reviewText))
      assert.equal(result.validation, null)
      assert.equal(result.reviewCount, 0)
      assert.equal(typeof result.validationReason, 'string')
      assert.ok(result.validationReason.trim())
    }
  })
})

describe('who validates, by supervision and scope', () => {
  const cleanSliceTwo = reviewTextOf([{ title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD2. Corrigé', '`b.mjs`', 'corrigé (bbb2222)']] }])

  it('en full, l’utilisateur valide une revue de tranche même sans point en attente [FEAT-77 AC-2]', () => {
    const result = reviewValidation({ workItem: sliceTwo(cleanSliceTwo), supervision: 'full', supervisionProblem: null })
    assert.equal(result.validation, 'user')
  })

  it('en minimal, l’IA valide, même avec un bloquant corrigé [FEAT-77 AC-2]', () => {
    const minimal = (reviewText) => reviewValidation({ workItem: sliceTwo(reviewText), supervision: 'minimal', supervisionProblem: null })
    assert.equal(minimal(cleanSliceTwo).validation, 'ai')
    const withBlocking = reviewTextOf([{ title: `Revue 1 : tranche 2 : ${DATE}`, blocking: [['RB2. Bloquant', '`b.mjs`', 'corrigé (bbb2222)']] }])
    const result = minimal(withBlocking)
    assert.equal(result.validation, 'ai')
    assert.deepEqual(waitingIds(result), [])
  })

  it('la revue du chantier revient à l’utilisateur en light [FEAT-77 AC-2]', () => {
    const reviewText = reviewTextOf([
      { title: `Revue 1 : tranche 3 : ${DATE}`, discuss: [['RD2. Corrigé', '`b.mjs`', 'corrigé (bbb2222)']] },
      { title: `Revue 1 : chantier : ${DATE}`, discuss: [['RD3. Corrigé', '`c.mjs`', 'corrigé (ccc3333)']] },
    ])
    const workItem = { ...slicedWorkItem({ slice: 'work-item', last_slice: '3', slice_base: 'abc1234' }), reviewText }
    const result = light(workItem)
    assert.equal(result.validation, 'user')
    assert.equal(result.reviewCount, 1)
  })

  it('un chantier à tranche unique revient à l’utilisateur en light [FEAT-77 AC-2]', () => {
    const reviewText = reviewTextOf([{ title: `Revue 1 : chantier : ${DATE}`, discuss: [['RD1. Corrigé', '`a.mjs`', 'corrigé (aaa1111)']] }])
    const workItem = { ...slicedWorkItem({ slice: '1' }, { plan: null }), reviewText }
    const result = light(workItem)
    assert.equal(result.validation, 'user')
    assert.equal(result.reviewCount, 1)
  })

  it('la revue d’ensemble d’un EPIC à branche d’intégration revient à l’utilisateur [FEAT-77 AC-2]', () => {
    const reviewText = reviewTextOf([{ title: `Revue 1 : ensemble : ${DATE}`, discuss: [['RD1. Corrigé', '`a.mjs`', 'corrigé (aaa1111)']] }])
    const workItem = { ...slicedWorkItem({ epic_delivery: 'whole', branch: 'epic/EPIC-20-x' }, { plan: null, type: 'EPIC', tdd: 'no' }), reviewText }
    const result = reviewValidation({ workItem, supervision: null, supervisionProblem: null })
    assert.equal(result.validation, 'user')
  })

  it('une supervision invalide donne une validation vide et le problème, jamais un repli [FEAT-77 AC-2]', () => {
    const problem = 'En-tête : « supervision » vaut « max » (full, light, minimal).'
    const result = reviewValidation({ workItem: sliceTwo(cleanSliceTwo), supervision: null, supervisionProblem: problem })
    assert.equal(result.validation, null)
    assert.ok(result.validationReason?.includes(problem), result.validationReason)
  })

  it('hors d’une revue (spec non signée, revue enregistrée, EPIC sans revue d’ensemble), la validation est vide [FEAT-77 AC-2]', () => {
    const singleReview = reviewTextOf([{ title: `Revue 1 : ${DATE}`, discuss: [['RD1. Corrigé', '`a.mjs`', 'corrigé (aaa1111)']] }])
    const cases = [
      ['spec non signée', sliceTwo(cleanSliceTwo, { status: 'draft' }), 'light'],
      ['revue enregistrée', { ...slicedWorkItem({ slice: '1', reviewed_commit: 'abc1234' }, { plan: null }), reviewText: singleReview }, 'light'],
      ['revue du chantier enregistrée', { ...slicedWorkItem({ slice: 'work-item', reviewed_commit: 'abc1234' }), reviewText: reviewTextOf([{ title: `Revue 1 : chantier : ${DATE}` }]) }, 'full'],
      ['EPIC sans branche d’intégration', { ...slicedWorkItem({}, { plan: null, type: 'EPIC', tdd: 'no' }), reviewText: singleReview }, null],
    ]
    for (const [label, workItem, supervision] of cases) {
      assert.equal(reviewValidation({ workItem, supervision, supervisionProblem: null }).validation, null, label)
    }
  })

  it('revue enregistrée devenue obsolète (reviewState stale) : la revue se refait et l’utilisateur la valide, même en light [FEAT-77 AC-2]', () => {
    const cases = [
      ['revue du chantier', { ...slicedWorkItem({ slice: 'work-item', reviewed_commit: 'abc1234' }), reviewText: reviewTextOf([{ title: `Revue 1 : chantier : ${DATE}` }, { title: `Revue 2 : chantier : ${DATE}` }]) }, 'work-item'],
      ['tranche unique', { ...slicedWorkItem({ reviewed_commit: 'abc1234' }, { plan: null }), reviewText: reviewTextOf([{ title: `Revue 1 : chantier : ${DATE}` }]) }, null],
    ]
    for (const [label, workItem, scope] of cases) {
      const result = reviewValidation({ workItem, supervision: 'light', supervisionProblem: null, reviewState: 'stale' })
      assert.equal(result.validation, 'user', label)
      assert.equal(result.scope, scope, label)
      assert.equal(reviewValidation({ workItem, supervision: 'light', supervisionProblem: null, reviewState: 'current' }).validation, null, `${label} à jour`)
    }
  })

  it('revue enregistrée devenue obsolète : la raison le dit et cite le commit revu, même quand la portée a déjà deux revues [FEAT-77 AC-2]', () => {
    const workItem = { ...slicedWorkItem({ slice: 'work-item', reviewed_commit: 'abc1234def' }), reviewText: reviewTextOf([{ title: `Revue 1 : chantier : ${DATE}` }, { title: `Revue 2 : chantier : ${DATE}` }]) }
    const result = reviewValidation({ workItem, supervision: 'light', supervisionProblem: null, reviewState: 'stale' })
    assert.equal(result.validation, 'user')
    assert.match(result.validationReason, /obsolète/)
    assert.match(result.validationReason, /abc1234/)
  })
})

describe('number of reviews of the scope under review', () => {
  it('ne compte que les revues de la tranche en cours, zéro, une ou deux [FEAT-77 AC-3]', () => {
    const others = [
      { title: `Revue 1 : tranche 1 : ${DATE}` },
      { title: `Revue 2 : tranche 1 : ${DATE}` },
      { title: `Revue 1 : tranche 3 : ${DATE}` },
    ]
    const ofSliceTwo = (number) => ({ title: `Revue ${number} : tranche 2 : ${DATE}` })
    for (const [expected, sections] of [[0, others], [1, [...others.slice(0, 2), ofSliceTwo(1)]], [2, [...others.slice(0, 2), ofSliceTwo(1), ofSliceTwo(2), others[2]]]]) {
      const result = light(sliceTwo(reviewTextOf(sections)))
      assert.equal(result.reviewCount, expected, `${expected} revue(s)`)
      assert.equal(result.scope, 'slice 2')
    }
  })

  it('tranche 1 ne compte pas les revues de la tranche 12 [FEAT-77 AC-3]', () => {
    const reviewText = reviewTextOf([{ title: `Revue 1 : tranche 1 : ${DATE}` }, { title: `Revue 1 : tranche 12 : ${DATE}` }, { title: `Revue 2 : tranche 12 : ${DATE}` }])
    const workItem = { ...slicedWorkItem({ slice: '1' }, { plan: planOf(Array.from({ length: 12 }, (_, index) => index + 1)) }), reviewText }
    assert.equal(light(workItem).reviewCount, 1)
  })

  it('un chantier à tranche unique compte les sections ## Revue N : chantier : <date> [FEAT-77 AC-3]', () => {
    for (const count of [0, 1, 2]) {
      const sections = Array.from({ length: count }, (_, index) => ({ title: `Revue ${index + 1} : chantier : 2026-12-0${index + 1}` }))
      const workItem = { ...slicedWorkItem({ slice: '1' }, { plan: null }), reviewText: reviewTextOf(sections) }
      assert.equal(light(workItem).reviewCount, count, `${count} revue(s)`)
    }
  })

  it('la revue du chantier compte les sections ## Revue N : chantier : <date> [FEAT-77 AC-3]', () => {
    const reviewText = reviewTextOf([{ title: `Revue 1 : tranche 3 : ${DATE}` }, { title: `Revue 1 : chantier : ${DATE}` }, { title: `Revue 2 : chantier : ${DATE}` }])
    const result = light({ ...slicedWorkItem({ slice: 'work-item', last_slice: '3' }), reviewText })
    assert.equal(result.reviewCount, 2)
    assert.equal(result.scope, 'work-item')
  })
})

describe('review sections and points that cannot be read as the scope under review', () => {
  const cleanSliceTwo = { title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD2. Corrigé', '`b.mjs`', 'corrigé (bbb2222)']] }

  it('une section d’une portée impossible ou placée après la revue en cours attend l’utilisateur, avec son titre [FEAT-77 AC-1]', () => {
    for (const title of [`Revue 2 : tranche 3 : ${DATE}`, `Revue 2 : ${DATE}`, `Revue 2 : chantier : ${DATE}`, `Revue 2 : tranche 1 : ${DATE}`]) {
      const reviewText = reviewTextOf([sliceOneReview, cleanSliceTwo, { title, blocking: [['RB5. Grave', '`b.mjs`', 'corrigé (ccc3333)']] }])
      const result = light(sliceTwo(reviewText))
      assert.equal(result.validation, 'user', title)
      const entry = result.waiting.find((candidate) => candidate.section === title)
      assert.ok(entry, `${title} : ${JSON.stringify(result.waiting)}`)
      assert.ok(entry.reason, title)
    }
  })

  it('un tableau de points mal titré dans la revue en cours attend l’utilisateur [FEAT-77 AC-1]', () => {
    const table = (row) => `| Point | Fichier | Traitement |\n|---|---|---|\n${row}\n`
    const reviewText = `# Revue : TEC-30 Essai\n\n## Revue 1 : tranche 2 : ${DATE}\n- Commit revu : abc1234\n\n### Bloquants\n${table('| RB5. Grave | `b.mjs` | corrigé (bbb2222) |')}\n### À discuter\n${table('| RD2. Corrigé | `b.mjs` | corrigé (bbb2222) |')}`
    const result = light(sliceTwo(reviewText))
    assert.equal(result.validation, 'user')
    assert.ok(result.waiting.length > 0)
    assert.ok(result.waiting.every((entry) => entry.reason))
  })

  it('une ligne de point hors tableau dans la revue en cours attend l’utilisateur [FEAT-77 AC-1]', () => {
    const table = (row) => `| Point | Fichier | Traitement |\n|---|---|---|\n${row}\n`
    const reviewText = `# Revue : TEC-30 Essai\n\n## Revue 1 : tranche 2 : ${DATE}\n- Commit revu : abc1234\n\n| RD5. Hors tableau | \`b.mjs\` | écarté : doublon |\n\n### À discuter\n${table('| RD2. Corrigé | `b.mjs` | corrigé (bbb2222) |')}`
    const result = light(sliceTwo(reviewText))
    assert.equal(result.validation, 'user')
    assert.ok(result.waiting.length > 0)
    assert.ok(result.waiting.every((entry) => entry.reason))
  })
})

describe('configuration problem and unrecognized titles', () => {
  const cleanSliceTwo = reviewTextOf([{ title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD2. Corrigé', '`b.mjs`', 'corrigé (bbb2222)']] }])
  const configProblem = '.claude/atelier.json : « supervision » vaut « max » (full, light, minimal).'

  it('une spec valide garde son niveau avec une configuration invalide, dont le problème est cité [FEAT-77 AC-2]', () => {
    const result = reviewValidation({ workItem: sliceTwo(cleanSliceTwo), supervision: 'light', supervisionProblem: configProblem })
    assert.equal(result.validation, 'ai')
    assert.ok(result.validationReason?.includes(configProblem), result.validationReason)
    const full = reviewValidation({ workItem: sliceTwo(cleanSliceTwo), supervision: 'full', supervisionProblem: configProblem })
    assert.equal(full.validation, 'user')
    assert.ok(full.validationReason?.includes(configProblem), full.validationReason)
    const dismissed = reviewTextOf([{ title: `Revue 1 : tranche 2 : ${DATE}`, discuss: [['RD2. Point', '`b.mjs`', 'écarté : doublon']] }])
    const waitingOne = reviewValidation({ workItem: sliceTwo(dismissed), supervision: 'light', supervisionProblem: configProblem })
    assert.equal(waitingOne.validation, 'user')
    assert.ok(waitingOne.validationReason?.includes(configProblem), waitingOne.validationReason)
  })

  it('sans revue reconnue de la tranche, un titre ## non reconnu renvoie à l’utilisateur et est listé [FEAT-77 AC-1]', () => {
    const title = `Revue 1 : tranche 2 (relance) : ${DATE}`
    const reviewText = reviewTextOf([sliceOneReview, { title, discuss: [['RD2. Point', '`b.mjs`', 'écarté : doublon']] }])
    const result = light(sliceTwo(reviewText))
    assert.equal(result.reviewCount, 0)
    assert.equal(result.validation, 'user')
    const entry = result.waiting.find((candidate) => candidate.id === null)
    assert.ok(entry, JSON.stringify(result.waiting))
    assert.equal(entry.section, title)
    assert.ok(result.validationReason?.includes(title), result.validationReason)
  })

  it('sans revue reconnue de la tranche, une section d’une portée impossible renvoie à l’utilisateur et est listée [FEAT-77 AC-1]', () => {
    for (const title of [`Revue 1 : tranche 3 : ${DATE}`, `Revue 1 : chantier : ${DATE}`]) {
      const reviewText = reviewTextOf([sliceOneReview, { title, discuss: [['RD2. Point', '`b.mjs`', 'corrigé (bbb2222)']] }])
      const result = light(sliceTwo(reviewText))
      assert.equal(result.reviewCount, 0, title)
      assert.equal(result.validation, 'user', title)
      const entry = result.waiting.find((candidate) => candidate.id === null)
      assert.ok(entry, `${title} : ${JSON.stringify(result.waiting)}`)
      assert.equal(entry.section, title)
      assert.ok(result.validationReason?.includes(title), result.validationReason)
    }
  })

  it('sans revue de la tranche, un point reporté vers elle est listé, et la validation reste vide [FEAT-77 AC-1]', () => {
    const reviewText = reviewTextOf([{ title: `Revue 1 : tranche 1 : ${DATE}`, discuss: [['RD1. Reporté', '`a.mjs`', 'reporté (tranche 2)']] }])
    const result = light(sliceTwo(reviewText))
    assert.equal(result.reviewCount, 0)
    assert.equal(result.validation, null)
    assert.ok(result.validationReason?.trim())
    assert.deepEqual(waitingIds(result), ['RD1'])
  })
})

describe('validation of a slice review in minimal supervision', () => {
  const minimal = (workItem) => reviewValidation({ workItem, supervision: 'minimal', supervisionProblem: null })
  const sliceTwoReview = (blocking, discuss) => ({ title: `Revue 1 : tranche 2 : ${DATE}`, blocking, discuss })
  // Reasons that only hold in light, false in minimal.
  const lightOnly = /seuls|toujours validé/

  it('chaque point, bloquant compris, a un traitement reconnu : l’IA valide ; la même revue en light revient à l’utilisateur [FEAT-82 AC-1]', () => {
    const reviews = ['corrigé (bbb2222)', 'test ajouté', 'spec amendée (AC-2)', 'exception acceptée (Claude, coût)', 'écarté (Claude, doublon)', 'reporté (Claude, FEAT-90)', 'reporté (tranche 3)', 'sans objet']
      .map((treatment) => [treatment, sliceTwoReview([['RB2. Bloquant', '`b.mjs`', treatment]], [['RD2. Point', '`b.mjs`', treatment]])])
    reviews.push(['requalifié', sliceTwoReview([['RB2. Bloquant', '`b.mjs`', 'requalifié (RD2)']], [['RD2 (ex-RB2). Bloquant', '`b.mjs`', 'écarté (Claude, doublon)']])])
    for (const [label, review] of reviews) {
      const workItem = sliceTwo(reviewTextOf([sliceOneReview, review]))
      const result = minimal(workItem)
      assert.equal(result.validation, 'ai', label)
      assert.deepEqual(result.waiting, [], label)
      assert.equal(light(workItem).validation, 'user', label)
    }
  })

  it('seul un point sans traitement reconnu attend, bloquant ou non, avec sa raison [FEAT-82 AC-2]', () => {
    const review = sliceTwoReview(
      [['RB2. Réglé', '`b.mjs`', 'corrigé (bbb2222)'], ['RB3. Vide', '`b.mjs`', '']],
      [['RD2. Réglé', '`b.mjs`', 'écarté (Claude, doublon)'], ['RD3. Vide', '`b.mjs`', ''], ['RD4. Inconnu', '`b.mjs`', 'à voir']])
    const result = minimal(sliceTwo(reviewTextOf([sliceOneReview, review])))
    assert.equal(result.validation, 'user')
    assert.deepEqual(waitingIds(result), ['RB3', 'RD3', 'RD4'])
    for (const [index, expected] of ['sans traitement', 'sans traitement', 'à voir'].entries()) {
      assert.ok(result.waiting[index].reason.includes(expected), result.waiting[index].reason)
      assert.doesNotMatch(result.waiting[index].reason, lightOnly)
    }
  })

  it('un point reporté vers cette tranche ou une tranche passée attend tant qu’il n’est pas repris [FEAT-82 AC-2]', () => {
    const earlier = { title: `Revue 1 : tranche 1 : ${DATE}`, blocking: [['RB1. Non repris', '`a.mjs`', 'reporté (tranche 2)']], discuss: [['RD1. Repris', '`a.mjs`', 'reporté (tranche 2)']] }
    const review = sliceTwoReview(
      [['RB2. Vers la 2', '`b.mjs`', 'reporté (tranche 2)']],
      [['RD1 (repris). Repris', '`a.mjs`', 'écarté (Claude, doublon), reporté de la tranche 1'], ['RD2. Vers la 1', '`b.mjs`', 'reporté (tranche 1)'], ['RD3. Vers la 3', '`b.mjs`', 'reporté (tranche 3)'], ['RD4. Vers la 2, par Claude', '`b.mjs`', 'reporté (Claude, tranche 2)']])
    const result = minimal(sliceTwo(reviewTextOf([earlier, review])))
    assert.equal(result.validation, 'user')
    assert.deepEqual(waitingIds(result), ['RB1', 'RB2', 'RD2', 'RD4'])
    for (const [index, expected] of ['tranche 2', 'tranche 2', 'tranche 1'].entries()) {
      assert.ok(result.waiting[index].reason.includes(expected), result.waiting[index].reason)
    }
    assert.ok(result.waiting.every((entry) => entry.reason && !lightOnly.test(entry.reason)), JSON.stringify(result.waiting))
  })

  it('une section illisible attend, à côté de points tous traités [FEAT-82 AC-2]', () => {
    const reviewText = reviewTextOf([sliceTwoReview([['RB2. Réglé', '`b.mjs`', 'corrigé (bbb2222)']], [['RD2. Réglé', '`b.mjs`', 'écarté (Claude, doublon)']])])
    for (const unreadable of ['## Notes de relecture\n\n- texte\n', '### Bloquants\n\n| Point | Fichier | Traitement |\n|---|---|---|\n| RB5. Grave | `b.mjs` | corrigé (bbb2222) |\n']) {
      const result = minimal(sliceTwo(`${reviewText}\n${unreadable}`))
      assert.equal(result.validation, 'user', unreadable)
      assert.deepEqual(waitingIds(result), [null], unreadable)
      assert.ok(result.waiting[0].reason, unreadable)
    }
  })
})
