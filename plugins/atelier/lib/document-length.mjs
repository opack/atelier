// Length of the documents of a work item: the word count, the limit of each document and the warnings of
// `atelier commit-docs`. Pure functions: the disk is read by cli/commit-docs.mjs.

import { FIXED_NAMES, parseFrontMatter } from './common.mjs'
import { isEpicHeader } from './integration.mjs'
import { CLOSED_STATUSES } from './relations.mjs'

// In words: 30 % less than the median of the document over the closed work items, rounded to the nearest
// fifty (the decisions.md of FIX-163 gives the measure). Fixed numbers: a document is judged alone.
export const WORD_LIMITS = Object.freeze({
  [FIXED_NAMES.spec]: 1200,
  [FIXED_NAMES.plan]: 450,
  [FIXED_NAMES.decisions]: 850,
  [FIXED_NAMES.review]: 600,
  [FIXED_NAMES.report]: 650,
})

// Text without its HTML comments; the line breaks inside them are kept, so that line `n` of the result
// is line `n` of the original.
export function hideComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, (comment) => comment.replace(/[^\n]/g, ''))
}

const LETTER_OR_DIGIT_PATTERN = /[\p{L}\p{N}]/u

// Words of a document, without its front matter nor its comments: the runs between spaces that hold a
// letter or a digit, of any script. Punctuation standing alone (`|`, `-`, `##`, `:`) is not one.
export function countWords(text) {
  const runs = hideComments(parseFrontMatter(text).body).split(/\s+/)
  return runs.filter((run) => LETTER_OR_DIGIT_PATTERN.test(run)).length
}

// Lines to print for the documents ({ name, text }, names among those of WORD_LIMITS) longer than their
// limit, given the header of the spec: one per document, then what to do. A closed work item is never
// warned about, nor the plan of an EPIC, written once (ADR 0030).
export function lengthWarnings(documents, specData) {
  if (CLOSED_STATUSES.includes(specData.status)) return []
  const warnings = documents
    .filter(({ name }) => !(isEpicHeader(specData) && name === FIXED_NAMES.plan))
    .map(({ name, text }) => ({ name, words: countWords(text), limit: WORD_LIMITS[name] }))
    .filter(({ words, limit }) => words > limit)
    .map(({ name, words, limit }) => `Avertissement : ${name} fait ${words} mots, au-dessus de son seuil de ${limit} (hors en-tête et commentaires).`)
  if (warnings.length === 0) return []
  return [...warnings, 'Conduite à tenir : ne retirer que ce qui recopie un autre document (un renvoi d’une ligne suffit), jamais une décision, un point de relecture, une preuve ou un amendement ; sinon, justifier le dépassement au bilan, une ligne par document. Une spec signée ne se raccourcit pas : elle se justifie.']
}
