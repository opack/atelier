import assert from 'node:assert/strict'
import { test } from 'node:test'
import { VOCABULARY } from '../lib/vocabulary.mjs'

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
