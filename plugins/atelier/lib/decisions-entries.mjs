// What the dossier of decisions reads in decisions.md: its entries, the points of the overfit checker
// (`OB`) and the marker of the decisions of the AI; also the reading of a treatment, shared with the
// points of review.md. Pure functions: no access to the disk, git or the environment.

import { escapeRegExp, visibleLines } from './common.mjs'
import { isTreatment } from './review-points.mjs'
import { hideCode } from './spec.mjs'
import { perVocabulary, VOCABULARY } from './vocabulary.mjs'

// Categories of the dossier, in its order.
export const CATEGORY = { blocking: 1, frozenTests: 2, slices: 3, other: 4 }

const lower = (text) => text.normalize('NFC').trim().toLowerCase()

// What the reading of the entries makes from a vocabulary.
const termsOf = perVocabulary((vocabulary) => {
  const marker = `(${vocabulary.amendmentEntries.aiMarker})`
  // The marker heads a parenthesis: the name of a tool that starts alike is not it.
  const opening = `\\(\\s*${escapeRegExp(vocabulary.amendmentEntries.aiMarker)}\\s*[,;:)]`
  const keywords = Object.values(vocabulary.review.treatments).map(escapeRegExp).join('|')
  return {
    marker,
    // In a treatment, only the first parenthesis; in a title, any.
    markedTreatment: new RegExp(`^[^(]*${opening}`, 'u'),
    titleMarker: new RegExp(opening, 'u'),
    markedTitle: new RegExp(`^(\\d{4}-\\d{2}-\\d{2}) ${escapeRegExp(marker)}\\s*:\\s*(.+)$`, 'u'),
    treatmentWord: new RegExp(`(?<!\\p{L})(?:${keywords})`, 'iu'),
  }
})

export const unmarkedProblem = (vocabulary = VOCABULARY) => `non marqué ${vocabulary.amendmentEntries.aiMarker} : décision de l’utilisateur ou marqueur oublié`

// Whether an entry of decisions.md is marked as a decision of the AI, in its title.
export const isMarked = ({ title }, vocabulary = VOCABULARY) => termsOf(vocabulary).titleMarker.test(title)

// What a treatment puts in the dossier: null for a fix or an added test, else its problems.
export function treatmentProblems(treatment, vocabulary = VOCABULARY) {
  const text = treatment.normalize('NFC').trim()
  if (!isTreatment(text, vocabulary)) {
    return [text ? `traitement non reconnu : « ${text} »` : 'pas de traitement']
  }
  const { fixed, testAdded } = vocabulary.review.treatments
  if ([fixed, testAdded].some((keyword) => lower(text).startsWith(keyword))) {
    return null
  }
  return termsOf(vocabulary).markedTreatment.test(text) ? [] : [unmarkedProblem(vocabulary)]
}

// ---------- Entries ----------

// The entry of decisions.md for a change made by an atelier command, with its optional `reason`; `ai`: the
// AI decided it, so the title carries its marker.
export function conductEntry({ date, title, reason = '', ai = false }, vocabulary = VOCABULARY) {
  const marker = ai ? ` ${termsOf(vocabulary).marker}` : ''
  const lines = [`## ${date}${marker} : ${title}`]
  if (reason) {
    lines.push(`- ${vocabulary.decisionEntry.reason} : ${reason}`)
  }
  return lines.join('\n')
}

export const rawLines = (text) => String(text ?? '').normalize('NFC').split(/\r?\n/)

// The `## ` entries of a decisions.md, as { title, body, lines }: `lines` are the numbers (from 1) of
// the non blank lines of the entry, those a commit can have written.
export function journalEntries(text) {
  const raw = rawLines(text)
  const entries = []
  let entry = null
  visibleLines(text).forEach((line, index) => {
    const title = /^ {0,3}##\s+(.*?)\s*$/.exec(line)
    if (title) {
      entry = { title: title[1], body: [], lines: [] }
      entries.push(entry)
    } else if (/^ {0,3}#\s/.test(line)) {
      entry = null
    } else if (entry && line.trim()) {
      entry.body.push(line.trim())
    }
    if (entry && raw[index].trim()) {
      entry.lines.push(index + 1)
    }
  })
  return entries
}

// The record of an entry that is a decision of the AI, or that may be one; null otherwise.
function entryRecord({ title, body, lines }, vocabulary = VOCABULARY) {
  const { marker, titleMarker, markedTitle } = termsOf(vocabulary)
  const record = (reference, problems) => ({ category: CATEGORY.other, reference, reason: body.map((line) => line.replace(/^[-*+]\s+/, '')).join('\n'), problems, lines })
  if (titleMarker.test(title)) {
    const marked = markedTitle.exec(title)
    return marked
      ? record(`${marked[1]} : ${marked[2]}`, [])
      : record(title, [`titre hors de la forme « ## AAAA-MM-JJ ${marker} : titre »`])
  }
  return hideCode(body.join('\n')).includes(marker)
    ? record(title, [`${marker} dans le corps de l’entrée et pas dans son titre : auteur à vérifier`])
    : null
}

// The unmarked entries of `text` whose title `signedText` (decisions.md at the signature) does not hold.
function unmarkedSince(entries, signedText, vocabulary = VOCABULARY) {
  const before = journalEntries(signedText).map((entry) => entry.title)
  return entries.filter(({ title }) => {
    if (isMarked({ title }, vocabulary)) {
      return false
    }
    const index = before.indexOf(title)
    if (index < 0) {
      return true
    }
    before.splice(index, 1)
    return false
  }).length
}

// ---------- Points of the overfit checker ----------

const OB_ID = /\bOB\d+\b/g

// A list item giving the treatment of a point: `- OB3 : écarté (…)`.
const OB_ITEM = /^\s*[-*+]\s+(OB\d+)\s*:\s*(.*)$/

// The ids heading a list item close to that form: bold, lists (« OB5, OB6 ») and a
// precision (« OB3 (repris) ») included.
const OB_HEAD = /^\s*[-*+]\s+(?:\**OB\d+\**(?:\s*\([^)]*\))?\**(?:\s*,\s*)?)+/

// One record at most per `OB` point: its last treatment line decides; without any, its last mention.
function overfitRecords(text, vocabulary = VOCABULARY) {
  const { treatmentWord } = termsOf(vocabulary)
  const treatments = new Map()
  const mentions = new Map()
  visibleLines(text).forEach((line, index) => {
    const at = { text: line.trim().replace(/^(?:#+|[-*+])\s+/, ''), line: index + 1 }
    for (const [id] of line.matchAll(OB_ID)) {
      mentions.set(id, at)
    }
    const item = OB_ITEM.exec(line)
    const head = OB_HEAD.exec(line)
    if (item) {
      treatments.set(item[1], { ...at, treatment: item[2] })
    } else if (head && treatmentWord.test(line.normalize('NFC'))) {
      for (const [id] of head[0].matchAll(OB_ID)) {
        treatments.set(id, { ...at, treatment: null })
      }
    }
  })
  return [...mentions].flatMap(([id, mention]) => {
    const found = treatments.get(id)
    const problems = typeof found?.treatment !== 'string'
      ? ['aucun traitement lisible : écrire « - OBn : <traitement> »']
      : treatmentProblems(found.treatment, vocabulary)
    const at = found ?? mention
    return problems ? [{ category: CATEGORY.blocking, reference: id, reason: at.text, problems, lines: [at.line] }] : []
  })
}

// The records of decisions.md and the count of its unmarked entries written since the signature.
export function journalRecords(text, signedText, vocabulary = VOCABULARY) {
  const entries = journalEntries(text)
  return {
    records: [...overfitRecords(text, vocabulary), ...entries.map((entry) => entryRecord(entry, vocabulary)).filter(Boolean)],
    unmarkedCount: unmarkedSince(entries, signedText, vocabulary),
  }
}
