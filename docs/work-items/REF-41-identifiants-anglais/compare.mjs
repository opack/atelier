#!/usr/bin/env node
// REF-41: proves that the renaming is a pure renaming.
//
//   node compare.mjs <ref>                 token comparison against the reference commit
//   node compare.mjs <ref> --test-names    + test names reported by `node --test` (reference vs now)
//   node compare.mjs --comments            French words left in the comments (AC-5)
//
// Token comparison (AC-3): for each .mjs of lib/, lib/cli/, test/ and bin/atelier that exists at
// <ref> (`git show <ref>:<path>`, chantier-facts.mjs paired with work-item-facts.mjs), the table of
// rename.mjs is applied to the reference source (identifiers and strings, by token), then the
// sequence of non-comment tokens (type + text) is compared with the current file. Exit 1 when
// anything differs. Test names (--test-names): each test file is run on the reference (in a
// temporary `git worktree`, removed afterwards) and on the current tree; the `strings` of the table
// are applied to the names of the reference; a removed name fails, an added name fails unless it
// comes from test/architecture-identifiers.test.mjs. Comments (--comments, AC-5): occurrences of
// chantier / revue / bilan / tranche (singular or plural, any case, also as a segment of an
// identifier) outside « » and backticks, and old table identifiers of several segments still
// written in comments, quoted or not.

import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { ROOT, PLUGIN, MODULE_OLD, MODULE_NEW, loadTable, scopeFiles, readTokens, editsOf, applyEdits, hasFrenchSegment, isCommentKey } from './rename.mjs'

const ARCHITECTURE_FILE = `${PLUGIN}/test/architecture-identifiers.test.mjs`
const pathNow = (path) => (path === MODULE_OLD ? MODULE_NEW : path)
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] })

function referenceFiles(ref) {
  return git('ls-tree', '-r', '--name-only', ref, '--', `${PLUGIN}/lib`, `${PLUGIN}/test`, `${PLUGIN}/bin`)
    .split('\n')
    .filter((path) => path.endsWith('.mjs') || path === `${PLUGIN}/bin/atelier`)
}

const significant = (source) => readTokens(source).filter(({ type }) => type !== 'comment')

// First differences between two token sequences; resynchronizes after each one.
function differences(expected, found) {
  const found_ = []
  const same = (a, b) => a && b && a.type === b.type && a.text === b.text
  const aligned = (i, j) => [0, 1, 2, 3, 4].every((k) => (i + k >= expected.length && j + k >= found.length) || same(expected[i + k], found[j + k]))
  let i = 0
  let j = 0
  while (i < expected.length || j < found.length) {
    if (same(expected[i], found[j])) {
      i++
      j++
      continue
    }
    let step = null
    for (let distance = 0; distance <= 300 && !step; distance++) {
      for (const [di, dj] of [[distance, distance], [distance, 0], [0, distance]]) {
        if (aligned(i + di, j + dj) && (i + di > i || j + dj > j || distance === 0)) {
          step = [di, dj]
          break
        }
      }
    }
    const [di, dj] = step ?? [expected.length - i, found.length - j]
    const wanted = expected.slice(i, i + di).map(({ text }) => text).join(' ')
    const got = found.slice(j, j + dj).map(({ text }) => text).join(' ')
    const at = found[j] ?? found[found.length - 1]
    found_.push({ line: at ? at.line : 0, expected: wanted, found: got })
    i += di
    j += dj
    if (di === 0 && dj === 0) {
      i++
      j++
    }
  }
  return found_
}

function compareTokens(ref, table) {
  let problems = 0
  const present = new Set()
  for (const path of referenceFiles(ref)) {
    const now = pathNow(path)
    present.add(now)
    if (!existsSync(join(ROOT, now))) {
      console.log(`${path}: missing now (expected ${now})`)
      problems++
      continue
    }
    const before = git('show', `${ref}:${path}`)
    const expected = significant(applyEdits(before, editsOf(before, table)))
    const found = significant(readFileSync(join(ROOT, now), 'utf8'))
    for (const gap of differences(expected, found)) {
      console.log(`${now}:${gap.line}: expected « ${gap.expected} », found « ${gap.found} »`)
      problems++
    }
  }
  const files = referenceFiles(ref).length
  console.log(`${files} file(s) compared with ${ref}: ${problems} difference(s)`)
  return problems
}

// Test names of one file, as « suite > test » paths, from the TAP report.
function runFile(directory, file) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ['--test', '--test-reporter=tap', file], { cwd: directory })
    let output = ''
    child.stdout.on('data', (chunk) => { output += chunk })
    child.stderr.on('data', () => {})
    child.on('close', (code) => {
      const stack = []
      const names = []
      for (const line of output.split('\n')) {
        const match = /^( *)# Subtest: (.*)$/.exec(line)
        if (!match) continue
        stack.length = match[1].length / 4
        stack.push(match[2])
        names.push(stack.join(' > '))
      }
      resolve({ names, failed: code !== 0 })
    })
  })
}

async function collectNames(directory, files) {
  const result = new Map()
  let failed = []
  const queue = [...files]
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (queue.length > 0) {
      const file = queue.shift()
      const { names, failed: bad } = await runFile(directory, join(directory, file))
      if (bad) failed.push(file)
      result.set(file, names)
    }
  }))
  return { result, failed }
}

function testFilesIn(directory) {
  return execFileSync('git', ['ls-files', `${PLUGIN}/test/*.test.mjs`], { cwd: directory, encoding: 'utf8' }).split('\n').filter(Boolean)
}

function multiset(entries) {
  const counts = new Map()
  for (const entry of entries) counts.set(entry, (counts.get(entry) ?? 0) + 1)
  return counts
}

async function compareTestNames(ref, table) {
  const worktree = join(mkdtempSync(join(tmpdir(), 'ref41-')), 'ref')
  git('worktree', 'add', '--detach', worktree, ref)
  let before
  try {
    before = await collectNames(worktree, testFilesIn(worktree))
  } finally {
    git('worktree', 'remove', '--force', worktree)
  }
  const now = await collectNames(ROOT, scopeFiles().map((file) => relative(ROOT, file)).filter((file) => file.endsWith('.test.mjs')))
  const rename = (name) => name.split(' > ').map((part) => (Object.hasOwn(table.strings, part) ? table.strings[part] : part)).join(' > ')
  const flat = (collected, map) => [...collected.result].flatMap(([file, names]) => names.map((name) => `${file}\t${map(name)}`))
  const expected = multiset(flat(before, rename))
  const found = multiset(flat(now, (name) => name))
  let problems = 0
  for (const file of [...before.failed, ...now.failed]) console.log(`failing test file: ${file}`)
  problems += now.failed.length
  const removed = []
  const added = []
  for (const [key, count] of expected) for (let k = found.get(key) ?? 0; k < count; k++) removed.push(key)
  for (const [key, count] of found) for (let k = expected.get(key) ?? 0; k < count; k++) added.push(key)
  for (const key of removed) {
    console.log(`removed: ${key.replace('\t', ' :: ')}`)
    problems++
  }
  for (const key of added) {
    const outside = !key.startsWith(`${ARCHITECTURE_FILE}\t`)
    console.log(`added${outside ? ' (OUTSIDE architecture-identifiers)' : ''}: ${key.replace('\t', ' :: ')}`)
    if (outside) problems++
  }
  console.log(`test names: ${removed.length} removed, ${added.length} added, ${problems} problem(s)`)
  return problems
}

function ranges(text, pattern) {
  return [...text.matchAll(pattern)].map((match) => [match.index, match.index + match[0].length])
}

function compareComments(table) {
  let problems = 0
  // An entry kept as the old name between quotes (arbitrated legacy key) is not an old identifier.
  const keys = Object.keys(table.identifiers).filter((key) => isCommentKey(key) && table.identifiers[key] !== `'${key}'`)
  const keyPattern = keys.length ? new RegExp(`(?<![\\p{L}\\p{N}_$])(?:${keys.map((key) => key.replace(/[$]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}_$])`, 'gu') : null
  for (const file of scopeFiles()) {
    for (const token of readTokens(readFileSync(file, 'utf8'))) {
      if (token.type !== 'comment') continue
      const quoted = [...ranges(token.text, /«[^»]*»/g), ...ranges(token.text, /`[^`]*`/g)]
      const lineOf = (index) => token.line + (token.text.slice(0, index).match(/\n/g)?.length ?? 0)
      const report = (index, word, why) => {
        console.log(`${relative(ROOT, file)}:${lineOf(index)}: ${why} « ${word} »`)
        problems++
      }
      for (const match of token.text.matchAll(/\p{L}[\p{L}\p{N}_$]*/gu)) {
        if (!hasFrenchSegment(match[0]) || quoted.some(([start, end]) => match.index >= start && match.index < end)) continue
        report(match.index, match[0], 'French word')
      }
      if (keyPattern) for (const match of token.text.matchAll(keyPattern)) report(match.index, match[0], 'old identifier')
    }
  }
  console.log(`comments: ${problems} occurrence(s)`)
  return problems
}

async function main() {
  const args = process.argv.slice(2)
  const table = loadTable()
  const ref = args.find((arg) => !arg.startsWith('--'))
  let problems = 0
  if (args.includes('--comments')) problems += compareComments(table)
  if (ref) {
    problems += compareTokens(ref, table)
    if (args.includes('--test-names')) problems += await compareTestNames(ref, table)
  } else if (!args.includes('--comments')) {
    console.error('usage: node compare.mjs <ref> [--test-names] | node compare.mjs --comments')
    process.exit(2)
  }
  process.exit(problems > 0 ? 1 : 0)
}

main()
