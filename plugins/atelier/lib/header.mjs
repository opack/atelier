// Header of a spec: the keys atelier knows, and what it cannot read in one.
// Pure functions: no access to the disk, git or the environment.

import { BRANCH_BASE_FIELD, EPIC_DELIVERY_FIELD, EPIC_DELIVERY_VALUES, epicDeliveryProblem } from './integration.mjs'
import { languageMessage, languageProblem } from './language.mjs'
import { RELATION_FIELDS } from './relations.mjs'
import { REVIEW_TRACE_FIELDS } from './review-traces.mjs'
import { sliceProblem, WORK_ITEM_REVIEW } from './slices.mjs'

// Every key atelier writes, proposes in a template or reads. A renamed or misspelled key is refused
// rather than silently ignored.
const KNOWN_KEYS = new Set([
  'id', 'type', 'title', 'language', 'status', 'tdd', 'supervision', 'branch', 'source', EPIC_DELIVERY_FIELD, BRANCH_BASE_FIELD,
  'created_at', 'signed_by', 'signed_at', 'done_at',
  'tests_commit', 'reviewed_commit', 'reviewed_companion_commit',
  'slice', 'slice_base', 'last_slice', 'slice_tdd',
  ...Object.values(RELATION_FIELDS),
  ...REVIEW_TRACE_FIELDS,
])

export const isKnownHeaderKey = (key) => KNOWN_KEYS.has(key)

// { key, value } of the first key of the header atelier does not know, empty value included, else null.
export function unknownKeyProblem(data) {
  const key = Object.keys(data).find((name) => !isKnownHeaderKey(name))
  return key === undefined ? null : { key, value: data[key] }
}

// { key, value } of the first header key or value atelier does not know, which makes the documents of
// the work item unreadable, else null.
export function headerProblem(data) {
  return languageProblem(data) ?? sliceProblem(data) ?? unknownKeyProblem(data) ?? epicDeliveryProblem(data)
}

// What is said of the problem (see headerProblem) of the spec `origin`.
export function headerProblemMessage(origin, { key, value }) {
  if (!isKnownHeaderKey(key)) {
    return `${origin} : clé d’en-tête inconnue « ${key} ».`
  }
  if (key === 'language') {
    return languageMessage(origin, value)
  }
  const admitted = key === EPIC_DELIVERY_FIELD ? EPIC_DELIVERY_VALUES.join(', ') : `numéro de tranche, ${WORK_ITEM_REVIEW}`
  return `${origin} : « ${key} » vaut ${JSON.stringify(value)} (valeurs admises : ${admitted}).`
}
