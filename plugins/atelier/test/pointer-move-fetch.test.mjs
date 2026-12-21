import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { assertLine, commit, git, headOf, makeRepository, specData, temporaryDirectory } from './helpers.mjs'
import { assertRefused, bareRepository, branchWith, clonedRepository, decisionsOf, fetchWitness, knowsRef, onRemoteOnly, pointerOf, specOf, touchWorkItem, tracedRun } from './helpers-pointer.mjs'
import { currentOf, entriesOfToday } from './helpers-move.mjs'
import { decideMove } from '../lib/pointer-move.mjs'

// `atelier move` fetches the remote once on the path where the official branch of the work item, or the target branch,
// is not found, then reads the refs again (FIX-123, ADR 0052): before any refusal and before the move « remedy » of
// ADR 0050, which still takes place when the fetch does not succeed, its cause given as a warning.

// What a command that only gives actions or is refused must leave untouched.
const stateOf = (directory) => ({ head: headOf(directory), branch: currentOf(directory), pointer: pointerOf(directory), spec: specOf(directory, 'FEAT-1'), decisions: decisionsOf(directory, 'FEAT-1') })

// `atelier move FEAT-1 <args> --json` with its git processes traced (see tracedRun); `env` added. → { run, fetches }.
const tracedMove = (directory, args, env = {}) => tracedRun(directory, ['move', 'FEAT-1', ...args, '--json'], env)

// A traced move expected to give git actions only: exit 0, nothing written nor switched. → { result, fetches }.
function tracedActions(directory, ...args) {
  const before = stateOf(directory)
  const { run, fetches } = tracedMove(directory, args)
  assert.equal(run.status, 0, run.output)
  assert.deepEqual(stateOf(directory), before, 'rien n’est écrit, aucune action lancée par la CLI')
  return { result: JSON.parse(run.stdout), fetches }
}

// A traced move expected to be refused: a message of atelier, no git action given, nothing written nor switched.
// → { run, fetches }.
function tracedRefusal(directory, args, env = {}) {
  const before = stateOf(directory)
  const traced = tracedMove(directory, args, env)
  assertRefused(directory, 'FEAT-1', traced.run, { pointer: before.pointer, spec: before.spec })
  assert.doesNotMatch(traced.run.stdout, /switch|--ff-only/)
  assert.deepEqual(stateOf(directory), before, 'rien n’est écrit ni basculé')
  return traced
}

// FEAT-1 committed on `old` (checked out), declaring feat/b, a branch that no ref known here holds: the official
// branch of FEAT-1 is not found.
function onOldDeclaringB(directory) {
  branchWith(directory, 'old', [{ id: 'FEAT-1', relations: { branch: 'feat/b' } }])
  return directory
}

// A move expected to be the remedy of ADR 0050, as without any fetch: FEAT-1 moved from feat/b to `old`, the current
// branch (`branch:`, pointer, one entry of today in decisions.md).
function assertRemedy(directory, run) {
  assert.equal(run.status, 0, run.output)
  const result = JSON.parse(run.stdout)
  assert.equal(result.actions, undefined, 'aucune action git')
  assert.equal(result.branch, 'old')
  assert.equal(specData(directory, 'FEAT-1').branch, 'old')
  assert.deepEqual(JSON.parse(pointerOf(directory)), { old: 'FEAT-1' })
  assert.equal(entriesOfToday(decisionsOf(directory, 'FEAT-1') ?? '').length, 1, decisionsOf(directory, 'FEAT-1') ?? 'decisions.md absent')
}

const FETCH = ['fetch', '--quiet', '--no-prune', 'origin']
// An address where no repository lives: a fetch from it fails with an error of git that names it.
const unreachable = () => join(temporaryDirectory('atelier-gone-'), 'injoignable.git').replaceAll('\\', '/')

describe('atelier move: official branch found only after the fetch', () => {
  it('X sur old avec branch: b, b seulement sur le remote pas encore récupérée : move X depuis old récupère le remote une seule fois, puis rend l’avance rapide sur origin/b au lieu du déplacement remède [FIX-123 AC-11]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/b', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'old')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', 'old')
    onRemoteOnly(directory, 'feat/b')

    const { result, fetches } = tracedActions(directory)
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'origin/feat/b']] })
    assert.ok(knowsRef(directory, 'origin/feat/b'), 'origin récupéré')
    assert.equal(fetches.length, 1, JSON.stringify(fetches))
  })

  it('X seulement sur b du remote, pas encore récupérée : move X depuis une autre branche récupère le remote une seule fois, puis rend l’avance rapide sur origin/b au lieu du refus introuvable [FIX-123 AC-11]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/b', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    onRemoteOnly(directory, 'feat/b')

    const { result, fetches } = tracedActions(directory)
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'origin/feat/b']] })
    assert.equal(fetches.length, 1, JSON.stringify(fetches))
  })

  it('X sur old avec branch: b, b seulement sur le remote : move X depuis une autre branche que old récupère le remote une seule fois, puis rend l’avance rapide sur origin/b au lieu du refus qui renvoie vers old [FIX-123 AC-11]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/b', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'old')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    onRemoteOnly(directory, 'feat/b')

    const { result, fetches } = tracedActions(directory)
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'origin/feat/b']] })
    assert.equal(fetches.length, 1, JSON.stringify(fetches))
  })

  it('X absent aussi du remote : move X récupère le remote une seule fois, puis refuse sans conseiller git fetch [FIX-123 AC-11]', () => {
    const directory = clonedRepository()
    fetchWitness(directory)

    const { run, fetches } = tracedRefusal(directory, [])
    assert.match(run.stderr, /FEAT-1 est introuvable/)
    assert.doesNotMatch(run.output, /git fetch/)
    assert.ok(knowsRef(directory, 'origin/temoin'), 'origin récupéré')
    assert.equal(fetches.length, 1, JSON.stringify(fetches))
  })
})

describe('atelier move: the remedy when the fetch does not succeed', () => {
  it('sans remote : aucune récupération, le déplacement remède a lieu comme aujourd’hui, sans avertissement [FIX-123 AC-11]', () => {
    const directory = onOldDeclaringB(makeRepository('main'))

    const { run, fetches } = tracedMove(directory, [])
    assertRemedy(directory, run)
    assert.doesNotMatch(run.stderr, /atelier : /)
    assert.deepEqual(fetches, [])
  })

  it('remote récupéré, b toujours introuvable : le déplacement remède a lieu, sans avertissement [FIX-123 AC-11]', () => {
    const directory = onOldDeclaringB(clonedRepository())
    fetchWitness(directory)

    const { run, fetches } = tracedMove(directory, [])
    assertRemedy(directory, run)
    assert.doesNotMatch(run.stderr, /atelier : /)
    assert.ok(knowsRef(directory, 'origin/temoin'), 'origin récupéré')
    assert.equal(fetches.length, 1, JSON.stringify(fetches))
  })

  it('plusieurs remotes sans choix possible : aucune récupération, le déplacement remède a lieu et le message de la règle du remote sort en avertissement [FIX-123 AC-11]', () => {
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'alpha', bareRepository())
    git(directory, 'remote', 'add', 'beta', bareRepository())
    onOldDeclaringB(directory)

    const { run, fetches } = tracedMove(directory, [])
    assertRemedy(directory, run)
    assertLine(run.stderr, [/^atelier : /, /plusieurs remotes sans « origin »/, /alpha, beta/], 'avertissement : la règle du remote')
    assert.deepEqual(fetches, [])
  })

  it('remote injoignable : le déplacement remède a lieu et l’erreur de git sort en avertissement ; le fetch est lancé sans invite et sans élagage [FIX-123 AC-11]', () => {
    const directory = onOldDeclaringB(clonedRepository())
    git(directory, 'remote', 'set-url', 'origin', unreachable())

    // An invite allowed by the environment: the CLI must forbid it itself.
    const { run, fetches } = tracedMove(directory, [], { GIT_TERMINAL_PROMPT: '1' })
    assertRemedy(directory, run)
    assertLine(run.stderr, [/^atelier : /, /injoignable\.git/], 'avertissement : l’erreur de git')
    assert.deepEqual(fetches, [{ args: FETCH, prompt: '0' }])
  })
})

describe('atelier move <ID> <t>: a target absent from the known refs', () => {
  it('t seulement sur le remote, qui contient la version officielle : récupère le remote et rend la création de t qui suit origin/t, au lieu de la créer depuis la branche officielle [FIX-123 AC-12]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/t')
    git(directory, 'switch', '-q', 'main')
    onRemoteOnly(directory, 'feat/t')

    const { result, fetches } = tracedActions(directory, 'feat/t')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '-c', 'feat/t', '--track', 'origin/feat/t']] })
    assert.ok(knowsRef(directory, 'origin/feat/t'), 'origin récupéré')
    assert.equal(fetches.length, 1, JSON.stringify(fetches))
  })

  it('t seulement sur le remote, ancêtre de la version officielle : bascule puis avance rapide ; t qui a divergé : refus, comme si t avait été connue [FIX-123 AC-12]', () => {
    const behind = clonedRepository()
    branchWith(behind, 'feat/x', [{ id: 'FEAT-1' }])
    git(behind, 'branch', 'feat/t')
    touchWorkItem(behind, 'FEAT-1')
    git(behind, 'switch', '-q', 'main')
    onRemoteOnly(behind, 'feat/t')
    assert.deepEqual(tracedActions(behind, 'feat/t').result, { id: 'FEAT-1', actions: [['switch', '-c', 'feat/t', '--track', 'origin/feat/t'], ['merge', '--ff-only', 'feat/x']] })

    const diverged = clonedRepository()
    branchWith(diverged, 'feat/x', [{ id: 'FEAT-1' }])
    git(diverged, 'switch', '-q', '-c', 'feat/t', 'main')
    writeFileSync(join(diverged, 'app.js'), 'export const a = 1\n')
    git(diverged, 'add', '-A')
    commit(diverged, 'feat: app')
    git(diverged, 'switch', '-q', 'main')
    onRemoteOnly(diverged, 'feat/t')
    const { run } = tracedRefusal(diverged, ['feat/t'])
    assertLine(run.output, [/feat\/t/, /a divergé/], 'refus : feat/t a divergé')
  })

  it('t seulement sur la ref d’un remote que la règle écarte, et sur origin : récupère origin et rend la création de t qui suit origin/t, sans refus [FIX-123 AC-12]', () => {
    const directory = clonedRepository()
    git(directory, 'remote', 'add', 'fork', bareRepository())
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/t')
    git(directory, 'push', '-q', 'fork', 'feat/t')
    git(directory, 'switch', '-q', 'main')
    onRemoteOnly(directory, 'feat/t')
    assert.ok(knowsRef(directory, 'fork/feat/t'), 'témoin : fork/feat/t connue, la seule ref de feat/t')

    const { result } = tracedActions(directory, 'feat/t')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '-c', 'feat/t', '--track', 'origin/feat/t']] })
  })

  it('sans remote : aucune récupération, t est créée depuis la branche officielle comme aujourd’hui [FIX-123 AC-12]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', 'main')

    const { result, fetches } = tracedActions(directory, 'feat/t')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '--no-track', '-c', 'feat/t', 'feat/x']] })
    assert.deepEqual(fetches, [])
  })

  it('plusieurs remotes sans choix possible : aucune récupération, refus avec le message de la règle du remote, sans rendre la création de t [FIX-123 AC-12]', () => {
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'alpha', bareRepository())
    git(directory, 'remote', 'add', 'beta', bareRepository())
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', 'main')

    const { run, fetches } = tracedRefusal(directory, ['feat/t'])
    assertLine(run.stderr, [/^atelier : /, /plusieurs remotes sans « origin »/, /alpha, beta/], 'refus : la règle du remote')
    assert.deepEqual(fetches, [])
  })

  it('plusieurs remotes sans choix possible, t seulement sur la ref d’un remote écarté : aucune récupération, refus avec le message de la règle du remote [FIX-123 AC-12]', () => {
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'alpha', bareRepository())
    git(directory, 'remote', 'add', 'beta', bareRepository())
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', 'main')
    git(directory, 'update-ref', 'refs/remotes/alpha/feat/t', 'main')

    const { run, fetches } = tracedRefusal(directory, ['feat/t'])
    assertLine(run.stderr, [/^atelier : /, /plusieurs remotes sans « origin »/, /alpha, beta/], 'refus : la règle du remote')
    assert.deepEqual(fetches, [])
  })

  it('remote injoignable : refus avec l’erreur de git, sans rendre la création de t [FIX-123 AC-12]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', 'main')
    git(directory, 'remote', 'set-url', 'origin', unreachable())

    const { run, fetches } = tracedRefusal(directory, ['feat/t'])
    assertLine(run.stderr, [/^atelier : /, /injoignable\.git/], 'refus : l’erreur de git')
    assert.equal(fetches.length, 1, JSON.stringify(fetches))
  })
})

describe('atelier move: one fetch per command, none when everything is found', () => {
  it('branche officielle introuvable et cible t seulement sur le remote, qui porte X : une seule récupération, puis la création de t qui suit origin/t [FIX-123 AC-11, AC-12]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/a', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }])
    branchWith(directory, 'feat/t', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }], 'main')
    git(directory, 'switch', '-q', 'feat/a')
    onRemoteOnly(directory, 'feat/t')

    const { result, fetches } = tracedActions(directory, 'feat/t')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '-c', 'feat/t', '--track', 'origin/feat/t']] })
    assert.equal(fetches.length, 1, JSON.stringify(fetches))
  })

  it('branche officielle et cible connues, ou branche officielle connue et move sans cible : aucune récupération [FIX-123 AC-11, AC-12]', () => {
    const directory = clonedRepository()
    fetchWitness(directory)
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/t')
    git(directory, 'switch', '-q', 'main')

    const { result, fetches } = tracedActions(directory, 'feat/t')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/t']] })
    assert.deepEqual(fetches, [])
    assert.equal(knowsRef(directory, 'origin/temoin'), false, 'origin récupéré')

    // Without target, from a branch that is an ancestor of the official branch and does not hold X.
    git(directory, 'switch', '-q', '-c', 'feat/y', 'main')
    const fastForward = tracedActions(directory)
    assert.deepEqual(fastForward.result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'feat/x']] })
    assert.deepEqual(fastForward.fetches, [])
    assert.equal(knowsRef(directory, 'origin/temoin'), false, 'origin récupéré')
  })
})

// The decision of `move` asks for the fetch (`fetched: null`) and is called again with its outcome, which never asks
// for it again (see decideUse).
describe('decision of move: the fetch is asked for once', () => {
  const data = { id: 'FEAT-1', type: 'FEAT', status: 'signed', tdd: 'no', branch: 'feat/b' }
  const none = { candidates: [], closedHolders: [], discarded: [], discardedTracks: [], headHasVersion: false, localBehind: false }
  const unfound = { ...none, kind: 'unfound', branch: null, ref: null, commit: null, data, header: data, holders: ['old'], local: false, remoteRef: null }
  const official = { ...data, branch: 'feat/x' }
  const found = { ...none, kind: 'found', branch: 'feat/x', ref: 'feat/x', commit: 'c0ffee', candidates: ['feat/x'], data: official, header: official, holders: ['feat/x'], local: true, remoteRef: null }
  const absent = { local: false, remoteRef: null, discarded: [], holds: false, behind: false }
  const outcomes = [
    { outcome: 'done', message: null },
    { outcome: 'failed', message: 'fatal: dépôt injoignable' },
    { outcome: 'timeout', message: 'délai de 60 s dépassé : relance « git fetch origin » à la main' },
    { outcome: 'no-remote', message: null },
    { outcome: 'remote-unchosen', message: 'plusieurs remotes sans « origin » : alpha, beta' },
  ]
  const decide = (situation, fetched) => decideMove({ id: 'FEAT-1', defaultBranch: 'main', headers: [], entries: {}, workItemsDir: 'docs/work-items', fetched, ...situation })
  // FEAT-1 on `old`, the current branch, declaring feat/b that no ref holds.
  const remedy = { branch: 'old', header: { id: 'FEAT-1', data }, headers: [{ id: 'FEAT-1', data }], official: unfound, destination: { ...absent, local: true, holds: true } }
  // From main, FEAT-1 found on feat/x, the target feat/t absent from the known refs.
  const target = { branch: 'main', target: 'feat/t', official: found, destination: absent }

  it('branche officielle introuvable : demande la récupération avant le déplacement remède, puis ne la redemande jamais ; le remède a lieu, avec l’erreur de git, le délai ou la règle du remote en avertissement, sans avertissement après une récupération faite ou sans remote [FIX-123 AC-11]', () => {
    const asked = decide(remedy, null)
    assert.ok(asked.fetch, `récupération demandée : ${JSON.stringify(asked)}`)
    assert.equal(asked.move, undefined, 'déplacement avant la récupération')
    assert.equal(asked.refusal, undefined)
    for (const fetched of outcomes) {
      const decision = decide(remedy, fetched)
      assert.equal(decision.fetch, undefined, `${fetched.outcome} : récupération redemandée`)
      assert.equal(decision.move, true, `${fetched.outcome} : ${JSON.stringify(decision)}`)
      assert.equal(decision.to, 'old')
      if (fetched.message) {
        assert.ok(decision.warnings.some((warning) => warning.includes(fetched.message)), `${fetched.outcome} : ${JSON.stringify(decision.warnings)}`)
      } else {
        assert.deepEqual(decision.warnings, [], fetched.outcome)
      }
    }
  })

  it('cible absente des refs connues : demande la récupération avant de rendre sa création, puis ne la redemande jamais ; t toujours absente est créée après une récupération faite ou sans remote, refus qui cite l’erreur de git, le délai ou la règle du remote sinon [FIX-123 AC-12]', () => {
    const asked = decide(target, null)
    assert.ok(asked.fetch, `récupération demandée : ${JSON.stringify(asked)}`)
    assert.equal(asked.actions, undefined, 'création rendue avant la récupération')
    assert.equal(asked.refusal, undefined)
    for (const fetched of outcomes) {
      const decision = decide(target, fetched)
      assert.equal(decision.fetch, undefined, `${fetched.outcome} : récupération redemandée`)
      if (fetched.message) {
        assert.equal(decision.actions, undefined, `${fetched.outcome} : création rendue`)
        assert.ok(decision.refusal?.includes(fetched.message), `${fetched.outcome} : ${JSON.stringify(decision)}`)
      } else {
        assert.deepEqual(decision.actions, [['switch', '--no-track', '-c', 'feat/t', 'feat/x']], fetched.outcome)
      }
    }
  })

  it('cible présente seulement sur une ref écartée : demande la récupération au lieu de refuser ; toujours seulement sur elle après la récupération, le refus nomme la ref écartée ; récupération en échec, délai dépassé ou règle du remote sans choix : refus qui le cite [FIX-123 AC-12]', () => {
    const discardedOnly = { ...target, destination: { ...absent, discarded: ['fork/feat/t'] } }
    const asked = decide(discardedOnly, null)
    assert.ok(asked.fetch, `récupération demandée : ${JSON.stringify(asked)}`)
    assert.equal(asked.refusal, undefined)
    const decision = decide(discardedOnly, outcomes[0])
    assert.equal(decision.fetch, undefined, 'récupération redemandée')
    assert.match(decision.refusal ?? '', /fork\/feat\/t/)
    for (const fetched of outcomes.filter((candidate) => ['failed', 'timeout', 'remote-unchosen'].includes(candidate.outcome))) {
      const unsucceeded = decide(discardedOnly, fetched)
      assert.equal(unsucceeded.fetch, undefined, `${fetched.outcome} : récupération redemandée`)
      assert.equal(unsucceeded.actions, undefined, `${fetched.outcome} : actions rendues`)
      assert.ok(unsucceeded.refusal?.includes(fetched.message), `${fetched.outcome} : ${JSON.stringify(unsucceeded)}`)
    }
  })
})
