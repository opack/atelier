// The slices section of a plan, read in one place: every reading of the slices derives from planForm.
// One subsection per slice, its table of configuration (field, value, detail) right under its title.
// Pure functions: no access to the disk, git or the environment.

import { EFFORTS, MODELS } from './agent-settings.mjs'
import { commentLineNumbers, escapeRegExp, visibleLines } from './common.mjs'
import { rowCells, SEPARATOR_ROW } from './common-tables.mjs'
import { criterionIds } from './criteria.mjs'
import { VOCABULARY, perVocabulary } from './vocabulary.mjs'

const SECTION_END = /^#{1,2}\s/
const SUBSECTION_HEADING = /^###\s+(.*?)\s*$/
const SLICE_TITLE = /^(\d+)\.(?:\s|$)/
const INLINE_COMMENT = /<!--.*?-->/g

// A title, a field or a value as it is compared: backquotes, case and extra spaces do not count.
const comparable = (text = '') => text.replaceAll('`', '').replace(/\s+/g, ' ').trim().toLowerCase()

const termsOf = perVocabulary(({ slices, plan }) => ({
  slicesHeading: new RegExp(`^##\\s+${escapeRegExp(slices)}\\s*$`),
  coverage: comparable(plan.coverage),
  tdd: comparable(plan.tdd),
  yes: comparable(plan.yes),
  no: comparable(plan.no),
  deliverable: comparable(plan.deliverable),
  noCode: comparable(plan.noCode),
  agentField: new RegExp(`^${escapeRegExp(comparable(plan.agent))} (\\S+)$`),
  workItemReview: comparable(plan.workItemReview),
}))

// The line that opens the slices section of a plan.
export const slicesHeadingOf = (vocabulary = VOCABULARY) => termsOf(vocabulary).slicesHeading

// The slices of a plan, in order, and the choices for the review of the whole work item. HTML
// comments, code blocks and the free text under each table are ignored.
// - slices: { number, line, criteria, tdd, tddRow, noCode, agents } each; `line` is that of the
//   title (from 1); `tdd` is 'yes', 'no', or null when not declared; `tddRow` is { line, detail },
//   null without a TDD field;
// - workItemReview: { agents };
// - agents: { model, effort } by subagent, null for the one not chosen.
export function planForm(planText, vocabulary = VOCABULARY) {
  const terms = termsOf(vocabulary)
  const slices = []
  let reviewFields = new Map()
  for (const { title, line, body } of subsectionsOf(slicesLines(planText, terms))) {
    const number = SLICE_TITLE.exec(title)?.[1]
    if (number) {
      slices.push({ number: Number(number), line, ...sliceConfiguration(fieldsOf(body), terms) })
    } else if (comparable(title) === terms.workItemReview) {
      reviewFields = fieldsOf(body)
    }
  }
  return { slices, workItemReview: { agents: agentChoices(reviewFields, terms) } }
}

// The visible lines of the slices section, as { text, line }. Commented lines are left out rather
// than kept blank: a blank line ends a table, a commented row must not.
function slicesLines(planText, { slicesHeading }) {
  const commented = commentLineNumbers(planText)
  const lines = visibleLines(planText)
    .map((text, index) => ({ text: text.replace(INLINE_COMMENT, ''), line: index + 1 }))
    .filter(({ line }) => !commented.has(line))
  const heading = lines.findIndex(({ text }) => slicesHeading.test(text))
  if (heading < 0) {
    return []
  }
  return linesBefore(lines.slice(heading + 1), (text) => SECTION_END.test(text))
}

// The lines of `lines` before the first one whose text `isEnd` accepts, all of them without one.
function linesBefore(lines, isEnd) {
  const end = lines.findIndex(({ text }) => isEnd(text))
  return end < 0 ? lines : lines.slice(0, end)
}

// The level 3 subsections of `lines`, as { title, line, body }.
function subsectionsOf(lines) {
  const subsections = []
  for (const entry of lines) {
    const title = SUBSECTION_HEADING.exec(entry.text)?.[1]
    if (title !== undefined) {
      subsections.push({ title, line: entry.line, body: [] })
    } else {
      subsections.at(-1)?.body.push(entry)
    }
  }
  return subsections
}

// The lines of the table right under a title, blank lines aside; none when text comes first.
function tableUnder(body) {
  const start = body.findIndex(({ text }) => text.trim())
  return start < 0 ? [] : linesBefore(body.slice(start), (text) => !text.trim().startsWith('|'))
}

// The rows of the table of a subsection, header aside, as field → { value, detail, line }.
function fieldsOf(body) {
  const [, ...rows] = tableUnder(body)
  const fields = new Map()
  for (const { text, line } of rows.filter((row) => !SEPARATOR_ROW.test(row.text.trim()))) {
    const [field, value, detail] = rowCells(text, 0).map((cell) => cell.text)
    fields.set(comparable(field), { value, detail: detail ?? '', line })
  }
  return fields
}

function sliceConfiguration(fields, terms) {
  const tddField = fields.get(terms.tdd)
  const declared = comparable(tddField?.value)
  return {
    criteria: [...new Set(criterionIds(fields.get(terms.coverage)?.value))],
    tdd: declared === terms.yes ? 'yes' : declared === terms.no ? 'no' : null,
    tddRow: tddField ? { line: tddField.line, detail: tddField.detail } : null,
    noCode: comparable(fields.get(terms.deliverable)?.value) === terms.noCode,
    agents: agentChoices(fields, terms),
  }
}

// « `model` / `effort` », or one of the two, for each « Agent `name` » field.
function agentChoices(fields, { agentField }) {
  const choices = {}
  for (const [field, { value }] of fields) {
    const agent = agentField.exec(field)?.[1]
    if (agent) {
      const chosen = comparable(value).split('/').map((word) => word.trim())
      choices[agent] = {
        model: chosen.find((word) => MODELS.includes(word)) ?? null,
        effort: chosen.find((word) => EFFORTS.includes(word)) ?? null,
      }
    }
  }
  return choices
}
