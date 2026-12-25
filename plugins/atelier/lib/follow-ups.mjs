// Follow-ups of a report (« Suites » section): reading the F<n> items and their closing lines, inserting
// a closing line, and the state of a follow-up given the work items that cite it. Pure functions: no access to the disk.

import { escapeRegExp, isRealDate, unclosedBlockProblems, visibleLines, FIXED_NAMES } from './common.mjs'
import { RELATION_FIELDS } from './relations.mjs'
import { VOCABULARY, perVocabulary } from './vocabulary.mjs'

// The one list marker shared by every form of a line of the section: `-`, `*`, `+`, `1.` or `1)`.
const MARKER = '(?:[-*+]|\\d+[.)])'
const ITEM = new RegExp(`^ {0,1}${MARKER}\\s+F(\\d+)\\s*:\\s*(.*)$`)
const ITEM_PREFIX = new RegExp(`^\\s*${MARKER}\\s+`)
const TOP_ITEM = new RegExp(`^ {0,1}${MARKER}\\s+(.*\\S)\\s*$`)
const SUB_ITEM = new RegExp(`^\\s+${MARKER}\\s+(.*\\S)\\s*$`)

// A line written like a follow-up (« F2 : texte ») but without list marker.
const MISPLACED_ITEM = /^F\d+\s*:/

// What is read with a vocabulary in a report: the titles of the follow-ups section and of the old
// « Dette et suites » section, the closing keywords (and the kind each one means), the start of a
// closing line and a whole closing line. No `\b` after a keyword, which may end with any character.
const termsOf = perVocabulary((vocabulary) => {
  const { section, debtAndFollowUps, closures, dateMarker } = vocabulary.followUps
  const titlePattern = (title) => new RegExp(`^(?:\\d+\\.?\\s+)?${escapeRegExp(title)}$`)
  const kindByKeyword = new Map(Object.entries(closures).map(([kind, keyword]) => [keyword, kind]))
  const keywords = [...kindByKeyword.keys()].map(escapeRegExp).join('|')
  return {
    sectionTitle: titlePattern(section),
    debtAndFollowUpsTitle: titlePattern(debtAndFollowUps),
    kindByKeyword,
    closureStart: new RegExp(`^(${keywords})(?![\\p{L}\\d])`, 'iu'),
    closure: new RegExp(`^(${keywords})\\s+${escapeRegExp(dateMarker)}\\s+(\\d{4}-\\d{2}-\\d{2})\\s*:\\s*(\\S.*)$`, 'iu'),
  }
})

// Reads the « Suites » section of a report: { found (level-2 section present), debtAndFollowUps (the
// old « Dette et suites » section is present), followUps (the F<n> items of the section, numbered or
// not; each with `lastLine`, the index of its last line of continuation or sub-item, and `subIndent`,
// the indentation of its first sub-item, else the column of its content),
// strayItems (top-level list items without F<n>), hasNone (a « Aucune. » line) }.
// A sub-item « écartée le AAAA-MM-JJ : raison » or « faite le AAAA-MM-JJ : constat » closes the follow-up;
// one that starts with a closing keyword but is malformed (no date, invalid date, no text) closes nothing
// and is listed in `malformedClosures`. Other sub-items are the `details`.
// The titles and keywords are those of `vocabulary`, the language of the report.
export function readFollowUpsSection(reportText, vocabulary = VOCABULARY) {
  const { none } = vocabulary.followUps
  const { sectionTitle, debtAndFollowUpsTitle, kindByKeyword, closureStart, closure: closureLine } = termsOf(vocabulary)
  const result = { found: false, debtAndFollowUps: false, followUps: [], strayItems: [], looseLines: [], hasNone: false }
  let inSection = false
  let current = null
  let listOpen = false // a top-level list item was read, so sub-items have a parent
  let afterItem = false // the previous line was a list item or its continuation: a text line continues it
  let subSeen = false // the current follow-up has a sub-item, whose indentation is its `subIndent`
  for (const [index, line] of visibleLines(reportText).entries()) {
    const heading = /^ {0,3}##(?!#)\s+(.*?)\s*$/.exec(line)
    if (heading) {
      inSection = sectionTitle.test(heading[1])
      result.found ||= inSection
      result.debtAndFollowUps ||= debtAndFollowUpsTitle.test(heading[1])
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
      if (current && closureStart.test(top[1])) {
        current.malformedClosures.push(top[1])
      }
      result.strayItems.push(top[1])
      current = null
      listOpen = afterItem = true
      continue
    }
    const sub = SUB_ITEM.exec(line)
    if (!sub) {
      result.hasNone ||= line.trim() === none
      // A continuation line cannot be a follow-up or a closing line written without list marker.
      const misplaced = MISPLACED_ITEM.test(line.trim()) || closureStart.test(line.trim())
      if ((!afterItem || misplaced) && line.trim() !== none) {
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
    if (!closureStart.test(content)) {
      current.details.push(content)
      continue
    }
    const closure = closureLine.exec(content)
    if (closure && isRealDate(closure[2])) {
      current.closure ??= { kind: kindByKeyword.get(closure[1].toLowerCase()), date: closure[2], text: closure[3].trim() }
    } else {
      current.malformedClosures.push(content)
    }
  }
  return result
}

// The follow-ups of a report: the `followUps` of its « Suites » section.
export function parseFollowUps(reportText, vocabulary = VOCABULARY) {
  return readFollowUpsSection(reportText, vocabulary).followUps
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
// The line is written with the keywords of `vocabulary`, the language of the report.
export function closeFollowUp(reportText, id, { kind, date, text }, vocabulary = VOCABULARY) {
  const { closures, dateMarker, section } = vocabulary.followUps
  const keyword = Object.hasOwn(closures, kind) ? closures[kind] : undefined
  const cleaned = String(text ?? '').trim()
  if (!keyword) {
    return { error: `genre de fermeture inconnu « ${kind} » (attendu ${Object.keys(closures).join(' ou ')}).` }
  }
  if (!isRealDate(date)) {
    return { error: `date « ${date} » invalide (attendu AAAA-MM-JJ).` }
  }
  if (!cleaned) {
    return { error: 'texte de fermeture vide.' }
  }
  const before = readFollowUpsSection(reportText, vocabulary)
  const target = before.followUps.find((followUp) => followUp.id === id)
  if (!target) {
    return { error: `suite ${id} introuvable dans la section « ${section} ».` }
  }
  const line = `${keyword} ${dateMarker} ${date} : ${cleaned}`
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
  const after = readFollowUpsSection(report, vocabulary)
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
    const { closures, dateMarker } = VOCABULARY.followUps
    return `${followUp.id} est déjà fermée : ${closures[kind]} ${dateMarker} ${date}.`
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
// problems with the file name. The report is read in the language of `vocabulary`, whose titles and
// keywords the messages cite.
export function reportCloseProblems(reportText, vocabulary = VOCABULARY) {
  const { section: title, debtAndFollowUps, assumedDebt, closures, dateMarker, none } = vocabulary.followUps
  const { closureStart } = termsOf(vocabulary)
  if (reportText === null || reportText === undefined) {
    return [`bilan absent : écris-le (${FIXED_NAMES.report}), avec une section « ${title} ».`]
  }
  const problems = unclosedBlockProblems(reportText, 'la fin du bilan')
  const section = readFollowUpsSection(reportText, vocabulary)
  if (section.debtAndFollowUps) {
    problems.push(`section « ${debtAndFollowUps} » à répartir entre « ${assumedDebt} » et « ${title} ».`)
  }
  if (!section.found) {
    problems.push(`section « ${title} » absente : ajoute-la (« ${none} » s’il n’y en a pas).`)
    return problems
  }
  section.strayItems.forEach((text) => problems.push(`« ${title} » : l’élément « ${text} » n’a pas d’identifiant F<n> en tête (« - F1 : texte »).`))
  section.looseLines.forEach((text) => {
    if (MISPLACED_ITEM.test(text) || closureStart.test(text)) {
      problems.push(`« ${title} » : ligne « ${text} » sans marqueur de liste : une suite s’écrit « - F2 : texte », une fermeture « - ${closures.done} ${dateMarker} AAAA-MM-JJ : constat » en sous-élément ; sinon reformule.`)
    } else {
      problems.push(`« ${title} » : la ligne « ${text} » n’est ni un élément de liste, ni un sous-élément d’une suite, ni la suite d’une ligne précédente.`)
    }
  })
  section.followUps.forEach(({ id, malformedClosures }) => malformedClosures.forEach((text) => {
    problems.push(`« ${title} » : ${id} : fermeture mal formée « ${text} » (attendu : ${Object.values(closures).map((keyword) => `« ${keyword} ${dateMarker} AAAA-MM-JJ : texte »`).join(' ou ')}).`)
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
    problems.push(`« ${title} » : « ${none} » à côté de suites ; garde l’un ou l’autre.`)
  } else if (!section.hasNone && !hasItems) {
    problems.push(`« ${title} » : section vide ; liste les suites (« - F1 : texte ») ou écris « ${none} ».`)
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

// Open and in-progress follow-ups of the done work items. `origins`: [{ id, doneAt, reportText,
// vocabulary (the one of the report) }];
// `citers`: [{ id, status, branches, references: [[origin id, follow-up id]] }] (`branches` is empty
// for a citer of the current tree). Sorted by closing date of the origin, work item number, follow-up
// number. Entries: { id, origin, text, state, closedAt, by, malformed (malformed closing lines) }.
export function openFollowUps(origins, citers) {
  const entries = origins.flatMap(({ id: origin, doneAt, reportText, vocabulary }) => parseFollowUps(reportText, vocabulary).flatMap((followUp) => {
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
