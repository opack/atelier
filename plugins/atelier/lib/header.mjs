// What atelier cannot read in the header of a spec. Pure functions: no access to the disk, git or the
// environment.

import { EPIC_DELIVERY_FIELD, EPIC_DELIVERY_VALUES, epicDeliveryProblem } from './integration.mjs'
import { languageMessage, languageProblem } from './language.mjs'
import { sliceProblem, WORK_ITEM_REVIEW } from './slices.mjs'
import { isKnownField, unknownFields, unknownFieldText } from './spec-fields.mjs'

// { key, value } of the first key of the header atelier does not know, empty value included, else null. A
// renamed or misspelled key is refused rather than silently ignored.
export function unknownKeyProblem(data) {
  const [key] = unknownFields(data)
  return key === undefined ? null : { key, value: data[key] }
}

// { key, value } of the first header key or value atelier does not know, which makes the documents of
// the work item unreadable, else null.
export function headerProblem(data) {
  return languageProblem(data) ?? sliceProblem(data) ?? unknownKeyProblem(data) ?? epicDeliveryProblem(data)
}

// What is said of the problem (see headerProblem) of the spec `origin`.
export function headerProblemMessage(origin, { key, value }) {
  if (!isKnownField(key)) {
    return `${origin} : ${unknownFieldText(key)}`
  }
  if (key === 'language') {
    return languageMessage(origin, value)
  }
  const admitted = key === EPIC_DELIVERY_FIELD ? EPIC_DELIVERY_VALUES.join(', ') : `numéro de tranche, ${WORK_ITEM_REVIEW}`
  return `${origin} : « ${key} » vaut ${JSON.stringify(value)} (valeurs admises : ${admitted}).`
}

// The messages of the problems of a header (see headerProblem), every unknown key being named at once.
export function headerProblemMessages(origin, data) {
  const problem = headerProblem(data)
  if (!problem) {
    return []
  }
  const problems = isKnownField(problem.key) ? [problem] : unknownFields(data).map((key) => ({ key }))
  return problems.map((each) => headerProblemMessage(origin, each))
}
