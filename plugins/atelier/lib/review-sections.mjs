// Review sections of review.md: the scope each `## Revue …` title carries, whether the scope
// under review has its section, HTML comments and code blocks never closed, and, for a stale
// review, the sections that may review a commit later than the recorded `reviewed_commit`.
// Pure functions: no access to the disk, git or the environment.

import { escapeRegExp, isRealDate, unclosedBlockProblems, FIXED_NAMES } from './common.mjs'
import { hasIntegrationBranch } from './integration.mjs'
import { parseReviewPoints } from './review-points.mjs'
import { sliceState, WORK_ITEM_REVIEW } from './slices.mjs'
import { VOCABULARY } from './vocabulary.mjs'

const REVIEW = VOCABULARY.review
const SCOPES = REVIEW.scopes

// The form of a review section title, as the messages show it.
export const REVIEW_TITLE_FORM = `## ${REVIEW.heading} N : <portée> : <date>`

const HEADING = escapeRegExp(REVIEW.heading)

// A level-2 title is a review title when its first word is exactly the heading word: `## Revues …`
// is not one, `## Revue de code` is one (and malformed).
const REVIEW_TITLE = new RegExp(`^${HEADING}(?![\\p{L}\\p{N}_])`, 'u')

// `Revue[ N] : <scope>[ : <date>]`, scope `tranche N`, `chantier` or `ensemble`.
const WELL_FORMED_TITLE = new RegExp(
  `^${HEADING}(?:\\s+[1-9]\\d*)?\\s*:\\s*(?:${escapeRegExp(SCOPES.slice)}\\s+([1-9]\\d*)|(${escapeRegExp(SCOPES.workItem)}|${escapeRegExp(SCOPES.overall)}))(?:\\s*:\\s*(\\S+))?$`,
  'u',
)

// The scope of a review section title, written canonically (`tranche 2`, `chantier`, `ensemble`);
// null when the title is not a review title, `{ malformed: true }` when its scope is absent or
// malformed, its date is not a real YYYY-MM-DD date, or text follows the date.
export function reviewTitleScope(title) {
  if (!REVIEW_TITLE.test(title)) {
    return null
  }
  const match = WELL_FORMED_TITLE.exec(title)
  if (!match || (match[3] !== undefined && !isRealDate(match[3]))) {
    return { malformed: true }
  }
  return { scope: match[1] ? `${SCOPES.slice} ${Number(match[1])}` : match[2] }
}

// The scope under review: `tranche N` during slice N of a work item with several slices,
// `ensemble` for the overall review of an EPIC with an integration branch, `chantier` otherwise
// (review of the whole work item, work item with a single slice).
export function currentReviewScope(workItem) {
  if (hasIntegrationBranch(workItem.spec.data)) {
    return SCOPES.overall
  }
  const { model, slice } = sliceState(workItem)
  return model === 'sliced' && slice !== WORK_ITEM_REVIEW ? `${SCOPES.slice} ${slice}` : SCOPES.workItem
}

// Why the review cannot be recorded for want of a section of the scope under review in
// `workItem.reviewText` (working copy of review.md, null when absent), or null. An HTML comment or
// a code block never closed is refused first (it hides the rest of the file). A malformed review
// title (see reviewTitleScope) is refused then, whatever the scope under review; the other
// level-2 titles, and titles in a code block or an HTML comment, are ignored. The caller adds the
// « review not recorded » prefix.
export function reviewSectionRefusal(workItem) {
  const unclosed = unclosedBlockProblems(workItem.reviewText ?? '', `la fin de ${FIXED_NAMES.review}`)
  if (unclosed.length) {
    return `${FIXED_NAMES.review} a un bloc non refermé :\n${unclosed.map((problem) => `- ${problem}`).join('\n')}`
  }
  const titles = parseReviewPoints(workItem.reviewText ?? '').sections.map((section) => section.title)
  const read = titles.map((title) => ({ title, ...reviewTitleScope(title) })).filter((entry) => entry.malformed || entry.scope)
  const malformed = read.filter((entry) => entry.malformed)
  const scopes = `${SCOPES.slice} N, ${SCOPES.workItem} ou ${SCOPES.overall}`
  if (malformed.length) {
    const cited = malformed.map(({ title }) => `- « ## ${title} »`).join('\n')
    return `${FIXED_NAMES.review} a des titres de revue mal formés (portée absente ou mal formée, date qui n’est pas AAAA-MM-JJ, ou texte après la date) :\n${cited}\nForme attendue : « ${REVIEW_TITLE_FORM} » (portée : ${scopes} ; numéro et date facultatifs, date AAAA-MM-JJ).`
  }
  const scope = currentReviewScope(workItem)
  if (read.some((entry) => entry.scope === scope)) {
    return null
  }
  return `${FIXED_NAMES.review} n’a aucune section de revue pour la portée « ${scope} » (titre « ## ${REVIEW.heading} N : ${scope} : <date> »). Fais relire le code par reviewer avec /atelier:review, qui écrit la section.`
}

const COMMIT_HASH = /^[0-9a-f]{4,40}$/i

// The commits (full or abbreviated hashes only) that the sections of the scope under review say
// they reviewed, when the review of the work item recorded (`reviewed_commit`) has to be renewed by
// a later section: null when no check applies (no review recorded, HEAD is the recorded commit, or
// the scope under review is a slice).
export function laterSectionCandidates(workItem, head) {
  const reviewed = workItem.spec?.data.reviewed_commit
  const scope = currentReviewScope(workItem)
  if (!reviewed || reviewed === head || scope.startsWith(SCOPES.slice)) {
    return null
  }
  return parseReviewPoints(workItem.reviewText ?? '').sections
    .filter((section) => reviewTitleScope(section.title)?.scope === scope)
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
  return `la revue enregistrée (reviewed_commit : ${reviewed.slice(0, 7)}) date d’avant des commits ultérieurs, et ${FIXED_NAMES.review} n’a aucune nouvelle section « ${scope} » dont le commit revu leur soit postérieur. Fais relire le code par reviewer avec /atelier:review ; le commit à écrire dans « - ${REVIEW.reviewedCommit} : » est le champ head de \`atelier status --json\`.`
}
