import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import * as slices from '../lib/slices.mjs'
import { atelierOk, commitFiles, makeSlicedRepository, planOf, setHeader, specFileText } from './helpers.mjs'

// `workItem.sliceCriteria` of `atelier status --json`: the acceptance criteria of the slice in
// progress, read from plan.md, or all those of the spec when the review covers the whole work item.

const ALL = ['AC-1', 'AC-2', 'AC-3', 'AC-4']
const criteriaSection = `\n## Critères\n${ALL.map((id) => `- [ ] ${id} : comportement attendu, distinct de AC-9.`).join('\n')}\n`

// AC-4 is covered by no slice, slice 3 covers none.
const plan = [
  '# Plan : FEAT-20', '', '## Tranches',
  '1. Lecture — AC couverts : AC-1 — TDD : oui',
  '2. Écriture — AC couverts : AC-2, AC-3 — TDD : oui',
  '3. Site — TDD : non', '',
].join('\n')

// Work item `id` whose spec lists the criteria of ALL.
function repositoryWithCriteria({ id = 'FEAT-20', ...options }) {
  const directory = makeSlicedRepository({ id, ...options })
  commitFiles(directory, { [`docs/work-items/${id}-x/spec.md`]: `${specFileText(directory, id)}${criteriaSection}` }, `docs(work-items): [${id}] spec`)
  return directory
}

const sliceCriteria = (directory) => JSON.parse(atelierOk(directory, 'status', '--json')).workItem.sliceCriteria

describe('criteria of the slice in progress in atelier status --json', () => {
  it('plusieurs tranches : les AC que le plan attribue à la tranche en cours, une liste vide si elle n’en a pas ou n’est plus au plan [TEC-101 AC-6]', () => {
    const directory = repositoryWithCriteria({ plan })
    assert.deepEqual(sliceCriteria(directory), ['AC-1'], 'tranche 1, sans champ slice')
    for (const [slice, expected, label] of [['2', ['AC-2', 'AC-3'], 'tranche 2'], ['3', [], 'tranche sans AC'], ['4', [], 'tranche absente du plan']]) {
      setHeader(directory, 'FEAT-20', { slice })
      assert.deepEqual(sliceCriteria(directory), expected, label)
    }
    assert.deepEqual(sliceCriteria(repositoryWithCriteria({ plan, tdd: 'no', header: { slice: '2' } })), ['AC-2', 'AC-3'], 'tranche 2, sans TDD')
  })

  it('tranche 2 d’un plan réduit à une seule tranche : liste vide [TEC-101 AC-6]', () => {
    assert.deepEqual(sliceCriteria(repositoryWithCriteria({ plan: planOf([1]), header: { slice: '2' } })), [])
  })

  it('revue du chantier : tous les AC de la spec, même ceux qu’aucune tranche ne couvre [TEC-101 AC-6]', () => {
    assert.deepEqual(sliceCriteria(repositoryWithCriteria({ plan, header: { slice: 'work-item', last_slice: '3' } })), ALL)
  })

  it('tranche unique, sans plan ou avec un plan qui ne cite qu’une partie des AC : tous les AC de la spec [TEC-101 AC-7]', () => {
    const cases = [
      ['sans plan', { plan: null }],
      ['plan à une tranche', { plan: planOf([1]) }],
      ['SPIKE avec TDD', { id: 'SPIKE-20', plan: null }],
      ['sans TDD, hors SPIKE', { tdd: 'no', plan: null }],
    ]
    for (const [label, options] of cases) {
      assert.deepEqual(sliceCriteria(repositoryWithCriteria(options)), ALL, label)
    }
  })

  it('SPIKE sans TDD : les AC de la tranche en cours, ou tous ceux de la spec avec un plan à une seule tranche [FEAT-147 AC-3]', () => {
    assert.deepEqual(sliceCriteria(repositoryWithCriteria({ id: 'SPIKE-20', tdd: 'no', plan })), ['AC-1'], 'plan à plusieurs tranches')
    assert.deepEqual(sliceCriteria(repositoryWithCriteria({ id: 'SPIKE-20', tdd: 'no', plan: planOf([1]) })), ALL, 'plan à une seule tranche')
  })

  it('null pour un EPIC, même avec des AC et un plan à plusieurs tranches [TEC-101 AC-7]', () => {
    assert.equal(sliceCriteria(repositoryWithCriteria({ id: 'EPIC-20', tdd: 'no', plan })), null)
  })

  // Through the CLI, a folder without spec.md is never the active work item: only the pure function meets it.
  it('null pour un chantier sans spec [TEC-101 AC-7]', () => {
    assert.equal(slices.sliceCriteria({ id: 'FEAT-3', directory: null, spec: null, files: [] }), null)
  })
})
