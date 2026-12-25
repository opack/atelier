import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, commitFiles, commitSpec, headOf, implementedSlice, makeSlicedRepository, planOf, setHeader, specData, specFileText, writeReview } from './helpers.mjs'

// `atelier set-reviewed` requires, in a slice in TDD, the trace of an `overfit-checker` pass on its
// implementation (`overfit_checked_at`, written by `atelier record-review overfit-checker`), whatever
// a bypass; a slice « TDD : non », the review of the whole work item and a work item without TDD do
// not require it (FEAT-109).

// The implemented slice `slice` of FEAT-20 (TDD unless `tdd`), its tests frozen, without the trace of
// the overfitting check, and a review.md section for `scope`.
function uncheckedSlice({ slice, scope, plan, tdd = 'yes', extra = {} }) {
  const { directory } = implementedSlice({ slice, tdd, extra, ...(plan === undefined ? {} : { plan }) })
  writeReview(directory, 'FEAT-20', [scope])
  return directory
}

// Asserts that `atelier set-reviewed` is refused with code 2, the spec left as it was, and that the
// message names the reviewer to run and the skill that runs it.
function assertReviewRefused(directory, label) {
  const before = specFileText(directory, 'FEAT-20')
  const { status, output } = atelierRun(directory, 'set-reviewed')
  assert.equal(status, 2, `${label} : code 2 attendu\n${output}`)
  assert.equal(specFileText(directory, 'FEAT-20'), before, `${label} : spec inchangée`)
  assert.match(output, /overfit-checker/, `${label} : le message nomme overfit-checker\n${output}`)
  assert.match(output, /\/atelier:build\b/, `${label} : le message nomme /atelier:build\n${output}`)
}

// Asserts that `atelier set-reviewed` records the review without the trace of the overfitting check.
function assertReviewRecorded(directory, label) {
  const { status, output } = atelierRun(directory, 'set-reviewed')
  assert.equal(status, 0, `${label} : revue enregistrée attendue\n${output}`)
  assert.doesNotMatch(output, /overfit-checker/, `${label} : rien sur overfit-checker\n${output}`)
}

describe('atelier set-reviewed : vérification du surapprentissage exigée dans une tranche TDD', () => {
  it('refuse la revue d’une tranche TDD sans trace, sans toucher la spec, en nommant overfit-checker et /atelier:build [FEAT-109 AC-9]', () => {
    const directory = uncheckedSlice({ slice: 2, scope: 'tranche 2', extra: { tests_reviewed_at: '2026-12-10' } })
    assertReviewRefused(directory, 'tranche 2')
    assert.equal(specData(directory, 'FEAT-20').slice, '2', 'toujours en tranche 2')
  })

  it('refuse la revue de la dernière tranche TDD sans trace, sans passer à la revue du chantier [FEAT-109 AC-9]', () => {
    const directory = uncheckedSlice({ slice: 3, scope: 'tranche 3' })
    assertReviewRefused(directory, 'dernière tranche')
    assert.equal(specData(directory, 'FEAT-20').slice, '3', 'toujours en tranche 3')
  })

  it('refuse la revue d’un chantier TDD à tranche unique sans trace, sans écrire reviewed_commit [FEAT-109 AC-9]', () => {
    for (const plan of [null, planOf([1])]) {
      const directory = uncheckedSlice({ slice: 1, scope: 'chantier', plan })
      assertReviewRefused(directory, `tranche unique, plan ${plan === null ? 'absent' : 'à une tranche'}`)
      assert.ok(!specData(directory, 'FEAT-20').reviewed_commit, 'reviewed_commit non écrit')
    }
  })

  it('refuse une trace du surapprentissage vide comme une trace absente [FEAT-109 AC-9]', () => {
    assertReviewRefused(uncheckedSlice({ slice: 2, scope: 'tranche 2', extra: { overfit_checked_at: '' } }), 'trace vide')
  })

  it('refuse la revue d’une tranche « TDD : oui » d’un chantier sans TDD, sans trace [FEAT-109 AC-9]', () => {
    const directory = makeSlicedRepository({ tdd: 'no' })
    commitFiles(directory, { 'src/before.mjs': 'export const before = 1\n' }, 'feat: before')
    const base = headOf(directory)
    commitFiles(directory, { 'test/now.test.mjs': 'test\n' }, 'test: now')
    const testsCommit = headOf(directory)
    commitFiles(directory, { 'src/now.mjs': 'export const now = 1\n' }, 'feat: now')
    setHeader(directory, 'FEAT-20', { slice: '2', slice_base: base, slice_tdd: 'yes', tests_commit: testsCommit })
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    assertReviewRefused(directory, 'tranche TDD d’un chantier sans TDD')
    assert.equal(specData(directory, 'FEAT-20').slice, '2', 'toujours en tranche 2')
  })

  it('enregistre la revue une fois la vérification du surapprentissage enregistrée et commitée [FEAT-109 AC-9]', () => {
    const directory = uncheckedSlice({ slice: 2, scope: 'tranche 2' })
    atelierOk(directory, 'record-review', 'overfit-checker')
    commitSpec(directory)
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, 'FEAT-20').slice, '3')
  })
})

describe('atelier set-reviewed : vérification du surapprentissage non exigée hors TDD', () => {
  it('n’exige pas la trace dans une tranche « TDD : non » d’un chantier TDD [FEAT-109 AC-10]', () => {
    const directory = makeSlicedRepository()
    commitFiles(directory, { 'src/before.mjs': 'export const before = 1\n' }, 'feat: before')
    const base = headOf(directory)
    commitFiles(directory, { 'src/now.mjs': 'export const now = 1\n' }, 'feat: now')
    setHeader(directory, 'FEAT-20', { slice: '2', slice_base: base, slice_tdd: 'no' })
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    assertReviewRecorded(directory, 'tranche « TDD : non »')
    assert.equal(specData(directory, 'FEAT-20').slice, '3')
  })

  it('n’exige pas la trace dans un chantier TDD à tranche unique déclarée « TDD : non » [FEAT-109 AC-10]', () => {
    const directory = makeSlicedRepository({ plan: null })
    commitFiles(directory, { 'src/now.mjs': 'export const now = 1\n' }, 'feat: now')
    setHeader(directory, 'FEAT-20', { slice_tdd: 'no' })
    writeReview(directory, 'FEAT-20', ['chantier'])
    const head = headOf(directory)
    assertReviewRecorded(directory, 'tranche unique « TDD : non »')
    assert.equal(specData(directory, 'FEAT-20').reviewed_commit, head)
  })

  it('n’exige pas la trace pour la revue du chantier d’un chantier TDD [FEAT-109 AC-10]', () => {
    const directory = uncheckedSlice({ slice: 'work-item', scope: 'chantier', extra: { last_slice: '3' } })
    const head = headOf(directory)
    assertReviewRecorded(directory, 'revue du chantier')
    assert.equal(specData(directory, 'FEAT-20').reviewed_commit, head)
  })

  it('n’exige pas la trace dans un chantier sans TDD, en tranches ou à tranche unique [FEAT-109 AC-10]', () => {
    const sliced = uncheckedSlice({ slice: 2, scope: 'tranche 2', tdd: 'no' })
    assertReviewRecorded(sliced, 'chantier sans TDD en tranches')
    assert.equal(specData(sliced, 'FEAT-20').slice, '3')
    const single = uncheckedSlice({ slice: 1, scope: 'chantier', tdd: 'no', plan: null })
    const head = headOf(single)
    assertReviewRecorded(single, 'chantier sans TDD à tranche unique')
    assert.equal(specData(single, 'FEAT-20').reviewed_commit, head)
  })
})

describe('atelier set-reviewed : débrayage sans effet sur la trace du surapprentissage', () => {
  it('refuse de même sous débrayage actif, et enregistre la revue une fois la vérification enregistrée [FEAT-109 AC-16]', () => {
    const directory = uncheckedSlice({ slice: 2, scope: 'tranche 2' })
    atelierOk(directory, 'bypass', 'on', 'urgence de production')
    assertReviewRefused(directory, 'débrayage actif')
    atelierOk(directory, 'record-review', 'overfit-checker')
    commitSpec(directory)
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, 'FEAT-20').slice, '3')
  })
})
