import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { testsStartOf } from '../lib/new-tests.mjs'
import { refreezeTestsEntry, reopenTestsEntry } from '../lib/tdd.mjs'

// testsStartOf({ amendments, sliceBase, mergeBase }) → { commit, origin }: the point from which the new
// tests are counted. amendments: the entries of the « Amendements » section of the spec; sliceBase:
// slice_base of the spec (null when empty); mergeBase: merge-base of HEAD with the review base.
// origin: 'reopening' (hash after « gel quitté : » of a reopening not followed by a refreeze),
// 'slice_base', or 'merge-base'.

const mergeBase = 'c'.repeat(40)
const sliceBase = 'b'.repeat(40)

describe('point de départ des tests nouveaux', () => {
  it('une réouverture des tests non suivie d’un regel donne son hash « gel quitté » [TEC-95 AC-1]', () => {
    const amendments = [reopenTestsEntry('2026-12-08', 'abc1234', 'cas oublié')]
    assert.deepEqual(testsStartOf({ amendments, sliceBase, mergeBase }), { commit: 'abc1234', origin: 'reopening' })
  })

  it('seule la dernière réouverture compte, et elle l’emporte sur slice_base [TEC-95 AC-1]', () => {
    const amendments = [
      reopenTestsEntry('2026-12-07', 'aaa1111', 'premier'),
      refreezeTestsEntry('2026-12-07', 'bbb2222'),
      'Autre amendement : AC-2 précisé',
      reopenTestsEntry('2026-12-08', 'ccc3333', 'second'),
    ]
    assert.deepEqual(testsStartOf({ amendments, sliceBase, mergeBase }), { commit: 'ccc3333', origin: 'reopening' })
  })

  it('une réouverture suivie d’un regel ne compte plus : slice_base [TEC-95 AC-1]', () => {
    const amendments = [reopenTestsEntry('2026-12-08', 'abc1234', 'cas oublié'), refreezeTestsEntry('2026-12-08', 'def5678')]
    assert.deepEqual(testsStartOf({ amendments, sliceBase, mergeBase }), { commit: sliceBase, origin: 'slice_base' })
  })

  it('sans réouverture en cours ni slice_base : le merge-base [TEC-95 AC-1]', () => {
    assert.deepEqual(testsStartOf({ amendments: [], sliceBase: null, mergeBase }), { commit: mergeBase, origin: 'merge-base' })
    const refrozen = [reopenTestsEntry('2026-12-08', 'abc1234', 'x'), refreezeTestsEntry('2026-12-08', 'def5678')]
    assert.deepEqual(testsStartOf({ amendments: refrozen, sliceBase: null, mergeBase }), { commit: mergeBase, origin: 'merge-base' })
  })
})
