// Measures the test suite. No dependency. Used by EPIC-55 (lots 2 and 7, closing).
//   npm run measure:tests [-- [--json] [file.test.mjs ...]]   per file: duration, git and node processes
//   npm run measure:tests -- --suite [n]                       median of n `npm test` runs and measure conditions
// Per-file durations are serial and rank the files; they are not comparable to the duration of `npm test`.
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const testDir = path.join(root, 'plugins', 'atelier', 'test')
const counterUrl = pathToFileURL(path.join(root, 'scripts', 'measure-tests-node-counter.mjs')).href

// Counts git processes (one trace file each) per sub-command in a trace directory (not recursive).
function countGit(dir) {
  const bySubcommand = {}
  let total = 0
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile()) continue
    total++
    let name = '?'
    for (const line of fs.readFileSync(path.join(dir, entry.name), 'utf8').split('\n')) {
      if (!line.includes('"event":"cmd_name"')) continue
      try { name = JSON.parse(line).name } catch { /* keep '?' */ }
      break
    }
    bySubcommand[name] = (bySubcommand[name] ?? 0) + 1
  }
  return { total, bySubcommand }
}

function measureFile(file) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-measure-'))
  const traceDir = path.join(tmp, 'git')
  const nodeDir = path.join(tmp, 'node')
  fs.mkdirSync(traceDir)
  fs.mkdirSync(nodeDir)
  const env = {
    ...process.env,
    GIT_TRACE2_EVENT: traceDir,
    ATELIER_MEASURE_NODE_DIR: nodeDir,
    NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --import=${counterUrl}`.trim(),
  }
  const start = performance.now()
  const run = spawnSync(process.execPath, ['--import', './scripts/git-test-env.mjs', '--test', path.join('plugins', 'atelier', 'test', file)], {
    cwd: root, env, stdio: 'ignore',
  })
  const ms = Math.round(performance.now() - start)
  const cliDir = path.join(traceDir, 'cli')
  const cli = fs.existsSync(cliDir) ? countGit(cliDir) : { total: 0, bySubcommand: {} }
  const tests = countGit(traceDir)
  const result = { file, ms, status: run.status, gitTests: tests.total, gitCli: cli.total, node: fs.readdirSync(nodeDir).length, testsBySubcommand: tests.bySubcommand, cliBySubcommand: cli.bySubcommand }
  try { fs.rmSync(tmp, { recursive: true, force: true }) } catch { /* e.g. EBUSY on Windows: keep the measure, leave the folder */ }
  return result
}

const top = (counts, n = 5) => Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k} ${v}`).join(', ')
const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0)
const merge = (rows, key) => rows.reduce((all, row) => { for (const [k, v] of Object.entries(row[key])) all[k] = (all[k] ?? 0) + v; return all }, {})

function conditions() {
  const git = (...a) => spawnSync('git', a, { cwd: root, encoding: 'utf8' }).stdout.trim()
  return { node: process.version, git: git('--version'), os: `${os.type()} ${os.release()}`, cpus: os.cpus().length, commit: git('rev-parse', 'HEAD'), clean: !git('status', '--porcelain') }
}

function printConditions() {
  const c = conditions()
  console.log('Conditions de mesure')
  console.log(`- Node ${c.node} ; ${c.git}`)
  console.log(`- OS ${c.os} ; ${c.cpus} cœurs`)
  console.log(`- commit ${c.commit} ; arbre ${c.clean ? 'propre' : 'modifié'}`)
}

function perFile(args) {
  const json = args.includes('--json')
  const wanted = args.filter((a) => !a.startsWith('--')).map((a) => path.basename(a))
  const files = wanted.length ? wanted : fs.readdirSync(testDir).filter((f) => f.endsWith('.test.mjs')).sort()
  const rows = files.map((file) => {
    if (!json) console.error(`Mesure de ${file}...`)
    return measureFile(file)
  })
  const totals = {
    ms: sum(rows, 'ms'), gitTests: sum(rows, 'gitTests'), gitCli: sum(rows, 'gitCli'), node: sum(rows, 'node'),
    testsBySubcommand: merge(rows, 'testsBySubcommand'), cliBySubcommand: merge(rows, 'cliBySubcommand'),
  }
  if (json) return console.log(JSON.stringify({ files: rows, totals, conditions: conditions() }, null, 2))

  const pad = (value, width) => String(value).padStart(width)
  console.log('\nPar fichier (durée en série, triée de la plus longue à la plus courte)')
  console.log(`${'fichier'.padEnd(44)}${pad('durée ms', 10)}${pad('git tests', 11)}${pad('git CLI', 9)}${pad('init', 6)}${pad('node', 6)}  statut`)
  for (const r of [...rows].sort((a, b) => b.ms - a.ms)) {
    const init = (r.testsBySubcommand.init ?? 0) + (r.cliBySubcommand.init ?? 0)
    console.log(`${r.file.padEnd(44)}${pad(r.ms, 10)}${pad(r.gitTests, 11)}${pad(r.gitCli, 9)}${pad(init, 6)}${pad(r.node, 6)}  ${r.status === 0 ? 'ok' : `échec (${r.status})`}`)
  }
  console.log('\nPlus gros lanceurs de processus (git tests + git CLI + node)')
  const launchers = [...rows].sort((a, b) => (b.gitTests + b.gitCli + b.node) - (a.gitTests + a.gitCli + a.node)).slice(0, 10)
  for (const r of launchers) console.log(`${r.file.padEnd(44)}${pad(r.gitTests + r.gitCli + r.node, 7)}`)
  console.log('\nTotaux')
  console.log(`durée en série : ${totals.ms} ms ; git tests : ${totals.gitTests} ; git CLI : ${totals.gitCli} ; node : ${totals.node} (processus du fichier de test compris)`)
  console.log(`sous-commandes git des tests : ${top(totals.testsBySubcommand)}`)
  console.log(`sous-commandes git de la CLI : ${top(totals.cliBySubcommand)}`)
  printConditions()
}

function suite(args) {
  const rest = args.filter((a) => a !== '--suite')
  const n = rest[0] === undefined ? 3 : Number(rest[0])
  if (!Number.isInteger(n) || n < 1) {
    console.error(`--suite attend un entier positif (nombre de lancements), reçu : ${rest[0]}`)
    process.exit(1)
  }
  // `npm test` itself, through the shell: same behavior as the real command, glob included.
  const durations = []
  const statuses = []
  let counts = {}
  for (let i = 1; i <= n; i++) {
    console.error(`npm test ${i}/${n}...`)
    const start = performance.now()
    const run = spawnSync('npm test', { cwd: root, shell: true, encoding: 'utf8', maxBuffer: 1 << 28 })
    durations.push(Math.round((performance.now() - start) / 1000))
    statuses.push(run.status)
    const out = `${run.stdout}${run.stderr}`
    counts = Object.fromEntries(['tests', 'pass', 'fail'].map((k) => [k, Number(out.match(new RegExp(`^[ℹ#] ${k} (\\d+)`, 'm'))?.[1] ?? NaN)]))
  }
  const sorted = [...durations].sort((a, b) => a - b)
  const median = sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
  console.log(`Durées de npm test : ${durations.join(', ')} s`)
  console.log(`Codes de sortie : ${statuses.join(', ')}${statuses.some((c) => c !== 0) ? ' (lancement en échec)' : ''}`)
  console.log(`Médiane : ${median} s`)
  console.log(`Tests : ${counts.tests} (réussis ${counts.pass}, échoués ${counts.fail}), dernier lancement`)
  printConditions()
}

const args = process.argv.slice(2)
if (args.includes('--suite')) suite(args)
else perFile(args)
