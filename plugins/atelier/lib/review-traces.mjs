// Traces of the reviewers' passes (spec-critic, test-reviewer, overfit-checker) written in the spec
// header by `atelier record-review`. Pure functions: the disk is read and written by cli/review-traces.mjs.

import { FIXED_NAMES } from './common.mjs'
import { sliceState, WORK_ITEM_REVIEW } from './slices.mjs'
import { testDrivenPhase } from './tdd.mjs'
import { VOCABULARY } from './vocabulary.mjs'

// Header fields of the traces, written only by the atelier command.
export const REVIEW_TRACE_FIELDS = ['spec_reviewed_at', 'tests_reviewed_at', 'overfit_checked_at', 'adrs_reviewed']

// The header field holding the date of each reviewer's pass.
const REVIEWER_FIELDS = {
  'spec-critic': 'spec_reviewed_at',
  'test-reviewer': 'tests_reviewed_at',
  'overfit-checker': 'overfit_checked_at',
}

export const REVIEWERS = Object.keys(REVIEWER_FIELDS)

// The ADR numbers of the `adrs_reviewed` header value ("0035, 0036"), without duplicates.
export function parseReviewedAdrs(value) {
  return [...new Set(String(value ?? '').split(/[,\s]+/).filter(Boolean))]
}

// The traces of a spec header, as `atelier status --json` shows them.
export function reviewTraces(data) {
  return {
    spec: traceValue(data, 'spec-critic'),
    tests: traceValue(data, 'test-reviewer'),
    overfit: traceValue(data, 'overfit-checker'),
    adrs: parseReviewedAdrs(data.adrs_reviewed),
  }
}

// The recorded value of `reviewer`'s trace, or null when absent or blank.
function traceValue(data, reviewer) {
  return hasTrace(data, reviewer) ? data[REVIEWER_FIELDS[reviewer]] : null
}

// Whether the header holds the trace of `reviewer`'s pass: the single predicate of « trace present »
// (a blank value counts as absent). Whatever the type and the date of the trace: only its presence counts.
export function hasTrace(data, reviewer) {
  return Boolean(String(data[REVIEWER_FIELDS[reviewer]] ?? '').trim())
}

// Why `atelier record-review <reviewer> [--adr NNNN]` cannot record now, or null. `adrExists`: the
// proposed ADR named by `--adr` is in the adr folder of the work item (only read when `adr` is given).
export function recordReviewRefusal(workItem, reviewer, { adr = null, adrExists = false } = {}) {
  if (!REVIEWERS.includes(reviewer)) {
    return `relecteur « ${reviewer ?? ''} » inconnu ou absent (attendu : ${REVIEWERS.join(', ')}).`
  }
  if (adr !== null) {
    if (reviewer !== 'spec-critic') {
      return '« --adr » ne s’emploie qu’avec spec-critic.'
    }
    return adrExists ? null : `l’${VOCABULARY.adr.term} ${adr} n’est pas proposé, ou l’est plusieurs fois (un seul fichier ${adr}-*.md attendu), dans le dossier du chantier ${workItem.id}.`
  }
  if (reviewer !== 'spec-critic' && workItem.spec.data.status !== 'signed') {
    return `${reviewer} relit les tests ou l’implémentation d’une spec signée : la spec de ${workItem.id} n’est pas signée (brouillon, close ou abandonnée).`
  }
  const phase = testDrivenPhase(workItem)
  if (reviewer === 'spec-critic') {
    return (workItem.spec.data.status || 'draft') === 'draft' ? null : `la spec de ${workItem.id} est déjà signée : spec-critic relit une spec en brouillon (seul un ${VOCABULARY.adr.term} proposé se relit après la signature : --adr NNNN).`
  }
  if (reviewer === 'test-reviewer') {
    return phase === 'writing-tests' ? null : 'test-reviewer relit les tests pendant leur écriture : ce chantier n’est pas en phase « tests d’abord ».'
  }
  return phase === 'implementing' ? null : 'overfit-checker relit l’implémentation d’une tranche TDD dont les tests sont figés : ce chantier n’est pas en phase d’implémentation.'
}

// The header values to write for the pass of `reviewer` on `date`.
export function recordReviewValues(data, reviewer, { adr = null, date }) {
  if (adr !== null) {
    return { adrs_reviewed: parseReviewedAdrs([data.adrs_reviewed, adr].join(' ')).join(', ') }
  }
  return { [REVIEWER_FIELDS[reviewer]]: date }
}

// Why a draft cannot be signed for want of the `spec-critic` trace (`spec_reviewed_at`), or null.
// Whatever the type and the date of the trace: only its presence counts.
export function signTraceRefusal(workItem) {
  if (hasTrace(workItem.spec.data, 'spec-critic')) return null
  return `Signature refusée : la spec de ${workItem.id} n’a pas été relue par spec-critic (aucune trace ${REVIEWER_FIELDS['spec-critic']} dans l’en-tête). Fais relire la spec par spec-critic avec /atelier:sign, qui signe après la relecture.`
}

// Why the proposed ADR `number` cannot be accepted for want of its `spec-critic` pass in ADR mode (its
// number in `adrs_reviewed`), or null. Whatever the supervision level or a bypass: only the presence of
// the number counts.
export function adrTraceRefusal(workItem, number) {
  if (parseReviewedAdrs(workItem.spec.data.adrs_reviewed).includes(number)) return null
  return `${VOCABULARY.adr.term} ${number} non accepté : il n’a pas été relu par spec-critic en mode ADR (numéro absent de adrs_reviewed dans l’en-tête de la spec de ${workItem.id}). Fais-le relire avec /atelier:${FIXED_NAMES.adr}, qui accepte après la relecture.`
}

// Header values erasing the traces of the tests and of the overfitting check: they belong to one
// slice, the trace of the spec stays.
export const ERASED_TEST_TRACES = { [REVIEWER_FIELDS['test-reviewer']]: '', [REVIEWER_FIELDS['overfit-checker']]: '' }

// Why the tests cannot be frozen for want of the `test-reviewer` trace (`tests_reviewed_at`), or null.
// Whatever the supervision level or a bypass: only the presence of the trace counts.
export function freezeTraceRefusal(workItem) {
  if (hasTrace(workItem.spec.data, 'test-reviewer')) return null
  return `les tests de ${workItem.id} n’ont pas été relus par test-reviewer (aucune trace ${REVIEWER_FIELDS['test-reviewer']} dans l’en-tête). Fais relire les tests par test-reviewer avec /atelier:write-tests, qui fige après la relecture.`
}

// Why the review of a slice in TDD cannot be recorded for want of the `overfit-checker` trace
// (`overfit_checked_at`), or null. `testDriven`: the effective TDD of the slice. Not required outside
// TDD, nor in the review of the whole work item. Whatever the supervision level or a bypass: only the
// presence of the trace counts. The caller adds the « review not recorded » prefix.
export function reviewTraceRefusal(workItem, testDriven) {
  if (!testDriven) return null
  const { slice } = sliceState(workItem)
  if (slice === WORK_ITEM_REVIEW) return null
  if (hasTrace(workItem.spec.data, 'overfit-checker')) return null
  const target = slice === null ? workItem.id : `la tranche ${slice} de ${workItem.id}`
  return `l’implémentation de ${target} n’a pas été vérifiée par overfit-checker (aucune trace ${REVIEWER_FIELDS['overfit-checker']} dans l’en-tête). Fais-la vérifier par overfit-checker avec /atelier:build, qui enregistre la vérification.`
}
