import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { before, describe, it } from 'node:test'
import { commitFiles, git, runCli, specText } from './helpers.mjs'
import {
  cloneOf, pendingLines, pendingNumbersPath, REGISTRY_COUNTERS, refsOf, registryWorld, setHistory, setRegistry, traceFile,
  tracedCommands, trackRegistry, withUnreachableOrigin, writePendingNumbers,
} from './helpers-registry.mjs'

// `atelier reserve --check <ID> '<titre>'` (ADR 0055): a given identifier, to take back a reserved number whose
// work item was never created. Reserved without any folder (0), refused (2: never reserved, carried by a folder on
// any branch, or beyond the next visible number when the registry cannot be read), not verified (3, noted as
// pending for the catch-up). It never changes the registry. Without a readable registry:
// registry-check-offline.test.mjs; bootstrap: registry-bootstrap.test.mjs.

// The identity of another session, whose reservation a check shows.
const OTHER = { name: 'Camille Martin', email: 'camille@example.com', date: '2026-12-01T12:00:00+00:00' }

// A registry at 134: FEAT-131 reserved by another session, without any folder; FEAT-132, FIX-133 and FEAT-134
// reserved, their folders on a branch of the remote, on a local branch and in the current tree.
const HISTORY = [
  [130, 55, 'registre'],
  [131, 55, 'reserve FEAT-131 · Session interrompue', OTHER],
  [132, 55, 'reserve FEAT-132 · Sur une branche distante'],
  [133, 55, 'reserve FIX-133 · Sur une branche locale'],
  [134, 55, 'reserve FEAT-134 · Dans l’arbre courant'],
]

describe('check of a given identifier against a readable registry', () => {
  const PENDING = 'FEAT-140\tNoté\n'
  let bare, clone
  before(() => {
    ({ bare, clone } = registryWorld())
    setHistory(bare, HISTORY)
    // Pushed after the clone was made: the clone has not fetched it.
    const other = cloneOf(bare)
    git(other, 'checkout', '-q', '-b', 'topic')
    commitFiles(other, { 'docs/work-items/FEAT-132-distante/spec.md': specText({ id: 'FEAT-132' }) }, 'chore: topic')
    git(other, 'push', '-q', 'origin', 'topic')
    git(clone, 'checkout', '-q', '-b', 'local-work')
    commitFiles(clone, { 'docs/work-items/FIX-133-locale/spec.md': specText({ id: 'FIX-133' }) }, 'chore: local')
    git(clone, 'checkout', '-q', 'main')
    mkdirSync(join(clone, 'docs', 'work-items', 'FEAT-134-arbre'), { recursive: true })
    writeFileSync(join(clone, 'docs', 'work-items', 'FEAT-134-arbre', 'spec.md'), specText({ id: 'FEAT-134', status: 'draft' }))
    writePendingNumbers(clone, PENDING)
  })

  // `atelier reserve --check <checkArguments>`, checking what a check against a readable registry never changes: no
  // push, the refs of the remote, the file of the pending numbers.
  function check(checkArguments, { json = false } = {}) {
    const refs = refsOf(bare)
    const trace = traceFile()

    const run = runCli(clone, ['reserve', ...(json ? ['--json'] : []), '--check', ...checkArguments], { GIT_TRACE: trace })

    assert.deepEqual(tracedCommands(trace, 'push'), [], 'aucun push')
    assert.equal(refsOf(bare), refs, 'le registre est inchangé')
    assert.equal(readFileSync(pendingNumbersPath(clone), 'utf8'), PENDING, 'les numéros en attente sont inchangés')
    return run
  }

  it('un numéro réservé au registre sans dossier sur aucune branche : code 0, avec l’identifiant, le titre, l’auteur et la date de la réservation [FEAT-125 AC-7]', () => {
    const run = check(['FEAT-131', 'Reprise'])

    assert.equal(run.status, 0, run.output)
    for (const element of ['FEAT-131', 'Session interrompue', OTHER.name, '2026-12-01']) {
      assert.ok(run.output.includes(element), `${element} est donné : ${run.output}`)
    }
  })

  it('un numéro réservé au registre pour un autre type : code 0, avec la réservation de l’autre identifiant [FEAT-125 AC-7]', () => {
    const run = check(['FIX-131', 'Reprise'])

    assert.equal(run.status, 0, run.output)
    for (const element of ['FEAT-131', 'Session interrompue', OTHER.name, '2026-12-01']) {
      assert.ok(run.output.includes(element), `${element} est donné : ${run.output}`)
    }
  })

  for (const [situation, id] of [['sous le compteur (posé par l’amorçage)', 'FEAT-129'], ['au-dessus du compteur', 'FEAT-135']]) {
    it(`un numéro jamais réservé, ${situation} : code 2 [FEAT-125 AC-7]`, () => {
      const run = check([id, 'Reprise'])

      assert.equal(run.status, 2, run.output)
      assert.notEqual(run.output.trim(), '', 'la raison est dite')
    })
  }

  it('un numéro réservé dont un dossier, de même type ou non, est commité sur une branche du remote que le clone n’avait pas récupérée : code 2, la raison nomme la branche [FEAT-125 AC-7]', () => {
    for (const id of ['FEAT-132', 'FIX-132']) {
      git(clone, 'update-ref', '-d', 'refs/remotes/origin/topic')

      const run = check([id, 'Reprise'])

      assert.equal(run.status, 2, `${id} : ${run.output}`)
      assert.ok(run.output.includes('topic'), `la branche est nommée : ${run.output}`)
    }
  })

  it('un numéro réservé dont un dossier est commité sur une branche locale seulement : code 2, la raison nomme la branche [FEAT-125 AC-7]', () => {
    const run = check(['FIX-133', 'Reprise'])

    assert.equal(run.status, 2, run.output)
    assert.ok(run.output.includes('local-work'), `la branche est nommée : ${run.output}`)
  })

  it('un numéro réservé dont un dossier est présent dans l’arbre courant, non commité : code 2 [FEAT-125 AC-7]', () => {
    const run = check(['FEAT-134', 'Reprise'])

    assert.equal(run.status, 2, run.output)
  })

  it('--json porte l’identifiant, status (reserved, refused), reason en code stable, message et la réservation, champ par champ et sans autre champ [FEAT-125 AC-7]', () => {
    const reserved = check(['FEAT-131', 'Reprise'], { json: true })
    const neverReserved = check(['FEAT-135', 'Reprise'], { json: true })
    const withFolder = check(['FEAT-132', 'Reprise'], { json: true })

    assert.equal(reserved.status, 0, reserved.output)
    const outcome = JSON.parse(reserved.stdout)
    for (const run of [reserved, neverReserved, withFolder]) {
      assert.deepEqual(Object.keys(JSON.parse(run.stdout)).sort(), ['id', 'message', 'reason', 'reservation', 'status'])
    }
    assert.deepEqual(Object.keys(outcome.reservation).sort(), ['author', 'date', 'id', 'title'])
    assert.equal(outcome.id, 'FEAT-131')
    assert.equal(outcome.status, 'reserved')
    assert.equal(outcome.reason, null)
    assert.equal(outcome.message, null)
    assert.deepEqual([outcome.reservation.id, outcome.reservation.title, outcome.reservation.author], ['FEAT-131', 'Session interrompue', OTHER.name])
    assert.match(outcome.reservation.date, /^2026-12-01/)
    assert.equal(neverReserved.status, 2, neverReserved.output)
    const refused = JSON.parse(neverReserved.stdout)
    assert.equal(refused.id, 'FEAT-135')
    assert.equal(refused.status, 'refused')
    assert.equal(refused.reason, 'not-reserved')
    assert.equal(typeof refused.message, 'string')
    assert.equal(refused.reservation, null)
    assert.equal(withFolder.status, 2, withFolder.output)
    const carried = JSON.parse(withFolder.stdout)
    assert.equal(carried.status, 'refused')
    assert.equal(carried.reason, 'work-item-exists')
    assert.ok(carried.message.includes('topic'), carried.message)
  })
})

describe('usage of reserve --check', () => {
  let bare, clone
  before(() => {
    ({ bare, clone } = registryWorld())
    setRegistry(bare, REGISTRY_COUNTERS)
  })

  for (const reserveArguments of [
    ['FEAT', '--check'],
    ['--check'],
    ['--check', 'FEAT-131'],
    ['--check', 'FOO-131', 'Titre'],
    ['--check', 'FEAT-x', 'Titre'],
    ['--check', 'FEAT-131', '   '],
    ['--check', 'FEAT-131', 'Titre\nsur deux lignes'],
    ['--check', 'FEAT-131', 'Titre', 'en trop'],
    ['FEAT', 'Titre', '--check'],
  ]) {
    it(`reserve ${JSON.stringify(reserveArguments)} : erreur d’usage qui cite --check, code 1, sans accès au remote, sans commit, numéros en attente inchangés [FEAT-125 AC-7]`, () => {
      const text = 'FEAT-140\tNoté\n'
      writePendingNumbers(clone, text)
      const refs = { bare: refsOf(bare), clone: refsOf(clone) }
      const trace = traceFile()

      const run = runCli(clone, ['reserve', ...reserveArguments], { GIT_TRACE: trace })

      assert.equal(run.status, 1, run.output)
      assert.equal(run.stdout, '', 'rien sur la sortie standard')
      assert.match(run.stderr, /--check/, 'le message d’usage cite --check')
      assert.deepEqual(['fetch', 'push', 'ls-remote'].flatMap((command) => tracedCommands(trace, command)), [], 'aucun accès au remote')
      assert.deepEqual({ bare: refsOf(bare), clone: refsOf(clone) }, refs, 'aucun commit')
      assert.equal(readFileSync(pendingNumbersPath(clone), 'utf8'), text, 'aucune ligne notée ni retirée')
    })
  }

  it('reserve --check <ID> suivi d’une option (--sync, --drop, --check) à la place du titre : erreur d’usage qui cite --check, code 1, rien noté en attente ni réservé, même quand le registre injoignable ferait noter l’identifiant [FEAT-125 AC-7]', () => {
    // A registry at 131 behind an unreachable remote: FEAT-131, under the next visible number, would be noted.
    const world = registryWorld()
    setRegistry(world.bare, { ...REGISTRY_COUNTERS, 'last-work-item-id': '131\n' })
    trackRegistry(world.clone)

    for (const option of ['--sync', '--drop', '--check']) {
      const trace = traceFile()
      const run = withUnreachableOrigin(world.clone, () => runCli(world.clone, ['reserve', '--check', 'FEAT-131', option], { GIT_TRACE: trace }))

      assert.equal(run.status, 1, `${option} : ${run.output}`)
      assert.equal(run.stdout, '', `${option} : rien sur la sortie standard`)
      assert.match(run.stderr, /--check/, `le message d’usage cite --check : ${run.output}`)
      assert.deepEqual(['fetch', 'push', 'ls-remote'].flatMap((command) => tracedCommands(trace, command)), [], `${option} : aucun accès au remote`)
      assert.deepEqual(pendingLines(world.clone), [], `${option} : rien noté en attente`)
    }
  })
})
