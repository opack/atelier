// The slices without TDD that change code, third category of the dossier of decisions: where each
// slice starts and ends, the reason the plan gives, and their entries. Pure functions: the history
// of spec.md and the files changed are read by cli/decisions.mjs.

import { escapeRegExp, FIXED_NAMES, visibleLines } from './common.mjs'
import { CATEGORY } from './decisions-entries.mjs'
import { WORK_ITEM_REVIEW } from './slices.mjs'
import { effectiveTdd } from './tdd.mjs'
import { VOCABULARY } from './vocabulary.mjs'

const SLICE = VOCABULARY.review.scopes.slice

// The slices that ended without TDD, or are in progress without it, as { number, start, end }.
// `headers`: the front matter of each version of spec.md, the most recent first; the last version of
// a slice tells the TDD it followed and its start (`slice_base`). A slice ends at the start of the
// next one, or at HEAD. A bound is null when the header does not give it, and `start` is undefined
// for the first slice, which starts at the base of the work item.
export function slicesWithoutTdd(headers) {
  const last = new Map()
  for (const data of headers) {
    const written = String(data.slice ?? '').trim()
    const scope = written === WORK_ITEM_REVIEW ? WORK_ITEM_REVIEW : Number(written || 1)
    if (!last.has(scope)) {
      last.set(scope, data)
    }
  }
  const numbers = [...last.keys()].filter(Number.isInteger).sort((a, b) => a - b)
  return numbers.flatMap((number, index) => {
    const data = last.get(number)
    if (effectiveTdd({ spec: { data } }) !== 'no') {
      return []
    }
    const next = last.get(numbers[index + 1] ?? WORK_ITEM_REVIEW)
    return [{ number, start: number === 1 ? undefined : data.slice_base || null, end: next ? next.slice_base || null : 'HEAD' }]
  })
}

const PLAN_HEADING = new RegExp(`^##\\s+${escapeRegExp(VOCABULARY.slices)}\\s*$`)
// « — TDD : non (reason) » of a slice entry.
const PLAN_REASON = new RegExp(
  `\\s(?:${VOCABULARY.plan.segmentSeparators.map(escapeRegExp).join('|')})\\s+${escapeRegExp(VOCABULARY.plan.tdd)}\\s*:\\s*${escapeRegExp(VOCABULARY.plan.no)}\\s*\\((.*)\\)`,
  'i',
)

// The entry of each slice of a plan, by number: its `line` (from 1) and the reason it gives for
// doing without TDD ('' without one).
export function sliceTddReasons(planText) {
  const lines = visibleLines(planText ?? '')
  const start = lines.findIndex((line) => PLAN_HEADING.test(line))
  const entries = new Map()
  for (let index = start + 1; start >= 0 && index < lines.length && !/^#{1,2}\s/.test(lines[index]); index += 1) {
    const entry = /^(\d+)\.\s/.exec(lines[index])
    if (entry) {
      entries.set(Number(entry[1]), { line: index + 1, reason: PLAN_REASON.exec(lines[index])?.[1].trim() ?? '' })
    }
  }
  return entries
}

const record = (reference, reason, problems, file, lines) => ({ category: CATEGORY.slices, reference, reason, problems, file, lines })

// The records of `slices`: { number, unknown } for each slice without TDD that changed code, or
// whose code cannot be known. A work item signed without TDD (`signedWithoutTdd`) has one record for
// all of them, held by the line of its signature (`signatureLine`); else one per slice, held by its
// line of the plan.
export function sliceRecords({ slices, planText, signedWithoutTdd, signatureLine }) {
  if (!slices.length) {
    return []
  }
  const named = (numbers) => `${SLICE}${numbers.length > 1 ? 's' : ''} ${numbers.join(', ')}`
  const unknownBound = (numbers) => `commit de début ou de fin introuvable, code modifié inconnu : ${named(numbers)}`
  if (signedWithoutTdd) {
    const unknown = slices.filter((slice) => slice.unknown).map((slice) => slice.number)
    const reference = `${VOCABULARY.plan.tdd} écarté à la signature : ${named(slices.map((slice) => slice.number))}`
    return [record(reference, '', unknown.length ? [unknownBound(unknown)] : [], FIXED_NAMES.spec, [signatureLine])]
  }
  const planned = sliceTddReasons(planText)
  return slices.map(({ number, unknown }) => {
    const entry = planned.get(number)
    const problems = unknown ? [unknownBound([number])] : []
    if (!entry) {
      problems.push(`${SLICE} retirée du plan`)
    } else if (!entry.reason) {
      problems.push(`le plan ne donne pas la raison (« ${VOCABULARY.plan.tdd} : ${VOCABULARY.plan.no} (raison) »)`)
    }
    return record(`${SLICE} ${number}`, entry?.reason ?? '', problems, FIXED_NAMES.plan, entry ? [entry.line] : [])
  })
}
