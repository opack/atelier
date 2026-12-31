import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertLine, atelierOk, commitFiles, headOf, makeSlicedRepository, reviewTextOf, setHeader } from './helpers.mjs'

// `atelier review-ids` and the postponed points to take up again: `postponed` lists the points whose
// last occurrence in review.md is postponed to a slice, up to the slice in progress during a slice
// review, whatever the slice when no slice review will follow (work item review, single slice, EPIC).

const DATE = '2026-12-09'
const reviewIds = (directory) => JSON.parse(atelierOk(directory, 'review-ids', '--json'))
const ids = (points) => points.map((point) => point.id)

// Work item `id` on its branch, with its header and its committed review.md (none when null).
function repositoryWith({ id = 'FEAT-20', header, sections = null, ...options }) {
  const directory = makeSlicedRepository({ id, header, ...options })
  if (sections) {
    commitFiles(directory, { [`docs/work-items/${id}-x/review.md`]: reviewTextOf(sections) }, `docs(work-items): [${id}] review`)
  }
  return directory
}

const discussed = (scope, ...rows) => ({ title: `Revue 1 : ${scope} : ${DATE}`, discuss: rows.map(([point, treatment]) => [point, '`a.mjs`', treatment]) })

describe('postponed points during a slice review', () => {
  it('review-ids liste les points reportés à la tranche en cours ou à une tranche passée, dans l’ordre du fichier, pas ceux d’une tranche à venir [TEC-101 AC-1]', () => {
    const sections = [discussed('tranche 1',
      ['RD3. Message vague', 'reporté (tranche 1)'],
      ['RD1. Nom peu clair', 'reporté (tranche 2)'],
      ['RD2. Cas rare', 'reporté (tranche 3)'])]
    const directory = repositoryWith({ header: { slice: '2' }, sections })
    const section = `Revue 1 : tranche 1 : ${DATE}`
    assert.deepEqual(reviewIds(directory).postponed, [
      { id: 'RD3', title: 'Message vague', section, slice: 1 },
      { id: 'RD1', title: 'Nom peu clair', section, slice: 2 },
    ])
    const text = atelierOk(directory, 'review-ids')
    assertLine(text, [/\bRD3\b/, /Message vague/])
    assertLine(text, [/\bRD1\b/, /Nom peu clair/])
    assert.doesNotMatch(text, /Cas rare/)
  })

  it('un point bloquant reporté est listé à sa place dans le fichier, avant les points à discuter de sa section [TEC-101 AC-1]', () => {
    const section = { ...discussed('tranche 1', ['RD1. Nom peu clair', 'reporté (tranche 1)']), blocking: [['RB1. Donnée perdue', '`a.mjs`', 'reporté (tranche 2)']] }
    assert.deepEqual(reviewIds(repositoryWith({ header: { slice: '2' }, sections: [section] })).postponed, [
      { id: 'RB1', title: 'Donnée perdue', section: section.title, slice: 2 },
      { id: 'RD1', title: 'Nom peu clair', section: section.title, slice: 1 },
    ])
  })

  it('un point reporté de nouveau est donné par sa dernière occurrence : section, tranche visée et place dans le fichier [TEC-101 AC-1]', () => {
    const sections = [
      discussed('tranche 1', ['RD1. Nom peu clair', 'reporté (tranche 2)'], ['RD2. Message vague', 'reporté (tranche 2)'], ['RD3. Cas rare', 'reporté (tranche 2)']),
      discussed('tranche 2', ['RD1 (repris). Nom peu clair', 'reporté (tranche 3)'], ['RD3 (repris). Cas rare', 'reporté (tranche 4)']),
    ]
    assert.deepEqual(reviewIds(repositoryWith({ header: { slice: '3' }, sections })).postponed, [
      { id: 'RD2', title: 'Message vague', section: `Revue 1 : tranche 1 : ${DATE}`, slice: 2 },
      { id: 'RD1', title: 'Nom peu clair', section: `Revue 1 : tranche 2 : ${DATE}`, slice: 3 },
    ])
  })

  it('un report compte seulement s’il nomme une tranche et si aucune occurrence plus bas ne traite le point autrement [TEC-101 AC-2]', () => {
    const sections = [
      discussed('tranche 1',
        ['RD1. Repris corrigé', 'reporté (tranche 2)'],
        ['RD2. Repris sans traitement', 'reporté (tranche 2)'],
        ['RD3. Autre chantier', 'reporté (TEC-102)'],
        ['RD4. Suites', 'reporté (suites du bilan)'],
        ['RD5. Autre chantier et tranche', 'reporté (TEC-102, tranche 2)']),
      discussed('tranche 2', ['RD1 (repris). Repris corrigé', 'corrigé (bbb2222), reporté de la tranche 1'], ['RD2 (repris). Repris sans traitement', '']),
    ]
    const { postponed } = reviewIds(repositoryWith({ header: { slice: '2' }, sections }))
    assert.deepEqual(postponed, [{ id: 'RD5', title: 'Autre chantier et tranche', section: `Revue 1 : tranche 1 : ${DATE}`, slice: 2 }])
  })

  it('sans point à reprendre, ou sans review.md, la liste est vide [TEC-101 AC-2]', () => {
    const treated = [discussed('tranche 1', ['RD1. Traité', 'corrigé (aaa1111)'])]
    for (const [label, sections] of [['aucun report', treated], ['sans review.md', null]]) {
      assert.deepEqual(reviewIds(repositoryWith({ header: { slice: '2' }, sections })).postponed, [], label)
    }
  })
})

describe('postponed points when no slice review will follow', () => {
  const workItemReview = {
    header: { slice: 'work-item', last_slice: '3' },
    sections: [discussed('tranche 1', ['RD1. Vers la 2', 'reporté (tranche 2)'], ['RD2. Vers la 9', 'reporté (tranche 9)']), discussed('chantier')],
  }

  const rows = [['RD1. Vers la 1', 'reporté (tranche 1)'], ['RD2. Vers la 4', 'reporté (tranche 4)']]
  const singleSlice = { plan: null, header: {} }
  const epic = { id: 'EPIC-20', tdd: 'no', plan: null, header: { integration_branch: 'yes' } }

  it('revue du chantier, tranche unique, revue d’ensemble d’un EPIC : tout report à une tranche est listé, quel que soit son numéro, et attend l’utilisateur [TEC-101 AC-3]', () => {
    const cases = [
      ['revue du chantier', workItemReview, [2, 9]],
      ['tranche unique', { ...singleSlice, sections: [discussed('chantier', ...rows)] }, [1, 4]],
      ['revue d’ensemble', { ...epic, sections: [discussed('ensemble', ...rows)] }, [1, 4]],
    ]
    for (const [label, options, slices] of cases) {
      const { postponed, waiting } = reviewIds(repositoryWith(options))
      assert.deepEqual(postponed?.map(({ id, slice }) => ({ id, slice })), [{ id: 'RD1', slice: slices[0] }, { id: 'RD2', slice: slices[1] }], label)
      assert.deepEqual(ids(waiting), ['RD1', 'RD2'], label)
    }
  })

  it('tranche unique, revue d’ensemble d’un EPIC : un report consigné dans la section d’une autre portée est listé et attend l’utilisateur [TEC-101 AC-3]', () => {
    for (const [scope, options] of [['chantier', singleSlice], ['ensemble', epic]]) {
      const { postponed, waiting } = reviewIds(repositoryWith({ ...options, sections: [discussed('tranche 1', ...rows), discussed(scope)] }))
      assert.deepEqual(postponed?.map(({ id, slice }) => ({ id, slice })), [{ id: 'RD1', slice: 1 }, { id: 'RD2', slice: 4 }], scope)
      // The section of another scope also waits on its own, without an id.
      assert.deepEqual(ids(waiting).filter((id) => id !== null), ['RD1', 'RD2'], scope)
    }
  })

  it('revue enregistrée : à jour, les reports restent listés et rien n’attend ; obsolète, ils attendent de nouveau [TEC-101 AC-3]', () => {
    const directory = repositoryWith(workItemReview)
    setHeader(directory, 'FEAT-20', { reviewed_commit: headOf(directory) })
    const current = reviewIds(directory)
    assert.deepEqual(ids(current.postponed ?? []), ['RD1', 'RD2'], 'à jour')
    assert.deepEqual(current.waiting, [], 'à jour')
    commitFiles(directory, { 'src/after.mjs': 'export const after = 1\n' }, 'feat: after')
    const stale = reviewIds(directory)
    assert.deepEqual(ids(stale.postponed ?? []), ['RD1', 'RD2'], 'obsolète')
    assert.deepEqual(ids(stale.waiting), ['RD1', 'RD2'], 'obsolète')
  })

  it('spec non signée : les reports sont calculés d’après la tranche en cours, et rien n’attend [TEC-101 AC-3]', () => {
    const { postponed, waiting } = reviewIds(repositoryWith({ ...workItemReview, header: { status: 'draft', slice: '2' } }))
    assert.deepEqual(ids(postponed ?? []), ['RD1'])
    assert.deepEqual(waiting, [])
  })
})
