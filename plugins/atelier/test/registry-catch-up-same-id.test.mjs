import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { git, runCli } from './helpers.mjs'
import {
  cloneOf, pendingLines, REGISTRY_COUNTERS, refsOf, registrySubjects, registryWorld, setHistory, setRegistry, traceFile,
  tracedCommands, trackRegistry, withUnreachableOrigin, writePendingNumbers,
} from './helpers-registry.mjs'

// The catch-up of a pending number already reserved at the registry for its own identifier (ADR 0055): under the
// same title, it is caught up; under another title, the number was taken by another clone, and the collision is
// reported. The rest of the catch-up: registry-catch-up.test.mjs.

// The identity of another clone, whose reservation a collision names.
const OTHER = { name: 'Camille Martin', email: 'camille@example.com', date: '2026-12-01T12:00:00+00:00' }

const COLLISION = /collision/i

describe('catch-up of a pending number reserved for its own identifier', () => {
  let bare, clone
  before(() => ({ bare, clone } = registryWorld()))

  // Each test starts afresh: the registry made of `history`, no tracking ref, `pending` as the file.
  function prepare(history, pending) {
    setHistory(bare, history)
    git(clone, 'update-ref', '-d', 'refs/remotes/origin/atelier')
    writePendingNumbers(clone, pending)
  }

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

  it('--sync, un numéro en attente réservé au registre pour le même identifiant sous un autre titre : ne pousse rien, signale la collision (titre, auteur, date de la réservation, chantier local), sort avec le code 5 et le garde en attente [FEAT-125 AC-27]', () => {
    prepare([[130, 55, 'registre'], [131, 55, 'reserve FEAT-131 · Autre sujet', OTHER]], 'FEAT-131\tHors ligne\n')
    const refs = refsOf(bare)
    const trace = traceFile()

    const run = runCli(clone, ['reserve', '--sync'], { GIT_TRACE: trace })
    const json = runCli(clone, ['reserve', '--sync', '--json'])

    assert.equal(run.status, 5, run.output)
    assert.match(run.stderr, COLLISION)
    for (const element of ['FEAT-131', 'Autre sujet', OTHER.name, '2026-12-01', 'Hors ligne']) {
      assert.ok(run.stderr.includes(element), `${element} est nommé : ${run.output}`)
    }
    assert.deepEqual(tracedCommands(trace, 'push'), [], 'aucun push')
    assert.equal(json.status, 5, json.output)
    const outcome = JSON.parse(json.stdout)
    assert.deepEqual([outcome.caughtUp, outcome.belowCounter], [[], []])
    assert.equal(outcome.collisions.length, 1, json.stdout)
    const [{ id, reservation }] = outcome.collisions
    assert.equal(id, 'FEAT-131')
    assert.deepEqual([reservation.id, reservation.title, reservation.author], ['FEAT-131', 'Autre sujet', OTHER.name])
    assert.match(reservation.date, /^2026-12-01/)
    assert.equal(refsOf(bare), refs, 'rien n’est poussé')
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tHors ligne'])
  })

  it('--sync, un ADR en attente réservé au registre pour le même numéro sous un autre titre : ne pousse rien, signale la collision (titre, auteur, date de la réservation, ADR local), sort avec le code 5 et le garde en attente [FEAT-125 AC-27]', () => {
    prepare([[130, 55, 'registre'], [130, 56, 'reserve ADR 0056 · Autre', OTHER]], 'ADR 0056\tLocal\n')
    const refs = refsOf(bare)
    const trace = traceFile()

    const run = runCli(clone, ['reserve', '--sync'], { GIT_TRACE: trace })
    const json = runCli(clone, ['reserve', '--sync', '--json'])

    assert.equal(run.status, 5, run.output)
    assert.match(run.stderr, COLLISION)
    for (const element of ['ADR 0056', 'Autre', OTHER.name, '2026-12-01', 'Local']) {
      assert.ok(run.stderr.includes(element), `${element} est nommé : ${run.output}`)
    }
    assert.deepEqual(tracedCommands(trace, 'push'), [], 'aucun push')
    assert.equal(json.status, 5, json.output)
    const outcome = JSON.parse(json.stdout)
    assert.deepEqual([outcome.caughtUp, outcome.belowCounter], [[], []])
    assert.equal(outcome.collisions.length, 1, json.stdout)
    const [{ id, reservation }] = outcome.collisions
    assert.equal(id, 'ADR 0056')
    assert.deepEqual([reservation.id, reservation.title, reservation.author], ['ADR 0056', 'Autre', OTHER.name])
    assert.match(reservation.date, /^2026-12-01/)
    assert.equal(refsOf(bare), refs, 'rien n’est poussé')
    assert.deepEqual(pendingLines(clone), ['ADR 0056\tLocal'])
  })
})

describe('two clones taking the same work item number', () => {
  it('un clone hors ligne obtient FEAT-131, un autre clone en ligne réserve FEAT-131 sous un autre titre ; au retour du réseau, le --sync du premier ne pousse rien, signale la collision, sort avec le code 5 et garde FEAT-131 en attente [FEAT-125 AC-27]', () => {
    const { bare, clone: offline } = registryWorld()
    const online = cloneOf(bare)
    setRegistry(bare, REGISTRY_COUNTERS)
    trackRegistry(offline)
    const noted = withUnreachableOrigin(offline, () => runCli(offline, ['reserve', 'FEAT', 'Hors ligne']))
    const reserved = runCli(online, ['reserve', 'FEAT', 'Autre sujet'])
    const refs = refsOf(bare)

    const sync = runCli(offline, ['reserve', '--sync'])

    assert.deepEqual([noted.status, noted.stdout.trim()], [3, 'FEAT-131'], noted.output)
    assert.deepEqual([reserved.status, reserved.stdout.trim()], [0, 'FEAT-131'], reserved.output)
    assert.equal(sync.status, 5, sync.output)
    assert.match(sync.stderr, COLLISION)
    assert.ok(sync.stderr.includes('Autre sujet') && sync.stderr.includes('Hors ligne'), sync.output)
    assert.equal(refsOf(bare), refs, 'rien n’est poussé')
    assert.deepEqual(registrySubjects(bare), ['reserve FEAT-131 · Autre sujet', 'registre'])
    assert.deepEqual(pendingLines(offline), ['FEAT-131\tHors ligne'])
  })
})
