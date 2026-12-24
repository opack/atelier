// Lots of an EPIC: the table of the « Lots » section of its plan, and its checks.
// Pure functions: no access to the disk, git or the environment.

import { escapeRegExp, visibleLines, WORK_ITEM_TYPES } from './common.mjs'
import { VOCABULARY, perVocabulary } from './vocabulary.mjs'

// Heading of the lots section in the language of the plan.
const lotsHeadingOf = perVocabulary((vocabulary) => new RegExp(`^##\\s+${escapeRegExp(vocabulary.epicPlan.section)}\\s*$`))
const WORK_ITEM_ID = new RegExp(`^(?:${WORK_ITEM_TYPES.join('|')})-[1-9]\\d*$`)
// Order of a lot: a positive integer without leading zero.
const LOT_ORDER = /^[1-9]\d*$/
const SEPARATOR_ROW = /^\|?[\s:|-]+\|?$/
// Separator of the work item identifiers of a « Chantier » cell: a comma and a space.
const IDENTIFIER_SEPARATOR = ', '

// Cells of a table row line: raw text between the pipes, with its bounds in the whole text
// (`start` inclusive, `end` exclusive) and its trimmed `text`.
function rowCells(line, lineStart) {
  const first = line.indexOf('|')
  const cells = []
  let start = first + 1
  const bounds = []
  for (let index = first + 1; index < line.length; index++) {
    if (line[index] === '|') {
      bounds.push([start, index])
      start = index + 1
    }
  }
  if (line.slice(start).trim()) {
    bounds.push([start, line.length])
  }
  for (const [from, to] of bounds) {
    cells.push({ start: lineStart + from, end: lineStart + to, text: line.slice(from, to).trim() })
  }
  return cells
}

// The « Lots » table of an EPIC plan, its section and columns in the language of `vocabulary`, read
// by the name of its columns, HTML comment blocks and code blocks ignored (as `visibleLines` sees
// them).
// `kind` is 'ok' or what is wrong: 'no-section', 'no-table', 'several-tables', 'empty-table',
// 'no-column' (no « Chantier » column). With 'ok' (and 'empty-table', 'no-column'), `header` are the
// cells of the header row, `columns` the index of each column by its name (-1 when absent), `rows`
// the data rows ({ line (0-based, in the text), start, end, cells }) and `end` the offset of the end
// of the last table row (before its line break).
export function readLotsTable(planText, vocabulary = VOCABULARY) {
  const text = planText ?? ''
  const visible = visibleLines(text)
  const lines = []
  let offset = 0
  text.split('\n').forEach((raw, index) => {
    // A hidden line keeps its place (line numbers, offsets in the original text) but is read empty.
    lines.push({ text: visible[index] ? raw.replace(/\r$/, '') : '', start: offset })
    offset += raw.length + 1
  })
  const heading = lines.findIndex((line) => lotsHeadingOf(vocabulary).test(line.text))
  if (heading < 0) {
    return { kind: 'no-section' }
  }
  const blocks = []
  let current = null
  for (let index = heading + 1; index < lines.length; index++) {
    const line = lines[index]
    if (/^#{1,2}\s/.test(line.text)) {
      break
    }
    if (line.text.trim().startsWith('|')) {
      if (!current) {
        current = []
        blocks.push(current)
      }
      current.push({ ...line, line: index })
    } else {
      current = null
    }
  }
  if (!blocks.length) {
    return { kind: 'no-table' }
  }
  if (blocks.length > 1) {
    return { kind: 'several-tables' }
  }
  const [headerLine, ...others] = blocks[0]
  const header = rowCells(headerLine.text, headerLine.start).map((cell) => cell.text)
  const columns = Object.fromEntries(Object.entries(vocabulary.epicPlan.columns).map(([key, name]) => [key, header.indexOf(name)]))
  // Only the line right after the header can be the separator row; any other line is a lot row.
  const dataLines = others.length && SEPARATOR_ROW.test(others[0].text.trim()) ? others.slice(1) : others
  const rows = dataLines
    .map((line) => ({
      line: line.line,
      start: line.start,
      end: line.start + line.text.length,
      cells: rowCells(line.text, line.start),
    }))
  const last = blocks[0].at(-1)
  const table = { header, columns, rows, end: last.start + last.text.length }
  if (columns.workItem < 0 || columns.order < 0) {
    return { kind: 'no-column', ...table }
  }
  return { kind: rows.length ? 'ok' : 'empty-table', ...table }
}

// Identifiers of a « Chantier » cell text: null when the cell is not a well formed list (empty
// is the empty list).
export function workItemsOfCell(cellText) {
  const text = cellText.trim()
  if (!text) {
    return []
  }
  const identifiers = text.split(IDENTIFIER_SEPARATOR)
  return identifiers.every((identifier) => WORK_ITEM_ID.test(identifier)) ? identifiers : null
}

// Problems of the plan of an EPIC, checked by `atelier check-plan`: « Lots » section, a single
// non-empty table, a « Chantier » column, positive and unique orders, well formed « Chantier »
// cells, no identifier cited twice. Each problem about a row names its lot.
export function epicPlanProblems(planText, vocabulary = VOCABULARY) {
  const table = readLotsTable(planText, vocabulary)
  const { section: title, columns } = vocabulary.epicPlan
  const section = `« ## ${title} »`
  const name = `« ${columns.workItem} »`
  switch (table.kind) {
    case 'no-section':
      return [`Section ${section} absente du plan.`]
    case 'no-table':
      return [`Aucun tableau dans la section ${section}.`]
    case 'several-tables':
      return [`Plusieurs tableaux dans la section ${section} : un seul est permis.`]
    case 'empty-table':
      return [`Le tableau de la section ${section} n’a aucune ligne de lot.`]
    case 'no-column': {
      const missing = ['order', 'workItem'].filter((key) => table.columns[key] < 0).map((key) => `« ${columns[key]} »`)
      return [`Le tableau de la section ${section} n’a pas de colonne ${missing.join(' ni ')}.`]
    }
  }
  const problems = []
  // Line of the plan (1-based) where each order and each cited identifier first appears.
  const orders = new Map()
  const cited = new Map()
  table.rows.forEach((row) => {
    const order = row.cells[table.columns.order]?.text ?? ''
    const line = row.line + 1
    const label = order ? `${order} (ligne ${line} du plan)` : `de la ligne ${line} du plan`
    if (!LOT_ORDER.test(order)) {
      problems.push(`Lot ${label} : l’ordre doit être un entier positif.`)
    } else if (orders.has(order)) {
      problems.push(`Lot ${label} : ordre en double (déjà à la ligne ${orders.get(order)}).`)
    } else {
      orders.set(order, line)
    }
    if (row.cells.length > table.header.length) {
      problems.push(`Lot ${label} : ${row.cells.length} cellule(s) au lieu de ${table.header.length} (celles de l’en-tête) ; un « | » dans le texte d’un lot compte comme séparateur : retire-le.`)
    } else if (row.cells.length < table.header.length) {
      problems.push(`Lot ${label} : ${row.cells.length} cellule(s) au lieu de ${table.header.length} (celles de l’en-tête) : il manque des cellules.`)
    }
    const identifiers = workItemsOfCell(row.cells[table.columns.workItem]?.text ?? '')
    if (identifiers === null) {
      problems.push(`Lot ${label} : la colonne ${name} doit être vide ou une liste d’identifiants (TEC-80) séparés par « , » (virgule, espace).`)
      return
    }
    for (const identifier of [...new Set(identifiers.filter((id, position) => identifiers.indexOf(id) !== position))]) {
      problems.push(`Lot ${label} : ${identifier} est cité plusieurs fois dans ce lot.`)
    }
    for (const identifier of new Set(identifiers)) {
      if (cited.has(identifier)) {
        problems.push(`Lot ${label} : ${identifier} est déjà cité par le lot de la ligne ${cited.get(identifier)} du plan.`)
      } else {
        cited.set(identifier, line)
      }
    }
  })
  return problems
}

// Lots of the plan of an EPIC in codes, for `atelier list --problems` (no sentence in the model):
// - { kind: 'ok', lots: [{ order, workItems }] }, in the order of the plan (an identifier cited
//   twice is not a problem of the plan);
// - { kind: 'invalid', problems: [{ code, order, workItems }] }: `order` is null when the lot has
//   none or not a positive integer, `workItems` the identifiers of its cell, [] when malformed;
//   codes 'several-tables', 'empty-table', 'invalid-order', 'duplicate-order', 'cell-count',
//   'malformed-cell';
// - { kind: 'no-section' | 'no-table' | 'no-column' }: a plan that is not checked ('no-column':
//   no « Chantier » column; without the order column only, every lot is an 'invalid-order').
export function lotsOfPlan(planText, vocabulary = VOCABULARY) {
  const table = readLotsTable(planText, vocabulary)
  // A table with the « Chantier » column but no order column is checked: each lot has no order.
  const checkedWithoutOrder = table.kind === 'no-column' && table.columns.workItem >= 0
  if (['no-section', 'no-table'].includes(table.kind) || (table.kind === 'no-column' && !checkedWithoutOrder)) {
    return { kind: table.kind }
  }
  if (checkedWithoutOrder && !table.rows.length) {
    return { kind: 'invalid', problems: [{ code: 'empty-table', order: null, workItems: [] }] }
  }
  if (table.kind === 'several-tables' || table.kind === 'empty-table') {
    return { kind: 'invalid', problems: [{ code: table.kind, order: null, workItems: [] }] }
  }
  const problems = []
  const lots = []
  const seen = new Set()
  for (const row of table.rows) {
    const text = row.cells[table.columns.order]?.text ?? ''
    const valid = LOT_ORDER.test(text)
    const order = valid ? Number(text) : null
    const cell = workItemsOfCell(row.cells[table.columns.workItem]?.text ?? '')
    const workItems = cell ?? []
    const problem = (code) => problems.push({ code, order, workItems })
    if (!valid) {
      problem('invalid-order')
    } else if (seen.has(order)) {
      problem('duplicate-order')
    }
    seen.add(order)
    if (row.cells.length !== table.header.length) {
      problem('cell-count')
    }
    if (cell === null) {
      problem('malformed-cell')
    }
    lots.push({ order, workItems })
  }
  return problems.length ? { kind: 'invalid', problems } : { kind: 'ok', lots }
}

// ---------- Writing ----------
// Writes replace only the bytes aimed at, by position in the original text: line endings, the
// commented table and everything else stay as they are.

// The lot of the table citing `id` in its « Chantier » cell: { order, text (the lot's text),
// identifiers } or null. `table` is a readLotsTable result of kind 'ok'.
export function lotCiting(table, id) {
  for (const row of table.rows) {
    const identifiers = workItemsOfCell(row.cells[table.columns.workItem]?.text ?? '') ?? []
    if (identifiers.includes(id)) {
      return lotOf(table, row)
    }
  }
  return null
}

// The order of the first lot citing `id` in the plan text of an EPIC, as written in the plan, or ''
// when there is none (no table, unreadable table, `id` not cited). Identifiers are compared as a whole.
export function lotOrderOf(planText, id, vocabulary = VOCABULARY) {
  const table = readLotsTable(planText, vocabulary)
  if (table.kind !== 'ok') {
    return ''
  }
  return lotCiting(table, id)?.order ?? ''
}

// The lot of the table at `order` (as written in the plan): { order, text, identifiers } or null.
export function lotAt(table, order) {
  const row = table.rows.find((candidate) => candidate.cells[table.columns.order]?.text === order)
  return row ? lotOf(table, row) : null
}

function lotOf(table, row) {
  return {
    order: row.cells[table.columns.order].text,
    text: table.columns.lot < 0 ? '' : (row.cells[table.columns.lot]?.text ?? ''),
    identifiers: workItemsOfCell(row.cells[table.columns.workItem]?.text ?? '') ?? [],
    row,
  }
}

// The identifier of `identifiers` (a lot's « Chantier » cell) that `id` takes the place of: the
// first of them found in `replaced` (its rel_replaces), or null when there is none or `id` is
// already in the cell.
export function replacedIn(identifiers, id, replaced = []) {
  if (identifiers.includes(id)) {
    return null
  }
  return identifiers.find((identifier) => replaced.includes(identifier)) ?? null
}

// The plan text with `id` in the « Chantier » cell of the lot at `order`: after the identifiers
// already there, or in the place of the first of `replaced` found there. Unchanged when `id` is
// already in the cell. The lot must exist and the plan have no problem (epicPlanProblems).
export function withWorkItemInLot(planText, order, id, replaced = [], vocabulary = VOCABULARY) {
  const table = readLotsTable(planText, vocabulary)
  const lot = lotAt(table, order)
  if (lot.identifiers.includes(id)) {
    return planText
  }
  const taken = replacedIn(lot.identifiers, id, replaced)
  const identifiers = taken === null ? [...lot.identifiers, id] : lot.identifiers.map((identifier) => (identifier === taken ? id : identifier))
  const cell = lot.row.cells[table.columns.workItem]
  const raw = planText.slice(cell.start, cell.end)
  const text = identifiers.join(IDENTIFIER_SEPARATOR)
  const written = raw.trim() ? `${raw.slice(0, raw.length - raw.trimStart().length)}${text}${raw.slice(raw.trimEnd().length)}` : ` ${text} `
  return planText.slice(0, cell.start) + written + planText.slice(cell.end)
}

// The plan text with a lot added right after the last row of the table: the next order (the
// greatest + 1), `id`, `objective`, `type`, and the empty mark (« — ») in every other column (found
// by their name in the header). The line ending of the table is reused.
export function withAddedLot(planText, { id, objective, type }, vocabulary = VOCABULARY) {
  const table = readLotsTable(planText, vocabulary)
  const { columns, none } = vocabulary.epicPlan
  const orders = table.rows.map((row) => Number(row.cells[table.columns.order]?.text)).filter(Number.isInteger)
  const values = { order: String(Math.max(0, ...orders) + 1), workItem: id, lot: objective, envisagedType: type }
  const byName = new Map(Object.entries(columns).map(([key, name]) => [name, values[key] ?? none]))
  const line = `| ${table.header.map((name) => byName.get(name) ?? none).join(' | ')} |`
  const atEnd = planText.slice(table.end)
  const eol = atEnd.startsWith('\r\n') || (!atEnd && planText.includes('\r\n')) ? '\r\n' : '\n'
  return `${planText.slice(0, table.end)}${eol}${line}${atEnd}`
}

// ---------- Listing ----------

// Longest lot text shown by the listing, and the mark of a cut text.
const SHOWN_TEXT_LENGTH = 60
const CUT_MARK = '…'

// Whether `text` is a work item identifier (any case), as opposed to a lot order.
export function isWorkItemId(text) {
  return WORK_ITEM_ID.test(String(text).toUpperCase())
}

// Why an objective cannot be written in a table cell, or null.
export function objectiveProblem(objective) {
  if (!objective.trim()) {
    return 'L’objectif du lot est vide.'
  }
  if (objective.includes('|')) {
    return 'L’objectif du lot ne peut pas contenir « | » (séparateur des cellules du tableau).'
  }
  if (/[\r\n]/.test(objective)) {
    return 'L’objectif du lot doit tenir sur une seule ligne.'
  }
  return null
}

// The first 60 characters of a lot text, followed by « … » when it is longer.
export function shownLotText(text) {
  const characters = [...text]
  return characters.length > SHOWN_TEXT_LENGTH ? `${characters.slice(0, SHOWN_TEXT_LENGTH).join('')}${CUT_MARK}` : text
}

// What `atelier epic-lot` lists for the child `workItem` of the EPIC `epic`. `table` is a
// readLotsTable result of kind 'ok'; `replaces` the ids the child replaces (all its versions);
// `children` the children of the EPIC known anywhere, [{ id, branches }] (describeRelation: `branches`
// is empty when the child is in the current tree). A child is « elsewhere » when it is absent from the
// current tree and from the plan, whatever its status on its branches: only the current tree judges a
// status (ADR 0041).
export function epicLotListing({ epic, workItem, table, replaces, children }) {
  const lots = table.rows.map((row) => lotOf(table, row))
  const cited = new Set(lots.flatMap((lot) => lot.identifiers))
  const orderOf = (id) => {
    const lot = lots.find((candidate) => candidate.identifiers.includes(id))
    return lot ? Number(lot.order) : null
  }
  return {
    epic,
    workItem,
    lots: lots.map((lot) => ({ order: Number(lot.order), text: shownLotText(lot.text), workItems: lot.identifiers })),
    inLot: orderOf(workItem),
    replacedLots: replaces.filter((id) => orderOf(id) !== null).map((id) => ({ id, order: orderOf(id) })),
    elsewhere: children
      .filter((child) => child.id !== workItem && child.branches.length > 0 && !cited.has(child.id))
      .map(({ id, branches }) => ({ id, branches })),
  }
}

// ---------- check-spec warning ----------

// The warning `atelier check-spec` gives about the child `id` of the EPIC `epic` whose plan text is
// `planText`, or null: a plan with problems is to be corrected; a child absent from the « Chantier »
// column is to be placed by `atelier epic-lot`.
export function missingLotWarning({ epic, id, planText }, vocabulary = VOCABULARY) {
  if (epicPlanProblems(planText, vocabulary).length) {
    return `Le plan de ${epic} est à corriger (voir atelier check-plan) : ${id} ne peut pas y être inscrit.`
  }
  if (lotCiting(readLotsTable(planText, vocabulary), id)) {
    return null
  }
  return `${id} n’est cité par aucun lot du plan de ${epic} (colonne « ${vocabulary.epicPlan.columns.workItem} ») : lance atelier epic-lot pour l’inscrire.`
}
