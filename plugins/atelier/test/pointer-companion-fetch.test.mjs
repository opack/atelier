import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { git } from './helpers.mjs'
import { bareRepository, fetchWitness, knowsRef, onRemoteOnly, tracedRun } from './helpers-pointer.mjs'
import { actionsOf, companionWorld, projectBranch, refused } from './helpers-pointer-companion.mjs'

// `atelier use` and `atelier move` in companion mode on the path where the declared branch is not found (FIX-123): the
// CLI fetches the remote of the project, never the companion (ADR 0018, ADR 0050), and nothing when the work item is not
// in the companion.

// The companion world of FEAT-1 declaring feat/x (its project's `origin` reached through a bare repository, see
// companionWorld), whose companion has a bare `origin` of its own; each remote holds a witness branch not yet fetched
// (fetchWitness).
function fetchableWorld() {
  const world = companionWorld()
  fetchWitness(world.project)
  git(world.companion, 'remote', 'add', 'origin', bareRepository())
  git(world.companion, 'push', '-q', 'origin', 'main')
  fetchWitness(world.companion)
  return world
}

describe('atelier use in companion mode: fetch of the project', () => {
  it('X dans le compagnon avec branch: b, b seulement sur le remote du projet pas encore récupérée : récupère le remote du projet, jamais le compagnon, et rend la création de b qui suit origin/b [FIX-123 AC-9]', () => {
    const world = fetchableWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')
    onRemoteOnly(world.project, 'feat/x')

    const { result } = actionsOf(world, 'use', 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '-c', 'feat/x', '--track', 'origin/feat/x']] })
    assert.ok(knowsRef(world.project, 'origin/temoin'), 'remote du projet récupéré')
    assert.equal(knowsRef(world.companion, 'origin/temoin'), false, 'compagnon récupéré')
  })

  it('X absent du compagnon : aucune récupération, ni du compagnon ni du projet, et un refus qui dit X absent du compagnon [FIX-123 AC-10]', () => {
    const world = fetchableWorld()
    git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')

    // The commands run with their git processes traced (tracedRun), the companion's included.
    let fetches = null
    const traced = { ...world, run: (...args) => { const result = tracedRun(world.project, args, { CLAUDE_CONFIG_DIR: world.configDir }); fetches = result.fetches; return result.run } }
    for (const args of [['use', 'FEAT-9'], ['use', 'FEAT-9', '--here']]) {
      const run = refused(traced, ...args)
      assert.match(run.output, /FEAT-9 est absent du compagnon/, args.join(' '))
      assert.deepEqual(fetches, [], args.join(' '))
      assert.equal(knowsRef(world.project, 'origin/temoin'), false, `${args.join(' ')} : remote du projet récupéré`)
      assert.equal(knowsRef(world.companion, 'origin/temoin'), false, `${args.join(' ')} : compagnon récupéré`)
    }
  })
})

describe('atelier move in companion mode: fetch of the project', () => {
  it('move X depuis une branche de travail, b seulement sur le remote du projet pas encore récupérée : récupère le remote du projet, jamais le compagnon, et rend l’avance rapide sur origin/b au lieu du déplacement remède [FIX-123 AC-11]', () => {
    const world = fetchableWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', '-c', 'feat/y', 'main')
    onRemoteOnly(world.project, 'feat/x')

    const { result } = actionsOf(world, 'move', 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'origin/feat/x']] })
    assert.ok(knowsRef(world.project, 'origin/temoin'), 'remote du projet récupéré')
    assert.equal(knowsRef(world.companion, 'origin/temoin'), false, 'compagnon récupéré')
  })
})
