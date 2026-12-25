import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { temporaryDirectory } from './helpers.mjs'

// Utilities of the checks tests: a probe check that records how it was run.

// A probe script outside the repository. `node probe.cjs <check> <level> [fail]` appends
// `<check>:<level>` to runs.log, copies the file named by ATELIER_CHANGED_FILES (when set) to
// list-<check>.txt and the variable itself to env-<check>.txt, then exits 1 with `fail`.
function makeProbe() {
  const folder = temporaryDirectory('atelier-feat98-probe-')
  const probe = join(folder, 'probe.cjs')
  writeFileSync(probe, [
    "const fs = require('fs'), path = require('path')",
    'const [check, level, fail] = process.argv.slice(2)',
    "fs.appendFileSync(path.join(__dirname, 'runs.log'), `${check}:${level}\\n`)",
    'const listFile = process.env.ATELIER_CHANGED_FILES',
    'if (listFile) {',
    "  fs.writeFileSync(path.join(__dirname, `env-${check}.txt`), listFile)",
    "  fs.writeFileSync(path.join(__dirname, `list-${check}.txt`), fs.readFileSync(listFile, 'utf8'))",
    '}',
    "if (fail === 'fail') { console.log(`${check} failed`); process.exit(1) }",
    '',
  ].join('\n'))
  const read = (name) => (existsSync(join(folder, name)) ? readFileSync(join(folder, name), 'utf8') : null)
  return {
    command: (check, level, fail = false) => `node "${probe.replace(/\\/g, '/')}" ${check} ${level}${fail ? ' fail' : ''}`,
    runs: () => (read('runs.log') ?? '').split('\n').filter(Boolean),
    // The list received by `check`: its lines, sorted (null when no list was given).
    list: (check) => {
      const text = read(`list-${check}.txt`)
      return text === null ? null : text.split(/\r?\n/).filter(Boolean).sort()
    },
    env: (check) => read(`env-${check}.txt`),
  }
}

export { makeProbe }
