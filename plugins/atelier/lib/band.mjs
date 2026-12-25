// Lines of the status band: a pure transformation of the summary of `atelier status --json` into
// lines of { text, tone } segments. The consumer joins the segments of a line; `bandFooter` joins them
// itself with ' · ' for the Markdown footer, so that separator is written both here and in the
// `hooks/band.mjs` mod (accepted deviation from ADR 0002, see the spec).

import { needsPlan } from './next-step.mjs'
import { sliceLabel, WORK_ITEM_REVIEW } from './slices.mjs'
import { supervisionLabel } from './spec.mjs'

const segment = (text, tone) => ({ text, tone })

function sliceSegment(workItem) {
  const { slice, sliceCount, status } = workItem
  if (status === 'done' || status === 'abandoned') return null
  if (slice === WORK_ITEM_REVIEW) return 'revue du chantier'
  return typeof slice === 'number' && typeof sliceCount === 'number' ? sliceLabel(slice, sliceCount).toLowerCase() : null
}

function phaseSegment(workItem) {
  const { status, type, testDrivenPhase, slice, files, unreadable } = workItem
  if (unreadable) return 'illisible'
  if (testDrivenPhase === null || testDrivenPhase === undefined) return 'pas de spec'
  if (status === 'done') return 'clos'
  if (status === 'abandoned') return 'abandonné'
  if (status !== 'signed') return 'brouillon'
  if (needsPlan(type, files ?? [])) return 'à planifier'
  if (String(type).toUpperCase() === 'EPIC') return 'signé'
  if (slice === WORK_ITEM_REVIEW) return null
  if (testDrivenPhase === 'writing-tests') return 'tests d’abord'
  if (testDrivenPhase === 'implementing') return 'implémentation'
  return 'implémentation sans TDD'
}

// The next step without the slice prefix, which the first line already says.
function stepWithoutSlicePrefix(summary) {
  const { workItem, nextStep } = summary
  if (typeof workItem?.slice !== 'number') return nextStep
  const prefix = `${sliceLabel(workItem.slice, workItem.sliceCount)} : `
  return nextStep.startsWith(prefix) ? nextStep.slice(prefix.length) : nextStep
}

export function bandLines(summary) {
  if (!summary?.installed) return []
  const { workItem, bypass, branch } = summary
  if (summary.companionProblem) {
    return [[segment('atelier', 'strong'), segment(summary.companionProblem, 'warning')], [segment(summary.nextStep, 'dim')]]
  }
  const first = [segment('atelier', 'strong')]
  if (workItem) {
    first.push(segment(`${workItem.id}${workItem.title ? ` ${workItem.title}` : ''}`, 'strong'))
    for (const text of [sliceSegment(workItem), phaseSegment(workItem)]) {
      if (text) first.push(segment(text, 'normal'))
    }
  } else if ((summary.candidates?.length ?? 0) >= 2) {
    first.push(segment('plusieurs chantiers candidats', 'warning'))
  } else {
    first.push(segment('aucun chantier actif', 'normal'))
  }
  const level = workItem ? supervisionLabel(workItem) : null
  if (level) first.push(segment(level, workItem.supervisionProblem ? 'warning' : 'normal'))
  if (bypass) first.push(segment('débrayage', 'warning'))
  if (workItem?.reviewState === 'stale') first.push(segment('revue obsolète', 'warning'))
  if (workItem?.fork) first.push(segment(`fork de ${workItem.fork.branch}`, 'warning'))
  first.push(segment(branch && branch !== 'HEAD' ? branch : 'aucune branche', 'normal'))
  return [first, [segment(stepWithoutSlicePrefix(summary), 'dim')]]
}

const MARKDOWN_WRAP = { strong: '**', warning: '**', dim: '*' }

function markdownSegment({ text, tone }) {
  const mark = MARKDOWN_WRAP[tone] ?? ''
  return `${mark}${text}${mark}`
}

// The band as a Markdown footer for the end of a reply: a rule, then one line per band line
// (hard line breaks), segments joined by " · ". Empty when there is no band.
export function bandFooter(lines) {
  if (lines.length === 0) return ''
  return `\n\n---\n\n${lines.map((line) => line.map(markdownSegment).join(' · ')).join('  \n')}`
}
