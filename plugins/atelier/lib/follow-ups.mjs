// Follow-ups of a report (« Suites » section): reading the F<n> items and their closing lines, and
// the state of a follow-up given the work items that cite it. Pure functions: no access to the disk.

import { escapeRegExp, visibleLines } from './common.mjs'
import { VOCABULARY } from './vocabulary.mjs'

const FOLLOW_UPS = VOCABULARY.followUps

const SECTION_TITLE = new RegExp(`^(?:\\d+\\.?\\s+)?${escapeRegExp(FOLLOW_UPS.section)}$`)

const ITEM = /^[-*]\s+F(\d+)\s*:\s*(.*)$/

const KIND_BY_KEYWORD = new Map(Object.entries(FOLLOW_UPS.closures).map(([kind, keyword]) => [keyword, kind]))
const KEYWORDS = [...KIND_BY_KEYWORD.keys()].map(escapeRegExp).join('|')

const CLOSURE_START = new RegExp(`^(${KEYWORDS})(?![\\p{L}\\d])`, 'iu')
const DATE_MARKER = escapeRegExp(FOLLOW_UPS.dateMarker)
const CLOSURE = new RegExp(`^(${KEYWORDS})\\s+${DATE_MARKER}\\s+(\\d{4}-\\d{2}-\\d{2})\\s*:\\s*(\\S.*)$`, 'iu')

function isRealDate(date) {
  const parsed = new Date(`${date}T00:00:00Z`)
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

// Reads the follow-ups of a report: the F<n> items of its level-2 « Suites » section (numbered or not).
// A sub-item « écartée le AAAA-MM-JJ : raison » or « faite le AAAA-MM-JJ : constat » closes the follow-up;
// one that starts with a closing keyword but is malformed (no date, invalid date, no text) closes nothing
// and is listed in `malformedClosures`. Other sub-items are the `details`.
export function parseFollowUps(reportText) {
  const followUps = []
  let inSection = false
  let current = null
  for (const line of visibleLines(reportText)) {
    const heading = /^ {0,3}##(?!#)\s+(.*?)\s*$/.exec(line)
    if (heading) {
      inSection = SECTION_TITLE.test(heading[1])
      current = null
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
    const item = ITEM.exec(line)
    if (item) {
      current = { id: `F${item[1]}`, text: item[2].trim(), details: [], closure: null, malformedClosures: [] }
      followUps.push(current)
      continue
    }
    const top = /^ {0,1}[-*]\s+(.*\S)\s*$/.exec(line)
    if (top) {
      // A top-level list item that is not an F<n> cuts the current follow-up; a closing line without
      // indentation is kept as malformed on the previous one, without closing it.
      if (current && CLOSURE_START.test(top[1])) {
        current.malformedClosures.push(top[1])
      }
      current = null
      continue
    }
    const sub = /^\s+[-*]\s+(.*\S)\s*$/.exec(line)
    if (!current || !sub) {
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
  return followUps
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
