import assert from 'node:assert/strict'
import { test } from 'node:test'
import { VOCABULARY } from '../lib/vocabulary.mjs'
import * as vocabularyModule from '../lib/vocabulary.mjs'

test('the treatment keywords keep their order, which the displayed list follows [REF-34 AC-3]', () => {
  assert.deepEqual(Object.keys(VOCABULARY.review.treatments), [
    'fixed', 'testAdded', 'specAmended', 'acceptedException', 'dismissed', 'postponed', 'requalified', 'notApplicable',
  ])
})

test('VOCABULARY is frozen at every depth [REF-34 AC-3]', () => {
  const frozen = (value) => Object.isFrozen(value) && Object.values(value).every((child) => typeof child !== 'object' || frozen(child))
  assert.ok(frozen(VOCABULARY))
})

test('the criteria section of each type is one of the sections of that type [TEC-80 AC-1]', () => {
  for (const [type, key] of Object.entries(VOCABULARY.criteria)) {
    assert.ok(Object.hasOwn(VOCABULARY.sections[type], key), `${type}: ${key}`)
  }
})

test('the vocabulary used when none is given is the French one [FEAT-62 AC-1]', () => {
  assert.ok(VOCABULARY === vocabularyModule.VOCABULARIES.fr, 'VOCABULARY and VOCABULARIES.fr are the same object')
})

test('every language gives a term for the same keys, in the same order, and is frozen at every depth [FEAT-62 AC-1]', () => {
  const { VOCABULARIES } = vocabularyModule
  // Keys in their order, each with the shape of its value; a term is only said to be filled in.
  const shape = (value) => (typeof value === 'string' ? value.trim() !== '' : Object.entries(value).map(([key, child]) => [key, shape(child)]))
  const frozen = (value) => Object.isFrozen(value) && Object.values(value).every((child) => typeof child !== 'object' || frozen(child))
  assert.deepEqual(Object.keys(VOCABULARIES).sort(), ['en', 'fr'])
  assert.deepEqual(shape(VOCABULARIES.en), shape(VOCABULARIES.fr))
  assert.deepEqual(VOCABULARIES.en.criteria, VOCABULARIES.fr.criteria, 'criteria holds keys of sections, not terms')
  assert.ok(frozen(VOCABULARIES))
})

test('what is built from a vocabulary is built once for each vocabulary, never shared between two [FEAT-62 AC-1]', () => {
  const { perVocabulary, VOCABULARIES } = vocabularyModule
  let builds = 0
  const readers = perVocabulary((vocabulary) => {
    builds += 1
    return { heading: `## ${vocabulary.amendments}` }
  })
  const made = { amendments: '[Amendements~]' }
  for (let round = 0; round < 2; round += 1) {
    assert.equal(readers(VOCABULARIES.fr).heading, '## Amendements')
    assert.equal(readers(VOCABULARIES.en).heading, '## Amendments')
    assert.equal(readers(made).heading, '## [Amendements~]')
  }
  assert.equal(builds, 3)
})
