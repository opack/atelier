// Follow-ups of a report (« Suites » section): reading the F<n> items and their closing lines, inserting
// a closing line, and the state of a follow-up given the work items that cite it. Pure functions: no access to the disk.

import { escapeRegExp, hasUnclosedCodeBlock, hasUnclosedComment, visibleLines, FIXED_NAMES } from './common.mjs'
import { RELATION_FIELDS } from './relations.mjs'
import { VOCABULARY } from './vocabulary.mjs'

const FOLLOW_UPS = VOCABULARY.followUps

const SECTION_TITLE = new RegExp(`^(?:\\d+\\.?\\s+)?${escapeRegExp(FOLLOW_UPS.section)}$`)

const DEBT_AND_FOLLOW_UPS_TITLE = new RegExp(`^(?:\\d+\\.?\\s+)?${escapeRegExp(FOLLOW_UPS.debtAndFollowUps)}$`)

// The one list marker shared by every form of a line of the section: `-`, `*`, `+`, `1.` or `1)`.
const MARKER = '(?:[-*+]|\\d+[.)])'
const ITEM = new RegExp(`^ {0,1}${MARKER}\\s+F(\\d+)\\s*:\\s*(.*)$`)
const ITEM_PREFIX = new RegExp(`^\\s*${MARKER}\\s+`)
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
// not; each with `lastLine`, the index of its last line of continuation or sub-item, and `subIndent`,
// the indentation of its first sub-item, else the column of its content),
// strayItems (top-level list items without F<n>), hasNone (a « Aucune. » line) }.
// A sub-item « écartée le AAAA-MM-JJ : raison » or « faite le AAAA-MM-JJ : constat » closes the follow-up;
// one that starts with a closing keyword but is malformed (no date, invalid date, no text) closes nothing
// and is listed in `malformedClosures`. Other sub-items are the `details`.
export function readFollowUpsSection(reportText) {
  const result = { found: false, debtAndFollowUps: false, followUps: [], strayItems: [], looseLines: [], hasNone: false }
  let inSection = false
  let current = null
  let listOpen = false // a top-level list item was read, so sub-items have a parent
  let afterItem = false // the previous line was a list item or its continuation: a text line continues it
  let subSeen = false // the current follow-up has a sub-item, whose indentation is its `subIndent`
  for (const [index, line] of visibleLines(reportText).entries()) {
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
      current = {
        id: `F${item[1]}`,
        text: item[2].trim(),
        details: [],
        closure: null,
        malformedClosures: [],
        lastLine: index,
        subIndent: ' '.repeat(ITEM_PREFIX.exec(line)[0].length),
      }
      subSeen = false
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
      } else if (current) {
        current.lastLine = index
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
    current.lastLine = index
    if (!subSeen) {
      current.subIndent = /^\s*/.exec(line)[0]
      subSeen = true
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

const projection = ({ followUps, strayItems, looseLines, hasNone }) => JSON.stringify({
  followUps: followUps.map(({ id, text, details, closure, malformedClosures }) => ({ id, text, details, closure, malformedClosures })),
  strayItems,
  looseLines,
  hasNone,
})

// Closes the follow-up `id` of a report: adds the closing line `{ kind, date, text }` as a sub-item after
// the last line of the follow-up, by position in the raw text (no other byte changes). The result is read
// back and refused unless it closes exactly that follow-up with that text and changes nothing else.
// Returns { report, line (the closing line written, without indentation or marker) } or { error }.
export function closeFollowUp(reportText, id, { kind, date, text }) {
  const keyword = Object.hasOwn(FOLLOW_UPS.closures, kind) ? FOLLOW_UPS.closures[kind] : undefined
  const cleaned = String(text ?? '').trim()
  if (!keyword) {
    return { error: `genre de fermeture inconnu « ${kind} » (attendu ${Object.keys(FOLLOW_UPS.closures).join(' ou ')}).` }
  }
  if (!isRealDate(date)) {
    return { error: `date « ${date} » invalide (attendu AAAA-MM-JJ).` }
  }
  if (!cleaned) {
    return { error: 'texte de fermeture vide.' }
  }
  const before = readFollowUpsSection(reportText)
  const target = before.followUps.find((followUp) => followUp.id === id)
  if (!target) {
    return { error: `suite ${id} introuvable dans la section « ${FOLLOW_UPS.section} ».` }
  }
  const line = `${keyword} ${FOLLOW_UPS.dateMarker} ${date} : ${cleaned}`
  const newLine = `${target.subIndent}- ${line}`
  // Offset of the end of the target's last line, whose terminator the new line takes.
  let end = -1
  for (let line = 0; line <= target.lastLine; line++) {
    end = reportText.indexOf('\n', end + 1)
    if (end === -1) {
      break
    }
  }
  let report
  if (end === -1) {
    // Last line without terminator: it gets the file's terminator, the new line none.
    const eol = reportText.match(/\r?\n/g)?.at(-1) ?? '\n'
    report = `${reportText}${eol}${newLine}`
  } else {
    const eol = reportText[end - 1] === '\r' ? '\r\n' : '\n'
    report = `${reportText.slice(0, end + 1)}${newLine}${eol}${reportText.slice(end + 1)}`
  }
  const expected = structuredClone(before)
  expected.followUps.find((followUp) => followUp.id === id).closure = { kind, date, text: cleaned.normalize('NFC') }
  const after = readFollowUpsSection(report)
  if (projection(after) !== projection(expected)) {
    return { error: `le texte de fermeture changerait la lecture du bilan (retour à la ligne, titre ou suite dans le texte ?) : ${id} non fermée.` }
  }
  return { report, line }
}

// Why a follow-up cannot be closed by hand, in French, or null when it is open. `followUp`: { id (the
// reference <ID>/F<n>), closure }; `citing`: [{ id, status, branches, doneAt }] (see followUpState).
export function closeRefusal(followUp, citing) {
  const { state, by } = followUpState(followUp, citing)
  if (state === 'open') {
    return null
  }
  if (followUp.closure) {
    const { kind, date } = followUp.closure
    return `${followUp.id} est déjà fermée : ${FOLLOW_UPS.closures[kind]} ${FOLLOW_UPS.dateMarker} ${date}.`
  }
  if (state === 'closed') {
    const closer = citing.find((item) => item.status === 'done')
    return `${followUp.id} est déjà fermée par ${closer.id} (done le ${closer.doneAt}).`
  }
  const names = by.map(({ id, branches }) => `${id} (${branches.length ? branches.join(', ') : 'ici'})`).join(', ')
  const [these, its] = by.length > 1 ? ['ces chantiers', 'leur'] : ['ce chantier', 'son']
  return `${followUp.id} est en cours : citée par ${names}. Abandonne ${these} ou retire la référence de ${its} ${RELATION_FIELDS.origin} pour l’écarter.`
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

// The citers { id, status, branches } of the follow-up `followUpId` of the work item `origin`.
export function citersOf(citers, origin, followUpId) {
  return citers
    .filter(({ references }) => references.some(([id, number]) => id === origin && number === followUpId))
    .map(({ id, status, branches }) => ({ id, status, branches }))
}

// Open and in-progress follow-ups of the done work items. `origins`: [{ id, doneAt, reportText }];
// `citers`: [{ id, status, branches, references: [[origin id, follow-up id]] }] (`branches` is empty
// for a citer of the current tree). Sorted by closing date of the origin, work item number, follow-up
// number. Entries: { id, origin, text, state, closedAt, by, malformed (malformed closing lines) }.
export function openFollowUps(origins, citers) {
  const entries = origins.flatMap(({ id: origin, doneAt, reportText }) => parseFollowUps(reportText).flatMap((followUp) => {
    const citing = citersOf(citers, origin, followUp.id)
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
