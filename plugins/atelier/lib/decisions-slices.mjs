// The slices without TDD that change code, third category of the dossier of decisions: where each
// slice starts and ends, the reason the plan gives, and their entries, with those of the test lines
// they lost (second category). Pure functions: the history of spec.md and the files changed are read
// by cli/decisions.mjs.

import { FIXED_NAMES } from './common.mjs'
import { CATEGORY } from './decisions-entries.mjs'
import { lostFilesReason } from './decisions-frozen-tests.mjs'
import { planForm } from './slices-plan.mjs'
import { planSlices, WORK_ITEM_REVIEW } from './slices.mjs'
import { effectiveTdd } from './tdd.mjs'
import { VOCABULARY } from './vocabulary.mjs'

// The last version of each slice and of the review of the work item in `headers`, the front matter
// of each version of spec.md, the most recent first; and the numbers of the slices.
function lastVersions(headers) {
  const last = new Map()
  for (const data of headers) {
    const written = String(data.slice ?? '').trim()
    const scope = written === WORK_ITEM_REVIEW ? WORK_ITEM_REVIEW : Number(written || 1)
    if (!last.has(scope)) {
      last.set(scope, data)
    }
  }
  return { last, numbers: [...last.keys()].filter(Number.isInteger).sort((a, b) => a - b) }
}

const withoutTdd = (data) => effectiveTdd({ spec: { data } }) === 'no'

// The start of the review of the work item when it follows a last slice without TDD (see
// lastVersions), null when the header does not give it; undefined without such a review.
export function workItemReviewStart(headers) {
  const { last, numbers } = lastVersions(headers)
  const review = last.get(WORK_ITEM_REVIEW)
  return review && numbers.length && withoutTdd(last.get(numbers.at(-1))) ? review.slice_base || null : undefined
}

// The slices that ended without TDD, or are in progress without it, as { number, start, end }.
// The last version of a slice (see lastVersions) tells the TDD it followed and its start
// (`slice_base`). A slice ends at the start of the next one, or at HEAD. A bound is null when the
// header does not give it, and `start` is undefined for the first slice, which starts at the base of
// the work item.
export function slicesWithoutTdd(headers) {
  const { last, numbers } = lastVersions(headers)
  return numbers.flatMap((number, index) => {
    const data = last.get(number)
    if (!withoutTdd(data)) {
      return []
    }
    const next = last.get(numbers[index + 1] ?? WORK_ITEM_REVIEW)
    return [{ number, start: number === 1 ? undefined : data.slice_base || null, end: next ? next.slice_base || null : 'HEAD' }]
  })
}

// For a history of spec.md cut by a shallow clone: the slices the plan declares without TDD that
// ended before every version left, as { number, unknown, lost } (see sliceRecords): what they
// changed cannot be known.
export function slicesBeforeHistory(headers, planText, vocabulary = VOCABULARY) {
  const first = lastVersions(headers).numbers[0] ?? Infinity
  return planSlices(planText, vocabulary)
    .filter(({ number, tdd }) => tdd === 'no' && number < first)
    .map(({ number }) => ({ number, unknown: true, lost: [] }))
}

// The plan entry of each slice, by number: the `line` (from 1) of its TDD row, of its title without
// one, and the `reason` it gives for doing without TDD, the detail of that row ('' without one).
export function sliceTddReasons(planText, vocabulary = VOCABULARY) {
  return new Map(planForm(planText, vocabulary).slices.map(({ number, line, tdd, tddRow }) => (
    [number, { line: tddRow?.line ?? line, reason: tdd === 'no' ? tddRow.detail : '' }]
  )))
}

const record = (reference, reason, problems, lines, category = CATEGORY.slices) => ({ category, reference, reason, problems, file: FIXED_NAMES.plan, lines })

// The records of `slices`: { number, unknown, lost } for each slice without TDD that changed code,
// or whose code cannot be known; `lost` holds its test files that lost a line (see
// lostFilesReason). One record per slice, held by its line of the plan. Each slice that lost test lines
// has its own record of them too, held by the same line. The record of code that cannot be known is for
// the user (`forUser`, see isToPresent).
export function sliceRecords({ slices, planText }, vocabulary = VOCABULARY) {
  if (!slices.length) {
    return []
  }
  const { review: { scopes }, plan } = vocabulary
  const planned = sliceTddReasons(planText, vocabulary)
  const plannedWithTdd = planSlices(planText, vocabulary).filter(({ tdd }) => tdd === 'yes').map(({ number }) => number)
  return slices.flatMap(({ number, unknown, lost }) => {
    const entry = planned.get(number)
    const problems = unknown ? [`commit de début ou de fin introuvable, code modifié inconnu : ${scopes.slice} ${number}`] : []
    if (!entry) {
      problems.push('tranche retirée du plan')
    } else if (plannedWithTdd.includes(number)) {
      problems.push(`raison absente du plan, qui prévoyait le TDD : voir ${FIXED_NAMES.decisions}`)
    } else if (!entry.reason) {
      problems.push(`le plan ne donne pas la raison (« ${plan.columns.detail} » de la ligne « ${plan.tdd} »)`)
    }
    const [reference, reason, lines] = [`${scopes.slice} ${number}`, entry?.reason ?? '', entry ? [entry.line] : []]
    const slice = { ...record(reference, reason, problems, lines), forUser: unknown }
    if (!lost.length) {
      return [slice]
    }
    const lostReason = [reason, lostFilesReason(lost)].filter(Boolean).join('\n')
    return [record(reference, lostReason, problems, lines, CATEGORY.frozenTests), slice]
  })
}
