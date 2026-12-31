import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, commitFiles, commitSpec, makeSlicedRepository, specData, specFileText, tracedSlice, writeReview } from './helpers.mjs'

// `atelier freeze-tests` requires the trace of a `test-reviewer` pass on the tests of the current
// slice (`tests_reviewed_at`, written by `atelier record-review test-reviewer`), whatever the
// supervision level or a bypass; `reopen-tests` and the move to the next slice by `set-reviewed`
// erase the traces of the tests and of the overfitting check (FEAT-109).

const TEST_TRACES = ['tests_reviewed_at', 'overfit_checked_at']

// FEAT-20 in « tests first » of its first slice, a test committed; `header` adds header fields.
function committedTests(header = {}) {
  const directory = makeSlicedRepository({ header })
  commitFiles(directory, { 'test/one.test.mjs': 'ligne a\n' }, 'test: one')
  return directory
}

// Asserts that `atelier freeze-tests` is refused with code 2, the spec left as it was, and that the
// message names the reviewer to run and the skill that runs it.
function assertFreezeRefused(directory, label) {
  const before = specFileText(directory, 'FEAT-20')
  const { status, output } = atelierRun(directory, 'freeze-tests')
  assert.equal(status, 2, `${label} : code 2 attendu\n${output}`)
  assert.equal(specFileText(directory, 'FEAT-20'), before, `${label} : spec inchangée`)
  assert.match(output, /test-reviewer/, `${label} : le message nomme test-reviewer\n${output}`)
  assert.match(output, /\/atelier:write-tests\b/, `${label} : le message nomme /atelier:write-tests\n${output}`)
}

// Asserts that the traces of the tests and of the overfitting check are empty or absent.
function assertTestTracesErased(directory, label) {
  const data = specData(directory, 'FEAT-20')
  for (const field of TEST_TRACES) {
    assert.equal(data[field] ?? '', '', `${label} : ${field} effacé`)
  }
}

describe('atelier freeze-tests : trace de relecture des tests exigée', () => {
  for (const supervision of ['full', 'light', 'minimal']) {
    it(`refuse des tests commités sans trace de relecture en supervision ${supervision}, sans toucher la spec, en nommant test-reviewer et /atelier:write-tests [FEAT-109 AC-6]`, () => {
      const directory = committedTests({ slice_supervision: supervision })
      assert.equal(specData(directory, 'FEAT-20').slice_supervision, supervision, 'niveau de supervision posé')
      assertFreezeRefused(directory, supervision)
    })
  }

  it('refuse une trace vide comme une trace absente [FEAT-109 AC-6]', () => {
    assertFreezeRefused(committedTests({ tests_reviewed_at: '' }), 'trace vide')
  })

  it('fige les tests une fois la relecture enregistrée [FEAT-109 AC-6]', () => {
    const directory = committedTests()
    atelierOk(directory, 'record-review', 'test-reviewer')
    atelierOk(directory, 'freeze-tests')
    assert.ok(specData(directory, 'FEAT-20').tests_commit, 'tests_commit écrit')
  })

  it('dans une tranche sans TDD, refuse le gel pour l’absence de TDD, pas pour la trace [FEAT-109 AC-6]', () => {
    const directory = committedTests({ slice: '1', slice_tdd: 'no' })
    const { status, output } = atelierRun(directory, 'freeze-tests')
    assert.equal(status, 2, output)
    assert.match(output, /sans TDD/, output)
    assert.doesNotMatch(output, /test-reviewer/, output)
  })

  it('refuse de même sous débrayage actif, et fige une fois la relecture enregistrée [FEAT-109 AC-16]', () => {
    const directory = committedTests()
    atelierOk(directory, 'bypass', 'on', 'urgence de production')
    assertFreezeRefused(directory, 'débrayage actif')
    atelierOk(directory, 'record-review', 'test-reviewer')
    atelierOk(directory, 'freeze-tests')
    assert.ok(specData(directory, 'FEAT-20').tests_commit, 'tests_commit écrit')
  })
})

describe('atelier set-reviewed : traces des tests et du surapprentissage effacées au passage de tranche', () => {
  it('efface les deux traces au passage à la tranche suivante, garde celle de la spec, et refuse le gel suivant jusqu’à une nouvelle relecture [FEAT-109 AC-7]', () => {
    const { directory } = tracedSlice({ slice: 1, extra: { spec_reviewed_at: '2026-12-01' } })
    writeReview(directory, 'FEAT-20', ['tranche 1'])
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, 'FEAT-20').slice, '2')
    assertTestTracesErased(directory, 'tranche 2')
    assert.equal(specData(directory, 'FEAT-20').spec_reviewed_at, '2026-12-01', 'trace de la spec gardée')
    commitSpec(directory)
    commitFiles(directory, { 'test/two.test.mjs': 'ligne b\n' }, 'test: two')
    assertFreezeRefused(directory, 'tranche 2 sans nouvelle relecture')
    atelierOk(directory, 'record-review', 'test-reviewer')
    atelierOk(directory, 'freeze-tests')
    assert.ok(specData(directory, 'FEAT-20').tests_commit, 'tests de la tranche 2 figés')
  })

  it('efface les deux traces au passage à la revue du chantier [FEAT-109 AC-7]', () => {
    const { directory } = tracedSlice({ slice: 3 })
    writeReview(directory, 'FEAT-20', ['tranche 3'])
    atelierOk(directory, 'set-reviewed')
    assert.equal(specData(directory, 'FEAT-20').slice, 'work-item')
    assertTestTracesErased(directory, 'revue du chantier')
  })
})

describe('atelier reopen-tests : traces des tests et du surapprentissage effacées', () => {
  it('efface les deux traces, garde celle de la spec, refuse le regel sans nouvelle relecture et regèle avec elle [FEAT-109 AC-8]', () => {
    const { directory } = tracedSlice({ slice: 2, extra: { spec_reviewed_at: '2026-12-01' } })
    atelierOk(directory, 'reopen-tests', 'cas oublié')
    assertTestTracesErased(directory, 'après réouverture')
    assert.equal(specData(directory, 'FEAT-20').spec_reviewed_at, '2026-12-01', 'trace de la spec gardée')
    commitSpec(directory)
    commitFiles(directory, { 'test/now.test.mjs': 'test\ncas oublié\n' }, 'test: now, cas oublié')
    assertFreezeRefused(directory, 'regel sans nouvelle relecture')
    atelierOk(directory, 'record-review', 'test-reviewer')
    atelierOk(directory, 'freeze-tests')
    assert.ok(specData(directory, 'FEAT-20').tests_commit, 'tests regelés')
  })

  it('refuse de même le regel sous débrayage actif [FEAT-109 AC-8, AC-16]', () => {
    const { directory } = tracedSlice({ slice: 2 })
    atelierOk(directory, 'reopen-tests', 'cas oublié')
    commitSpec(directory)
    atelierOk(directory, 'bypass', 'on', 'urgence de production')
    commitFiles(directory, { 'test/now.test.mjs': 'test\ncas oublié\n' }, 'test: now, cas oublié')
    assertFreezeRefused(directory, 'regel sous débrayage')
  })
})
