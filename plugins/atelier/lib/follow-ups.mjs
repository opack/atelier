// Follow-ups of a report (« Suites » section): reading the F<n> items and their closing lines, and
// the state of a follow-up given the work items that cite it. Pure functions: no access to the disk.

import { escapeRegExp, hasUnclosedCodeBlock, hasUnclosedComment, visibleLines, FIXED_NAMES } from './common.mjs'
import { VOCABULARY } from './vocabulary.mjs'

const FOLLOW_UPS = VOCABULARY.followUps

const SECTION_TITLE = new RegExp(`^(?:\\d+\\.?\\s+)?${escapeRegExp(FOLLOW_UPS.section)}$`)

const DEBT_AND_FOLLOW_UPS_TITLE = new RegExp(`^(?:\\d+\\.?\\s+)?${escapeRegExp(FOLLOW_UPS.debtAndFollowUps)}$`)

// The one list marker shared by every form of a line of the section: `-`, `*`, `+`, `1.` or `1)`.
const MARKER = '(?:[-*+]|\\d+[.)])'
const ITEM = new RegExp(`^ {0,1}${MARKER}\\s+F(\\d+)\\s*:\\s*(.*)$`)
const TOP_ITEM = new RegExp(`^ {0,1}${MARKER}\\s+(.*\\S)\\s*$`)
const SUB_ITEM = new RegExp(`^\\s+${MARKER}\\s+(.*\\S)\\s*$`)

const KIND_BY_KEYWORD = new Map(Object.entries(FOLLOW_UPS.closures).map(([kind, keyword]) => [keyword, kind]))
const KEYWORDS = [...KIND_BY_KEYWORD.keys()].map(escapeRegExp).join('|')

const CLOSURE_START = new RegExp(`^(${KEYWORDS})(?![\\p{L}\\d])`, 'iu')
// A line written like a follow-up (« F2 : texte ») but without list marker.
const MISPLACED_ITEM = /^F\d+\s*:/

const DATE_MARKER = escapeRegExp(FOLLOW_UPS.dateMarker)
const CLOSURE = new RegExp(`^(${KEYWORDS})\\s+${DATE_MARKER}\\s+(\\d{4}-\\d{2}-\\d{2})\\s*:\\s*(\\S.*)$`, 'iu')

function isRealDate(date) {
  const parsed = new Date(`${date}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

// Reads the « Suites » section of a report: { found (level-2 section present), debtAndFollowUps (the
// old « Dette et suites » section is present), followUps (the F<n> items of the section, numbered or
// not), strayItems (top-level list items without F<n>), hasNone (a « Aucune. » line) }.
// A sub-item « écartée le AAAA-MM-JJ : raison » or « faite le AAAA-MM-JJ : constat » closes the follow-up;
// one that starts with a closing keyword but is malformed (no date, invalid date, no text) closes nothing
// and is listed in `malformedClosures`. Other sub-items are the `details`.
export function readFollowUpsSection(reportText) {
  const result = { found: false, debtAndFollowUps: false, followUps: [], strayItems: [], looseLines: [], hasNone: false }
  let inSection = false
  let current = null
  let listOpen = false // a top-level list item was read, so sub-items have a parent
  let afterItem = false // the previous line was a list item or its continuation: a text line continues it
  for (const line of visibleLines(reportText)) {
    const heading = /^ {0,3}##(?!#)\s+(.*?)\s*$/.exec(line)
    if (heading) {
      inSection = SECTION_TITLE.test(heading[1])
      result.found ||= inSection
      result.debtAndFollowUps ||= DEBT_AND_FOLLOW_UPS_TITLE.test(heading[1])
      current = null
      listOpen = false
      afterItem = false
      continue
    }
    if (!inSection) {
      continue
    }
    if (/^ {0,3}#(?!#)(\s|$)/.test(line)) {
      inSection = false
      current = null
      continue
    }
    if (!line.trim()) {
      afterItem = false
      continue
    }
    const item = ITEM.exec(line)
    if (item) {
      current = { id: `F${item[1]}`, text: item[2].trim(), details: [], closure: null, malformedClosures: [] }
      result.followUps.push(current)
      listOpen = afterItem = true
      continue
    }
    const top = TOP_ITEM.exec(line)
    if (top) {
      // A top-level list item that is not an F<n> cuts the current follow-up; a closing line without
      // indentation is kept as malformed on the previous one, without closing it.
      if (current && CLOSURE_START.test(top[1])) {
        current.malformedClosures.push(top[1])
      }
      result.strayItems.push(top[1])
      current = null
      listOpen = afterItem = true
      continue
    }
    const sub = SUB_ITEM.exec(line)
    if (!sub) {
      result.hasNone ||= line.trim() === FOLLOW_UPS.none
      // A continuation line cannot be a follow-up or a closing line written without list marker.
      const misplaced = MISPLACED_ITEM.test(line.trim()) || CLOSURE_START.test(line.trim())
      if ((!afterItem || misplaced) && line.trim() !== FOLLOW_UPS.none) {
        result.looseLines.push(line.trim())
      }
      afterItem = afterItem && listOpen && !misplaced
      if (!afterItem) {
        current = null
        listOpen = false
      }
      continue
    }
    if (!listOpen) {
      result.looseLines.push(line.trim())
      afterItem = false
      continue
    }
    afterItem = true
    if (!current) {
      continue
    }
    const content = sub[1]
    if (!CLOSURE_START.test(content)) {
      current.details.push(content)
      continue
    }
    const closure = CLOSURE.exec(content)
    if (closure && isRealDate(closure[2])) {
      current.closure ??= { kind: KIND_BY_KEYWORD.get(closure[1].toLowerCase()), date: closure[2], text: closure[3].trim() }
    } else {
      current.malformedClosures.push(content)
    }
  }
  return result
}

// The follow-ups of a report: the `followUps` of its « Suites » section.
export function parseFollowUps(reportText) {
  return readFollowUpsSection(reportText).followUps
}

// Why a report cannot close its work item, as a list (null: no report). Pure: the caller prefixes the
// problems with the file name.
export function reportCloseProblems(reportText) {
  const title = FOLLOW_UPS.section
  if (reportText === null || reportText === undefined) {
    return [`bilan absent : écris-le (${FIXED_NAMES.report}), avec une section « ${title} ».`]
  }
  const problems = []
  if (hasUnclosedComment(reportText)) {
    problems.push('commentaire HTML non refermé (`<!--` sans `-->`) : il masque la fin du bilan.')
  }
  if (hasUnclosedCodeBlock(reportText)) {
    problems.push('bloc de code non refermé (``` ou ~~~ sans fermeture) : il masque la fin du bilan.')
  }
  const section = readFollowUpsSection(reportText)
  if (section.debtAndFollowUps) {
    problems.push(`section « ${FOLLOW_UPS.debtAndFollowUps} » à répartir entre « ${FOLLOW_UPS.assumedDebt} » et « ${title} ».`)
  }
  if (!section.found) {
    problems.push(`section « ${title} » absente : ajoute-la (« ${FOLLOW_UPS.none} » s’il n’y en a pas).`)
    return problems
  }
  section.strayItems.forEach((text) => problems.push(`« ${title} » : l’élément « ${text} » n’a pas d’identifiant F<n> en tête (« - F1 : texte »).`))
  section.looseLines.forEach((text) => {
    if (MISPLACED_ITEM.test(text) || CLOSURE_START.test(text)) {
      problems.push(`« ${title} » : ligne « ${text} » sans marqueur de liste : une suite s’écrit « - F2 : texte », une fermeture « - ${FOLLOW_UPS.closures.done} ${FOLLOW_UPS.dateMarker} AAAA-MM-JJ : constat » en sous-élément ; sinon reformule.`)
    } else {
      problems.push(`« ${title} » : la ligne « ${text} » n’est ni un élément de liste, ni un sous-élément d’une suite, ni la suite d’une ligne précédente.`)
    }
  })
  section.followUps.forEach(({ id, malformedClosures }) => malformedClosures.forEach((text) => {
    problems.push(`« ${title} » : ${id} : fermeture mal formée « ${text} » (attendu : ${Object.values(FOLLOW_UPS.closures).map((keyword) => `« ${keyword} ${FOLLOW_UPS.dateMarker} AAAA-MM-JJ : texte »`).join(' ou ')}).`)
  }))
  const seen = new Set()
  const numbers = []
  for (const { id, text } of section.followUps) {
    if (/^F0/.test(id)) {
      problems.push(`« ${title} » : ${id} refusé (les identifiants commencent à F1, sans zéro en tête).`)
      continue
    }
    if (seen.has(id)) {
      problems.push(`« ${title} » : ${id} en double.`)
    } else {
      numbers.push(Number(id.slice(1)))
    }
    seen.add(id)
    if (!text) {
      problems.push(`« ${title} » : ${id} sans texte.`)
    }
  }
  if (numbers.length && Math.max(...numbers) !== numbers.length) {
    problems.push(`« ${title} » : trou dans la numérotation (${[...seen].join(', ')}) ; attendu F1 à F${Math.max(...numbers)} sans trou.`)
  }
  const hasItems = section.followUps.length > 0 || section.strayItems.length > 0
  if (section.hasNone && hasItems) {
    problems.push(`« ${title} » : « ${FOLLOW_UPS.none} » à côté de suites ; garde l’un ou l’autre.`)
  } else if (!section.hasNone && !hasItems) {
    problems.push(`« ${title} » : section vide ; liste les suites (« - F1 : texte ») ou écris « ${FOLLOW_UPS.none} ».`)
  }
  return problems
}

// State of a follow-up: `closed` by a closing line, else by a citing work item done in the current tree;
// `in-progress` when a citing work item is neither done nor abandoned (status null: only on other
// branches), all listed in `by`; otherwise `open`. `citing` items: { id, status, branches }.
export function followUpState(followUp, citing) {
  if (followUp.closure || citing.some((item) => item.status === 'done')) {
    return { state: 'closed', by: [] }
  }
  const by = citing
    .filter((item) => item.status !== 'abandoned')
    .map((item) => ({ id: item.id, branches: item.branches }))
  return by.length ? { state: 'in-progress', by } : { state: 'open', by: [] }
}

const numberOf = (id) => Number(/(\d+)$/.exec(id)?.[1] ?? 0)

// Open and in-progress follow-ups of the done work items. `origins`: [{ id, doneAt, reportText }];
// `citers`: [{ id, status, branches, references: [[origin id, follow-up id]] }] (`branches` is empty
// for a citer of the current tree). Sorted by closing date of the origin, work item number, follow-up
// number. Entries: { id, origin, text, state, closedAt, by, malformed (malformed closing lines) }.
export function openFollowUps(origins, citers) {
  const entries = origins.flatMap(({ id: origin, doneAt, reportText }) => parseFollowUps(reportText).flatMap((followUp) => {
    const citing = citers
      .filter(({ references }) => references.some(([id, number]) => id === origin && number === followUp.id))
      .map(({ id, status, branches }) => ({ id, status, branches }))
    const { state, by } = followUpState(followUp, citing)
    return state === 'closed'
      ? []
      : [{ id: `${origin}/${followUp.id}`, origin, text: followUp.text, state, closedAt: doneAt, by, malformed: followUp.malformedClosures }]
  }))
  return entries.sort((a, b) => String(a.closedAt).localeCompare(String(b.closedAt))
    || numberOf(a.origin) - numberOf(b.origin)
    || a.origin.localeCompare(b.origin)
    || numberOf(a.id.split('/')[1]) - numberOf(b.id.split('/')[1]))
}

// The object printed by `--json`.
export function followUpJson({ id, origin, text, state, closedAt, by }) {
  return { id, origin, text, state, closedAt, by }
}

// Text lines of a follow-up, in French.
export function followUpLines(entry) {
  const state = entry.state === 'open' ? 'ouverte' : 'en cours'
  const by = entry.by.map(({ id, branches }) => `${id} (${branches.length ? branches.join(', ') : 'ici'})`).join(', ')
  const lines = [`${entry.id} : ${entry.text} [${state}, bilan clos le ${entry.closedAt}]${by ? ` : ${by}` : ''}`]
  entry.malformed.forEach((text) => lines.push(`  ${entry.id} : fermeture mal formée « ${text} », la suite reste ${state}.`))
  return lines
}
