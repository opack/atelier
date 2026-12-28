// The one-off proofs of a work item in the dossier of decisions: their reading in the plan (or the
// spec), those no entry of the AI cites (fourth category), and the lines of the ones removed as a
// whole, which are not lost assertions (second category). Atelier does not know the test runner: a
// proof is found by its exact name and delimited by indentation, and in doubt nothing is exempted.
// Pure functions: the disk and git are read by cli/decisions.mjs.

import { escapeRegExp, FIXED_NAMES, visibleLines } from './common.mjs'
import { FINAL_TAG } from './criteria.mjs'
import { CATEGORY, isMarked, journalEntries, unmarkedProblem } from './decisions-entries.mjs'
import { slicesHeadingOf } from './slices-plan.mjs'
import { perVocabulary, VOCABULARY } from './vocabulary.mjs'

const proofsHeadingOf = perVocabulary((vocabulary) => new RegExp(`^##\\s+${escapeRegExp(vocabulary.oneOffProofs)}\\s*$`))
const ITEM = /^ {0,3}[-*+]\s+/
const CODE_SPAN = /(`+)(.+?)\1/g
const SEPARATOR = '›'

// The proofs named by the « `file › name` » code spans of a text, as { reference, file, name }: the
// reference as written, the name without its criterion tag.
function proofsNamedIn(text) {
  return [...text.matchAll(CODE_SPAN)].flatMap(([, , span]) => {
    const at = span.indexOf(SEPARATOR)
    const file = span.slice(0, Math.max(at, 0)).trim().replace(/^\.\//, '')
    const name = span.slice(at + 1).trim().replace(FINAL_TAG, '')
    return at > 0 && file && name ? [{ reference: span.trim(), file, name }] : []
  })
}

// The list items of the section of the one-off proofs, as { text, lines }, lines numbered from 1.
function proofItems(text, vocabulary = VOCABULARY) {
  const lines = visibleLines(text ?? '')
  const heading = proofsHeadingOf(vocabulary)
  const start = lines.findIndex((line) => heading.test(line))
  const items = []
  let item = null
  for (let index = start + 1; start >= 0 && index < lines.length && !/^#{1,2}\s/.test(lines[index]); index += 1) {
    const line = lines[index]
    if (ITEM.test(line)) {
      item = { text: line.replace(ITEM, '').trim(), lines: [index + 1] }
      items.push(item)
    } else if (item && /^\s+\S/.test(line)) {
      item.text += `\n${line.trim()}`
      item.lines.push(index + 1)
    } else if (line.trim()) {
      item = null
    }
  }
  return items
}

// The one-off proofs of a work item, each with the `item` that names it, and the document that holds
// them: the plan, or the spec when the plan is absent or has no section of slices.
export function oneOffProofs(planText, specText, vocabulary = VOCABULARY) {
  const slicesHeading = slicesHeadingOf(vocabulary)
  const planned = visibleLines(planText ?? '').some((line) => slicesHeading.test(line))
  const [file, text] = planned ? [FIXED_NAMES.plan, planText] : [FIXED_NAMES.spec, specText]
  const named = proofItems(text, vocabulary).flatMap((item) => proofsNamedIn(item.text).map((proof) => ({ ...proof, item })))
  return { file, text, proofs: [...new Map(named.map((proof) => [`${proof.file}${SEPARATOR}${proof.name}`, proof])).values()] }
}

// The records of the proofs that no marked entry of decisions.md cites, removed or not.
export function uncitedProofRecords({ file, proofs }, decisionsText, vocabulary = VOCABULARY) {
  const cited = journalEntries(decisionsText).filter((entry) => isMarked(entry, vocabulary)).flatMap((entry) => proofsNamedIn([entry.title, ...entry.body].join('\n')))
  const citedKeys = new Set(cited.map((proof) => `${proof.file}${SEPARATOR}${proof.name}`))
  return proofs.filter((proof) => !citedKeys.has(`${proof.file}${SEPARATOR}${proof.name}`))
    .map(({ reference, item }) => ({ category: CATEGORY.other, reference, reason: item.text, problems: [unmarkedProblem(vocabulary)], file, lines: item.lines }))
}

// ---------- Removed proofs ----------

const HASH_COMMENTS = /\.(?:py|rb|sh|bash|bats|pl|exs?|jl|ps1)$/i
// Escapes and strings are kept, so that a comment opener inside one of them is not read.
const SLASH_TOKENS = /(\\[^\n]|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|`(?:\\.|[^`\\])*`)|\/\/[^\n]*|\/\*[\s\S]*?\*\//g
const HASH_TOKENS = /(\\[^\n]|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|#(?!\[)[^\n]*/g

const linesOf = (text) => text.normalize('NFC').split(/\r?\n/)

// The lines of a test file, without and with its comments, line numbers kept.
function sourceOf(file, text) {
  const tokens = HASH_COMMENTS.test(file) ? HASH_TOKENS : SLASH_TOKENS
  const raw = linesOf(text)
  const code = raw.join('\n').replace(tokens, (match, kept) => kept ?? match.replace(/[^\n]/g, '')).split('\n')
  return { raw, code }
}

const IDENTIFIER = /^[\p{L}_][\p{L}\p{N}_]*$/u
// What precedes the name of a test on its line: `it(`, `test.skip(`, `it `.
const CALL_PREFIX = /^\s*(?:await\s+)?[\p{L}_$][\p{L}\p{N}_$.]*(?:\([^()]*\))?\s*\(?\s*$/u
// A call left open, its name on the next line.
const OPEN_CALL = /^\s*(?:await\s+)?[\p{L}_$][\p{L}\p{N}_$.]*\($/u

// Each place where `name` is written, as a whole string or as a declared function: the index of
// the line that declares a test there, null when the place is not a declaration.
function occurrences(code, name) {
  const quoted = new RegExp(`(["'\`])${escapeRegExp(name)}(?:${FINAL_TAG.source.replace(/\$$/, '')})?\\1`, 'g')
  const declared = IDENTIFIER.test(name)
    ? new RegExp(`(?:^\\s*(?:func\\s+\\([^)]*\\)\\s+|(?:[\\w<>\\[\\].]+\\s+)+)${name}(?=\\s*\\()|^\\s*def\\s+${name}$)`, 'u')
    : null
  return code.flatMap((written, index) => {
    const line = written.replace(/\\(["'`])/g, '$1')
    const found = [...line.matchAll(quoted)].map((match) => {
      const prefix = line.slice(0, match.index)
      if (CALL_PREFIX.test(prefix)) {
        return index
      }
      return !prefix.trim() && OPEN_CALL.test(code[index - 1]?.trimEnd() ?? '') ? index - 1 : null
    })
    return declared?.test(line.trimEnd()) ? [...found, index] : found
  })
}

const indentOf = (line) => line.length - line.trimStart().length
const OPENS = /(?:[{([:]|\bdo(?:\s*\|[^|]*\|)?)$/
const CLOSES = /^(?:[)\]}]|end\b)/
const ENDS = /[;}]$/

// The indexes of the lines of the test declared at `start`: that line, the more indented ones, what
// closes it at the same level, and the decorators stuck above it.
function blockOf({ raw, code }, start, file) {
  const level = indentOf(code[start])
  let end = start
  let open = OPENS.test(code[start].trimEnd())
  for (let index = start + 1; index < code.length; index += 1) {
    const line = code[index].trim()
    if (!line) {
      continue
    }
    const indent = indentOf(code[index])
    if (indent < level) {
      break
    }
    if (indent > level) {
      open = true
    } else if (line === '{' && end === start) {
      open = true
    } else if (!open || !CLOSES.test(line)) {
      break
    } else {
      open = OPENS.test(line)
    }
    end = index
  }
  const decorator = /\.cs$/i.test(file) ? /^(?:@|\[\w+[\](])/ : /^(?:@|#\[)/
  let first = start
  for (let index = start - 1; index >= 0 && raw[index].trim(); index -= 1) {
    const line = code[index].trim()
    const indent = indentOf(code[index])
    // A statement or a block that ends there is a neighbour, even written after its own annotation.
    if (indent === level && ENDS.test(line)) {
      break
    }
    if (indent === level && decorator.test(line)) {
      first = index
    } else if (line && !(indent > level || (indent === level && CLOSES.test(line)))) {
      break
    }
  }
  return Array.from({ length: end - first + 1 }, (_, offset) => first + offset)
}

// The test files that lost a line between two commits (`files`: { file, lines }), without the lines
// of the proofs removed as a whole: a proof named once in the file at the start (`startOf`), and in
// none of the test files at the end (`ends`: { file, text }). The lines are matched by their text
// and counted. A file that lost other lines beside a proof gives them as `unattached`.
export function lostBesideProofs(files, proofs, startOf, ends) {
  const endSources = ends.map(({ file, text }) => sourceOf(file, text))
  return files.flatMap((lost) => {
    const named = proofs.filter((proof) => proof.file === lost.file)
    const text = named.length && lost.lines.length ? startOf(lost.file) : null
    if (text === null) {
      return [lost]
    }
    const source = sourceOf(lost.file, text)
    const removed = []
    const exempt = new Set()
    for (const proof of named) {
      const found = occurrences(source.code, proof.name)
      if (found.length !== 1 || found[0] === null || endSources.some(({ code }) => occurrences(code, proof.name).length)) {
        continue
      }
      removed.push(proof.reference)
      for (const index of blockOf(source, found[0], lost.file)) {
        exempt.add(index)
      }
    }
    const counts = new Map()
    for (const index of exempt) {
      const line = source.raw[index]
      counts.set(line, (counts.get(line) ?? 0) + 1)
    }
    let matched = 0
    const lines = lost.lines.filter((written) => {
      const line = written.normalize('NFC')
      if (!counts.get(line)) {
        return true
      }
      counts.set(line, counts.get(line) - 1)
      matched += 1
      return false
    })
    if (!matched) {
      return [lost]
    }
    return lines.length ? [{ file: lost.file, lines, unattached: { proofs: removed, lines } }] : []
  })
}
