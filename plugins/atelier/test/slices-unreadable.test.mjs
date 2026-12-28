import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  assertLine, atSliceTwo, atelierOk, atelierRun, headOf, listed, makeWorkItemsRepository, pointTo, setHeader, specFileText, threeSlices, tracedSlice,
  writeReview,
} from './helpers.mjs'
import { overviewOf } from './helpers-overview.mjs'

// The `slice` header value: the number of a slice, `work-item` (review of the whole work item), or nothing. Any
// other value makes the work item unreadable, as an unknown language does: it is named, never read as a slice.

// - unreadable: FEAT-20 signed, with a plan; FEAT-21 done, with a follow-up; FEAT-22 on its branch only;
// - readable: FEAT-10 (slice 2), FEAT-11 (no `slice`), FEAT-12 (empty `slice`), FEAT-13 (`work-item`), signed;
//   FEAT-14 done, with a follow-up; TEC-15 in draft.
function repository() {
  const signed = (id, header) => ({ id, tdd: 'yes', relations: header, files: { 'plan.md': threeSlices } })
  const done = (id, slice) => ({ id, status: 'done', relations: { done_at: '2026-12-01', slice }, files: { 'report.md': '# Bilan\n\n## 7. Suites\n- F1 : one\n' } })
  return makeWorkItemsRepository({
    main: [
      signed('FEAT-10', { slice: 2 }), signed('FEAT-11', {}), signed('FEAT-12', { slice: '' }), signed('FEAT-13', { slice: 'work-item' }),
      done('FEAT-14', 'work-item'), { id: 'TEC-15', status: 'draft' },
      signed('FEAT-20', { slice: 'chantier' }), done('FEAT-21', 'chantier'),
    ],
    branches: { 'feat/FEAT-22-x': [signed('FEAT-22', { slice: 'last' })] },
  })
}

const causeOf = (id, value) => ({ file: `docs/work-items/${id}-x/spec.md`, key: 'slice', value })
const CAUSES = [['FEAT-20', causeOf('FEAT-20', 'chantier')], ['FEAT-21', causeOf('FEAT-21', 'chantier')], ['FEAT-22', causeOf('FEAT-22', 'last')]]
const READABLE = ['FEAT-10', 'FEAT-11', 'FEAT-12', 'FEAT-13', 'FEAT-14', 'TEC-15']

// What a line must hold to name the spec of `id`, the key, the value and the accepted ones (`work-item` as a whole word,
// which the path of the spec does not hold).
const namesCause = (id, value) => [new RegExp(`${id}-x/spec\\.md`), /\bslice\b/, new RegExp(`["«]\\s*${value}\\s*["»]`), /\bwork-item\b/]

describe('work items with an unknown slice value', () => {
  const directory = repository()

  it('list --json et overview --json leur donnent l’étape unreadable et la cause (fichier, clé, valeur) ; un numéro de tranche, work-item, une valeur vide ou absente restent lisibles [FEAT-62 AC-13]', () => {
    for (const [command, items] of [['list', listed(directory, '--all')], ['overview', overviewOf(directory).model.workItems]]) {
      const unreadable = items.filter((item) => item.step === 'unreadable')
      assert.deepEqual(unreadable.map((item) => [item.id, item.unreadable]), CAUSES, command)
      assert.deepEqual(items.filter((item) => !('unreadable' in item)).map((item) => item.id), READABLE, command)
    }
  })

  it('status --json porte la cause d’un chantier actif illisible, status et le démarrage de session la nomment, sans échouer [FEAT-62 AC-13]', () => {
    pointTo(directory, 'FEAT-20')
    assert.deepEqual(JSON.parse(atelierOk(directory, 'status', '--json')).workItem.unreadable, causeOf('FEAT-20', 'chantier'))
    for (const command of ['status', 'hook-session-start']) {
      assertLine(atelierOk(directory, command), namesCause('FEAT-20', 'chantier'), command)
    }
  })

  it('follow-ups et list --ready les signalent sur la sortie d’erreur et traitent les autres [FEAT-62 AC-13]', () => {
    const followUps = atelierRun(directory, 'follow-ups', '--json')
    assert.equal(followUps.status, 0, followUps.output)
    assert.deepEqual(JSON.parse(followUps.stdout).map(({ id }) => id), ['FEAT-14/F1'])
    assertLine(followUps.stderr, namesCause('FEAT-21', 'chantier'), 'follow-ups')

    const ready = atelierRun(directory, 'list', '--ready', '--json')
    assert.equal(ready.status, 0, ready.output)
    assert.deepEqual(JSON.parse(ready.stdout).drafts?.map(({ id }) => id), ['TEC-15'])
    assertLine(ready.stderr, namesCause('FEAT-20', 'chantier'), 'list --ready')
  })
})

describe('commands on a work item with an unknown slice value', () => {
  // A slice reviewed and ready for each command: only the value of `slice`, changed by hand, stops it.
  function reviewedSlice() {
    const { directory } = tracedSlice({ slice: 2 })
    writeReview(directory, 'FEAT-20', ['tranche 2'], [headOf(directory)])
    return directory
  }
  const cases = [
    ['check-spec', () => atSliceTwo().directory, ['check-spec', 'docs/work-items/FEAT-20-x/spec.md']],
    ['record-review', () => atSliceTwo().directory, ['record-review', 'test-reviewer']],
    ['freeze-tests', () => atSliceTwo().directory, ['freeze-tests']],
    ['set-reviewed', reviewedSlice, ['set-reviewed']],
    ['review-ids', reviewedSlice, ['review-ids', '--json']],
    ['close-check', reviewedSlice, ['close-check']],
  ]
  for (const [name, prepare, command] of cases) {
    it(`${name} refuse sans rien écrire, en nommant la spec et la valeur [FEAT-62 AC-13]`, () => {
      const directory = prepare()
      setHeader(directory, 'FEAT-20', { slice: 'chantier' })
      const before = specFileText(directory, 'FEAT-20')
      const { status, output } = atelierRun(directory, ...command)
      assert.equal(status, 2, output)
      assertLine(output, namesCause('FEAT-20', 'chantier'), name)
      assert.equal(specFileText(directory, 'FEAT-20'), before)
    })
  }
})
