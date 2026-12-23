import assert from 'node:assert/strict'
import { join } from 'node:path'
import { before, describe, it } from 'node:test'
import { setNumberRegistryBeforePush } from '../lib/cli/registry.mjs'
import { git, makeRepository, runCli, temporaryDirectory } from './helpers.mjs'
import {
  advanceRegistry, pendingLines, REGISTRY_COUNTERS, registrySubjects, registryWorld, removePendingNumbers, setRegistry, traceFile,
  tracedCommands, withRefusingRemote, withUnreachableOrigin, writePendingNumbers,
} from './helpers-registry.mjs'

// Why a number is not reserved, as `atelier reserve --json` gives it: `reason` is a stable code, whatever the
// language and the wording of the message, and the text is in `message`. Without any remote (`no-remote`):
// registry-offline.test.mjs. And the fields of that outcome when nothing failed, or when there is no number asked.

// The outcome of `reserve --json FEAT 'Titre'` in `directory`, checked as any number given without a reservation.
function unreservedOutcome(directory, env) {
  const run = runCli(directory, ['reserve', '--json', 'FEAT', 'Titre'], env)
  assert.equal(run.status, 3, run.output)
  const outcome = JSON.parse(run.stdout)
  assert.equal(outcome.reserved, false)
  assert.match(outcome.id, /^FEAT-\d+$/)
  assert.equal(typeof outcome.message, 'string')
  assert.notEqual(outcome.message.trim(), '')
  assert.notEqual(outcome.message, outcome.reason)
  return outcome
}

describe('reason of a number not reserved, in --json', () => {
  let bare, clone
  before(() => ({ bare, clone } = registryWorld()))

  // Each test starts afresh: the branch `atelier` holding `files`, no tracking ref, nothing pending.
  function prepare(files) {
    setRegistry(bare, files)
    git(clone, 'update-ref', '-d', 'refs/remotes/origin/atelier')
    removePendingNumbers(clone)
  }

  it('une branche atelier qui n’est pas un registre : raison not-a-registry [FEAT-125 AC-15]', () => {
    prepare({ 'last-work-item-id': '130\n' })

    assert.equal(unreservedOutcome(clone).reason, 'not-a-registry')
  })

  it('une récupération en échec : raison fetch-failed [FEAT-125 AC-5]', () => {
    prepare(REGISTRY_COUNTERS)

    const outcome = withUnreachableOrigin(clone, () => unreservedOutcome(clone))

    assert.equal(outcome.reason, 'fetch-failed')
  })

  it('un push refusé par le remote pour une autre raison que l’avance de la branche : un seul push, raison push-failed [FEAT-125 AC-17]', () => {
    prepare(REGISTRY_COUNTERS)
    const trace = traceFile()

    const outcome = withRefusingRemote(bare, () => unreservedOutcome(clone, { GIT_TRACE: trace }))

    assert.equal(outcome.reason, 'push-failed')
    assert.equal(tracedCommands(trace, 'push').length, 1, 'pas de nouvelle tentative')
    assert.deepEqual(pendingLines(clone), [`${outcome.id}\tTitre`])
  })

  it('cinq push refusés parce que la branche a avancé : raison refused [FEAT-125 AC-4]', () => {
    prepare(REGISTRY_COUNTERS)
    setNumberRegistryBeforePush(() => advanceRegistry(bare, 'Autre'))
    let outcome
    try {
      outcome = unreservedOutcome(clone)
    } finally {
      setNumberRegistryBeforePush(null)
    }

    assert.equal(outcome.reason, 'refused')
  })
})

describe('reason of a number not reserved, in --json, without a chosen remote', () => {
  it('plusieurs remotes sans origin ni suivi : raison no-remote-chosen [FEAT-125 AC-10]', () => {
    const directory = makeRepository('main')
    for (const name of ['upstream', 'fork']) {
      git(directory, 'remote', 'add', name, join(temporaryDirectory('atelier-registry-absent-'), `${name}.git`))
    }

    const outcome = unreservedOutcome(directory)

    assert.equal(outcome.reason, 'no-remote-chosen')
  })
})

describe('fields of the --json outcome of reserve', () => {
  let bare, clone
  before(() => ({ bare, clone } = registryWorld()))

  it('sans aucun remote : raison no-remote, message null, aucun rattrapé ni collision [FEAT-125 AC-10]', () => {
    const directory = makeRepository('main')

    const run = runCli(directory, ['reserve', '--json', 'FEAT', 'Titre'])

    assert.equal(run.status, 0, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.equal(outcome.reserved, false)
    assert.match(outcome.id, /^FEAT-\d+$/)
    assert.equal(outcome.reason, 'no-remote')
    assert.equal(outcome.message, null)
    assert.deepEqual([outcome.caughtUp, outcome.collisions, outcome.belowCounter], [[], [], []])
  })

  it('--sync sans rien en attente : code 0, aucun identifiant, reserved à false, ni raison ni message, listes vides [FEAT-125 AC-26]', () => {
    setRegistry(bare, REGISTRY_COUNTERS)
    removePendingNumbers(clone)

    const run = runCli(clone, ['reserve', '--sync', '--json'])

    assert.equal(run.status, 0, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.equal(outcome.id, null)
    assert.equal(outcome.reserved, false)
    assert.deepEqual([outcome.reason, outcome.message], [null, null])
    assert.deepEqual([outcome.caughtUp, outcome.collisions, outcome.belowCounter], [[], [], []])
  })

  it('--sync qui rattrape un numéro : le numéro rattrapé est dans caughtUp, jamais dans id, qui reste null, reserved à false [FEAT-125 AC-20]', () => {
    const root = setRegistry(bare, REGISTRY_COUNTERS)
    setRegistry(bare, { ...REGISTRY_COUNTERS, 'last-work-item-id': '131\n' }, { parent: root, subject: 'reserve FEAT-131 · Titre' })
    writePendingNumbers(clone, 'FEAT-131\tTitre\n')

    const run = runCli(clone, ['reserve', '--sync', '--json'])

    assert.equal(run.status, 0, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.deepEqual(outcome.caughtUp, ['FEAT-131'])
    assert.equal(outcome.id, null)
    assert.equal(outcome.reserved, false)
  })

  it('une réservation en ligne qui rencontre une collision au rattrapage : code 5, l’identifiant réservé dans id, reserved à true, ni raison ni message, la collision dans collisions [FEAT-125 AC-19]', () => {
    const root = setRegistry(bare, REGISTRY_COUNTERS)
    setRegistry(bare, { ...REGISTRY_COUNTERS, 'last-work-item-id': '131\n' }, { parent: root, subject: 'reserve FIX-131 · Autre' })
    writePendingNumbers(clone, 'FEAT-131\tTitre\n')

    const run = runCli(clone, ['reserve', '--json', 'FEAT', 'Nouveau'])

    assert.equal(run.status, 5, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.equal(outcome.id, 'FEAT-132')
    assert.equal(outcome.reserved, true)
    assert.deepEqual([outcome.reason, outcome.message], [null, null])
    assert.deepEqual(outcome.collisions.map(({ id, reservation }) => [id, reservation.id]), [['FEAT-131', 'FIX-131']], run.stdout)
    assert.deepEqual([outcome.caughtUp, outcome.belowCounter], [[], []])
    assert.deepEqual(registrySubjects(bare).slice(0, 2), ['reserve FEAT-132 · Nouveau', 'reserve FIX-131 · Autre'])
  })
})
