// Review sections of review.md: the scope each `## Revue …` title carries, whether the scope
// under review has its section, HTML comments and code blocks never closed, and, for a stale
// review, the sections that may review a commit later than the recorded `reviewed_commit`.
// Pure functions: no access to the disk, git or the environment.

import { escapeRegExp, isRealDate, unclosedBlockProblems, FIXED_NAMES } from './common.mjs'
import { hasIntegrationBranch } from './integration.mjs'
import { workItemVocabulary } from './language.mjs'
import { parseReviewPoints } from './review-points.mjs'
import { sliceState, WORK_ITEM_REVIEW } from './slices.mjs'
import { VOCABULARIES, VOCABULARY, perVocabulary } from './vocabulary.mjs'

// What is read with a vocabulary in the titles of the review sections:
// - `titleForm`: the form of a review section title, as the messages show it;
// - `reviewTitle`: a level-2 title is a review title when its first word is exactly the heading word:
//   `## Revues …` is not one, `## Revue de code` is one (and malformed);
// - `wellFormedTitle`: `Revue[ N] : <scope>[ : <date>]`, scope `tranche N`, `chantier` or `ensemble`,
//   the space before a colon being optional;
// - `foreignTitle`: in another language than French, a French review title, refused; null in French.
const termsOf = perVocabulary((vocabulary) => {
  const { heading, scopes } = vocabulary.review
  const headingPattern = (word) => new RegExp(`^${escapeRegExp(word)}(?![\\p{L}\\p{N}_])`, 'u')
  return {
    titleForm: `## ${heading} N : <portée> : <date>`,
    reviewTitle: headingPattern(heading),
    wellFormedTitle: new RegExp(
      `^${escapeRegExp(heading)}(?:\\s+[1-9]\\d*)?\\s*:\\s*(?:${escapeRegExp(scopes.slice)}\\s+([1-9]\\d*)|(${escapeRegExp(scopes.workItem)}|${escapeRegExp(scopes.overall)}))(?:\\s*:\\s*(\\S+))?$`,
      'u',
    ),
    foreignTitle: vocabulary === VOCABULARIES.fr ? null : headingPattern(VOCABULARIES.fr.review.heading),
  }
})

// The scope of a review section title, written canonically in the language of the review (`tranche 2`,
// `chantier`, `ensemble`); null when the title is not a review title of that language,
// `{ malformed: true }` when its scope is absent or malformed, its date is not a real YYYY-MM-DD
// date, or text follows the date.
export function reviewTitleScope(title, vocabulary = VOCABULARY) {
  const { reviewTitle, wellFormedTitle } = termsOf(vocabulary)
  if (!reviewTitle.test(title)) {
    return null
  }
  const match = wellFormedTitle.exec(title)
  if (!match || (match[3] !== undefined && !isRealDate(match[3]))) {
    return { malformed: true }
  }
  return { scope: match[1] ? `${vocabulary.review.scopes.slice} ${Number(match[1])}` : match[2] }
}

// The scope under review, as the titles of review.md write it in the language of the work item:
// `tranche N` during slice N of a work item with several slices, `ensemble` for the overall review
// of an EPIC with an integration branch, `chantier` otherwise (review of the whole work item, whose
// `slice` header value is WORK_ITEM_REVIEW in every language; work item with a single slice).
export function currentReviewScope(workItem) {
  const { scopes } = workItemVocabulary(workItem.spec.data).review
  if (hasIntegrationBranch(workItem.spec.data)) {
    return scopes.overall
  }
  const { model, slice } = sliceState(workItem)
  return model === 'sliced' && slice !== WORK_ITEM_REVIEW ? `${scopes.slice} ${slice}` : scopes.workItem
}

// Why the review cannot be recorded for want of a section of the scope under review in
// `workItem.reviewText` (working copy of review.md, null when absent), or null. An HTML comment or
// a code block never closed is refused first (it hides the rest of the file). A malformed review
// title (see reviewTitleScope), or a French one in a review of another language, is refused then,
// whatever the scope under review; the other level-2 titles, and titles in a code block or an HTML
// comment, are ignored. The caller adds the « review not recorded » prefix.
export function reviewSectionRefusal(workItem) {
  const unclosed = unclosedBlockProblems(workItem.reviewText ?? '', `la fin de ${FIXED_NAMES.review}`)
  if (unclosed.length) {
    return `${FIXED_NAMES.review} a un bloc non refermé :\n${unclosed.map((problem) => `- ${problem}`).join('\n')}`
  }
  const vocabulary = workItemVocabulary(workItem.spec.data)
  const { scopes, heading } = vocabulary.review
  const { titleForm, foreignTitle } = termsOf(vocabulary)
  const titles = parseReviewPoints(workItem.reviewText ?? '', vocabulary).sections.map((section) => section.title)
  const read = titles.map((title) => ({ title, foreign: Boolean(foreignTitle?.test(title)), ...reviewTitleScope(title, vocabulary) }))
  const malformed = read.filter((entry) => entry.malformed || entry.foreign)
  const scope = currentReviewScope(workItem)
  const expected = `## ${heading} N : ${scope} : <date>`
  if (malformed.length) {
    const cited = malformed.map(({ title }) => `- « ## ${title} »`).join('\n')
    const forScope = malformed.some((entry) => entry.foreign) ? `\nTitre attendu pour la portée en cours : « ${expected} ».` : ''
    return `${FIXED_NAMES.review} a des titres de revue mal formés (portée absente ou mal formée, date qui n’est pas AAAA-MM-JJ, ou texte après la date) :\n${cited}\nForme attendue : « ${titleForm} » (portée : ${scopes.slice} N, ${scopes.workItem} ou ${scopes.overall} ; numéro et date facultatifs, date AAAA-MM-JJ).${forScope}`
  }
  if (read.some((entry) => entry.scope === scope)) {
    return null
  }
  return `${FIXED_NAMES.review} n’a aucune section de revue pour la portée « ${scope} » (titre « ${expected} »). Fais relire le code par reviewer avec /atelier:review, qui écrit la section.`
}

const COMMIT_HASH = /^[0-9a-f]{4,40}$/i

// The commits (full or abbreviated hashes only) that the sections of the scope under review say
// they reviewed, when the review of the work item recorded (`reviewed_commit`) has to be renewed by
// a later section: null when no check applies (no review recorded, HEAD is the recorded commit, or
// the scope under review is a slice).
export function laterSectionCandidates(workItem, head) {
  const reviewed = workItem.spec?.data.reviewed_commit
  const scope = currentReviewScope(workItem)
  const vocabulary = workItemVocabulary(workItem.spec.data)
  if (!reviewed || reviewed === head || scope.startsWith(vocabulary.review.scopes.slice)) {
    return null
  }
  return parseReviewPoints(workItem.reviewText ?? '', vocabulary).sections
    .filter((section) => reviewTitleScope(section.title, vocabulary)?.scope === scope)
    .map((section) => section.commit)
    .filter((commit) => commit && COMMIT_HASH.test(commit))
}

// Whether one of the candidates (full or abbreviated hashes) is one of the `hashes` (full hashes,
// the commits after the recorded one): a candidate is the hash or a prefix of it.
export function anyCandidateIn(candidates, hashes) {
  const lower = hashes.map((hash) => hash.trim().toLowerCase())
  return candidates.some((candidate) => lower.some((hash) => hash.startsWith(candidate.toLowerCase())))
}

// Why the review cannot be recorded again when no section of the scope under review reviews a
// commit later than the recorded `reviewed_commit` (see laterSectionCandidates). The caller adds
// the « review not recorded » prefix.
export function noLaterSectionRefusal(workItem) {
  const scope = currentReviewScope(workItem)
  const reviewed = workItem.spec.data.reviewed_commit
  const { reviewedCommit } = workItemVocabulary(workItem.spec.data).review
  return `la revue enregistrée (reviewed_commit : ${reviewed.slice(0, 7)}) date d’avant des commits ultérieurs, et ${FIXED_NAMES.review} n’a aucune nouvelle section « ${scope} » dont le commit revu leur soit postérieur. Fais relire le code par reviewer avec /atelier:review ; le commit à écrire dans « - ${reviewedCommit} : » est le champ head de \`atelier status --json\`.`
}
