// Who validates the review under way: the user or the AI. Closed by default: only a slice review
// with no waiting point is validated by the AI, and only under a light supervision (every point
// released by a fix or an added test, no blocking point) or a minimal one (every point treated).
// Pure functions: no access to the disk, git or the environment.

import { escapeRegExp, FIXED_NAMES } from './common.mjs'
import { hasIntegrationBranch, isEpicHeader } from './integration.mjs'
import { workItemVocabulary } from './language.mjs'
import { isTreatment, parseReviewPoints, postponedPoints } from './review-points.mjs'
import { currentReviewScope, reviewTitleScope } from './review-sections.mjs'
import { sliceState, WORK_ITEM_REVIEW } from './slices.mjs'
import { perVocabulary } from './vocabulary.mjs'

// What is read with a vocabulary in the treatments: `releasing`, only these treatments release a point
// to discuss; case ignored, the keyword must end the word.
const termsOf = perVocabulary((vocabulary) => {
  const { treatments } = vocabulary.review
  return {
    releasing: new RegExp(`^(?:${[treatments.fixed, treatments.testAdded].map(escapeRegExp).join('|')})(?!\\p{L})`, 'iu'),
  }
})

// A scope written canonically (`tranche 2`, `chantier`, `ensemble`, see reviewTitleScope) as
// { kind: 'slice', number } | { kind: 'workItem' } | { kind: 'overall' }.
function scopeOf(written, vocabulary) {
  const { scopes } = vocabulary.review
  if (written === scopes.workItem) return { kind: 'workItem' }
  if (written === scopes.overall) return { kind: 'overall' }
  return { kind: 'slice', number: Number(written.slice(scopes.slice.length).trim()) }
}

// What a review section title says about its scope (see scopeOf), or null for a title that is not
// a well-formed review title: the titles are read like set-reviewed reads them (reviewTitleScope).
function sectionScope(title, vocabulary) {
  const read = reviewTitleScope(title, vocabulary)
  return read?.scope ? scopeOf(read.scope, vocabulary) : null
}

// The scope under review of a work item, like sectionScope (never null), read like set-reviewed
// reads it (currentReviewScope); `single` marks a work item with a single slice, whose review has
// the work item scope.
function currentScope(workItem, vocabulary) {
  return { ...scopeOf(currentReviewScope(workItem), vocabulary), single: sliceState(workItem).model !== 'sliced' }
}

const isReleasing = (treatment, vocabulary) => termsOf(vocabulary).releasing.test(String(treatment ?? '').normalize('NFC').trim())

const sameScope = (left, right) => left.kind === right.kind && left.number === right.number

// The title model of a review section of the scope under review.
function titleModel(scope, vocabulary) {
  return `${vocabulary.review.heading} N : ${writtenScope(scope, vocabulary)} : <date>`
}

function writtenScope(scope, vocabulary) {
  const { scopes } = vocabulary.review
  if (scope.kind === 'slice') return `${scopes.slice} ${scope.number}`
  return scope.kind === 'workItem' ? scopes.workItem : scopes.overall
}

// The scope as review-ids gives it, a code that is the same in every language (`slice 2`,
// `work-item`; not the label review.md writes), or null for a work item with a single slice and for
// the overall review of an EPIC.
function scopeCode(scope) {
  if (scope.single || scope.kind === 'overall') return null
  return scope.kind === 'slice' ? `slice ${scope.number}` : WORK_ITEM_REVIEW
}

// The newest slice a review section can belong to: the current one, the last of the plan for
// the review of the whole work item, 1 for a work item with a single slice or an EPIC.
function currentSliceNumber(scope, data) {
  if (scope.kind === 'slice') return scope.number
  if (scope.kind === 'workItem' && !scope.single) return Number(data.last_slice) || Infinity
  return 1
}

// Whether a section of another scope than the one under review cannot belong to this review: a scope
// that does not exist for it (future slice, work item review outside the review of the work item,
// any other scope for a work item with a single slice or the overall review of an EPIC), or one
// placed after the first section of the scope under review. Earlier slices before the work item
// review are normal.
function isImpossibleSection(sectionOf, scope, sliceNumber, afterCurrent) {
  if (afterCurrent) return true
  if (scope.single || scope.kind === 'overall') return true
  // Never called for the scope under review: only an earlier slice can belong to another scope.
  if (sectionOf.kind !== 'slice') return true
  return sectionOf.number > sliceNumber
}

// Why a point of the scope under review waits under a light supervision (and a full one), or null.
function strictReason(id, treatment, vocabulary) {
  const { treatments } = vocabulary.review
  if (id.startsWith('RB')) return 'bloquant de la portée : toujours validé par l’utilisateur'
  if (isReleasing(treatment, vocabulary)) return null
  return treatment ? `traitement « ${treatment} » : seuls « ${treatments.fixed} » et « ${treatments.testAdded} » libèrent un point` : 'sans traitement'
}

// Under a minimal supervision the AI settles every point, blocking ones included: only a point of
// the scope without a recognised treatment waits.
function minimalReason(treatment, vocabulary) {
  if (isTreatment(treatment, vocabulary)) return null
  return treatment ? `traitement « ${treatment} » non reconnu` : 'sans traitement'
}

// Why a postponement to a slice already reached, never taken up, waits; null otherwise. `postponed`
// maps the id of each point to take up again to the slice it targets (see postponedPoints).
function overdueReason(id, postponed) {
  return postponed.has(id) ? `reporté vers tranche ${postponed.get(id)}, non repris` : null
}

// Waiting points, in file order: { id, section, reason }, what keeps the AI from validating: they wait
// for the user, except under a minimal supervision where the AI settles them. `id` is null for what is not
// a point read in a table of the scope: a `## ` title that is not a review title, a section of an
// impossible scope or placed after the review under way, and, in the scope, a near-miss table title,
// a point row outside a table or a row that is not a point.
function waitingPoints(parsed, scope, sliceNumber, supervision, vocabulary) {
  const { tables } = vocabulary.review
  const entries = []
  const postponed = new Map(postponedPoints(parsed, writtenScope(scope, vocabulary), vocabulary).map((point) => [point.id, point.slice]))
  const lastOccurrence = new Map()
  const firstCurrent = parsed.sections.findIndex((section) => {
    const sectionOf = sectionScope(section.title, vocabulary)
    return sectionOf !== null && sameScope(sectionOf, scope)
  })
  parsed.sections.forEach((section, sectionIndex) => {
    const sectionOf = sectionScope(section.title, vocabulary)
    if (!sectionOf) {
      entries.push({ key: [sectionIndex, 0], id: null, section: section.title, reason: `« ${section.title} » n’est pas un titre de revue reconnu (« ${titleModel(scope, vocabulary)} »)` })
    }
    const inScope = sectionOf !== null && sameScope(sectionOf, scope)
    if (sectionOf && !inScope && isImpossibleSection(sectionOf, scope, sliceNumber, firstCurrent >= 0 && sectionIndex > firstCurrent)) {
      entries.push({ key: [sectionIndex, 0], id: null, section: section.title, reason: `« ${section.title} » : portée impossible ou placée après la revue en cours, elle n’est pas lue comme telle` })
    }
    if (inScope) {
      for (const { title, line } of section.nearTables) {
        entries.push({ key: [sectionIndex, line], id: null, section: section.title, reason: `titre « ### ${title} » ni « ${tables.blocking} » ni « ${tables.discuss} » : ses points ne sont pas lus` })
      }
      for (const { point, line } of section.strays) {
        entries.push({ key: [sectionIndex, line], id: null, section: section.title, reason: `« ${point} » : ligne de point hors d’un tableau « ${tables.blocking} » ou « ${tables.discuss} », non lue` })
      }
    }
    for (const row of section.rows) {
      if (!row.id) {
        if (inScope) {
          entries.push({ key: [sectionIndex, row.line], id: null, section: section.title, reason: `« ${row.point} » n’est pas un point lisible` })
        }
        continue
      }
      lastOccurrence.set(row.id, { row, section: section.title, sectionIndex, inScope })
    }
  })
  for (const [id, { row, section, sectionIndex, inScope }] of lastOccurrence) {
    const treatment = row.treatment.trim()
    let reason
    if (!inScope) {
      reason = overdueReason(id, postponed)
    } else if (supervision === 'minimal') {
      reason = minimalReason(treatment, vocabulary) ?? overdueReason(id, postponed)
    } else {
      reason = strictReason(id, treatment, vocabulary)
    }
    if (reason) {
      entries.push({ key: [sectionIndex, row.line], id, section, reason })
    }
  }
  return entries.sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1]).map(({ id, section, reason }) => ({ id, section, reason }))
}

// Who validates the review of the scope under way. `workItem` gives `spec`, `plan` and `reviewText`
// (review.md or null); `supervision` and `supervisionProblem` are those `resolveSupervision` gives;
// `reviewState` is the state of a recorded review ('current' or 'stale', see reviewState in review.mjs).
// { scope (a code, the same in every language, or null, see scopeCode), reviewCount, waiting,
// validation ('ai', 'user' or null), validationReason }. A null validation is never a validation by
// the AI.
export function reviewValidation({ workItem, supervision, supervisionProblem, reviewState = null }) {
  const data = workItem?.spec?.data
  const empty = { scope: null, reviewCount: 0, waiting: [], validation: null }
  const none = (validationReason, rest = {}) => ({ ...empty, ...rest, validation: null, validationReason })
  if (!data) {
    return none('hors d’une revue : aucune spec')
  }
  if (data.status !== 'signed') {
    return none('hors d’une revue : spec non signée')
  }
  // A recorded review that became stale is redone: it goes on below, and its scope (the work item, or
  // a single slice) always goes to the user.
  if (data.reviewed_commit && reviewState !== 'stale') {
    return none('hors d’une revue : revue déjà enregistrée et à jour (reviewed_commit présent)')
  }
  if (isEpicHeader(data) && !hasIntegrationBranch(data)) {
    return none('hors d’une revue : EPIC sans branche d’intégration')
  }
  // A valid spec keeps its level with an invalid configuration (ADR 0064): only a missing level stops here.
  if (supervisionProblem && !supervision) {
    return none(`niveau de supervision invalide : ${supervisionProblem}`)
  }
  // A stale recorded review: the code since the reviewed commit was read by nobody, whatever the
  // number of reviews already recorded for the scope (RD36).
  const staleSuffix = data.reviewed_commit ? ` ; revue enregistrée devenue obsolète : le code depuis ${String(data.reviewed_commit).slice(0, 7)} n’est pas relu, relancer une revue` : ''
  const problemSuffix = `${staleSuffix}${supervisionProblem ? ` (configuration invalide, niveau de la spec conservé : ${supervisionProblem})` : ''}`
  const vocabulary = workItemVocabulary(data)
  const scope = currentScope(workItem, vocabulary)
  const parsed = parseReviewPoints(workItem.reviewText ?? '', vocabulary)
  const reviewCount = parsed.sections.filter((section) => {
    const sectionOf = sectionScope(section.title, vocabulary)
    return sectionOf && sameScope(sectionOf, scope)
  }).length
  const base = { scope: scopeCode(scope), reviewCount }
  const waiting = waitingPoints(parsed, scope, currentSliceNumber(scope, data), supervision, vocabulary)
  if (reviewCount === 0) {
    // No review of the scope: a section that cannot be read as any review still sends to the user.
    const unreadable = waiting.filter((entry) => entry.id === null)
    if (unreadable.length > 0) {
      const titles = [...new Set(unreadable.map((entry) => `« ${entry.section} »`))].join(', ')
      return { ...base, waiting, validation: 'user', validationReason: `aucune revue de la portée en cours, mais section(s) non lue(s) comme revue : ${titles}${problemSuffix}` }
    }
    return none(`aucune revue de la portée en cours (${writtenScope(scope, vocabulary)}${scope.single ? ', chantier à tranche unique' : ''}) consignée dans ${FIXED_NAMES.review}${problemSuffix}`, { ...base, waiting })
  }
  const result = (validation, validationReason) => ({ ...base, waiting, validation, validationReason: `${validationReason}${problemSuffix}` })
  if (isEpicHeader(data)) {
    return result('user', 'revue d’ensemble d’un EPIC : validée par l’utilisateur')
  }
  if (scope.kind !== 'slice') {
    return result('user', scope.single ? 'chantier à tranche unique : validé par l’utilisateur' : 'revue du chantier : validée par l’utilisateur')
  }
  if (supervision === 'light' || supervision === 'minimal') {
    return waiting.length === 0
      ? result('ai', `supervision ${supervision} et aucun point n’attend l’utilisateur`)
      : result('user', supervision === 'minimal'
        ? `supervision ${supervision}, mais ${waiting.length} élément(s) de ${FIXED_NAMES.review} restent à régler avant la validation`
        : `supervision ${supervision}, mais ${waiting.length} point(s) attendent l’utilisateur`)
  }
  if (supervision === 'full') {
    return result('user', 'supervision full : validée par l’utilisateur')
  }
  return result(null, 'niveau de supervision inconnu : aucune validation par l’IA')
}
