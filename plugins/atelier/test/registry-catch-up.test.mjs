import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { before, describe, it } from 'node:test'
import { setNumberRegistryBeforePush } from '../lib/cli/registry.mjs'
import { FIXED_NAMES } from '../lib/common.mjs'
import { git, makeRepository, runCli, temporaryDirectory } from './helpers.mjs'
import {
  pendingLines, pendingNumbersPath, REGISTRY, REGISTRY_COUNTERS, refsOf, registrySubjects, registryWorld,
  removePendingNumbers, setRegistry, setRegistryAs, traceFile, tracedCommands, trackRegistry, withRefusingRemote,
  withUnreachableOrigin, writePendingNumbers,
} from './helpers-registry.mjs'

// The catch-up of the pending numbers (ADR 0055), at each push on the registry from the clone and alone by
// `atelier reserve --sync`: a pending number above the counter is reserved, one already reserved for the same
// identifier is caught up, one taken by another identifier is a collision, one below the counter without any
// reservation is reported apart; both keep it pending until `atelier reserve --drop`. Numbers noted as pending:
// registry-offline.test.mjs.

// The identity of another clone, whose reservation a collision names.
const OTHER = { name: 'Camille Martin', email: 'camille@example.com', date: '2026-12-01T12:00:00+00:00' }

// Points the branch `atelier` of `bare` at a fresh history, one commit per [work item counter, ADR counter, subject,
// author], the first without parent.
function setHistory(bare, commits) {
  let parent = null
  for (const [workItem, adr, subject, author] of commits) {
    parent = setRegistryAs(bare, { 'last-work-item-id': `${workItem}\n`, 'last-adr-id': `${adr}\n` }, { parent, subject, author })
  }
  return parent
}

// [work item counter, ADR counter] at `revision` of the registry of `bare`.
function countersAt(bare, revision) {
  return ['last-work-item-id', 'last-adr-id'].map((name) => Number(git(bare, 'show', `${revision}:${name}`)))
}

// A registry at 133 whose number 131 was taken by FIX-131, reserved by another clone.
const COLLIDING_HISTORY = [
  [130, 55, 'registre'],
  [131, 55, 'reserve FIX-131 · Autre', OTHER],
  [132, 55, 'reserve FEAT-132 · Deux'],
  [133, 55, 'reserve FEAT-133 · Trois'],
]

const COLLISION = /collision/i
const BELOW_COUNTER = /sous le compteur sans réservation/

// git commands that reach the remote.
function remoteAccesses(trace) {
  return ['fetch', 'push', 'ls-remote'].flatMap((command) => tracedCommands(trace, command))
}

describe('catch-up of the pending numbers', () => {
  let bare, clone
  before(() => ({ bare, clone } = registryWorld()))

  // Each test starts afresh: the registry made of `history`, no tracking ref, `pending` as the file.
  function prepare(history, pending) {
    setHistory(bare, history)
    git(clone, 'update-ref', '-d', 'refs/remotes/origin/atelier')
    writePendingNumbers(clone, pending)
  }

  it('une réservation en ligne réserve d’abord les numéros en attente, dans l’ordre du fichier, en un seul push, puis le numéro demandé, cite les rattrapés et vide le fichier [FEAT-125 AC-18]', () => {
    prepare([[130, 55, 'registre']], 'FEAT-131\tHors ligne\nADR 0056\tUn ADR\n')
    const trace = traceFile()

    const run = runCli(clone, ['reserve', 'FIX', 'Autre'], { GIT_TRACE: trace })

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FIX-132')
    assert.equal(tracedCommands(trace, 'push').length, 1, 'un seul push')
    assert.deepEqual(registrySubjects(bare), ['reserve FIX-132 · Autre', 'reserve ADR 0056 · Un ADR', 'reserve FEAT-131 · Hors ligne', 'registre'])
    assert.deepEqual([`${REGISTRY}~2`, `${REGISTRY}~1`, REGISTRY].map((revision) => countersAt(bare, revision)), [[131, 55], [131, 56], [132, 56]])
    assert.ok(run.stderr.includes('FEAT-131') && run.stderr.includes('ADR 0056'), `les numéros rattrapés sont cités : ${run.output}`)
    assert.deepEqual(pendingLines(clone), [])
  })

  it('des numéros en attente loin au-dessus du compteur : rattrapés dans l’ordre du fichier, le compteur avance jusqu’à eux ; --json porte l’identifiant, reserved, les rattrapés dans cet ordre, aucune collision ni raison [FEAT-125 AC-18]', () => {
    prepare([[130, 55, 'registre']], 'ADR 0060\tUn ADR\nFEAT-135\tLoin\n')

    const run = runCli(clone, ['reserve', '--json', 'FIX', 'Autre'])

    assert.equal(run.status, 0, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.equal(outcome.id, 'FIX-136')
    assert.equal(outcome.reserved, true)
    assert.deepEqual(outcome.caughtUp, ['ADR 0060', 'FEAT-135'])
    assert.deepEqual([outcome.collisions, outcome.belowCounter, outcome.reason, outcome.message], [[], [], null, null])
    assert.deepEqual(registrySubjects(bare), ['reserve FIX-136 · Autre', 'reserve FEAT-135 · Loin', 'reserve ADR 0060 · Un ADR', 'registre'])
    assert.deepEqual([`${REGISTRY}~2`, `${REGISTRY}~1`, REGISTRY].map((revision) => countersAt(bare, revision)), [[130, 60], [135, 60], [136, 60]])
    assert.deepEqual(pendingLines(clone), [])
  })

  it('--sync, un numéro en attente pris au registre par un autre identifiant : ne pousse rien, signale la collision (identifiant, titre, auteur, date de la réservation, chantier local), sort avec le code 5 et le garde en attente ; --drop le retire [FEAT-125 AC-19]', () => {
    prepare(COLLIDING_HISTORY, 'FEAT-131\tTitre\n')
    const refs = refsOf(bare)

    const run = runCli(clone, ['reserve', '--sync'])
    const json = runCli(clone, ['reserve', '--sync', '--json'])

    assert.equal(run.status, 5, run.output)
    assert.match(run.stderr, COLLISION)
    for (const element of ['FEAT-131', 'FIX-131', 'Autre', OTHER.name, '2026-12-01']) {
      assert.ok(run.stderr.includes(element), `${element} est nommé : ${run.output}`)
    }
    assert.equal(json.status, 5, json.output)
    const outcome = JSON.parse(json.stdout)
    assert.deepEqual(outcome.caughtUp, [])
    assert.deepEqual(outcome.belowCounter, [])
    assert.equal(outcome.collisions.length, 1, json.stdout)
    const [{ id, reservation }] = outcome.collisions
    assert.equal(id, 'FEAT-131')
    assert.deepEqual([reservation.id, reservation.title, reservation.author], ['FIX-131', 'Autre', OTHER.name])
    assert.match(reservation.date, /^2026-12-01/)
    assert.equal(refsOf(bare), refs, 'rien n’est poussé')
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tTitre'])

    const drop = runCli(clone, ['reserve', '--drop', 'FEAT-131'])

    assert.equal(drop.status, 0, drop.output)
    assert.deepEqual(pendingLines(clone), [])
  })

  it('--sync, une collision puis un numéro au-dessus du compteur : réserve ce dernier, signale la collision, code 5, seul le numéro en collision reste en attente [FEAT-125 AC-18, AC-19]', () => {
    const pending = 'FEAT-131\tTitre\nFEAT-140\tPlus loin\n'
    prepare(COLLIDING_HISTORY, pending)

    const run = runCli(clone, ['reserve', '--sync'])
    const [subjects, counters, lines] = [registrySubjects(bare), countersAt(bare, REGISTRY), pendingLines(clone)]
    prepare(COLLIDING_HISTORY, pending)
    const json = runCli(clone, ['reserve', '--sync', '--json'])

    assert.equal(run.status, 5, run.output)
    assert.match(run.stderr, COLLISION)
    assert.deepEqual(subjects.slice(0, 2), ['reserve FEAT-140 · Plus loin', 'reserve FEAT-133 · Trois'])
    assert.deepEqual(counters, [140, 55])
    assert.deepEqual(lines, ['FEAT-131\tTitre'])
    assert.equal(json.status, 5, json.output)
    const outcome = JSON.parse(json.stdout)
    assert.deepEqual(outcome.caughtUp, ['FEAT-140'])
    assert.deepEqual(outcome.collisions.map(({ id }) => id), ['FEAT-131'], json.stdout)
  })

  it('--sync, un numéro en attente égal au compteur, pris par la dernière réservation du registre pour un autre identifiant : collision, code 5, rien n’est poussé [FEAT-125 AC-19]', () => {
    prepare(COLLIDING_HISTORY, 'FIX-133\tTitre\n')
    const refs = refsOf(bare)

    const run = runCli(clone, ['reserve', '--sync'])
    const json = runCli(clone, ['reserve', '--sync', '--json'])

    assert.equal(run.status, 5, run.output)
    assert.match(run.stderr, COLLISION)
    assert.ok(run.stderr.includes('FIX-133') && run.stderr.includes('FEAT-133'), run.output)
    assert.equal(json.status, 5, json.output)
    const outcome = JSON.parse(json.stdout)
    assert.deepEqual(outcome.collisions.map(({ id, reservation }) => [id, reservation.id]), [['FIX-133', 'FEAT-133']], json.stdout)
    assert.equal(refsOf(bare), refs, 'rien n’est poussé')
    assert.deepEqual(pendingLines(clone), ['FIX-133\tTitre'])
  })

  it('--sync, un numéro en attente pris par un autre clone entre la lecture du registre et le push : recommence sur la nouvelle pointe sans pousser de nouveau, signale la collision, code 5, le garde en attente ; --json porte la collision sans raison [FEAT-125 AC-19]', () => {
    // Another clone reserves FIX-131 before the first push only.
    function syncRacing(cliArguments, env) {
      prepare([[130, 55, 'registre']], 'FEAT-131\tTitre\n')
      let first = true
      setNumberRegistryBeforePush(() => {
        if (!first) return
        first = false
        const tip = git(bare, 'rev-parse', REGISTRY).trim()
        setRegistryAs(bare, { ...REGISTRY_COUNTERS, 'last-work-item-id': '131\n' }, { parent: tip, subject: 'reserve FIX-131 · Autre', author: OTHER })
      })
      try {
        return runCli(clone, cliArguments, env)
      } finally {
        setNumberRegistryBeforePush(null)
      }
    }
    const trace = traceFile()

    const run = syncRacing(['reserve', '--sync'], { GIT_TRACE: trace })
    const [subjects, lines] = [registrySubjects(bare), pendingLines(clone)]
    const json = syncRacing(['reserve', '--sync', '--json'])

    assert.equal(run.status, 5, run.output)
    assert.match(run.stderr, COLLISION)
    assert.ok(run.stderr.includes('FEAT-131') && run.stderr.includes('FIX-131'), run.output)
    assert.equal(tracedCommands(trace, 'push').length, 1, 'un seul push : la nouvelle tentative n’a rien à pousser')
    assert.deepEqual(subjects, ['reserve FIX-131 · Autre', 'registre'])
    assert.deepEqual(lines, ['FEAT-131\tTitre'])
    assert.equal(json.status, 5, json.output)
    const outcome = JSON.parse(json.stdout)
    assert.deepEqual([outcome.reason, outcome.caughtUp], [null, []])
    assert.deepEqual(outcome.collisions.map(({ id, reservation }) => [id, reservation.id]), [['FEAT-131', 'FIX-131']], json.stdout)
  })

  it('une réservation en ligne qui rencontre une collision au rattrapage réserve quand même le numéro demandé, signale la collision, titre lu jusqu’au bout après le premier « · », et sort avec le code 5 [FEAT-125 AC-19]', () => {
    // The subject is read up to its first « · »: the identifier before it, the whole title after it.
    const history = COLLIDING_HISTORY.with(1, [131, 55, 'reserve FIX-131 · Autre · suite', OTHER])
    prepare(history, 'FEAT-131\tTitre\n')

    const run = runCli(clone, ['reserve', 'FEAT', 'Nouveau'])

    assert.equal(run.status, 5, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-134')
    assert.match(run.stderr, COLLISION)
    assert.ok(run.stderr.includes('FIX-131') && run.stderr.includes('Autre · suite'), run.output)
    assert.deepEqual(registrySubjects(bare).slice(0, 2), ['reserve FEAT-134 · Nouveau', 'reserve FEAT-133 · Trois'])
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tTitre'])
  })

  it('--sync, un numéro en attente déjà réservé au registre pour le même identifiant : ne pousse rien, le compte comme rattrapé, le retire du fichier, code 0 [FEAT-125 AC-20]', () => {
    const history = [[130, 55, 'registre'], [131, 55, 'reserve FEAT-131 · Titre'], [132, 55, 'reserve FIX-132 · Autre']]
    prepare(history, 'FEAT-131\tTitre\n')
    const refs = refsOf(bare)
    const trace = traceFile()

    const run = runCli(clone, ['reserve', '--sync'], { GIT_TRACE: trace })
    writePendingNumbers(clone, 'FEAT-131\tTitre\n')
    const json = runCli(clone, ['reserve', '--sync', '--json'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout, '')
    assert.ok(run.stderr.includes('FEAT-131'), `le numéro rattrapé est cité : ${run.output}`)
    assert.deepEqual(tracedCommands(trace, 'push'), [], 'aucun push')
    assert.equal(json.status, 0, json.output)
    const outcome = JSON.parse(json.stdout)
    assert.deepEqual([outcome.caughtUp, outcome.collisions, outcome.belowCounter, outcome.reason], [['FEAT-131'], [], [], null])
    assert.equal(refsOf(bare), refs, 'rien n’est poussé')
    assert.deepEqual(pendingLines(clone), [])
  })

  it('--sync, un numéro en attente réservé au registre pour le même identifiant sous un autre titre : rattrapé, sans collision ni push, code 0 [FEAT-125 AC-20]', () => {
    prepare([[130, 55, 'registre'], [131, 55, 'reserve FEAT-131 · Titre d’origine']], 'FEAT-131\tAutre titre\n')
    const trace = traceFile()

    const json = runCli(clone, ['reserve', '--sync', '--json'], { GIT_TRACE: trace })

    assert.equal(json.status, 0, json.output)
    const outcome = JSON.parse(json.stdout)
    assert.deepEqual([outcome.caughtUp, outcome.collisions], [['FEAT-131'], []])
    assert.deepEqual(tracedCommands(trace, 'push'), [], 'aucun push')
    assert.deepEqual(pendingLines(clone), [])
  })

  it('un fichier des numéros en attente illisible, en ligne : le signale en nommant le fichier et l’élément fautif, le lit comme vide sans le réécrire, et réserve le chantier [FEAT-125 AC-21]', () => {
    const text = 'FEAT-140\tNoté\nn’importe quoi\n'
    prepare([[130, 55, 'registre']], text)

    const run = runCli(clone, ['reserve', 'FEAT', 'Titre'])

    assert.equal(run.status, 0, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-131', 'le fichier illisible est lu comme vide')
    assert.ok(run.stderr.includes(FIXED_NAMES.pendingNumbers), `le fichier est nommé : ${run.output}`)
    assert.ok(run.stderr.includes('n’importe quoi') || /ligne 2\b/.test(run.stderr), `l’élément fautif est nommé : ${run.output}`)
    assert.deepEqual(registrySubjects(bare), ['reserve FEAT-131 · Titre', 'registre'])
    assert.equal(readFileSync(pendingNumbersPath(clone), 'utf8'), text)
  })

  it('--sync, un numéro en attente sous le compteur sans aucune réservation : ne pousse rien, le signale « sous le compteur sans réservation », distinct d’une collision, code 5, et le garde en attente [FEAT-125 AC-24]', () => {
    // Subjects that name FEAT-129 without the exact form of a reservation (pushed by hand, or without « · <titre> »)
    // are no reservation of it.
    const history = [[130, 55, 'registre'], [131, 55, 'reserve FIX-131 · Autre'], [132, 55, 'reserve FEAT-129'], [133, 55, 'FEAT-129 noté à la main']]
    prepare(history, 'FEAT-129\tTitre\n')
    const refs = refsOf(bare)

    const run = runCli(clone, ['reserve', '--sync'])
    const json = runCli(clone, ['reserve', '--sync', '--json'])

    assert.equal(run.status, 5, run.output)
    assert.ok(run.stderr.includes('FEAT-129'), run.output)
    assert.match(run.stderr, BELOW_COUNTER)
    assert.doesNotMatch(run.stderr, COLLISION)
    assert.equal(json.status, 5, json.output)
    const outcome = JSON.parse(json.stdout)
    assert.deepEqual([outcome.caughtUp, outcome.collisions, outcome.belowCounter], [[], [], ['FEAT-129']])
    assert.equal(refsOf(bare), refs, 'rien n’est poussé')
    assert.deepEqual(pendingLines(clone), ['FEAT-129\tTitre'])
  })

  it('--sync avec des numéros en attente et un remote injoignable : sort avec le code 3 en disant pourquoi, garde les numéros en attente ; --json porte la raison fetch-failed [FEAT-125 AC-26]', () => {
    prepare([[130, 55, 'registre']], 'FEAT-131\tTitre\n')

    const [run, json] = withUnreachableOrigin(clone, () => [runCli(clone, ['reserve', '--sync']), runCli(clone, ['reserve', '--sync', '--json'])])

    assert.equal(run.status, 3, run.output)
    assert.notEqual(run.stderr.trim(), '', 'la raison est dite')
    assert.equal(json.status, 3, json.output)
    const outcome = JSON.parse(json.stdout)
    assert.equal(outcome.reason, 'fetch-failed')
    assert.deepEqual(outcome.caughtUp, [])
    assert.deepEqual(registrySubjects(bare), ['registre'])
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tTitre'])
  })
})

describe('pending numbers shared by the worktrees of a clone', () => {
  it('un numéro noté en attente depuis un worktree est vu par l’autre, dont le --sync suivant le rattrape [FEAT-125 AC-22]', () => {
    const { bare, clone } = registryWorld()
    setRegistry(bare, REGISTRY_COUNTERS)
    trackRegistry(clone)
    const worktree = join(temporaryDirectory('atelier-registry-worktree-'), 'autre')
    git(clone, 'worktree', 'add', '-q', '-b', 'autre', worktree)
    const noted = withUnreachableOrigin(clone, () => runCli(clone, ['reserve', 'FEAT', 'Titre']))

    const next = runCli(worktree, ['next-id', 'FEAT'])
    const sync = runCli(worktree, ['reserve', '--sync'])

    assert.deepEqual([noted.status, noted.stdout.trim()], [3, 'FEAT-131'], noted.output)
    assert.equal(next.stdout.trim(), 'FEAT-132', `le numéro en attente est vu de l’autre worktree : ${next.output}`)
    assert.equal(sync.status, 0, sync.output)
    assert.deepEqual(registrySubjects(bare), ['reserve FEAT-131 · Titre', 'registre'])
    assert.deepEqual([pendingLines(clone), pendingLines(worktree)], [[], []])
  })
})

describe('reserve --sync with nothing pending, and --drop', () => {
  let bare, clone
  before(() => {
    ({ bare, clone } = registryWorld())
    setRegistry(bare, REGISTRY_COUNTERS)
  })

  it('--sync sans rien en attente, fichier absent ou vide : code 0, sans accès au réseau [FEAT-125 AC-26]', () => {
    for (const text of [null, '']) {
      if (text === null) removePendingNumbers(clone)
      else writePendingNumbers(clone, text)
      const trace = traceFile()

      const run = runCli(clone, ['reserve', '--sync'], { GIT_TRACE: trace })

      assert.equal(run.status, 0, `${JSON.stringify(text)} : ${run.output}`)
      assert.deepEqual(remoteAccesses(trace), [], 'aucun accès au remote')
    }
    assert.deepEqual(registrySubjects(bare), ['registre'])
  })

  it('--drop d’un identifiant absent du fichier, ou sans fichier : erreur d’usage qui nomme l’identifiant, code 1, fichier inchangé [FEAT-125 AC-26]', () => {
    const text = 'FEAT-131\tTitre\nADR 0056\tUn ADR\n'
    writePendingNumbers(clone, text)
    const runs = ['FEAT-132', 'FIX-131', 'ADR 0057'].map((id) => [id, runCli(clone, ['reserve', '--drop', id])])
    const content = readFileSync(pendingNumbersPath(clone), 'utf8')
    removePendingNumbers(clone)
    runs.push(['FEAT-131', runCli(clone, ['reserve', '--drop', 'FEAT-131'])])

    for (const [id, run] of runs) {
      assert.equal(run.status, 1, `${id} : ${run.output}`)
      assert.ok(run.stderr.includes(id), `${id} est nommé : ${run.output}`)
    }
    assert.equal(content, text)
  })

  it('--drop d’un ADR en un ou deux arguments : le retire, garde les autres, code 0, rien sur la sortie standard, le numéro retiré nommé sur la sortie d’erreur [FEAT-125 AC-26]', () => {
    for (const designation of [['ADR', '0056'], ['ADR 0056']]) {
      writePendingNumbers(clone, 'FEAT-131\tTitre\nADR 0056\tUn ADR\nFIX-132\tAutre\n')

      const run = runCli(clone, ['reserve', '--drop', ...designation])

      assert.equal(run.status, 0, `${JSON.stringify(designation)} : ${run.output}`)
      assert.equal(run.stdout, '')
      assert.ok(run.stderr.includes('ADR 0056'), run.output)
      assert.deepEqual(pendingLines(clone), ['FEAT-131\tTitre', 'FIX-132\tAutre'])
    }
  })

  it('--drop sur un fichier des numéros en attente illisible : le lit comme vide, code 1, sans le réécrire [FEAT-125 AC-26]', () => {
    const text = 'FEAT-131\tTitre\nn’importe quoi\n'
    writePendingNumbers(clone, text)

    const run = runCli(clone, ['reserve', '--drop', 'FEAT-131'])

    assert.equal(run.status, 1, run.output)
    assert.ok(run.stderr.includes(FIXED_NAMES.pendingNumbers), `le fichier est nommé : ${run.output}`)
    assert.equal(readFileSync(pendingNumbersPath(clone), 'utf8'), text)
  })
})

describe('reserve --sync without any remote', () => {
  it('--sync avec des numéros en attente, sans aucun remote : code 0, rien n’est noté ni retiré, sans accès au réseau [FEAT-125 AC-26]', () => {
    const directory = makeRepository('main')
    const text = 'FEAT-131\tTitre\n'
    writePendingNumbers(directory, text)
    const trace = traceFile()

    const run = runCli(directory, ['reserve', '--sync'], { GIT_TRACE: trace })

    assert.equal(run.status, 0, run.output)
    assert.equal(readFileSync(pendingNumbersPath(directory), 'utf8'), text)
    assert.deepEqual(remoteAccesses(trace), [], 'aucun accès au remote')
  })
})
