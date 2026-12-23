// Comparison of the tests of the working tree with those that existed at the starting point or at
// the merge-base with the review base (TEC-95). Pure: no I/O, the sources are given.

import { readTestDeclarations } from './test-names.mjs'
import { lastPendingReopening, reopeningStartOf } from './tdd.mjs'
import { VOCABULARY } from './vocabulary.mjs'

const READ_EXTENSION = /\.(?:mjs|js|cjs)$/
const LABEL = /\s*\[[A-Za-z]+-\d+\s+AC-[^\]]*\]\s*$/
const SEPARATOR = ' > '

const byText = (left, right) => (left < right ? -1 : left > right ? 1 : 0)
const strip = (name) => name.replace(LABEL, '')
// The key serializes the path as JSON, so that describe('a > b') and describe('a') > describe('b') never collide, whatever characters the names contain.
const keyOf = (path) => JSON.stringify(path.map(strip))
const eol = (source) => source?.replace(/\r\n/g, '\n')

// Reads every file of a tree → Map file → { declarations, unreadable } (files that are not read are left out).
function readTree(files) {
  const read = new Map()
  for (const [file, source] of Object.entries(files)) if (READ_EXTENSION.test(file)) read.set(file, readTestDeclarations(source))
  return read
}

// Counts the test declarations of a tree by key → Map key → number.
function countKeys(read) {
  const counts = new Map()
  for (const { declarations } of read.values()) {
    for (const { kind, path } of declarations) if (kind === 'test') counts.set(keyOf(path), (counts.get(keyOf(path)) ?? 0) + 1)
  }
  return counts
}

// start, base, current: { [file]: source } → { tests: [{ file, name }], wholeFiles: [{ file, reasons }] }.
export function newTests({ start, base, current }) {
  const startRead = readTree(start)
  const baseRead = readTree(base)
  const currentRead = readTree(current)
  const startCounts = countKeys(startRead)
  const baseCounts = countKeys(baseRead)
  const currentCounts = countKeys(currentRead)
  const existing = new Set([...startCounts.keys(), ...baseCounts.keys()])
  const existingNames = new Set()
  for (const read of [startRead, baseRead]) {
    for (const { declarations } of read.values()) {
      for (const { kind, path } of declarations) if (kind === 'test') existingNames.add(strip(path.at(-1)))
    }
  }

  const tests = []
  const wholeFiles = []
  for (const file of Object.keys(current).sort(byText)) {
    const source = eol(current[file])
    if (source === eol(start[file]) || source === eol(base[file])) continue
    if (!READ_EXTENSION.test(file)) {
      wholeFiles.push({ file, reasons: ['other-language'] })
      continue
    }
    const { declarations, unreadable } = currentRead.get(file)
    const reasons = new Set(unreadable.map(({ reason }) => reason))
    for (const { kind, name, path, established } of declarations) {
      if (kind !== 'test') continue
      const key = keyOf(path)
      // A key that existed before and is declared more often now: which copy is new cannot be told.
      const before = Math.max(startCounts.get(key) ?? 0, baseCounts.get(key) ?? 0)
      if (before > 0 && (currentCounts.get(key) ?? 0) > before) reasons.add('homonym')
      if (!established || existing.has(key)) continue
      if (existingNames.has(strip(name))) reasons.add('moved')
      else tests.push({ file, name: path.join(SEPARATOR) })
    }
    if (reasons.size > 0) wholeFiles.push({ file, reasons: [...reasons].sort(byText) })
  }
  return { tests, wholeFiles }
}

// Starting point of the new tests → { commit, origin }: the hash of a pending reopening (commit null
// when its entry has no readable hash: never a fallback), else `sliceBase` (null when empty), else `mergeBase`.
export function testsStartOf({ amendments, sliceBase, mergeBase }, vocabulary = VOCABULARY) {
  const reopening = reopeningStartOf(amendments, vocabulary)
  if (reopening || lastPendingReopening(amendments, vocabulary) !== null) {
    return { commit: reopening, origin: 'reopening' }
  }
  return sliceBase ? { commit: sliceBase, origin: 'slice_base' } : { commit: mergeBase, origin: 'merge-base' }
}
