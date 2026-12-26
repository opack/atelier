import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { chmodSync, existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { before, describe, it } from 'node:test'
import { setNumberRegistryBeforePush } from '../lib/cli/registry.mjs'
import { atelierBinaryRun } from './helpers-cli.mjs'
import { commitFiles, git, makeRepository, runCli, specText, temporaryDirectory } from './helpers.mjs'
import { pendingLines, removePendingNumbers } from './helpers-registry.mjs'

// `atelier reserve <TYPE> '<titre>'` online (ADR 0055): a bare repository `origin` holds the branch `atelier` of
// the number registry, and clones of it reserve. The pure rules of the registry: registry.test.mjs.

const REGISTRY = 'refs/heads/atelier'

// A bare repository `origin` whose default branch main holds atelier's configuration, and a clone of it.
function registryWorld() {
  const source = makeRepository('main')
  const bare = temporaryDirectory('atelier-registry-origin-')
  git(bare, 'init', '-q', '--bare', '-b', 'main')
  git(source, 'remote', 'add', 'origin', bare)
  git(source, 'push', '-q', 'origin', 'main')
  return { bare, clone: cloneOf(bare) }
}

function cloneOf(bare) {
  const directory = temporaryDirectory('atelier-registry-clone-')
  git(directory, 'clone', '-q', bare, '.')
  return directory
}

// git with `input` on its standard input.
function gitWithInput(directory, input, ...gitArguments) {
  return execFileSync('git', gitArguments, { cwd: directory, input, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'] }).trim()
}

// Points the branch `atelier` of `bare` at a new commit without parent whose tree holds `files` (name → content).
function setRegistry(bare, files) {
  const entries = Object.entries(files).map(([name, content]) => `100644 blob ${gitWithInput(bare, content, 'hash-object', '-w', '--stdin')}\t${name}\n`)
  const tree = gitWithInput(bare, entries.join(''), 'mktree')
  const tip = git(bare, 'commit-tree', tree, '-m', 'registre').trim()
  git(bare, 'update-ref', REGISTRY, tip)
  return tip
}

const counters = { 'last-work-item-id': '130\n', 'last-adr-id': '55\n' }

function tipOf(bare) {
  return git(bare, 'rev-parse', REGISTRY).trim()
}

// Subjects of the commits of the registry, the most recent first.
function registrySubjects(bare) {
  return git(bare, 'log', '--format=%s', REGISTRY).trim().split('\n')
}

function refsOf(directory) {
  return git(directory, 'for-each-ref', '--format=%(objectname) %(refname)')
}

// What a reservation must never touch in a clone: HEAD, the index, the working tree.
function cloneState(directory) {
  return {
    head: git(directory, 'rev-parse', 'HEAD'),
    branch: git(directory, 'symbolic-ref', 'HEAD'),
    index: git(directory, 'ls-files', '--stage'),
    status: git(directory, 'status', '--porcelain=v1', '--untracked-files=all'),
    unstaged: git(directory, 'diff'),
  }
}

// A file where git writes every command it runs (GIT_TRACE), and the arguments of each `git push` written there.
function traceFile() {
  return join(temporaryDirectory('atelier-registry-trace-'), 'trace.log')
}

function tracedCommands(trace, command) {
  if (!existsSync(trace)) return []
  const marker = `trace: built-in: git ${command} `
  return readFileSync(trace, 'utf8').split(/\r?\n/).filter((line) => line.includes(marker))
    .map((line) => line.slice(line.indexOf(marker) + marker.length).trim().split(/\s+/).map((argument) => argument.replace(/^'(.*)'$/, '$1')))
}

// The arguments of a push that would force, delete or prune a branch of the remote.
function forcingOrDeleting(pushArguments) {
  return pushArguments.filter((argument) => /^--(force|delete|mirror|prune)/.test(argument) || /^-[^-]*[fd]/.test(argument) || /^[+:]/.test(argument))
}

describe('reserve online', () => {
  it('pousse sur la pointe distante un commit qui ne change que le compteur des chantiers, rend l’identifiant, sans toucher HEAD, l’index ni l’arbre de travail [FEAT-125 AC-2]', () => {
    const { bare, clone } = registryWorld()
    const before = setRegistry(bare, counters)
    commitFiles(clone, { 'notes.txt': 'v1\n' }, 'chore: notes')
    writeFileSync(join(clone, 'notes.txt'), 'v2\n')
    git(clone, 'add', 'notes.txt')
    writeFileSync(join(clone, 'notes.txt'), 'v3\n')
    writeFileSync(join(clone, 'brouillon.txt'), 'non suivi\n')
    const state = cloneState(clone)

    const run = runCli(clone, ['reserve', 'FIX', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FIX-131')
    const tip = tipOf(bare)
    assert.equal(git(bare, 'rev-list', '--parents', '-n', '1', tip).trim(), `${tip} ${before}`, 'un seul parent : l’ancienne pointe')
    assert.equal(git(bare, 'log', '-1', '--format=%s', tip).trim(), 'reserve FIX-131 · Titre')
    assert.equal(git(bare, 'diff-tree', '--name-only', '-r', before, tip).trim(), 'last-work-item-id')
    assert.equal(git(bare, 'show', `${tip}:last-work-item-id`), '131\n')
    assert.equal(git(bare, 'show', `${tip}:last-adr-id`), '55\n')
    assert.deepEqual(cloneState(clone), state)
  })

  it('recommence après le refus de son push quand un autre clone a réservé entre sa lecture et son push, et rend un autre identifiant [FEAT-125 AC-3, AC-9]', () => {
    const { bare, clone: first } = registryWorld()
    const second = cloneOf(bare)
    setRegistry(bare, counters)
    const trace = traceFile()
    let calls = 0
    let secondRun = null
    // The other clone reserves in a separate process, untraced: the test's process runs one call of the CLI at a time.
    setNumberRegistryBeforePush(() => {
      calls += 1
      secondRun ??= atelierBinaryRun(second, ['reserve', 'FEAT', 'Titre B'], { env: { GIT_TRACE: undefined } })
    })
    let firstRun
    try {
      firstRun = runCli(first, ['reserve', 'FEAT', 'Titre A'], { GIT_TRACE: trace })
    } finally {
      setNumberRegistryBeforePush(null)
    }

    assert.equal(calls, 2, 'le point d’injection est appelé avant chacune des deux tentatives')
    const pushes = tracedCommands(trace, 'push')
    assert.equal(pushes.length, 2, `deux git push tracés : ${JSON.stringify(pushes)}`)
    for (const pushArguments of pushes) {
      const shown = pushArguments.join(' ')
      assert.ok(pushArguments.includes('--no-verify'), shown)
      assert.deepEqual(forcingOrDeleting(pushArguments), [], shown)
    }
    assert.equal(secondRun.status, 0, secondRun.output)
    assert.equal(secondRun.stdout.trim(), 'FEAT-131')
    assert.equal(firstRun.status, 0, firstRun.output)
    assert.equal(firstRun.stdout.trim(), 'FEAT-132')
    assert.deepEqual(registrySubjects(bare), ['reserve FEAT-132 · Titre A', 'reserve FEAT-131 · Titre B', 'registre'])
    assert.equal(git(bare, 'show', `${REGISTRY}:last-work-item-id`), '132\n')
  })

  it('pousse avec --no-verify, sans option de force ni suppression de branche, même quand un hook pre-push refuserait [FEAT-125 AC-9]', () => {
    const { bare, clone } = registryWorld()
    setRegistry(bare, counters)
    const hook = join(clone, '.git', 'hooks', 'pre-push')
    writeFileSync(hook, '#!/bin/sh\nexit 1\n')
    chmodSync(hook, 0o755)
    const trace = traceFile()

    const run = runCli(clone, ['reserve', 'FEAT', 'Titre'], { GIT_TRACE: trace })

    assert.equal(run.status, 0, run.output)
    assert.deepEqual(registrySubjects(bare), ['reserve FEAT-131 · Titre', 'registre'])
    const pushes = tracedCommands(trace, 'push')
    assert.ok(pushes.length > 0, 'au moins un git push tracé')
    for (const pushArguments of pushes) {
      const shown = pushArguments.join(' ')
      assert.ok(pushArguments.includes('--no-verify'), shown)
      assert.deepEqual(forcingOrDeleting(pushArguments), [], shown)
    }
  })
})

describe('reserve on a branch atelier that is not a registry', () => {
  let bare, clone
  before(() => ({ bare, clone } = registryWorld()))

  // Reserves on a branch `atelier` holding `files`, and checks what every variant must give; returns the run.
  function reserveOnBrokenRegistry(files, element) {
    setRegistry(bare, files)
    git(clone, 'update-ref', '-d', 'refs/remotes/origin/atelier') // each variant read afresh, never compared to the previous one
    const refs = refsOf(bare)

    const run = runCli(clone, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 3, run.output)
    assert.match(run.stdout.trim(), /^FEAT-\d+$/)
    assert.match(run.stderr, /branche\W+(origin\/)?atelier\b|origin\/atelier|refs\/\S*atelier/, `la branche est désignée : ${run.output}`)
    assert.ok(run.stderr.includes(element), run.output)
    assert.equal(refsOf(bare), refs, 'rien n’est poussé')
    return run
  }

  it('un fichier manquant, l’un ou l’autre : ne pousse rien, nomme la branche et le fichier manquant, rend un numéro avec le code 3 [FEAT-125 AC-15]', () => {
    const outputs = [
      [{ 'last-work-item-id': '130\n' }, 'last-adr-id'],
      [{ 'last-adr-id': '55\n' }, 'last-work-item-id'],
    ].map(([files, element]) => {
      const run = reserveOnBrokenRegistry(files, element)
      return run.stderr.replaceAll(run.stdout.trim(), '<ID>') // the number given back may differ from one run to the next
    })
    assert.notEqual(outputs[0], outputs[1], 'un fichier ou l’autre manquant : deux messages différents')
  })

  const variants = [
    ['un fichier en trop', { ...counters, 'notes.txt': 'x\n' }, 'notes.txt'],
    ['une valeur non numérique', { ...counters, 'last-work-item-id': 'abc\n' }, 'last-work-item-id'],
    ['une valeur avec un zéro en tête', { ...counters, 'last-adr-id': '055\n' }, 'last-adr-id'],
  ]
  for (const [label, files, element] of variants) {
    it(`${label} : ne pousse rien, nomme la branche et l’élément fautif, rend un numéro avec le code 3 [FEAT-125 AC-15]`, () => {
      reserveOnBrokenRegistry(files, element)
    })
  }

  it('rend le numéro qui suit les sources, jamais celui du compteur d’une branche qui n’est pas un registre [FEAT-125 AC-15]', () => {
    const world = registryWorld()
    setRegistry(world.bare, { 'last-work-item-id': '130\n' })
    commitFiles(world.clone, { 'docs/work-items/FEAT-5-x/spec.md': specText({ id: 'FEAT-5' }) }, 'docs(work-items): [FEAT-5] spec')
    const refs = refsOf(world.bare)

    const run = runCli(world.clone, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 3, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-6')
    assert.equal(refsOf(world.bare), refs, 'rien n’est poussé')
  })
})

describe('the number given back on a branch atelier that is not a registry', () => {
  let bare, clone
  before(() => {
    ({ bare, clone } = registryWorld())
    commitFiles(clone, { 'docs/work-items/FEAT-5-x/spec.md': specText({ id: 'FEAT-5' }) }, 'docs(work-items): [FEAT-5] spec')
  })

  // last-work-item-id stays well formed (130) in each: a partial reading of the tip would give FEAT-131.
  const brokenTips = [
    ['un fichier en trop', { ...counters, 'notes.txt': 'x\n' }],
    ['une valeur non numérique', { ...counters, 'last-adr-id': 'abc\n' }],
    ['une valeur avec un zéro en tête', { ...counters, 'last-adr-id': '055\n' }],
  ]
  for (const [label, files] of brokenTips) {
    it(`${label} : rend le numéro qui suit les sources, puis celui qui suit ce numéro noté en attente, sans rien pousser [FEAT-125 AC-15]`, () => {
      setRegistry(bare, files)
      git(clone, 'update-ref', '-d', 'refs/remotes/origin/atelier')
      removePendingNumbers(clone)
      const refs = refsOf(bare)

      const first = runCli(clone, ['reserve', 'FEAT', 'Titre'])
      const second = runCli(clone, ['reserve', 'FEAT', 'Suite'])

      assert.deepEqual([first, second].map((run) => [run.status, run.stdout.trim()]), [[3, 'FEAT-6'], [3, 'FEAT-7']], `${first.output}\n${second.output}`)
      assert.deepEqual(pendingLines(clone), ['FEAT-6\tTitre', 'FEAT-7\tSuite'])
      assert.equal(refsOf(bare), refs, 'rien n’est poussé')
    })
  }
})

describe('reserve with wrong arguments', () => {
  let bare, clone
  before(() => {
    ({ bare, clone } = registryWorld())
    setRegistry(bare, counters)
  })
  const cases = [
    ['un type inconnu', ['BUG', 'Titre'], /BUG/],
    ['un titre absent', ['FEAT'], /titre/i],
    ['un titre vide', ['FEAT', ''], /titre/i],
    ['un titre fait seulement d’espaces', ['FEAT', '   '], /titre/i],
    ['un titre sur plusieurs lignes', ['FEAT', 'Ligne 1\nLigne 2'], /titre/i],
  ]
  for (const [label, reserveArguments, message] of cases) {
    it(`${label} : erreur d’usage, sans accès au remote, sans commit ni fichier des numéros en attente [FEAT-125 AC-16]`, () => {
      const refs = { bare: refsOf(bare), clone: refsOf(clone) }
      const files = readdirSync(join(clone, '.git')).sort()
      const trace = traceFile()

      const run = runCli(clone, ['reserve', ...reserveArguments], { GIT_TRACE: trace })

      assert.equal(run.status, 1, run.output)
      assert.match(run.stderr, message)
      assert.deepEqual(['fetch', 'push', 'ls-remote'].flatMap((command) => tracedCommands(trace, command)), [], 'aucun accès au remote')
      assert.deepEqual({ bare: refsOf(bare), clone: refsOf(clone) }, refs, 'aucun commit')
      assert.deepEqual(readdirSync(join(clone, '.git')).sort(), files, 'aucun fichier écrit dans le dossier git commun')
    })
  }
})
