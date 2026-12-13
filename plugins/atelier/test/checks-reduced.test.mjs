import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path, { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierBin, atelierRun, commitFiles, git, makeSlicedRepository, environmentChanges, runCli, temporaryDirectory } from './helpers.mjs'

// Runs of reduced commands in a real repository (FEAT-98, slice 2): the hook by the binary, with its
// input, and `atelier checks` in the test process, with probe checks that record the level they were
// run at and the list they received.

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

// A signed work item without TDD (the hook runs the checks), its checks built from `checks`
// (name → { reduced: bool, fails: bool, reducedFails: bool }), `files` committed with them.
function reducedRepository({ checks = { tests: { reduced: true } }, files = {} } = {}) {
  const probe = makeProbe()
  const directory = makeSlicedRepository({ tdd: 'no' })
  const configured = Object.entries(checks).map(([name, { reduced = false, fails = false, reducedFails = false }]) => ({
    name,
    command: probe.command(name, 'full', fails),
    ...(reduced ? { reducedCommand: probe.command(name, 'reduced', reducedFails) } : {}),
  }))
  commitFiles(directory, {
    '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', checks: configured }),
    'src/keep.mjs': 'export const keep = 1\n',
    ...files,
  }, 'feat: base')
  return { directory, probe }
}

function hookGate(directory) {
  const result = spawnSync(process.execPath, [atelierBin, 'hook-gate'], {
    cwd: directory,
    encoding: 'utf8',
    input: JSON.stringify({ cwd: directory }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
  })
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

const gatePath = (directory) => join(directory, '.atelier', 'gate.json')
const gateOf = (directory) => JSON.parse(readFileSync(gatePath(directory), 'utf8'))
const writeGate = (directory, state) => {
  mkdirSync(join(directory, '.atelier'), { recursive: true })
  writeFileSync(gatePath(directory), JSON.stringify(state))
}
const write = (directory, relativePath, content) => {
  mkdirSync(path.dirname(join(directory, relativePath)), { recursive: true })
  writeFileSync(join(directory, relativePath), content)
}

// A full green recorded by `atelier checks` on the committed state: every check ran its full command.
function greenBase(directory, probe) {
  const { status, output } = atelierRun(directory, 'checks')
  assert.equal(status, 0, output)
  assert.ok(probe.runs().every((run) => run.endsWith(':full')), probe.runs().join(', '))
  return gateOf(directory)
}

describe('reduced commands at the end of the turn', () => {
  it('lance la commande réduite avec les fichiers de code changés depuis le dernier vert : commités, supprimés, renommés, non commités, sans les chemins non-code [FEAT-98 AC-1]', () => {
    const { directory, probe } = reducedRepository({ files: { 'src/old.mjs': 'old\n', 'src/gone.mjs': 'gone\n' } })
    const green = greenBase(directory, probe)
    commitFiles(directory, { 'src/committed.mjs': 'new\n', 'src/gone.mjs': null }, 'feat: since green')
    git(directory, 'mv', 'src/old.mjs', 'src/renamed.mjs')
    git(directory, 'commit', '-q', '-m', 'refactor: rename')
    write(directory, 'src/keep.mjs', 'export const keep = 2\n')
    write(directory, 'docs/notes.md', 'note\n')
    write(directory, 'README.md', 'readme\n')
    const { status, output } = hookGate(directory)
    assert.equal(status, 0, output)
    assert.deepEqual(probe.runs(), ['tests:full', 'tests:reduced'], 'la commande réduite, pas la complète')
    assert.deepEqual(probe.list('tests'), ['src/committed.mjs', 'src/gone.mjs', 'src/keep.mjs', 'src/old.mjs', 'src/renamed.mjs'])
    const gate = gateOf(directory)
    assert.equal(gate.lastGreen, green.lastGreen, 'un passage réduit ne déplace pas le vert complet')
    assert.notEqual(gate.lastAnyGreen, green.lastAnyGreen)
  })

  it('donne la liste dans .atelier/changed-files, désigné par un chemin absolu dans ATELIER_CHANGED_FILES [FEAT-98 AC-1]', () => {
    const { directory, probe } = reducedRepository()
    greenBase(directory, probe)
    write(directory, 'src/keep.mjs', 'export const keep = 2\n')
    assert.equal(hookGate(directory).status, 0)
    const received = probe.env('tests')
    assert.ok(received !== null && path.isAbsolute(received), `chemin absolu attendu : ${received}`)
    assert.equal(path.resolve(received), path.resolve(directory, '.atelier', 'changed-files'))
  })

  it('après un vert réduit, la liste du tour suivant part de ce vert, pas du dernier vert complet [FEAT-98 AC-1]', () => {
    const { directory, probe } = reducedRepository({ files: { 'src/other.mjs': 'other\n' } })
    greenBase(directory, probe)
    write(directory, 'src/keep.mjs', 'export const keep = 2\n')
    assert.equal(hookGate(directory).status, 0)
    write(directory, 'src/other.mjs', 'other 2\n')
    assert.equal(hookGate(directory).status, 0)
    assert.deepEqual(probe.runs(), ['tests:full', 'tests:reduced', 'tests:reduced'])
    assert.deepEqual(probe.list('tests'), ['src/other.mjs'])
  })

  it('lance chaque contrôle à son niveau dans l’ordre de la configuration, et le premier échec arrête la série [FEAT-98 AC-3]', () => {
    const passing = reducedRepository({ checks: { lint: { reduced: true }, tests: {} } })
    greenBase(passing.directory, passing.probe)
    write(passing.directory, 'src/keep.mjs', 'export const keep = 2\n')
    assert.equal(hookGate(passing.directory).status, 0)
    assert.deepEqual(passing.probe.runs().slice(-2), ['lint:reduced', 'tests:full'])

    const failing = reducedRepository({ checks: { lint: { reduced: true, reducedFails: true }, tests: {} } })
    greenBase(failing.directory, failing.probe)
    const before = failing.probe.runs().length
    write(failing.directory, 'src/keep.mjs', 'export const keep = 2\n')
    const { status, output } = hookGate(failing.directory)
    assert.equal(status, 2, output)
    assert.deepEqual(failing.probe.runs().slice(before), ['lint:reduced'], 'le second contrôle ne tourne pas')
    assert.match(output, /lint/)
    assert.ok(output.includes(failing.probe.command('lint', 'reduced', true)), 'le message cite la commande réellement lancée')
  })
})

describe('full level without a readable green at any level', () => {
  it('sans lastAnyGreen, lance les commandes complètes et enregistre un vert complet [FEAT-98 AC-4]', () => {
    const { directory, probe } = reducedRepository()
    write(directory, 'src/keep.mjs', 'export const keep = 2\n')
    const { status, output } = hookGate(directory)
    assert.equal(status, 0, output)
    assert.deepEqual(probe.runs(), ['tests:full'])
    assert.equal(probe.list('tests'), null, 'aucune liste au niveau complet')
    const gate = gateOf(directory)
    assert.ok(gate.lastGreen)
    assert.equal(gate.lastAnyGreen, gate.lastGreen)
  })

  it('avec un lastAnyGreen illisible par git, lance les commandes complètes et enregistre un vert complet [FEAT-98 AC-4]', () => {
    const { directory, probe } = reducedRepository()
    writeGate(directory, { lastGreen: '1111111111111111111111111111111111111111', lastAnyGreen: '0123456789abcdef0123456789abcdef01234567' })
    write(directory, 'src/keep.mjs', 'export const keep = 2\n')
    const { status, output } = hookGate(directory)
    assert.equal(status, 0, output)
    assert.doesNotMatch(output, /impossible/)
    assert.deepEqual(probe.runs(), ['tests:full'])
    const gate = gateOf(directory)
    assert.notEqual(gate.lastGreen, '1111111111111111111111111111111111111111')
    assert.equal(gate.lastAnyGreen, gate.lastGreen)
  })
})

describe('a reduced green counts only for the end of the turn', () => {
  // A reduced green recorded by the hook on the current state.
  function reducedGreen() {
    const { directory, probe } = reducedRepository()
    greenBase(directory, probe)
    write(directory, 'src/keep.mjs', 'export const keep = 2\n')
    assert.equal(hookGate(directory).status, 0)
    assert.deepEqual(probe.runs(), ['tests:full', 'tests:reduced'])
    return { directory, probe }
  }

  it('sur un état vert au niveau réduit, le tour suivant ne relance rien [FEAT-98 AC-6]', () => {
    const { directory, probe } = reducedGreen()
    assert.equal(hookGate(directory).status, 0)
    assert.deepEqual(probe.runs(), ['tests:full', 'tests:reduced'])
  })

  for (const command of [['checks'], ['close-check'], ['set-status', 'done']]) {
    it(`${command.join(' ')} lance les commandes complètes sur un état vert au niveau réduit et enregistre un vert complet [FEAT-98 AC-6]`, () => {
      const { directory, probe } = reducedGreen()
      const reduced = gateOf(directory).lastAnyGreen
      atelierRun(directory, ...command)
      assert.deepEqual(probe.runs(), ['tests:full', 'tests:reduced', 'tests:full'])
      const gate = gateOf(directory)
      assert.equal(gate.lastGreen, reduced)
      assert.equal(gate.lastAnyGreen, reduced)
    })
  }
})

describe('other keys of gate.json', () => {
  const others = { reportedAdr: 'arbre-adr', reportedUnsigned: 'arbre-non-signe', reportedStuck: 'arbre-bloque' }

  it('un vert réduit du hook conserve les autres clés [FEAT-98 AC-8]', () => {
    const { directory, probe } = reducedRepository()
    const green = greenBase(directory, probe)
    writeGate(directory, { ...green, ...others })
    write(directory, 'src/keep.mjs', 'export const keep = 2\n')
    assert.equal(hookGate(directory).status, 0)
    assert.deepEqual(probe.runs(), ['tests:full', 'tests:reduced'])
    assert.deepEqual({ ...gateOf(directory), lastAnyGreen: null, lastBlock: null }, { ...green, ...others, lastAnyGreen: null, lastBlock: null })
  })

  it('un vert complet d’atelier checks conserve les autres clés [FEAT-98 AC-8]', () => {
    const { directory, probe } = reducedRepository()
    writeGate(directory, others)
    assert.equal(atelierRun(directory, 'checks').status, 0)
    assert.deepEqual(probe.runs(), ['tests:full'])
    const gate = gateOf(directory)
    assert.deepEqual({ ...gate, lastGreen: null, lastAnyGreen: null }, { ...others, lastGreen: null, lastAnyGreen: null })
  })

  it('un gate.json sans lastAnyGreen est lu sans erreur [FEAT-98 AC-8]', () => {
    const { directory, probe } = reducedRepository()
    writeGate(directory, { lastGreen: '1111111111111111111111111111111111111111', ...others })
    write(directory, 'src/keep.mjs', 'export const keep = 2\n')
    const { status, output } = hookGate(directory)
    assert.equal(status, 0, output)
    assert.doesNotMatch(output, /impossible/)
    assert.deepEqual(probe.runs(), ['tests:full'])
  })
})

describe('file names never interpreted by the shell', () => {
  // NTFS refuses `"`: it is only tried elsewhere.
  const names = [
    'src/avec espace.mjs', 'src/éàç accentué.mjs', 'src/dollar$HOME.mjs', 'src/point;virgule.mjs',
    'src/et&commercial.mjs', "src/apo'strophe.mjs", 'src/back`tick`.mjs', 'src/paren(thèse).mjs',
    'src/$(touch canary).mjs',
    ...(process.platform === 'win32' ? [] : ['src/guil"lemet.mjs']),
  ]

  it('la commande réduite lit les noms intacts dans le fichier de liste, sans qu’aucun soit interprété [FEAT-98 AC-11]', () => {
    const renamed = process.platform === 'win32' ? 'src/renommé & (x).mjs' : 'src/renommé & "x".mjs'
    const { directory, probe } = reducedRepository({ files: { 'src/à renommer.mjs': 'x\n' } })
    greenBase(directory, probe)
    commitFiles(directory, Object.fromEntries(names.slice(0, 4).map((name) => [name, 'commité\n'])), 'feat: special names')
    renameSync(join(directory, 'src/à renommer.mjs'), join(directory, renamed))
    for (const name of names.slice(4)) write(directory, name, 'non commité\n')
    const { status, output } = hookGate(directory)
    assert.equal(status, 0, output)
    assert.deepEqual(probe.runs(), ['tests:full', 'tests:reduced'])
    assert.deepEqual(probe.list('tests'), [...names, 'src/à renommer.mjs', renamed].sort())
    assert.equal(existsSync(join(directory, 'canary')), false, 'aucun nom exécuté par le shell')
  })
})

describe('the list goes to reduced commands only', () => {
  // A list left in the environment by a parent process (another project, another turn).
  function inherited() {
    const listFile = join(temporaryDirectory('atelier-feat98-inherited-'), 'list')
    writeFileSync(listFile, 'src/ailleurs.mjs\n')
    return { ...process.env, ATELIER_CHANGED_FILES: listFile }
  }

  // `hook-gate` reads the standard input: the binary, with its input. Any other command runs in the process.
  function runWith(directory, env, ...cliArguments) {
    if (cliArguments[0] !== 'hook-gate') {
      const result = runCli(directory, cliArguments, environmentChanges({ ...env, CLAUDE_PROJECT_DIR: directory }))
      return { status: result.status, output: result.output }
    }
    const result = spawnSync(process.execPath, [atelierBin, ...cliArguments], {
      cwd: directory,
      encoding: 'utf8',
      input: JSON.stringify({ cwd: directory }),
      env: { ...env, CLAUDE_PROJECT_DIR: directory },
    })
    return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
  }

  it('dans un plan mixte, le contrôle lancé au complet ne reçoit pas la liste, même héritée de l’environnement [FEAT-98 AC-1]', () => {
    const { directory, probe } = reducedRepository({ checks: { lint: { reduced: true }, tests: {} } })
    greenBase(directory, probe)
    write(directory, 'src/keep.mjs', 'export const keep = 2\n')
    const { status, output } = runWith(directory, inherited(), 'hook-gate')
    assert.equal(status, 0, output)
    assert.deepEqual(probe.runs().slice(-2), ['lint:reduced', 'tests:full'])
    assert.equal(path.resolve(probe.env('lint')), path.resolve(directory, '.atelier', 'changed-files'))
    assert.deepEqual(probe.list('lint'), ['src/keep.mjs'])
    assert.equal(probe.env('tests'), null, 'aucune liste pour une commande complète')
  })

  for (const command of [['hook-gate'], ['checks']]) {
    it(`${command.join(' ')} au niveau complet ne transmet pas une liste héritée de l’environnement [FEAT-98 AC-4]`, () => {
      const { directory, probe } = reducedRepository()
      write(directory, 'src/keep.mjs', 'export const keep = 2\n')
      const { status, output } = runWith(directory, inherited(), ...command)
      assert.equal(status, 0, output)
      assert.deepEqual(probe.runs(), ['tests:full'])
      assert.equal(probe.env('tests'), null, 'aucune liste pour une commande complète')
    })
  }
})

describe('invalid reduced command at the end of the turn', () => {
  // A repository whose `tests` check declares the invalid reduced command `reduced`, with a full green
  // recorded by `atelier checks`, so that only the validity of the reduced command decides the level.
  function invalidReducedRepository(reduced) {
    const probe = makeProbe()
    const directory = makeSlicedRepository({ tdd: 'no' })
    commitFiles(directory, {
      '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', checks: [{ name: 'tests', command: probe.command('tests', 'full'), reducedCommand: reduced }] }),
      'src/keep.mjs': 'export const keep = 1\n',
    }, 'feat: base')
    greenBase(directory, probe)
    return { directory, probe }
  }

  for (const reduced of ['', '   ', 42]) {
    it(`reducedCommand ${JSON.stringify(reduced)} : la fin de tour lance la commande complète, sans erreur du hook, et enregistre un vert complet [FEAT-98 AC-10]`, () => {
      const { directory, probe } = invalidReducedRepository(reduced)
      write(directory, 'src/keep.mjs', 'export const keep = 2\n')
      const { status, output } = hookGate(directory)
      assert.equal(status, 0, output)
      assert.deepEqual(probe.runs(), ['tests:full', 'tests:full'])
      assert.equal(probe.env('tests'), null, 'aucune liste pour une commande complète')
      const gate = gateOf(directory)
      assert.equal(gate.lastAnyGreen, gate.lastGreen)
    })
  }
})
