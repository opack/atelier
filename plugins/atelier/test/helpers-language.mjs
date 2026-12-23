import { VOCABULARIES } from '../lib/vocabulary.mjs'

// Pseudo-language of the tests: a vocabulary that shares no term with a real language, to be given to the
// functions that read or write a document. Each French term is written between marks (`[Amendements~]`),
// which a term left hard-coded does not match and which a regular expression has to escape. One term for
// each kind of document ends with an accented letter, where `\b` finds no word boundary.
// The values of `criteria` are keys of `sections`, not terms: they stay as they are.
const marked = (value, key) => {
  if (key === 'criteria') return value
  if (typeof value === 'string') return `[${value}~]`
  if (Array.isArray(value)) return value.map((item) => marked(item))
  return Object.fromEntries(Object.entries(value).map(([childKey, child]) => [childKey, marked(child, childKey)]))
}

const pseudoVocabulary = marked(VOCABULARIES.fr)
pseudoVocabulary.sections.TEC.what = 'Sí'
pseudoVocabulary.plan.yes = 'sí'
pseudoVocabulary.review.treatments.fixed = 'corrigió'
pseudoVocabulary.followUps.closures.done = 'cerró'
pseudoVocabulary.adr.scope.project = 'aquí'

export { pseudoVocabulary }
