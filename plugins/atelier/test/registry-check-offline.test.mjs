import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, describe, it } from 'node:test'
import { FIXED_NAMES } from '../lib/common.mjs'
import { commitFiles, git, makeRepository, runCli, specText } from './helpers.mjs'
import {
  pendingLines, pendingNumbersPath, REGISTRY, REGISTRY_COUNTERS, refsOf, registrySubjects, registryWorld, removePendingNumbers, setHistory,
  setRegistry, traceFile, tracedCommands, trackRegistry, withUnreachableOrigin, writePendingNumbers,
} from './helpers-registry.mjs'

// `atelier reserve --check <ID> '<titre>'` without a readable registry (ADR 0055): no remote, no remote chosen, a
// fetch that fails, a branch `atelier` absent or that is not a registry. Not verified (3, noted as pending for the
// catch-up, never without any remote) up to the next visible number, refused (2) beyond it or when a folder carries
// the number. Against a readable registry, and usage: registry-check.test.mjs.

// The identity of another session, whose reservation a check shows.
const OTHER = { name: 'Camille Martin', email: 'camille@example.com', date: '2026-12-01T12:00:00+00:00' }

function addWorkItem(directory, id) {
  commitFiles(directory, { [`docs/work-items/${id}-x/spec.md`]: specText({ id }) }, `docs(work-items): [${id}] spec`)
}

describe('check of a given identifier without a readable registry', () => {
  let bare, clone
  before(() => {
    ({ bare, clone } = registryWorld())
    addWorkItem(clone, 'FEAT-125')
  })

  // Each test starts without any pending number nor tracking ref `atelier`.
  function prepare() {
    removePendingNumbers(clone)
    git(clone, 'update-ref', '-d', 'refs/remotes/origin/atelier')
  }

  function check(checkArguments, { json = false } = {}) {
    return runCli(clone, ['reserve', ...(json ? ['--json'] : []), '--check', ...checkArguments])
  }

  it('remote injoignable, ref de suivi à 130 : jusqu’au prochain numéro visible (ref de suivi et numéros en attente, plus un) code 3, noté en attente avec son titre et sans doublon ; au-delà code 2, rien noté [FEAT-125 AC-7]', () => {
    prepare()
    setRegistry(bare, REGISTRY_COUNTERS)
    trackRegistry(clone)
    const refs = refsOf(bare)

    withUnreachableOrigin(clone, () => {
      const beyond = check(['FEAT-132', 'Trop loin'], { json: true })
      assert.equal(beyond.status, 2, beyond.output)
      const refused = JSON.parse(beyond.stdout)
      assert.deepEqual([refused.id, refused.status, refused.reason], ['FEAT-132', 'refused', 'beyond-next-id'])
      assert.deepEqual(pendingLines(clone), [])

      const next = check(['FEAT-131', 'Reprise'], { json: true })
      assert.equal(next.status, 3, next.output)
      const unverified = JSON.parse(next.stdout)
      assert.deepEqual([unverified.id, unverified.status, unverified.reason, unverified.reservation], ['FEAT-131', 'unverified', 'fetch-failed', null])
      assert.equal(typeof unverified.message, 'string')
      assert.deepEqual(pendingLines(clone), ['FEAT-131\tReprise'])

      const again = check(['FEAT-131', 'Reprise'])
      assert.equal(again.status, 3, again.output)
      assert.notEqual(again.stderr.trim(), '', 'l’avertissement est dit')
      assert.deepEqual(pendingLines(clone), ['FEAT-131\tReprise'], 'sans doublon')

      const abovePending = check(['FEAT-132', 'Suivant'])
      assert.equal(abovePending.status, 3, `FEAT-131 en attente rend FEAT-132 visible : ${abovePending.output}`)
      assert.deepEqual(pendingLines(clone), ['FEAT-131\tReprise', 'FEAT-132\tSuivant'])

      const farBeyond = check(['FEAT-134', 'Trop loin'])
      assert.equal(farBeyond.status, 2, farBeyond.output)
      assert.equal(pendingLines(clone).length, 2)
    })
    assert.equal(refsOf(bare), refs, 'le registre est inchangé')
  })

  it('branche atelier absente du remote : non vérifié (code 3) jusqu’au numéro qui suit les sources actuelles, refusé au-delà ; la branche n’est pas créée [FEAT-125 AC-7]', () => {
    prepare()
    git(bare, 'update-ref', '-d', REGISTRY)
    const trace = traceFile()

    const beyond = check(['FEAT-127', 'Trop loin'])
    const next = runCli(clone, ['reserve', '--json', '--check', 'FEAT-126', 'Reprise'], { GIT_TRACE: trace })

    assert.equal(beyond.status, 2, beyond.output)
    assert.equal(next.status, 3, next.output)
    const outcome = JSON.parse(next.stdout)
    assert.deepEqual([outcome.status, outcome.reason], ['unverified', 'no-registry'])
    assert.deepEqual(pendingLines(clone), ['FEAT-126\tReprise'])
    assert.deepEqual(tracedCommands(trace, 'push'), [], 'aucun push')
    assert.equal(git(bare, 'for-each-ref', REGISTRY), '', 'la branche atelier n’est pas créée')
  })

  it('branche atelier qui n’est pas un registre : non vérifié (code 3), noté en attente, branche inchangée [FEAT-125 AC-7]', () => {
    prepare()
    const tip = setRegistry(bare, { 'last-work-item-id': '130\n' })
    const trace = traceFile()

    const run = runCli(clone, ['reserve', '--json', '--check', 'FEAT-126', 'Reprise'], { GIT_TRACE: trace })

    assert.equal(run.status, 3, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.deepEqual([outcome.status, outcome.reason], ['unverified', 'not-a-registry'])
    assert.deepEqual(pendingLines(clone), ['FEAT-126\tReprise'])
    assert.deepEqual(tracedCommands(trace, 'push'), [], 'aucun push')
    assert.equal(git(bare, 'rev-parse', REGISTRY).trim(), tip)
  })

  it('sans aucun remote : code 3, rien noté [FEAT-125 AC-7]', () => {
    const lonely = makeRepository('main')
    addWorkItem(lonely, 'FEAT-125')

    const run = runCli(lonely, ['reserve', '--json', '--check', 'FEAT-126', 'Reprise'])

    assert.equal(run.status, 3, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.deepEqual([outcome.status, outcome.reason], ['unverified', 'no-remote'])
    assert.deepEqual(pendingLines(lonely), [])
  })

  it('un identifiant non vérifié au-dessus du compteur, noté par --check, est réservé au rattrapage suivant, en ligne : le compteur avance jusqu’à lui [FEAT-125 AC-7]', () => {
    prepare()
    setRegistry(bare, REGISTRY_COUNTERS)
    trackRegistry(clone)
    const noted = withUnreachableOrigin(clone, () => check(['FEAT-131', 'Reprise']))

    const run = runCli(clone, ['reserve', '--sync'])

    assert.equal(noted.status, 3, noted.output)
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(registrySubjects(bare), ['reserve FEAT-131 · Reprise', 'registre'])
    assert.equal(git(bare, 'show', `${REGISTRY}:last-work-item-id`), '131\n')
    assert.deepEqual(pendingLines(clone), [])
  })

  it('un identifiant non vérifié plus petit qu’un numéro déjà en attente, dont la réservation est au registre : au rattrapage, le plus grand est réservé et le plus petit rattrapé, sans le classer sous le compteur [FEAT-125 AC-7]', () => {
    prepare()
    setHistory(bare, [[130, 55, 'registre'], [131, 55, 'reserve FEAT-131 · Session interrompue', OTHER]])
    trackRegistry(clone)
    writePendingNumbers(clone, 'FEAT-132\tHors ligne\n')
    const noted = withUnreachableOrigin(clone, () => check(['FEAT-131', 'Session interrompue']))

    const run = runCli(clone, ['reserve', '--sync'])

    assert.equal(noted.status, 3, noted.output)
    assert.equal(run.status, 0, run.output)
    assert.doesNotMatch(run.stderr, /sous le compteur/)
    assert.deepEqual(registrySubjects(bare), ['reserve FEAT-132 · Hors ligne', 'reserve FEAT-131 · Session interrompue', 'registre'])
    assert.deepEqual(pendingLines(clone), [])
  })

  // The registry at 130, its tracking ref fetched, no pending number: the next visible number is 131.
  function prepareTracked(pending = null) {
    prepare()
    setRegistry(bare, REGISTRY_COUNTERS)
    trackRegistry(clone)
    if (pending) writePendingNumbers(clone, pending)
  }

  it('remote injoignable, ref de suivi à 130 : un identifiant sous le prochain numéro visible est non vérifié (code 3) et noté en attente [FEAT-125 AC-7]', () => {
    prepareTracked()

    const run = withUnreachableOrigin(clone, () => check(['FEAT-129', 'Reprise'], { json: true }))

    assert.equal(run.status, 3, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.deepEqual([outcome.id, outcome.status, outcome.reason], ['FEAT-129', 'unverified', 'fetch-failed'])
    assert.deepEqual(pendingLines(clone), ['FEAT-129\tReprise'])
  })

  it('remote injoignable : un numéro en attente d’un autre type compte pour le prochain numéro visible, le compteur étant commun (FIX-131 en attente, FEAT-132 non vérifié, code 3, noté) [FEAT-125 AC-7]', () => {
    prepareTracked('FIX-131\tHors ligne\n')

    const run = withUnreachableOrigin(clone, () => check(['FEAT-132', 'Reprise']))

    assert.equal(run.status, 3, run.output)
    assert.deepEqual(pendingLines(clone), ['FIX-131\tHors ligne', 'FEAT-132\tReprise'])
  })

  it('remote injoignable : un identifiant déjà noté, repris sous un autre titre, garde une seule ligne et son premier titre [FEAT-125 AC-7]', () => {
    prepareTracked()

    const runs = withUnreachableOrigin(clone, () => [check(['FEAT-131', 'Reprise']), check(['FEAT-131', 'Autre titre'])])

    assert.deepEqual(runs.map((run) => run.status), [3, 3], runs.map((run) => run.output).join('\n'))
    assert.deepEqual(pendingLines(clone), ['FEAT-131\tReprise'])
  })

  it('remote injoignable, fichier des numéros en attente illisible : non vérifié (code 3), dit que l’identifiant n’a pas pu être noté en nommant le fichier, et laisse le fichier inchangé [FEAT-125 AC-7]', () => {
    prepareTracked('garbage\n')

    const run = withUnreachableOrigin(clone, () => check(['FEAT-131', 'Reprise']))

    assert.equal(run.status, 3, run.output)
    assert.ok(run.stderr.includes(FIXED_NAMES.pendingNumbers), `le fichier est nommé : ${run.output}`)
    assert.ok(run.stderr.includes('garbage') || /ligne 1\b/.test(run.stderr), `l’élément fautif est nommé : ${run.output}`)
    assert.ok(
      run.stderr.split('\n').some((line) => line.includes('FEAT-131') && /(?<!\p{L})(?:pas|ni|non)\s+(?:pu\s+)?(?:(?:être|été|le)\s+)?not(?:é|er)/u.test(line)),
      `FEAT-131 n’a pas pu être noté : ${run.output}`)
    assert.equal(readFileSync(pendingNumbersPath(clone), 'utf8'), 'garbage\n')
  })

  it('remote injoignable, fichier des numéros en attente illisible : un identifiant au-delà du prochain numéro visible est refusé (code 2, beyond-next-id), le fichier et l’élément fautif sont nommés, le fichier est inchangé [FEAT-125 AC-7]', () => {
    // Tracking ref at 130, FEAT-125 the only folder, pending numbers unreadable: the next visible number is 131.
    prepareTracked('garbage\n')

    const run = withUnreachableOrigin(clone, () => check(['FEAT-133', 'Trop loin'], { json: true }))

    assert.equal(run.status, 2, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.deepEqual([outcome.id, outcome.status, outcome.reason], ['FEAT-133', 'refused', 'beyond-next-id'])
    assert.ok(run.stderr.includes(FIXED_NAMES.pendingNumbers), `le fichier est nommé : ${run.output}`)
    assert.ok(run.stderr.includes('garbage') || /ligne 1\b/.test(run.stderr), `l’élément fautif est nommé : ${run.output}`)
    assert.equal(readFileSync(pendingNumbersPath(clone), 'utf8'), 'garbage\n', 'le fichier est inchangé, rien noté')
  })

  it('remote injoignable : un numéro dont le dossier est commité sur la branche courante est refusé (code 2, work-item-exists), rien noté [FEAT-125 AC-7]', () => {
    prepareTracked()

    const run = withUnreachableOrigin(clone, () => check(['FEAT-125', 'Reprise'], { json: true }))

    assert.equal(run.status, 2, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.deepEqual([outcome.id, outcome.status, outcome.reason, outcome.reservation], ['FEAT-125', 'refused', 'work-item-exists', null])
    assert.deepEqual(pendingLines(clone), [])
  })

  it('remote injoignable : l’identifiant noté s’insère à son rang dans les numéros en attente de son compteur, et le rattrapage suivant, en ligne, réserve les deux sans rien classer sous le compteur [FEAT-125 AC-7]', () => {
    prepareTracked('FEAT-132\tHors ligne\n')
    const noted = withUnreachableOrigin(clone, () => check(['FEAT-131', 'Reprise']))
    const lines = pendingLines(clone)

    const run = runCli(clone, ['reserve', '--sync'])

    assert.equal(noted.status, 3, noted.output)
    assert.deepEqual(lines, ['FEAT-131\tReprise', 'FEAT-132\tHors ligne'])
    assert.equal(run.status, 0, run.output)
    assert.doesNotMatch(run.stderr, /sous le compteur/)
    assert.deepEqual(registrySubjects(bare), ['reserve FEAT-132 · Hors ligne', 'reserve FEAT-131 · Reprise', 'registre'])
    assert.deepEqual(pendingLines(clone), [])
  })

  it('sans aucun remote : un identifiant au-delà du prochain numéro visible est refusé (code 2, beyond-next-id), rien noté [FEAT-125 AC-7]', () => {
    const lonely = makeRepository('main')
    addWorkItem(lonely, 'FEAT-125')

    const run = runCli(lonely, ['reserve', '--json', '--check', 'FEAT-127', 'Trop loin'])

    assert.equal(run.status, 2, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.deepEqual([outcome.id, outcome.status, outcome.reason, outcome.reservation], ['FEAT-127', 'refused', 'beyond-next-id', null])
    assert.deepEqual(pendingLines(lonely), [])
  })

  it('sans aucun remote, fichier des numéros en attente illisible : un identifiant au-delà du prochain numéro visible est refusé (code 2, beyond-next-id), le fichier et l’élément fautif sont nommés, le fichier est inchangé [FEAT-125 AC-7]', () => {
    const lonely = makeRepository('main')
    addWorkItem(lonely, 'FEAT-125')
    writePendingNumbers(lonely, 'garbage\n')

    const run = runCli(lonely, ['reserve', '--json', '--check', 'FEAT-127', 'Titre'])

    assert.equal(run.status, 2, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.deepEqual([outcome.id, outcome.status, outcome.reason], ['FEAT-127', 'refused', 'beyond-next-id'])
    assert.ok(run.stderr.includes(FIXED_NAMES.pendingNumbers), `le fichier est nommé : ${run.output}`)
    assert.ok(run.stderr.includes('garbage') || /ligne 1\b/.test(run.stderr), `l’élément fautif est nommé : ${run.output}`)
    assert.equal(readFileSync(pendingNumbersPath(lonely), 'utf8'), 'garbage\n', 'le fichier est inchangé, rien noté')
  })

  it('plusieurs remotes sans origin ni suivi : non vérifié (code 3, no-remote-chosen), noté en attente, sans accès au réseau, registres inchangés [FEAT-125 AC-7]', () => {
    // Two remotes that both hold a registry: choosing one of them would check there.
    const { bare: upstream } = registryWorld()
    setRegistry(upstream, REGISTRY_COUNTERS)
    const { bare: fork } = registryWorld()
    setRegistry(fork, REGISTRY_COUNTERS)
    const directory = makeRepository('main')
    addWorkItem(directory, 'FEAT-5')
    git(directory, 'remote', 'add', 'upstream', upstream)
    git(directory, 'remote', 'add', 'fork', fork)
    const trace = traceFile()

    const run = runCli(directory, ['reserve', '--json', '--check', 'FEAT-6', 'Reprise'], { GIT_TRACE: trace })

    assert.equal(run.status, 3, run.output)
    const outcome = JSON.parse(run.stdout)
    assert.deepEqual(Object.keys(outcome).sort(), ['id', 'message', 'reason', 'reservation', 'status'])
    assert.deepEqual([outcome.id, outcome.status, outcome.reason, outcome.reservation], ['FEAT-6', 'unverified', 'no-remote-chosen', null])
    assert.equal(typeof outcome.message, 'string')
    assert.deepEqual(pendingLines(directory), ['FEAT-6\tReprise'])
    assert.deepEqual(['fetch', 'push', 'ls-remote'].flatMap((command) => tracedCommands(trace, command)), [], 'aucun accès au remote')
    assert.deepEqual([registrySubjects(upstream), registrySubjects(fork)], [['registre'], ['registre']])
  })
})
