import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { describe, it } from 'node:test'
import { commit, git, headOf, temporaryDirectory } from './helpers.mjs'
import { pointerOf, specOf, specPathOf } from './helpers-pointer.mjs'
import { currentOf } from './helpers-move.mjs'
import { actionsOf, companionWorld, KEY, ORIGIN, projectBranch, refused, runActions } from './helpers-pointer-companion.mjs'

// `atelier use`, `use --here` and `move` in companion mode (ADR 0016, ADR 0050): the official branch of a work item
// is the `branch:` of its only version, the one of the companion's current tree; the branches exist, are switched to
// and are created in the project's repository; `--here` never fast-forwards (the documents are not in the code);
// `move` writes `branch:` and decisions.md in the companion, the pointer in the project.

// A `use --json` (or `use --here --json`) expected to attach FEAT-1 to the current branch of the project: no action,
// the spec of the companion unchanged, the pointer of the project naming FEAT-1 for that branch.
function assertAttached(world, run, spec) {
  assert.equal(run.status, 0, run.output)
  const result = JSON.parse(run.stdout)
  const branch = currentOf(world.project)
  assert.equal(result.actions, undefined, 'aucune action git')
  assert.equal(result.id, 'FEAT-1')
  assert.equal(result.branch, branch)
  assert.equal(result.spec?.path, specPathOf(world.companion, 'FEAT-1'), 'la spec du compagnon')
  assert.equal(specOf(world.companion, 'FEAT-1'), spec, 'spec non modifiée')
  assert.equal(JSON.parse(pointerOf(world.project))[branch], 'FEAT-1')
}

// Makes `feat/x` (local) and `origin/feat/x` of the project diverge, one code commit each from a common one, and leaves
// `feat/x` checked out.
function divergedDeclared(project) {
  projectBranch(project, 'feat/x')
  commit(project, 'feat: x, poussé')
  git(project, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
  git(project, 'reset', '-q', '--hard', 'HEAD~1')
  commit(project, 'feat: x, local')
}

// A refusal on the divergence of `feat/x` and `origin/feat/x`: it names both branches of the project and their
// divergence, not versions of the work item.
function assertDivergedRefusal(run) {
  assert.match(run.output, /(?<!\/)feat\/x\b/, 'la branche locale du projet')
  assert.match(run.output, /origin\/feat\/x/, 'sa ref distante')
  assert.match(run.output, /diverg/)
  assert.match(run.output, /fusionn|merge/i, 'le remède')
  assert.doesNotMatch(run.output, /versions de/)
}

describe('atelier use in companion mode: switch to the declared branch in the project', () => {
  it('branch: du compagnon qui nomme une branche locale du projet : rend la bascule dans le projet sans rien écrire, puis rattache X une fois dessus sans toucher à la spec [FEAT-119 AC-26]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')
    const spec = specOf(world.companion, 'FEAT-1')

    const { result } = actionsOf(world, 'use', 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })

    runActions(world.project, result.actions)
    assertAttached(world, world.run('use', 'FEAT-1', '--json'), spec)
    assert.deepEqual(JSON.parse(pointerOf(world.project)), { 'feat/x': 'FEAT-1' })
  })

  it('branche déclarée seulement sur le remote du projet : rend la création de la branche qui suit origin/b [FEAT-119 AC-26]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')
    git(world.project, 'branch', '-q', '-D', 'feat/x')

    const { result } = actionsOf(world, 'use', 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '-c', 'feat/x', '--track', 'origin/feat/x']] })
  })

  it('refuse quand la règle du remote du projet ne désigne aucun remote, ou quand la branche déclarée n’existe que sur un remote qu’elle ne désigne pas, en citant la ref écartée et la commande qui fait suivre b à cette ref [FEAT-119 AC-26]', () => {
    // Two remotes, neither origin nor tracked: the rule designates none.
    const unchosen = companionWorld({ remotes: { upstream: `https://${KEY}.git`, fork: temporaryDirectory('atelier-fork-') } })
    projectBranch(unchosen.project, 'feat/x')
    git(unchosen.project, 'update-ref', 'refs/remotes/upstream/feat/x', 'HEAD')
    git(unchosen.project, 'switch', '-q', '-c', 'claude/session', 'main')
    git(unchosen.project, 'branch', '-q', '-D', 'feat/x')
    const refusedUnchosen = refused(unchosen, 'use', 'FEAT-1')
    assert.match(refusedUnchosen.output, /FEAT-1/)
    assert.match(refusedUnchosen.output, /upstream\/feat\/x/)
    assert.match(refusedUnchosen.output, /git branch --track feat\/x upstream\/feat\/x/)

    // origin is the remote of the rule: fork/feat/x is not a ref of feat/x.
    const ignored = companionWorld({ remotes: { ...ORIGIN, fork: temporaryDirectory('atelier-fork-') } })
    projectBranch(ignored.project, 'feat/x')
    git(ignored.project, 'update-ref', 'refs/remotes/fork/feat/x', 'HEAD')
    git(ignored.project, 'switch', '-q', '-c', 'claude/session', 'main')
    git(ignored.project, 'branch', '-q', '-D', 'feat/x')
    const refusedIgnored = refused(ignored, 'use', 'FEAT-1')
    assert.match(refusedIgnored.output, /FEAT-1/)
    assert.match(refusedIgnored.output, /fork\/feat\/x/)
    assert.match(refusedIgnored.output, /git branch --track feat\/x fork\/feat\/x/)
  })

  it('projet dont l’arbre n’est pas propre : refuse la bascule en citant les fichiers modifiés ou non suivis du projet, puis la rend une fois l’arbre propre [FEAT-119 AC-26]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')
    writeFileSync(join(world.project, 'README.md'), '# Client modifié\n')
    writeFileSync(join(world.project, 'brouillon.txt'), 'idée\n')

    const run = refused(world, 'use', 'FEAT-1')
    assert.match(run.output, /README\.md/)
    assert.match(run.output, /brouillon\.txt/)

    git(world.project, 'checkout', '--', 'README.md')
    git(world.project, 'clean', '-fq')
    const { result } = actionsOf(world, 'use', 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
  })

  it('spec modifiée et fichier non suivi dans le compagnon : ne bloquent pas la bascule du projet et ne sont pas cités [FEAT-119 AC-26]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')
    writeFileSync(specPathOf(world.companion, 'FEAT-1'), `${specOf(world.companion, 'FEAT-1')}\nNote en cours.\n`)
    writeFileSync(join(world.companion, 'brouillon-compagnon.txt'), 'idée\n')

    const { result, stderr } = actionsOf(world, 'use', 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
    assert.doesNotMatch(stderr, /spec\.md|brouillon-compagnon/)
  })

  it('branche déclarée déjà extraite dans un autre worktree du projet : refuse en donnant le chemin de ce worktree [FEAT-119 AC-26]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')
    const parent = temporaryDirectory('atelier-worktree-')
    git(world.project, 'worktree', 'add', '-q', join(parent, 'wt'), 'feat/x')

    const run = refused(world, 'use', 'FEAT-1')
    assert.match(run.output.replaceAll('\\', '/'), new RegExp(`${basename(parent)}/wt`))
  })

  it('branche déclarée absente du projet, ni en local ni sur son remote : refuse et propose move X [FEAT-119 AC-26]', () => {
    const world = companionWorld({ declared: 'feat/disparue' })
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')

    const run = refused(world, 'use', 'FEAT-1')
    assert.match(run.output, /move FEAT-1/)
  })

  it('b et origin/b divergés dans le projet : refuse, depuis une autre branche comme sur b elle-même, en nommant les deux branches et leur divergence, rien n’est écrit [FEAT-119 AC-26]', () => {
    const world = companionWorld()
    divergedDeclared(world.project)

    assertDivergedRefusal(refused(world, 'use', 'FEAT-1'))

    git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')
    assertDivergedRefusal(refused(world, 'use', 'FEAT-1'))
  })

  it('identifiant absent du compagnon : refuse en nommant l’identifiant et le compagnon, sans conseiller git fetch ni parler des branches connues [FEAT-119 AC-26]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')

    for (const run of [refused(world, 'use', 'FEAT-9'), refused(world, 'use', 'FEAT-9', '--here')]) {
      assert.match(run.output, /FEAT-9/)
      assert.match(run.output, /compagnon/)
      assert.doesNotMatch(run.output, /fetch/)
      assert.doesNotMatch(run.output, /branches connues/)
    }
  })
})

describe('atelier use --here in companion mode: a fork without git action', () => {
  it('sur une branche du projet autre que la branche déclarée et que la branche par défaut : rattache X à cette branche, spec inchangée, sans action git, que la branche soit en retard sur la branche déclarée ou qu’elle en ait divergé [FEAT-119 AC-27]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    const spec = specOf(world.companion, 'FEAT-1')

    // Behind feat/x: outside a companion, `--here` would give `merge --ff-only`.
    git(world.project, 'switch', '-q', '-c', 'claude/retard', 'main')
    const behind = headOf(world.project)
    assertAttached(world, world.run('use', 'FEAT-1', '--here', '--json'), spec)
    assert.equal(headOf(world.project), behind, 'HEAD intacte')

    // Diverged from feat/x: outside a companion, `--here` would be refused.
    projectBranch(world.project, 'claude/session')
    const diverged = headOf(world.project)
    assertAttached(world, world.run('use', 'FEAT-1', '--here', '--json'), spec)
    assert.equal(headOf(world.project), diverged, 'HEAD intacte')
    assert.deepEqual(JSON.parse(pointerOf(world.project)), { 'claude/retard': 'FEAT-1', 'claude/session': 'FEAT-1' })
  })

  it('sur la branche par défaut du projet, autre que la branche déclarée : refus, rien n’est écrit [FEAT-119 AC-18, AC-27]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', 'main')

    assert.match(refused(world, 'use', 'FEAT-1', '--here').output, /\bmain\b/)
  })

  it('b et origin/b divergés dans le projet : use X --here refuse, sur b elle-même comme sur une branche de travail, en nommant les deux branches et leur divergence, rien n’est écrit [FEAT-119 AC-18, AC-27]', () => {
    const world = companionWorld()
    divergedDeclared(world.project)
    assertDivergedRefusal(refused(world, 'use', 'FEAT-1', '--here'))

    git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')
    assertDivergedRefusal(refused(world, 'use', 'FEAT-1', '--here'))
  })

  it('branche déclarée absente du projet (introuvable) : refus, rien n’est écrit [FEAT-119 AC-18, AC-27]', () => {
    const world = companionWorld({ declared: 'feat/disparue' })
    projectBranch(world.project, 'feat/y')

    const run = refused(world, 'use', 'FEAT-1', '--here')
    assert.match(run.output, /feat\/disparue/)
    assert.match(run.output, /introuvable/)
  })

  it('branch: vide dans le compagnon (branche officielle introuvable) : refus, spec intacte, rien n’est écrit [FEAT-119 AC-18, AC-27]', () => {
    const world = companionWorld({ declared: '' })
    projectBranch(world.project, 'feat/y')

    const run = refused(world, 'use', 'FEAT-1', '--here')
    assert.match(run.output, /FEAT-1/)
    assert.match(run.output, /introuvable/)
  })

  it('sur la branche déclarée elle-même, même la branche par défaut du projet, use X --here équivaut à use X [FEAT-119 AC-16, AC-18, AC-27]', () => {
    const onDeclared = [
      () => {
        const world = companionWorld()
        projectBranch(world.project, 'feat/x')
        return world
      },
      () => companionWorld({ declared: 'main' }),
    ]
    for (const build of onDeclared) {
      const here = build()
      const plain = build()
      const spec = specOf(here.companion, 'FEAT-1')

      const withHere = here.run('use', 'FEAT-1', '--here', '--json')
      assertAttached(here, withHere, spec)
      const without = plain.run('use', 'FEAT-1', '--json')
      assert.equal(without.status, 0, without.output)
      // The path of the spec differs between the two companions only.
      const relative = (run, world) => {
        const result = JSON.parse(run.stdout)
        assert.equal(result.spec?.path, specPathOf(world.companion, 'FEAT-1'))
        return { ...result, spec: { ...result.spec, path: null } }
      }
      assert.deepEqual(relative(withHere, here), relative(without, plain))
      assert.deepEqual(JSON.parse(pointerOf(here.project)), JSON.parse(pointerOf(plain.project)))
      assert.equal(withHere.stderr, without.stderr)
    }
  })
})
