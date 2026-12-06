#!/usr/bin/env node
// REF-41: renames the French identifiers (chantier, revue, bilan, tranche) of the plugin sources
// by token, never by text search, following the table `rename-table.json`.
//
//   node rename.mjs --generate   adds the missing entries to the table (hand-written entries are
//                                kept) and reports the homonyms; changes no source
//   node rename.mjs              applies the table, then `git mv` of lib/chantier-facts.mjs
//
// Table format:
//   {
//     "identifiers": { "oldName": "newName", ... },   // applied to `code` tokens and, for the
//                                                      // multi-segment ones, to comment words
//     "strings": { "old string": "new string", ... }, // exact content of a whole string token
//     "arbitrated": [ "oldName", ... ]                // homonyms (see below) whose value was
//   }                                                 // reviewed by hand
//
// Homonym: the new name already exists as an identifier in a file where the old one appears (and
// is not itself renamed), or two old names of the file get the same new name. `--generate` reports
// them; the application refuses while an old name involved is not listed in "arbitrated". To
// arbitrate: edit the value in "identifiers" if needed, then add the old name to "arbitrated".
//
// Files read with `readSource` (plugins/atelier/test/helpers.mjs), the reader of the architecture
// tests. Comments: only whole words equal to a table key of several segments (and whose value is a
// plain identifier) are replaced; the bare words (chantier, revue...) are left to the hand-made
// pass. A value can be any text: `'chantiersDir'` (quoted key) keeps a legacy config key that a test
// feeds on purpose. The application is idempotent.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { readSource } from '../../../plugins/atelier/test/helpers.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const ROOT = join(here, '..', '..', '..')
const PLUGIN = 'plugins/atelier'
const TABLE_PATH = join(here, 'rename-table.json')
const MODULE_OLD = `${PLUGIN}/lib/chantier-facts.mjs`
const MODULE_NEW = `${PLUGIN}/lib/work-item-facts.mjs`

// Words and their English words (plural: an « s » on the last one).
const WORDS = { chantier: ['work', 'item'], revue: ['review', 'text'], bilan: ['report'], tranche: ['slice'] }
const IDENTIFIER = /^[\p{L}_$][\p{L}\p{N}_$]*$/u
// Test names that cite a renamed identifier (spec §1).
const TEST_NAMES = [
  'status --json expose chantierSource [TEC-6 AC-6]',
  'readChantier lit la revue dans review.md et ignore un revue.md [TEC-39 AC-2]',
  'readChantier expose le texte de review.md (null sans fichier)',
]

// Same boundaries as `segments` of test/architecture-identifiers.test.mjs.
function segmentsOf(identifier) {
  return identifier
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1_$2')
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1_$2')
    .replace(/(?<=\p{L})(?=\p{N})|(?<=\p{N})(?=\p{L})/gu, '_')
    .split(/[_$]+/)
    .filter(Boolean)
}

function wordOf(segment) {
  const lower = segment.toLowerCase()
  for (const word of Object.keys(WORDS)) {
    if (lower === word) return { word, plural: false }
    if (lower === `${word}s`) return { word, plural: true }
  }
  return null
}

const hasFrenchSegment = (identifier) => segmentsOf(identifier).some((segment) => wordOf(segment))

const capitalize = (text) => text[0].toUpperCase() + text.slice(1)

// New name of one segment, case preserved; `snake` when the identifier has an underscore.
function renameSegment(segment, snake) {
  const { word, plural } = wordOf(segment)
  const words = [...WORDS[word]]
  if (plural) words[words.length - 1] += 's'
  if (segment.length > 1 && segment === segment.toUpperCase()) return words.join('_').toUpperCase()
  if (snake) return (segment[0] === segment[0].toUpperCase() ? words.map(capitalize) : words).join('_')
  return segment[0] === segment[0].toUpperCase() ? words.map(capitalize).join('') : words[0] + words.slice(1).map(capitalize).join('')
}

// Rule-based new name of an identifier (pure function of the identifier).
function deriveName(identifier) {
  const marked = identifier
    .replace(/([\p{Ll}\p{N}])(\p{Lu})/gu, '$1\0$2')
    .replace(/(\p{Lu}+)(\p{Lu}\p{Ll})/gu, '$1\0$2')
    .replace(/(?<=\p{L})(?=\p{N})|(?<=\p{N})(?=\p{L})/gu, '\0')
  const snake = identifier.includes('_')
  return marked
    .split(/([\0_$]+)/)
    .map((part, index) => (index % 2 === 1 ? part.replaceAll('\0', '') : part && wordOf(part) ? renameSegment(part, snake) : part))
    .join('')
}

// Neutralizes a shebang (same length, so the offsets stay valid), like the architecture tests do.
const readTokens = (text) => readSource(text.startsWith('#!') ? `//${text.slice(2)}` : text)

function listMjs(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return listMjs(path)
    return entry.name.endsWith('.mjs') ? [path] : []
  })
}

// Absolute paths: the .mjs files of lib/, lib/cli/, test/ and bin/atelier (current tree).
function scopeFiles() {
  const files = [join(ROOT, PLUGIN, 'lib'), join(ROOT, PLUGIN, 'test')].flatMap(listMjs)
  files.push(join(ROOT, PLUGIN, 'bin', 'atelier'))
  return files.filter((file) => existsSync(file)).sort()
}

function loadTable() {
  const table = existsSync(TABLE_PATH) ? JSON.parse(readFileSync(TABLE_PATH, 'utf8')) : {}
  return { identifiers: {}, strings: {}, arbitrated: [], ...table }
}

function saveTable(table) {
  writeFileSync(TABLE_PATH, `${JSON.stringify(table, null, 2)}\n`)
}

// Import path of the renamed module, prefix kept: `./chantier-facts.mjs` → `./work-item-facts.mjs`.
const MODULE_IMPORT = /^((?:\.\.?\/)+)chantier-facts\.mjs$/

// Word of a comment that the table renames: keys of several segments only.
const isCommentKey = (key) => segmentsOf(key).length >= 2

// A value that is not a plain identifier (an arbitrated quoted key, say) is not written in comments.
const isPlainIdentifier = (text) => IDENTIFIER.test(text)

function commentPattern(table) {
  const keys = Object.keys(table.identifiers).filter((key) => isCommentKey(key) && isPlainIdentifier(table.identifiers[key])).sort((a, b) => b.length - a.length)
  if (keys.length === 0) return null
  const escaped = keys.map((key) => key.replace(/[$]/g, '\\$&'))
  return new RegExp(`(?<![\\p{L}\\p{N}_$])(?:${escaped.join('|')})(?![\\p{L}\\p{N}_$])`, 'gu')
}

// Edits [{ start, end, text }] that the table makes on a source.
function editsOf(source, table) {
  const pattern = commentPattern(table)
  const edits = []
  for (const token of readTokens(source)) {
    if (token.type === 'code' && Object.hasOwn(table.identifiers, token.text)) {
      edits.push({ start: token.start, end: token.start + token.text.length, text: table.identifiers[token.text] })
    } else if (token.type === 'string' && Object.hasOwn(table.strings, token.text)) {
      edits.push({ start: token.start, end: token.start + token.text.length, text: table.strings[token.text] })
    } else if (token.type === 'comment' && pattern) {
      for (const match of token.text.matchAll(pattern)) {
        edits.push({ start: token.start + match.index, end: token.start + match.index + match[0].length, text: table.identifiers[match[0]] })
      }
    }
  }
  return edits
}

function applyEdits(source, edits) {
  let result = source
  for (const edit of [...edits].sort((a, b) => b.start - a.start)) result = result.slice(0, edit.start) + edit.text + result.slice(edit.end)
  return result
}

// Homonyms of a file: [{ old, new, with }] where `with` is an existing identifier or another old name.
function homonymsOf(source, table) {
  const identifiers = new Set(readTokens(source).filter(({ type, text }) => type === 'code' && IDENTIFIER.test(text)).map(({ text }) => text))
  const renamed = [...identifiers].filter((name) => Object.hasOwn(table.identifiers, name))
  const found = []
  const byNewName = new Map()
  for (const name of renamed) {
    const next = table.identifiers[name]
    if (identifiers.has(next) && !Object.hasOwn(table.identifiers, next)) found.push({ old: name, new: next, with: next })
    byNewName.set(next, [...(byNewName.get(next) ?? []), name])
  }
  for (const [next, names] of byNewName) {
    if (names.length > 1) for (const name of names) found.push({ old: name, new: next, with: names.filter((other) => other !== name).join(', ') })
  }
  return found
}

function allHomonyms(table) {
  return scopeFiles().flatMap((file) => homonymsOf(readFileSync(file, 'utf8'), table).map((homonym) => ({ file: relative(ROOT, file), ...homonym })))
}

function generate() {
  const table = loadTable()
  const added = { identifiers: 0, strings: 0 }
  const seenStrings = new Set()
  for (const file of scopeFiles()) {
    for (const { type, text } of readTokens(readFileSync(file, 'utf8'))) {
      if (type === 'code' && IDENTIFIER.test(text) && hasFrenchSegment(text) && !Object.hasOwn(table.identifiers, text)) {
        table.identifiers[text] = deriveName(text)
        added.identifiers++
      } else if (type === 'string') seenStrings.add(text)
    }
  }
  for (const text of seenStrings) {
    const match = MODULE_IMPORT.exec(text)
    if (match && !Object.hasOwn(table.strings, text)) {
      table.strings[text] = `${match[1]}work-item-facts.mjs`
      added.strings++
    }
  }
  for (const name of TEST_NAMES) {
    if (seenStrings.has(name) && !Object.hasOwn(table.strings, name)) {
      table.strings[name] = name.replace(/[\p{L}\p{N}_$]+/gu, (word) => (isCommentKey(word) && Object.hasOwn(table.identifiers, word) ? table.identifiers[word] : word))
      added.strings++
    }
  }
  saveTable(table)
  console.log(`table: ${Object.keys(table.identifiers).length} identifiers (+${added.identifiers}), ${Object.keys(table.strings).length} strings (+${added.strings})`)
  reportHomonyms(table)
}

function reportHomonyms(table) {
  const homonyms = allHomonyms(table)
  const pending = homonyms.filter(({ old }) => !table.arbitrated.includes(old))
  for (const homonym of homonyms) {
    const state = table.arbitrated.includes(homonym.old) ? 'arbitrated' : 'TO ARBITRATE'
    console.log(`homonym [${state}] ${homonym.file}: ${homonym.old} → ${homonym.new} (with ${homonym.with})`)
  }
  return pending
}

function apply() {
  const table = loadTable()
  const pending = reportHomonyms(table)
  if (pending.length > 0) {
    console.error(`refused: ${new Set(pending.map(({ old }) => old)).size} homonym(s) not arbitrated (see "arbitrated" at the top of rename.mjs)`)
    process.exit(1)
  }
  let changed = 0
  for (const file of scopeFiles()) {
    const source = readFileSync(file, 'utf8')
    const edits = editsOf(source, table)
    if (edits.length === 0) continue
    writeFileSync(file, applyEdits(source, edits))
    changed++
    console.log(`${relative(ROOT, file)}: ${edits.length} replacement(s)`)
  }
  if (existsSync(join(ROOT, MODULE_OLD))) {
    execFileSync('git', ['mv', MODULE_OLD, MODULE_NEW], { cwd: ROOT })
    console.log(`git mv ${MODULE_OLD} ${MODULE_NEW}`)
  }
  console.log(`${changed} file(s) changed`)
}

export { ROOT, PLUGIN, MODULE_OLD, MODULE_NEW, loadTable, scopeFiles, readTokens, editsOf, applyEdits, segmentsOf, deriveName, hasFrenchSegment, homonymsOf, isCommentKey }

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--generate')) generate()
  else apply()
  process.exit(0) // helpers.mjs registers a node:test hook whose empty report would be printed at exit
}
