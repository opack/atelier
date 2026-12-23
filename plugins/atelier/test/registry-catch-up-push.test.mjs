import assert from 'node:assert/strict'
import { before, describe, it } from 'node:test'
import { setNumberRegistryBeforePush } from '../lib/cli/registry.mjs'
import { git, runCli } from './helpers.mjs'
import {
  pendingLines, REGISTRY, REGISTRY_COUNTERS, refsOf, registrySubjects, registryWorld, setRegistryAs, traceFile,
  tracedCommands, withRefusingRemote, writePendingNumbers,
} from './helpers-registry.mjs'

// The push of the catch-up of the pending numbers (ADR 0055): refused by the remote, or refused because another clone
// reserved meanwhile, then tried again on the new tip. The catch-up itself: registry-catch-up.test.mjs.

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

// A registry at 133 whose number 131 was taken by FIX-131, reserved by another clone.
const COLLIDING_HISTORY = [
  [130, 55, 'registre'],
  [131, 55, 'reserve FIX-131 · Autre', OTHER],
  [132, 55, 'reserve FEAT-132 · Deux'],
  [133, 55, 'reserve FEAT-133 · Trois'],
]

const COLLISION = /collision/i

describe('push of the catch-up of the pending numbers', () => {
  let bare, clone
  before(() => ({ bare, clone } = registryWorld()))

  // Each test starts afresh: the registry made of `history`, no tracking ref, `pending` as the file.
  function prepare(history, pending) {
    setHistory(bare, history)
    git(clone, 'update-ref', '-d', 'refs/remotes/origin/atelier')
    writePendingNumbers(clone, pending)
  }

  it('--sync, une collision et un rattrapage dont le push est refusé par le remote : un seul push, le code 5 l’emporte sur 3, la raison de l’échec est dite, --json porte la raison push-failed et la collision, les deux numéros restent en attente [FEAT-125 AC-19]', () => {
    prepare(COLLIDING_HISTORY, 'FEAT-131\tTitre\nFEAT-140\tPlus loin\n')
    const refs = refsOf(bare)
    const trace = traceFile()

    const [run, json] = withRefusingRemote(bare, () => [
      runCli(clone, ['reserve', '--sync'], { GIT_TRACE: trace }),
      runCli(clone, ['reserve', '--sync', '--json']),
    ])

    assert.equal(run.status, 5, run.output)
    assert.equal(tracedCommands(trace, 'push').length, 1, 'un seul push, sans nouvelle tentative')
    assert.match(run.stderr, COLLISION)
    assert.ok(run.stderr.includes('FIX-131'), run.output)
    // The reason given by the remote, or by git for it.
    assert.ok(['refusé par le serveur', 'pre-receive hook declined'].some((reason) => run.stderr.includes(reason)), `la raison de l’échec du push est dite : ${run.output}`)
    assert.equal(json.status, 5, json.output)
    const outcome = JSON.parse(json.stdout)
    assert.equal(outcome.reason, 'push-failed')
    assert.deepEqual(outcome.caughtUp, [])
    assert.deepEqual(outcome.collisions.map(({ id }) => id), ['FEAT-131'], json.stdout)
    assert.equal(refsOf(bare), refs, 'rien n’est poussé')
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tTitre', 'FEAT-140\tPlus loin'])
  })

  it('une réservation en ligne dont le numéro en attente est pris par un autre clone entre la lecture du registre et le push : recommence sur la nouvelle pointe, signale la collision, ne réserve pas le numéro pris, réserve le numéro demandé et sort avec le code 5 [FEAT-125 AC-19]', () => {
    prepare([[130, 55, 'registre']], 'FEAT-131\tTitre\n')
    let calls = 0
    // Another clone reserves FIX-131 before the first push only.
    setNumberRegistryBeforePush(() => {
      calls += 1
      if (calls > 1) return
      const tip = git(bare, 'rev-parse', REGISTRY).trim()
      setRegistryAs(bare, { ...REGISTRY_COUNTERS, 'last-work-item-id': '131\n' }, { parent: tip, subject: 'reserve FIX-131 · Autre', author: OTHER })
    })
    let run
    try {
      run = runCli(clone, ['reserve', 'FEAT', 'Nouveau'])
    } finally {
      setNumberRegistryBeforePush(null)
    }

    assert.equal(calls, 2, 'une nouvelle tentative après le refus du premier push')
    assert.equal(run.status, 5, run.output)
    assert.equal(run.stdout.trim(), 'FEAT-132')
    assert.match(run.stderr, COLLISION)
    assert.ok(run.stderr.includes('FEAT-131') && run.stderr.includes('FIX-131'), run.output)
    assert.deepEqual(registrySubjects(bare), ['reserve FEAT-132 · Nouveau', 'reserve FIX-131 · Autre', 'registre'])
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tTitre'])
  })

  it('--sync, deux numéros en attente sur le même numéro : le premier est réservé, le second est en collision avec cette réservation du même passage, dont l’auteur et la date sont dits, et reste seul en attente, code 5 [FEAT-125 AC-19]', () => {
    const pending = 'FEAT-135\tPremier\nFIX-135\tSecond\n'
    // The tip read is another clone's, so that the author and date of the reservation made here differ from it.
    const history = [[130, 55, 'registre', OTHER]]
    // The author and date of the reservation of FEAT-135 pushed to the registry.
    const pushedReservation = () => {
      const [subject, author, date] = git(bare, 'log', '-1', '--format=%s%x00%an%x00%aI', REGISTRY).trim().split('\0')
      assert.equal(subject, 'reserve FEAT-135 · Premier')
      return { author, date }
    }
    prepare(history, pending)
    const json = runCli(clone, ['reserve', '--sync', '--json'])

    assert.equal(json.status, 5, json.output)
    assert.deepEqual(registrySubjects(bare), ['reserve FEAT-135 · Premier', 'registre'])
    const { collisions } = JSON.parse(json.stdout)
    assert.deepEqual(collisions.map(({ id, reservation }) => [id, reservation.id]), [['FIX-135', 'FEAT-135']], json.stdout)
    const [{ reservation }] = collisions
    assert.equal(reservation.title, 'Premier', json.stdout)
    // The reservation was written by this clone, under its local identity.
    assert.equal(reservation.author, git(clone, 'var', 'GIT_AUTHOR_IDENT').replace(/ <.*$/s, ''))
    assert.deepEqual({ author: reservation.author, date: reservation.date }, pushedReservation(), json.stdout)
    assert.deepEqual(pendingLines(clone), ['FIX-135\tSecond'])

    prepare(history, pending)
    const run = runCli(clone, ['reserve', '--sync'])

    assert.equal(run.status, 5, run.output)
    assert.match(run.stderr, COLLISION)
    const { author, date } = pushedReservation()
    const line = run.stderr.split('\n').find((text) => text.includes('FIX-135'))
    assert.ok(line, run.output)
    for (const expected of ['FEAT-135', 'Premier', author, date]) assert.ok(line.includes(expected), `${expected} absent de : ${line}`)
    assert.equal(author, 'Test')
    assert.ok(!run.stderr.includes('undefined'), run.output)
  })
})
