import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { atelierRun, commit, git, makeRepository } from './helpers.mjs'
import { assertRefused, branchWith, clonedRepository, knowsRef, onRemoteOnly, repositoryWithOrigin, specOf, specPathOf, touchWorkItem } from './helpers-pointer.mjs'
import { companionWorld, projectBranch, refused } from './helpers-pointer-companion.mjs'

// In a shallow clone, an ancestry test may answer « no » for want of history: a refusal of `use` or `move` that rests
// on one adds the advice « git fetch --unshallow », which only the user runs (FIX-123, ADR 0052). The CLI never deepens
// the history itself.

// Marks `directory` as a shallow clone cut at its root commit, as git records a clone made with --depth: the history is
// unchanged, but `git rev-parse --is-shallow-repository` answers true.
function markShallow(directory) {
  const root = git(directory, 'rev-list', '--max-parents=0', 'HEAD').trim()
  writeFileSync(resolve(directory, git(directory, 'rev-parse', '--git-path', 'shallow').trim()), `${root}\n`)
  assert.equal(git(directory, 'rev-parse', '--is-shallow-repository').trim(), 'true', 'témoin : dépôt superficiel')
}

// `atelier <args> --json` expected to be refused without writing anything. → its output.
function refusalOf(directory, ...args) {
  const spec = specOf(directory, 'FEAT-1')
  const run = atelierRun(directory, ...args, '--json')
  assertRefused(directory, 'FEAT-1', run, { spec })
  return run.output
}

// Each command of `commands` is refused with a message matching `reason`: without the advice in the complete
// repository, with it once the repository is shallow.
function assertAdviceWhenShallow(directory, commands, reason) {
  for (const args of commands) {
    const output = refusalOf(directory, ...args)
    assert.match(output, reason, args.join(' '))
    assert.doesNotMatch(output, /unshallow/, `${args.join(' ')} : clone complet`)
  }
  markShallow(directory)
  for (const args of commands) {
    const output = refusalOf(directory, ...args)
    assert.match(output, reason, args.join(' '))
    assert.match(output, /git fetch --unshallow/, `${args.join(' ')} : clone superficiel`)
  }
}

describe('refusals that rest on an ancestry test, in a shallow clone', () => {
  it('branche officielle ambiguë : le refus de use et de move conseille git fetch --unshallow dans un clone superficiel, pas dans un clone complet [FIX-123 AC-13]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/a', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/b')
    const path = specPathOf(directory, 'FEAT-1')
    writeFileSync(path, readFileSync(path, 'utf8').replace('branch: feat/a', 'branch: feat/b'))
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] branch feat/b')
    git(directory, 'switch', '-q', 'feat/a')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', '-c', 'feat/y', 'feat/a~1')

    assertAdviceWhenShallow(directory, [['use', 'FEAT-1'], ['move', 'FEAT-1']], /ambiguë/)
  })

  it('versions de X sur b et sur r/b divergées : le refus de use et de move conseille git fetch --unshallow dans un clone superficiel, pas dans un clone complet [FIX-123 AC-13]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    touchWorkItem(directory, 'FEAT-1', 'distante\n')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    touchWorkItem(directory, 'FEAT-1', 'locale\n')
    git(directory, 'switch', '-q', '-c', 'feat/y')

    assertAdviceWhenShallow(directory, [['use', 'FEAT-1'], ['move', 'FEAT-1']], /diverg/)
  })

  it('use --here, HEAD qui ne contient pas la version officielle et n’en est pas un ancêtre : le refus conseille git fetch --unshallow dans un clone superficiel, pas dans un clone complet [FIX-123 AC-13]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'claude/session', 'main')
    writeFileSync(join(directory, 'app.js'), 'export const a = 1\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')

    assertAdviceWhenShallow(directory, [['use', 'FEAT-1', '--here']], /ne contient pas la version officielle de FEAT-1/)
  })

  it('move, branche courante ou cible qui ne contient pas la version officielle et n’en est pas un ancêtre : le refus conseille git fetch --unshallow dans un clone superficiel, pas dans un clone complet [FIX-123 AC-13]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'feat/y')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', 'feat/y')
    writeFileSync(join(directory, 'app.js'), 'export const a = 1\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')
    git(directory, 'branch', 'feat/z')

    assertAdviceWhenShallow(directory, [['move', 'FEAT-1'], ['move', 'FEAT-1', 'feat/z']], /a divergé/)
  })

  it('refus qui ne repose pas sur un test d’ancêtre (cible égale à la branche par défaut) : aucun conseil git fetch --unshallow, même dans un clone superficiel [FIX-123 AC-13]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    markShallow(directory)

    const output = refusalOf(directory, 'move', 'FEAT-1', 'main')
    assert.match(output, /par défaut/)
    assert.doesNotMatch(output, /unshallow/)
  })

  it('chantier introuvable, sans remote : le refus de use ne conseille pas git fetch --unshallow, même dans un clone superficiel [FIX-123 AC-13]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    markShallow(directory)

    const output = refusalOf(directory, 'use', 'FEAT-9')
    assert.match(output, /FEAT-9 est introuvable/)
    assert.doesNotMatch(output, /unshallow/)
  })
})

describe('refusals that rest on an ancestry test, in a shallow clone, after the fetch of the remote', () => {
  it('use --here, branche officielle trouvée seulement après la récupération, HEAD qui ne la contient pas et n’en est pas un ancêtre : le refus conseille git fetch --unshallow [FIX-123 AC-13]', () => {
    const directory = clonedRepository()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'claude/session', 'main')
    writeFileSync(join(directory, 'app.js'), 'export const a = 1\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')
    onRemoteOnly(directory, 'feat/x')
    markShallow(directory)

    const output = refusalOf(directory, 'use', 'FEAT-1', '--here')
    assert.match(output, /ne contient pas la version officielle de FEAT-1/)
    assert.match(output, /git fetch --unshallow/)
    assert.ok(knowsRef(directory, 'origin/feat/x'), 'origin récupéré')
  })
})

describe('refusals that rest on an ancestry test, in a shallow clone, in companion mode', () => {
  it('compagnon, b et origin/b divergées dans le projet : le refus de use et de move conseille git fetch --unshallow quand le projet est superficiel, pas quand il est complet [FIX-123 AC-13]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    commit(world.project, 'feat: x, poussé')
    git(world.project, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(world.project, 'reset', '-q', '--hard', 'HEAD~1')
    commit(world.project, 'feat: x, local')
    git(world.project, 'switch', '-q', '-c', 'feat/y', 'main')

    const commands = [['use', 'FEAT-1'], ['use', 'FEAT-1', '--here'], ['move', 'FEAT-1']]
    for (const args of commands) {
      const output = refused(world, ...args).output
      assert.match(output, /diverg/, args.join(' '))
      assert.match(output, /ont divergé dans le projet/, args.join(' '))
      assert.doesNotMatch(output, /versions de/, args.join(' '))
      assert.doesNotMatch(output, /unshallow/, `${args.join(' ')} : clone complet`)
    }
    markShallow(world.project)
    for (const args of commands) {
      const output = refused(world, ...args).output
      assert.match(output, /diverg/, args.join(' '))
      assert.match(output, /ont divergé dans le projet/, args.join(' '))
      assert.doesNotMatch(output, /versions de/, args.join(' '))
      assert.match(output, /git fetch --unshallow/, `${args.join(' ')} : clone superficiel`)
    }
  })
})
