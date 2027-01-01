// The slices section of a plan, read in one place: every reading of the slices derives from planForm.
// One subsection per slice, its table of configuration (field, value, detail) right under its title.
// Pure functions: no access to the disk, git or the environment.

import { EFFORTS, MODELS, PLAN_AGENTS } from './agent-settings.mjs'
import { commentLineNumbers, escapeRegExp, unclosedBlockProblems, visibleLines } from './common.mjs'
import { rowCells, SEPARATOR_ROW } from './common-tables.mjs'
import { CRITERION_EXAMPLE, CRITERION_PREFIX, criterionIds } from './criteria.mjs'
import { SUPERVISION_LEVELS } from './supervision.mjs'
import { VOCABULARY, perVocabulary } from './vocabulary.mjs'

const SECTION_END = /^#{1,2}\s/
const SUBSECTION_HEADING = /^###\s+(.*?)\s*$/
const SLICE_TITLE = /^(\d+)\.(?:\s|$)/
const INLINE_COMMENT = /<!--.*?-->/g
// The value of the covered criteria, once comparable (lower case).
const CRITERION = `${CRITERION_PREFIX.toLowerCase()}-\\d+`
const CRITERIA_VALUE = new RegExp(`^${CRITERION}(?: ?, ?${CRITERION})*$`)

// A title, a field or a value as it is compared: backquotes, case and extra spaces do not count.
const comparable = (text = '') => text.replaceAll('`', '').replace(/\s+/g, ' ').trim().toLowerCase()

// The supervision level written in a cell, null for another value: the only value whose case counts (ADR 0073).
function supervisionLevel(text = '') {
  const written = text.replaceAll('`', '').trim()
  return SUPERVISION_LEVELS.includes(written) ? written : null
}

const termsOf = perVocabulary(({ slices, plan }) => ({
  slicesHeading: new RegExp(`^##\\s+${escapeRegExp(slices)}\\s*$`),
  coverage: comparable(plan.coverage),
  tdd: comparable(plan.tdd),
  yes: comparable(plan.yes),
  no: comparable(plan.no),
  supervision: comparable(plan.supervision),
  deliverable: comparable(plan.deliverable),
  noCode: comparable(plan.noCode),
  agentField: new RegExp(`^${escapeRegExp(comparable(plan.agent))} (\\S+)$`),
  workItemReview: comparable(plan.workItemReview),
  columns: Object.values(plan.columns).map((column) => comparable(column)),
}))

// The slices of a plan, in order, the choices for the review of the whole work item, and what is
// wrong with the form of the plan. HTML comments, code blocks and the free text under each table
// are ignored.
// - slices: { number, line, criteria, tdd, tddRow, supervision, hasSupervisionRow, noCode, agents }
//   each; `line` is that of the title (from 1); `tdd` is 'yes', 'no', or null when not declared or
//   refused; `tddRow` is { line, detail }, null without a TDD field; `supervision` is the level of
//   the slice, null when not declared or refused; `hasSupervisionRow` tells whether the table has the
//   supervision field, whatever its value;
// - workItemReview: { declared, agents }; `declared` tells whether the plan has the subsection;
// - agents: { model, effort } by subagent, null for the one not chosen;
// - hasSlicesSection: whether the plan has the slices section;
// - problems: messages on the form alone, the criteria of the spec aside: an unclosed comment or
//   code block anywhere and, in the slices section, no slice, a faulty subsection, table, field or
//   value, a slice without a TDD or supervision line, a gap in the numbering, a number used twice.
export function planForm(planText, vocabulary = VOCABULARY) {
  const terms = termsOf(vocabulary)
  const sectionLines = slicesLines(planText, terms)
  const slices = []
  const workItemReview = { declared: false, agents: {} }
  const problems = unclosedBlockProblems(planText, 'la fin du plan')
  for (const { title, line, body } of subsectionsOf(sectionLines ?? [])) {
    const number = SLICE_TITLE.exec(title)?.[1]
    const table = tableOf(body)
    if (number) {
      const slice = { number: Number(number), line, ...sliceConfiguration(fieldsOf(table), terms) }
      slices.push(slice)
      problems.push(...subsectionProblems(`Tranche ${slice.number}`, table, (row) => sliceFieldProblem(row, vocabulary), vocabulary))
    } else if (comparable(title) === terms.workItemReview) {
      workItemReview.declared = true
      workItemReview.agents = agentChoices(fieldsOf(table), terms)
      problems.push(...subsectionProblems(vocabulary.plan.workItemReview, table, (row) => reviewFieldProblem(row, vocabulary), vocabulary))
    } else {
      problems.push(`Titre « ### ${title} » inconnu sous « ## ${vocabulary.slices} » : « ### N. <titre> » par tranche, ou « ### ${vocabulary.plan.workItemReview} ».`)
    }
  }
  const hasSlicesSection = sectionLines !== null
  if (hasSlicesSection) {
    problems.push(...sliceListProblems(slices, vocabulary))
  }
  return { slices, workItemReview, hasSlicesSection, problems }
}

// What is said of a plan in which no slice is read.
export function noSliceProblem(vocabulary = VOCABULARY) {
  return `Aucune tranche : la section « ## ${vocabulary.slices} » du plan doit avoir une sous-section « ### N. <titre> » par tranche.`
}

// « TDD : oui », as written in messages.
export const tddDeclaration = ({ plan }, answer) => `${plan.tdd} : ${plan[answer]}`

// Problems of the slices taken together: none read, the numbering, a slice without a TDD or
// supervision line (a refused value is already told by the table).
function sliceListProblems(slices, vocabulary) {
  if (!slices.length) {
    return [noSliceProblem(vocabulary)]
  }
  const problems = []
  const numbers = new Set(slices.map((slice) => slice.number))
  const missing = Array.from({ length: Math.max(...numbers) }, (_, index) => index + 1).filter((number) => !numbers.has(number))
  if (missing.length) {
    problems.push(`Numérotation des tranches trouée : ${missing.map((number) => `tranche ${number}`).join(', ')} absente(s) du plan.`)
  }
  const seen = new Set()
  const admittedLevels = SUPERVISION_LEVELS.join(', ')
  for (const { number, tddRow, hasSupervisionRow } of slices) {
    if (seen.has(number)) {
      problems.push(`Tranche ${number} : numéro en double dans le plan.`)
    }
    seen.add(number)
    if (!tddRow) {
      problems.push(`Tranche ${number} : TDD non déclaré (« ${tddDeclaration(vocabulary, 'yes')} » ou « ${tddDeclaration(vocabulary, 'no')} »).`)
    }
    if (!hasSupervisionRow) {
      problems.push(`Tranche ${number} : supervision non déclarée (ligne « ${vocabulary.plan.supervision} » : ${admittedLevels}).`)
    }
  }
  return problems
}

// Problems of the table of the subsection `label`; `fieldProblem` says what is wrong with the field
// or the value of a row, null when nothing is.
function subsectionProblems(label, table, fieldProblem, vocabulary) {
  if (!table) {
    return [`${label} : aucun tableau de configuration juste sous son titre.`]
  }
  const terms = termsOf(vocabulary)
  const problems = []
  if (table.header.join('|') !== terms.columns.join('|')) {
    problems.push(`${label} : en-tête du tableau à écrire « ${Object.values(vocabulary.plan.columns).join(', ')} ».`)
  }
  const seen = new Set()
  for (const row of table.rows) {
    if (seen.has(row.key)) {
      // A level declared twice is none: the admitted ones are told.
      const admitted = row.key === terms.supervision ? ` (une seule ligne, valeurs admises : ${SUPERVISION_LEVELS.join(', ')})` : ''
      problems.push(`${label} : champ « ${row.name} » répété${admitted}.`)
      continue
    }
    seen.add(row.key)
    if (row.cellCount !== terms.columns.length) {
      problems.push(`${label} : la ligne « ${row.name} » doit avoir trois cellules, pas ${row.cellCount} (un « | » dans une cellule en ajoute une).`)
      continue
    }
    const problem = fieldProblem(row)
    if (problem) {
      problems.push(`${label} : ${problem}.`)
    }
  }
  return problems
}

function sliceFieldProblem(row, vocabulary) {
  const terms = termsOf(vocabulary)
  const { plan } = vocabulary
  const { key, name } = row
  const value = comparable(row.value)
  const refusedValue = (admitted) => `« ${name} » vaut « ${row.value} » (valeurs admises : ${admitted})`
  if (key === terms.coverage) {
    return CRITERIA_VALUE.test(value) ? null : refusedValue(`identifiants séparés par des virgules, comme « ${CRITERION_EXAMPLE} »`)
  }
  if (key === terms.tdd) {
    return value === terms.yes || value === terms.no ? null : refusedValue(`${plan.yes}, ${plan.no}`)
  }
  if (key === terms.supervision) {
    return supervisionLevel(row.value) ? null : refusedValue(SUPERVISION_LEVELS.join(', '))
  }
  if (key === terms.deliverable) {
    return value === terms.noCode ? null : refusedValue(plan.noCode)
  }
  if (terms.agentField.test(key)) {
    return agentFieldProblem(row, terms)
  }
  return `champ « ${name} » inconnu (champs admis : ${plan.coverage}, ${plan.tdd}, ${plan.supervision}, ${plan.deliverable}, ${plan.agent} \`<nom>\`)`
}

function reviewFieldProblem(row, vocabulary) {
  const terms = termsOf(vocabulary)
  return terms.agentField.test(row.key)
    ? agentFieldProblem(row, terms)
    : `champ « ${row.name} » refusé (seuls les champs « ${vocabulary.plan.agent} \`<nom>\` » sont admis)`
}

// The subagent must be one a plan may set, its value one model, one effort, or both.
function agentFieldProblem({ key, name, value }, { agentField }) {
  const agent = agentField.exec(key)[1]
  if (!PLAN_AGENTS.includes(agent)) {
    return `sous-agent « ${agent} » non réglable par le plan (réglables : ${PLAN_AGENTS.join(', ')})`
  }
  const words = choiceWords(value)
  const models = words.filter((word) => MODELS.includes(word))
  const efforts = words.filter((word) => EFFORTS.includes(word))
  if (models.length <= 1 && efforts.length <= 1 && models.length + efforts.length === words.length) {
    return null
  }
  return `« ${name} » vaut « ${value} » (valeurs admises : « <modèle> / <effort> » ou l’un des deux ; modèles : ${MODELS.join(', ')} ; efforts : ${EFFORTS.join(', ')})`
}

// The visible lines of the slices section, as { text, line }; null without the section. Commented
// lines are left out rather than kept blank: a blank line ends a table, a commented row must not.
function slicesLines(planText, { slicesHeading }) {
  const commented = commentLineNumbers(planText)
  const lines = visibleLines(planText)
    .map((text, index) => ({ text: text.replace(INLINE_COMMENT, ''), line: index + 1 }))
    .filter(({ line }) => !commented.has(line))
  const heading = lines.findIndex(({ text }) => slicesHeading.test(text))
  if (heading < 0) {
    return null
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

// The table right under the title of a subsection, as { header, rows }, null without one: the
// header cells as compared, and each row as { name, key, value, detail, cellCount, line }, `name`
// being the field as written and `key` as compared.
function tableOf(body) {
  const [header, ...linesUnderHeader] = tableUnder(body)
  if (!header) {
    return null
  }
  const rows = isSeparator(linesUnderHeader[0]) ? linesUnderHeader.slice(1) : linesUnderHeader
  return {
    header: cellTexts(header.text).map((cell) => comparable(cell)),
    rows: rows.map(({ text, line }) => {
      const cells = cellTexts(text)
      const [name = '', value = '', detail = ''] = cells
      return { name, key: comparable(name), value, detail, cellCount: cells.length, line }
    }),
  }
}

// The « |---| » line under a header; a row of empty cells is not one.
function isSeparator(entry) {
  const text = entry?.text.trim() ?? ''
  return SEPARATOR_ROW.test(text) && text.includes('-')
}

const cellTexts = (text) => rowCells(text, 0).map((cell) => cell.text)

// The rows of a table by field, the last one winning when a field is repeated.
function fieldsOf(table) {
  return new Map((table?.rows ?? []).map((row) => [row.key, row]))
}

function sliceConfiguration(fields, terms) {
  const tddField = fields.get(terms.tdd)
  const declared = comparable(tddField?.value)
  return {
    criteria: [...new Set(criterionIds(fields.get(terms.coverage)?.value))],
    tdd: declared === terms.yes ? 'yes' : declared === terms.no ? 'no' : null,
    tddRow: tddField ? { line: tddField.line, detail: tddField.detail } : null,
    supervision: supervisionLevel(fields.get(terms.supervision)?.value),
    hasSupervisionRow: fields.has(terms.supervision),
    noCode: comparable(fields.get(terms.deliverable)?.value) === terms.noCode,
    agents: agentChoices(fields, terms),
  }
}

const choiceWords = (value) => comparable(value).split('/').map((word) => word.trim())

// « `model` / `effort` », or one of the two, for each « Agent `name` » field.
function agentChoices(fields, { agentField }) {
  const choices = {}
  for (const [field, { value }] of fields) {
    const agent = agentField.exec(field)?.[1]
    if (agent) {
      const chosen = choiceWords(value)
      choices[agent] = {
        model: chosen.find((word) => MODELS.includes(word)) ?? null,
        effort: chosen.find((word) => EFFORTS.includes(word)) ?? null,
      }
    }
  }
  return choices
}
