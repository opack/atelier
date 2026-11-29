#!/usr/bin/env node
// REF-41: proves that the renaming is a pure renaming.
//
//   node compare.mjs <ref> [<target>] [--no-table] [--test-names]
//                                          token comparison of <ref> against <target> (default: the
//                                          working tree); + test names reported by `node --test`
//   node compare.mjs --comments            French words left in the comments (AC-5)
//
// <target> is a commit: the « current » version of each file is then read with
// `git show <target>:<path>` and --test-names runs the suite of <target> in a second temporary
// worktree. --no-table compares without applying the table of rename.mjs (e.g. end of slice 2 against
// end of the work item: identical tokens); no added test name is then tolerated anywhere.
//
// Token comparison (AC-3): for each .mjs of lib/, lib/cli/, test/ and bin/atelier that exists at
// <ref> (`git show <ref>:<path>`, chantier-facts.mjs paired with work-item-facts.mjs), the table of
// rename.mjs is applied to the reference source (identifiers and strings, by token), then the
// sequence of non-comment tokens (type + text) is compared with the current file. Exit 1 when
// anything differs. Test names (--test-names): each test file is run on the reference (in a
// temporary `git worktree`, removed afterwards) and on the current tree; the `strings` of the table
// are applied to the names of the reference; a removed or an added name fails (AC-3 as
// amended: same names, the three names of the table aside). Comments (--comments, AC-5): occurrences of
// chantier / revue / bilan / tranche (singular or plural, any case, also as a segment of an
// identifier) outside « » and backticks, old table identifiers of several segments still
// written in comments, quoted or not, and scopes between backticks whose content is an identifier
// or a path of identifiers (a, a.b, a.b()) starting with a key of the table, one segment included
// (`chantier`, `chantier.revue`); quoted values ('chantier'), file names (`revue.md`, `docs/chantiers`)
// and the arbitrated entry kept as the old name are not reported.

import { execFileSync, spawn } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, relative } from 'node:path'
import { ROOT, PLUGIN, MODULE_OLD, MODULE_NEW, loadTable, scopeFiles, readTokens, editsOf, applyEdits, hasFrenchSegment, isCommentKey } from './rename.mjs'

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

// Source of a file in the current version: the working tree, or <target> when given; null if absent.
function currentSource(target, now) {
  if (!target) return existsSync(join(ROOT, now)) ? readFileSync(join(ROOT, now), 'utf8') : null
  try {
    return git('show', `${target}:${now}`)
  } catch {
    return null
  }
}

function compareTokens(ref, table, target, noTable) {
  let problems = 0
  for (const path of referenceFiles(ref)) {
    const now = noTable ? path : pathNow(path)
    const current = currentSource(target, now)
    if (current === null) {
      console.log(`${path}: missing now (expected ${now})`)
      problems++
      continue
    }
    const before = git('show', `${ref}:${path}`)
    const expected = significant(noTable ? before : applyEdits(before, editsOf(before, table)))
    const found = significant(current)
    for (const gap of differences(expected, found)) {
      console.log(`${now}:${gap.line}: expected « ${gap.expected} », found « ${gap.found} »`)
      problems++
    }
  }
  const files = referenceFiles(ref).length
  console.log(`${files} file(s) compared with ${ref}${target ? ` (target ${target})` : ''}: ${problems} difference(s)`)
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

// Runs the test files of <commit> in a temporary worktree, removed afterwards.
async function namesAt(commit) {
  const worktree = join(mkdtempSync(join(tmpdir(), 'ref41-')), 'tree')
  git('worktree', 'add', '--detach', worktree, commit)
  try {
    return await collectNames(worktree, testFilesIn(worktree))
  } finally {
    git('worktree', 'remove', '--force', worktree)
  }
}

async function compareTestNames(ref, table, target, noTable) {
  const before = await namesAt(ref)
  const now = target
    ? await namesAt(target)
    : await collectNames(ROOT, scopeFiles().map((file) => relative(ROOT, file)).filter((file) => file.endsWith('.test.mjs')))
  const rename = (name) => noTable ? name : name.split(' > ').map((part) => (Object.hasOwn(table.strings, part) ? table.strings[part] : part)).join(' > ')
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
    console.log(`added: ${key.replace('\t', ' :: ')}`)
    problems++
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
  const scopedKeys = new Set(Object.keys(table.identifiers).filter((key) => table.identifiers[key] !== `'${key}'`))
  const scopedPath = /^[\p{L}_$][\p{L}\p{N}_$]*(?:\.[\p{L}_$][\p{L}\p{N}_$]*)*(?:\(\))?$/u
  const fileName = /\.(?:md|mjs|js|json|yml|yaml|txt|sh|html|css)$/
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
      for (const [start, end] of ranges(token.text, /`[^`]*`/g)) {
        const content = token.text.slice(start + 1, end - 1)
        if (!scopedPath.test(content) || fileName.test(content) || !scopedKeys.has(content.split(/[.(]/)[0])) continue
        report(start, content, 'old identifier in backticks')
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
  const [ref, target] = args.filter((arg) => !arg.startsWith('--'))
  const noTable = args.includes('--no-table')
  let problems = 0
  if (args.includes('--comments')) problems += compareComments(table)
  if (ref) {
    problems += compareTokens(ref, table, target, noTable)
    if (args.includes('--test-names')) problems += await compareTestNames(ref, table, target, noTable)
  } else if (!args.includes('--comments')) {
    console.error('usage: node compare.mjs <ref> [<target>] [--no-table] [--test-names] | node compare.mjs --comments')
    process.exit(2)
  }
  process.exit(problems > 0 ? 1 : 0)
}

main()
