import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { before, describe, it } from 'node:test'
import { commit, commitFiles, git, makeSlicedRepository, pointTo, runCli, setHeader, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import {
  pendingLines, pendingNumbersPath, REGISTRY, REGISTRY_COUNTERS, refsOf, registrySubjects, registryWorld,
  setHistory, setRegistry, traceFile, tracedCommands, trackRegistry, withUnreachableOrigin,
  writePendingNumbers,
} from './helpers-registry.mjs'

// `atelier adr new <slug> '<titre>'` numbered by the number registry (ADR 0055): it validates its arguments and the
// active work item, reserves the number (`reserve ADR NNNN · <titre>`, with the catch-up of the pending numbers),
// then creates the proposed ADR under that number, and, without any remote, numbers it above the pending
// numbers. The numbering from the sources alone, without a remote: adr-new.test.mjs.

// The identity of another clone, whose reservation a collision names.
const OTHER = { name: 'Camille Martin', email: 'camille@example.com', date: '2026-12-01T12:00:00+00:00' }

// A registry world whose clone is on feat/FEAT-20-x, FEAT-20 being its active work item, committed there.
function adrWorld() {
  const { bare, clone } = registryWorld()
  git(clone, 'switch', '-q', '-c', 'feat/FEAT-20-x')
  writeWorkItem(clone, { id: 'FEAT-20', tdd: 'yes' })
  git(clone, 'add', '-A')
  commit(clone, 'docs(work-items): [FEAT-20] spec')
  pointTo(clone, 'FEAT-20')
  return { bare, clone }
}

const adrFolder = (clone) => join(workItemDirectoryOf(clone, 'FEAT-20'), 'adr')
const adrPath = (name) => `docs/work-items/FEAT-20-x/adr/${name}`
const tipOf = (bare) => git(bare, 'rev-parse', REGISTRY).trim()
const treeStatus = (directory) => git(directory, 'status', '--porcelain', '--untracked-files=all')

// git commands that reach the remote.
function remoteAccesses(trace) {
  return ['fetch', 'push', 'ls-remote'].flatMap((command) => tracedCommands(trace, command))
}

describe('adr new on a readable registry', () => {
  it('réserve 56 par un commit reserve ADR 0056 qui ne change que last-adr-id, puis crée l’ADR proposé 0056, code 0 [FEAT-125 AC-6]', () => {
    const { bare, clone } = adrWorld()
    const before = setRegistry(bare, REGISTRY_COUNTERS)
    const head = git(clone, 'rev-parse', 'HEAD').trim()

    const run = runCli(clone, ['adr', 'new', 'regle-registre', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), adrPath('0056-regle-registre.md'))
    assert.match(readFileSync(join(clone, adrPath('0056-regle-registre.md')), 'utf8'), /^# 0056\. Titre\n/)
    const tip = tipOf(bare)
    assert.equal(git(bare, 'rev-list', '--parents', '-n', '1', tip).trim(), `${tip} ${before}`, 'un seul parent : l’ancienne pointe')
    assert.equal(git(bare, 'log', '-1', '--format=%s', tip).trim(), 'reserve ADR 0056 · Titre')
    assert.equal(git(bare, 'diff-tree', '--name-only', '-r', before, tip).trim(), 'last-adr-id')
    assert.equal(git(bare, 'show', `${tip}:last-adr-id`), '56\n')
    assert.equal(git(bare, 'show', `${tip}:last-work-item-id`), '130\n')
    assert.equal(git(clone, 'rev-parse', 'HEAD').trim(), head, 'l’ADR n’est pas commité')
  })

  it('le registre seul numérote : un ADR plus haut sur une autre branche ne change pas le numéro réservé [FEAT-125 AC-6]', () => {
    const { bare, clone } = adrWorld()
    setRegistry(bare, REGISTRY_COUNTERS)
    git(clone, 'switch', '-q', '-c', 'autre', 'main')
    commitFiles(clone, { 'docs/adr/0058-ailleurs.md': '# 0058. Ailleurs\n' }, 'docs: adr ailleurs')
    git(clone, 'switch', '-q', 'feat/FEAT-20-x')

    const run = runCli(clone, ['adr', 'new', 'suivant', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.deepEqual(readdirSync(adrFolder(clone)), ['0056-suivant.md'])
    assert.equal(registrySubjects(bare)[0], 'reserve ADR 0056 · Titre')
  })

  it('rattrape dans le même push un numéro en attente au-dessus du compteur, puis réserve l’ADR, et vide le fichier [FEAT-125 AC-6]', () => {
    const { bare, clone } = adrWorld()
    setRegistry(bare, REGISTRY_COUNTERS)
    writePendingNumbers(clone, 'FEAT-131\tHors ligne\n')
    const trace = traceFile()

    const run = runCli(clone, ['adr', 'new', 'apres-rattrapage', 'Titre'], { GIT_TRACE: trace })

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), adrPath('0056-apres-rattrapage.md'))
    assert.deepEqual(registrySubjects(bare), ['reserve ADR 0056 · Titre', 'reserve FEAT-131 · Hors ligne', 'registre'])
    assert.equal(tracedCommands(trace, 'push').length, 1, 'un seul push')
    assert.deepEqual(['last-work-item-id', 'last-adr-id'].map((name) => git(bare, 'show', `${REGISTRY}:${name}`)), ['131\n', '56\n'])
    assert.ok(run.stderr.includes('FEAT-131'), `le numéro rattrapé est cité : ${run.output}`)
    assert.deepEqual(pendingLines(clone), [])
  })
})

describe('adr new without a reservation', () => {
  it('remote injoignable : crée l’ADR sous le numéro qui suit la ref de suivi, le note en attente avec son titre, code 3 [FEAT-125 AC-6]', () => {
    const { bare, clone } = adrWorld()
    setRegistry(bare, REGISTRY_COUNTERS)
    trackRegistry(clone)
    const refs = refsOf(bare)

    const run = withUnreachableOrigin(clone, () => runCli(clone, ['adr', 'new', 'hors-ligne', 'Titre']))

    assert.equal(run.status, 3, run.output)
    assert.equal(run.stdout.trim(), adrPath('0056-hors-ligne.md'))
    assert.match(readFileSync(join(clone, adrPath('0056-hors-ligne.md')), 'utf8'), /^# 0056\. Titre\n/)
    assert.match(run.stderr, /0056/, run.output)
    assert.match(run.stderr, /pas réservé/, run.output)
    assert.deepEqual(pendingLines(clone), ['ADR 0056\tTitre'])
    assert.equal(refsOf(bare), refs, 'rien n’est poussé')
  })

  it('remote injoignable avec ADR 0056 déjà en attente : crée l’ADR sous 0057, au-dessus du numéro en attente, le note à la suite, code 3 [FEAT-125 AC-6]', () => {
    const { bare, clone } = adrWorld()
    setRegistry(bare, REGISTRY_COUNTERS)
    trackRegistry(clone)
    writePendingNumbers(clone, 'ADR 0056\tPremier\n')
    const refs = refsOf(bare)

    const run = withUnreachableOrigin(clone, () => runCli(clone, ['adr', 'new', 'second', 'Titre']))

    assert.equal(run.status, 3, run.output)
    assert.equal(run.stdout.trim(), adrPath('0057-second.md'))
    assert.match(readFileSync(join(clone, adrPath('0057-second.md')), 'utf8'), /^# 0057\. Titre\n/)
    assert.deepEqual(pendingLines(clone), ['ADR 0056\tPremier', 'ADR 0057\tTitre'])
    assert.equal(refsOf(bare), refs, 'rien n’est poussé')
  })
})

describe('adr new without any remote', () => {
  it('ADR 0058 en attente au-dessus des sources : crée l’ADR sous 0059, code 0, sans message, sans rien noter [FEAT-125 AC-10]', () => {
    const directory = makeSlicedRepository()
    commitFiles(directory, { 'docs/adr/0055-regle.md': '# 0055. Règle\n' }, 'docs: adr')
    const text = 'ADR 0058\tHors ligne\n'
    writePendingNumbers(directory, text)

    const run = runCli(directory, ['adr', 'new', 'sans-remote', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), adrPath('0059-sans-remote.md'))
    assert.match(readFileSync(join(directory, adrPath('0059-sans-remote.md')), 'utf8'), /^# 0059\. Titre\n/)
    assert.equal(run.stderr, '')
    assert.equal(readFileSync(pendingNumbersPath(directory), 'utf8'), text, 'rien n’est noté')
  })
})

describe('adr new with a collision at the catch-up', () => {
  it('ADR 0056 en attente, pris au registre par reserve ADR 0056 · Autre : crée l’ADR sous le numéro suivant le compteur, signale la collision, code 5 [FEAT-125 AC-25]', () => {
    const { bare, clone } = adrWorld()
    setHistory(bare, [[130, 55, 'registre'], [130, 56, 'reserve ADR 0056 · Autre', OTHER]])
    // The ADR created offline under 0056, to renumber.
    mkdirSync(adrFolder(clone), { recursive: true })
    writeFileSync(join(adrFolder(clone), '0056-local.md'), '# 0056. Local\n')
    writePendingNumbers(clone, 'ADR 0056\tLocal\n')

    const run = runCli(clone, ['adr', 'new', 'demande', 'Titre'])

    assert.equal(run.status, 5, run.output)
    assert.equal(run.stdout.trim(), adrPath('0057-demande.md'))
    assert.match(readFileSync(join(clone, adrPath('0057-demande.md')), 'utf8'), /^# 0057\. Titre\n/)
    assert.deepEqual(registrySubjects(bare), ['reserve ADR 0057 · Titre', 'reserve ADR 0056 · Autre', 'registre'])
    assert.match(run.stderr, /collision/i, run.output)
    for (const part of ['ADR 0056', 'Autre', OTHER.name, 'Local']) assert.ok(run.stderr.includes(part), `${part} : ${run.output}`)
    assert.deepEqual(pendingLines(clone), ['ADR 0056\tLocal'], 'le numéro en collision reste en attente')
  })
})

describe('adr new with a pending number already reserved at the registry', () => {
  it('ADR 0056 en attente, déjà réservé au registre par reserve ADR 0056 sous le même titre : le rattrape sans le réécrire, crée l’ADR demandé sous 0057, vide le fichier, code 0 [FEAT-125 AC-20]', () => {
    const { bare, clone } = adrWorld()
    setHistory(bare, [[130, 55, 'registre'], [130, 56, 'reserve ADR 0056 · Local']])
    writePendingNumbers(clone, 'ADR 0056\tLocal\n')

    const run = runCli(clone, ['adr', 'new', 'demande', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), adrPath('0057-demande.md'))
    assert.deepEqual(registrySubjects(bare), ['reserve ADR 0057 · Titre', 'reserve ADR 0056 · Local', 'registre'])
    assert.doesNotMatch(run.stderr, /collision/i, run.output)
    assert.ok(run.stderr.includes('ADR 0056'), `le numéro rattrapé est cité : ${run.output}`)
    assert.deepEqual(pendingLines(clone), [])
  })
})

describe('adr new with wrong arguments', () => {
  let world
  before(() => {
    world = adrWorld()
    setRegistry(world.bare, REGISTRY_COUNTERS)
  })

  // Runs `adr new` with `adrArguments` in the clone of `world` and checks that nothing was consumed nor written.
  function refusedWithoutTrace({ bare, clone: directory }, adrArguments) {
    const text = 'FEAT-140\tNoté\n'
    writePendingNumbers(directory, text)
    const refs = { bare: refsOf(bare), clone: refsOf(directory) }
    const files = readdirSync(join(directory, '.git')).sort()
    const tree = treeStatus(directory)
    const trace = traceFile()

    const run = runCli(directory, ['adr', 'new', ...adrArguments], { GIT_TRACE: trace })

    assert.equal(run.status, 1, run.output)
    assert.equal(run.stdout, '', 'aucun chemin rendu')
    assert.deepEqual(remoteAccesses(trace), [], 'aucun accès au remote')
    assert.deepEqual({ bare: refsOf(bare), clone: refsOf(directory) }, refs, 'aucun commit')
    assert.equal(readFileSync(pendingNumbersPath(directory), 'utf8'), text, 'aucune ligne notée')
    assert.deepEqual(readdirSync(join(directory, '.git')).sort(), files, 'aucun fichier écrit dans le dossier git commun')
    assert.equal(treeStatus(directory), tree, 'aucun ADR créé')
  }

  const cases = [
    ['un titre absent', ['sans-titre']],
    ['un titre vide', ['titre-vide', '']],
    ['un titre fait seulement d’espaces', ['titre-blanc', '   ']],
    ['un titre sur plusieurs lignes', ['deux-lignes', 'Ligne 1\nLigne 2']],
    ['un slug invalide', ['Majuscule', 'Titre']],
  ]
  for (const [label, adrArguments] of cases) {
    it(`${label} : erreur d’usage, sans accès au remote, sans commit ni fichier des numéros en attente [FEAT-125 AC-16]`, () => {
      refusedWithoutTrace(world, adrArguments)
    })
  }

  it('un chantier actif clos : erreur, sans accès au remote, sans commit ni fichier des numéros en attente [FEAT-125 AC-16]', () => {
    const closed = adrWorld()
    setRegistry(closed.bare, REGISTRY_COUNTERS)
    setHeader(closed.clone, 'FEAT-20', { status: 'done' })
    refusedWithoutTrace(closed, ['trop-tard', 'Titre'])
  })
})
