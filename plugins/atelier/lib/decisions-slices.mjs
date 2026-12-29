// The slices without TDD that change code, third category of the dossier of decisions: where each
// slice starts and ends, the reason the plan gives, and their entries, with those of the test lines
// they lost (second category). Pure functions: the history of spec.md and the files changed are read
// by cli/decisions.mjs.

import { escapeRegExp, FIXED_NAMES, visibleLines } from './common.mjs'
import { CATEGORY } from './decisions-entries.mjs'
import { lostFilesReason } from './decisions-frozen-tests.mjs'
import { planSlices, slicesHeadingOf, WORK_ITEM_REVIEW } from './slices.mjs'
import { effectiveTdd } from './tdd.mjs'
import { perVocabulary, VOCABULARY } from './vocabulary.mjs'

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

// « — TDD : non (reason) » of a slice entry; the reason does not run into the supervision segment.
const planReasonOf = perVocabulary(({ plan }) => {
  const separator = `\\s(?:${plan.segmentSeparators.map(escapeRegExp).join('|')})\\s+`
  const reason = `(?:(?!${separator}${escapeRegExp(plan.supervision)}\\s*:).)*`
  return new RegExp(`${separator}${escapeRegExp(plan.tdd)}\\s*:\\s*${escapeRegExp(plan.no)}\\s*\\((${reason})\\)`, 'i')
})

// The entry of each slice of a plan, by number: its `line` (from 1) and the reason it gives for
// doing without TDD ('' without one).
export function sliceTddReasons(planText, vocabulary = VOCABULARY) {
  const [slicesHeading, planReason] = [slicesHeadingOf(vocabulary), planReasonOf(vocabulary)]
  const lines = visibleLines(planText ?? '')
  const start = lines.findIndex((line) => slicesHeading.test(line))
  const entries = new Map()
  for (let index = start + 1; start >= 0 && index < lines.length && !/^#{1,2}\s/.test(lines[index]); index += 1) {
    const entry = /^(\d+)\.\s/.exec(lines[index])
    if (entry) {
      entries.set(Number(entry[1]), { line: index + 1, reason: planReason.exec(lines[index])?.[1].trim() ?? '' })
    }
  }
  return entries
}

const record = (reference, reason, problems, file, lines, category = CATEGORY.slices) => ({ category, reference, reason, problems, file, lines })

// The records of `slices`: { number, unknown, lost } for each slice without TDD that changed code,
// or whose code cannot be known; `lost` holds its test files that lost a line (see
// lostFilesReason). A work item signed
// without TDD (`signedWithoutTdd`) has one record for all of them, held by the line of its signature
// (`signatureLine`); else one per slice, held by its line of the plan. Each slice that lost test
// lines has its own record of them too, held by the same line. The record of code that cannot be
// known is for the user (`forUser`, see isToPresent).
export function sliceRecords({ slices, planText, signedWithoutTdd, signatureLine }, vocabulary = VOCABULARY) {
  if (!slices.length) {
    return []
  }
  const { review: { scopes, slicesPlural, droppedAtSignature }, plan } = vocabulary
  const named = (numbers) => `${numbers.length > 1 ? slicesPlural : scopes.slice} ${numbers.join(', ')}`
  const unknownBound = (numbers) => `commit de début ou de fin introuvable, code modifié inconnu : ${named(numbers)}`
  if (signedWithoutTdd) {
    const unknown = slices.filter((slice) => slice.unknown).map((slice) => slice.number)
    const reference = `${plan.tdd} ${droppedAtSignature} : ${named(slices.map((slice) => slice.number))}`
    const lost = slices.filter((slice) => slice.lost.length)
      .map((slice) => record(`${scopes.slice} ${slice.number}`, lostFilesReason(slice.lost), [], FIXED_NAMES.spec, [signatureLine], CATEGORY.frozenTests))
    const all = record(reference, '', unknown.length ? [unknownBound(unknown)] : [], FIXED_NAMES.spec, [signatureLine])
    return [...lost, { ...all, forUser: unknown.length > 0 }]
  }
  const planned = sliceTddReasons(planText, vocabulary)
  const plannedWithTdd = planSlices(planText, vocabulary).filter(({ tdd }) => tdd === 'yes').map(({ number }) => number)
  return slices.flatMap(({ number, unknown, lost }) => {
    const entry = planned.get(number)
    const problems = unknown ? [unknownBound([number])] : []
    if (!entry) {
      problems.push('tranche retirée du plan')
    } else if (plannedWithTdd.includes(number)) {
      problems.push(`raison absente du plan, qui prévoyait le TDD : voir ${FIXED_NAMES.decisions}`)
    } else if (!entry.reason) {
      problems.push(`le plan ne donne pas la raison (« ${plan.tdd} : ${plan.no} (raison) »)`)
    }
    const [reference, reason, lines] = [`${scopes.slice} ${number}`, entry?.reason ?? '', entry ? [entry.line] : []]
    const slice = { ...record(reference, reason, problems, FIXED_NAMES.plan, lines), forUser: unknown }
    if (!lost.length) {
      return [slice]
    }
    const lostReason = [reason, lostFilesReason(lost)].filter(Boolean).join('\n')
    return [record(reference, lostReason, problems, FIXED_NAMES.plan, lines, CATEGORY.frozenTests), slice]
  })
}
