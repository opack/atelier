import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { commit, git, temporaryDirectory } from './helpers.mjs'
import { decisionsOf, decisionsPathOf, pointerOf, specOf, specPathOf } from './helpers-pointer.mjs'
import { currentOf, entriesOfToday } from './helpers-move.mjs'
import { actionsOf, companionWorld, KEY, ORIGIN, projectBranch, refused, runActions } from './helpers-pointer-companion.mjs'

// `atelier move` in companion mode (ADR 0016, ADR 0050): the official branch is the `branch:` of the companion; the
// tip of that branch and the branches to create, switch to or fast-forward are those of the project's repository;
// `move` writes `branch:` and decisions.md in the companion, the pointer in the project.

// A `move --json` expected to move FEAT-1 from `from` to the current branch of the project: only `branch:` changes in
// the spec of the companion, one entry of today in its decisions.md names both branches, the pointer of the project
// names FEAT-1, and nothing is written in the project's tree.
function assertMoved(world, run, { from, before }) {
  const { companion, project } = world
  const to = currentOf(project)
  assert.equal(run.status, 0, run.output)
  const result = JSON.parse(run.stdout)
  assert.equal(result.actions, undefined, 'aucune action git')
  assert.equal(result.branch, to)
  assert.equal(result.spec?.path, specPathOf(companion, 'FEAT-1'), 'spec du compagnon à commiter')
  assert.equal(result.decisions?.path, decisionsPathOf(companion, 'FEAT-1'), 'decisions.md du compagnon à commiter')
  assert.equal(specOf(companion, 'FEAT-1'), before.replace(`branch: ${from}`, `branch: ${to}`), 'seule la ligne branch: change')
  const entries = entriesOfToday(decisionsOf(companion, 'FEAT-1') ?? '')
  assert.equal(entries.length, 1, decisionsOf(companion, 'FEAT-1') ?? 'decisions.md absent du compagnon')
  assert.ok(entries[0].includes(from), `ancienne branche ${from} absente de l’entrée :\n${entries[0]}`)
  assert.ok(entries[0].includes(to), `nouvelle branche ${to} absente de l’entrée :\n${entries[0]}`)
  assert.deepEqual(JSON.parse(pointerOf(project)), { [to]: 'FEAT-1' })
  assert.equal(git(project, 'status', '--porcelain', '--untracked-files=all').trim(), '', 'rien n’est écrit dans le projet')
  return entries[0]
}

describe('atelier move in companion mode: the branch lives in the project, the documents in the companion', () => {
  it('cible absente du projet : rend la création de t dans le projet depuis la branche déclarée ; une fois sur t, move écrit branch: t et l’entrée de decisions.md dans le compagnon [FEAT-119 AC-28]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', 'main')

    const { result } = actionsOf(world, 'move', 'FEAT-1', 'feat/t')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '--no-track', '-c', 'feat/t', 'feat/x']] })

    runActions(world.project, result.actions)
    const before = specOf(world.companion, 'FEAT-1')
    const run = world.run('move', 'FEAT-1', '--reason', 'un nom de branche plus clair', '--json')
    const entry = assertMoved(world, run, { from: 'feat/x', before })
    assert.match(entry, /un nom de branche plus clair/)
  })

  it('pointe de la branche déclarée : origin/b quand b locale est en retard, pour la création comme pour l’avance rapide ; refus quand b et origin/b ont divergé [FEAT-119 AC-28]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    commit(world.project, 'feat: x, poussé')
    git(world.project, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(world.project, 'reset', '-q', '--hard', 'HEAD~1')
    git(world.project, 'switch', '-q', 'main')

    const created = actionsOf(world, 'move', 'FEAT-1', 'feat/t')
    assert.deepEqual(created.result, { id: 'FEAT-1', actions: [['switch', '--no-track', '-c', 'feat/t', 'origin/feat/x']] })

    git(world.project, 'switch', '-q', '-c', 'feat/y', 'main')
    const forwarded = actionsOf(world, 'move', 'FEAT-1')
    assert.deepEqual(forwarded.result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'origin/feat/x']] })

    git(world.project, 'switch', '-q', 'feat/x')
    commit(world.project, 'feat: x, local')
    git(world.project, 'switch', '-q', 'main')
    assert.match(refused(world, 'move', 'FEAT-1', 'feat/t').output, /diverg/)
    git(world.project, 'switch', '-q', 'feat/y')
    assert.match(refused(world, 'move', 'FEAT-1').output, /diverg/)
  })

  it('pointe de la branche déclarée : b quand b locale est en avance sur origin/b, pour la création comme pour l’avance rapide [FEAT-119 AC-28]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    commit(world.project, 'feat: x, pas encore poussé')
    git(world.project, 'switch', '-q', 'main')

    const created = actionsOf(world, 'move', 'FEAT-1', 'feat/t')
    assert.deepEqual(created.result, { id: 'FEAT-1', actions: [['switch', '--no-track', '-c', 'feat/t', 'feat/x']] })

    git(world.project, 'switch', '-q', '-c', 'feat/y', 'main')
    const forwarded = actionsOf(world, 'move', 'FEAT-1')
    assert.deepEqual(forwarded.result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'feat/x']] })
  })

  it('branche courante du projet qui ne contient pas la pointe de la branche déclarée : refus si elle a divergé ; avance rapide si elle en est ancêtre, puis déplacement [FEAT-119 AC-28]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')

    projectBranch(world.project, 'feat/z', 'main')
    assert.match(refused(world, 'move', 'FEAT-1').output, /feat\/x/)

    git(world.project, 'switch', '-q', '-c', 'feat/y', 'main')
    const { result } = actionsOf(world, 'move', 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['merge', '--ff-only', 'feat/x']] })

    runActions(world.project, result.actions)
    const before = specOf(world.companion, 'FEAT-1')
    assertMoved(world, world.run('move', 'FEAT-1', '--json'), { from: 'feat/x', before })
  })

  it('branche déclarée absente du projet (introuvable) : move X t refusé pour une cible absente du projet, bascule seule pour une cible existante, déplacement depuis la branche courante [FEAT-119 AC-25, AC-28]', () => {
    const world = companionWorld({ declared: 'feat/disparue' })
    projectBranch(world.project, 'feat/y')

    // From a branch of the project, not the default one: refused because there is no official branch to create t
    // from, not because t would not carry X (t is absent: the documents are not in the code).
    const absent = refused(world, 'move', 'FEAT-1', 'feat/t')
    assert.match(absent.output, /feat\/t/)
    assert.match(absent.output, /feat\/disparue/)
    assert.doesNotMatch(absent.output, /ne porte pas/)

    git(world.project, 'switch', '-q', 'main')
    const { result } = actionsOf(world, 'move', 'FEAT-1', 'feat/y')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/y']] })

    runActions(world.project, result.actions)
    const before = specOf(world.companion, 'FEAT-1')
    assertMoved(world, world.run('move', 'FEAT-1', '--json'), { from: 'feat/disparue', before })
  })

  it('branche déclarée seulement sur une ref distante que la règle du remote écarte (aucun remote désigné, ou un autre que celui qu’elle désigne) : move X depuis une branche de travail et move X t, t absente ou existante, refusés en citant la ref écartée et la commande qui fait suivre b à cette ref, sans proposer move [FEAT-119 AC-25, AC-28]', () => {
    const discardedOnly = [
      // Two remotes, neither origin nor tracked: the rule designates none.
      { remotes: { upstream: `https://${KEY}.git`, fork: temporaryDirectory('atelier-fork-') }, ref: 'upstream/feat/x' },
      // origin is the remote of the rule: fork/feat/x is not a ref of feat/x.
      { remotes: { ...ORIGIN, fork: temporaryDirectory('atelier-fork-') }, ref: 'fork/feat/x' },
    ]
    for (const { remotes, ref } of discardedOnly) {
      const world = companionWorld({ remotes })
      projectBranch(world.project, 'feat/x')
      git(world.project, 'update-ref', `refs/remotes/${ref}`, 'HEAD')
      projectBranch(world.project, 'feat/y', 'main')
      git(world.project, 'switch', '-q', '-c', 'claude/session', 'main')
      git(world.project, 'branch', '-q', '-D', 'feat/x')
      const track = new RegExp(`git branch --track feat/x ${ref}`)

      const here = refused(world, 'move', 'FEAT-1')
      assert.match(here.output, /FEAT-1/)
      assert.match(here.output, track, ref)
      assert.doesNotMatch(here.output, /atelier:move/)

      const absent = refused(world, 'move', 'FEAT-1', 'feat/t')
      assert.match(absent.output, /FEAT-1/)
      assert.match(absent.output, track, ref)
      assert.doesNotMatch(absent.output, /atelier:move/)

      const existing = refused(world, 'move', 'FEAT-1', 'feat/y')
      assert.match(existing.output, /FEAT-1/)
      assert.match(existing.output, track, ref)
      assert.doesNotMatch(existing.output, /atelier:move/)
    }
  })

  it('b et origin/b divergés : le refus de move, pour la création de t comme pour l’avance rapide, nomme les deux branches du projet et leur divergence, sans parler de versions du chantier [FEAT-119 AC-28]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    commit(world.project, 'feat: x, poussé')
    git(world.project, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(world.project, 'reset', '-q', '--hard', 'HEAD~1')
    commit(world.project, 'feat: x, local')
    git(world.project, 'switch', '-q', 'main')

    const created = refused(world, 'move', 'FEAT-1', 'feat/t')
    git(world.project, 'switch', '-q', '-c', 'feat/y', 'main')
    const forwarded = refused(world, 'move', 'FEAT-1')
    for (const run of [created, forwarded]) {
      assert.match(run.output, /(?<!\/)feat\/x\b/, 'la branche locale du projet')
      assert.match(run.output, /origin\/feat\/x/, 'sa ref distante')
      assert.match(run.output, /diverg/)
      assert.doesNotMatch(run.output, /versions de/)
    }
  })

  it('ancienne branche encore présente dans le projet après un move : l’avertissement et l’entrée de decisions.md du compagnon disent qu’elle existe encore dans le projet, sans « périmé » ni /atelier:branches [FEAT-119 AC-28]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', '-c', 'feat/y')
    const before = specOf(world.companion, 'FEAT-1')

    const run = world.run('move', 'FEAT-1', '--reason', 'un nom plus clair', '--json')
    const entry = assertMoved(world, run, { from: 'feat/x', before })
    for (const [text, what] of [[run.stderr, 'avertissement'], [entry, 'entrée de decisions.md']]) {
      assert.doesNotMatch(text, /périmé|atelier:branches/, what)
      const lines = text.split('\n').filter((line) => /feat\/x/.test(line) && /existe encore/.test(line) && /projet/.test(line))
      assert.ok(lines.length > 0, `${what} : aucune ligne qui dit que feat/x existe encore dans le projet :\n${text}`)
    }
  })

  it('branche déclarée absente du projet : après un move depuis une branche de travail, ni l’avertissement ni l’entrée de decisions.md ne disent que l’ancienne branche existe encore [FEAT-119 AC-25, AC-28]', () => {
    const world = companionWorld({ declared: 'feat/disparue' })
    projectBranch(world.project, 'feat/y')
    const before = specOf(world.companion, 'FEAT-1')

    const run = world.run('move', 'FEAT-1', '--reason', 'branche disparue', '--json')
    const entry = assertMoved(world, run, { from: 'feat/disparue', before })
    assert.doesNotMatch(run.stderr, /existe encore/)
    assert.doesNotMatch(entry, /existe encore/)
  })

  it('identifiant absent du compagnon : refuse en nommant l’identifiant et le compagnon, sans conseiller git fetch ni parler des branches connues [FEAT-119 AC-28]', () => {
    const world = companionWorld()
    projectBranch(world.project, 'feat/x')
    git(world.project, 'switch', '-q', '-c', 'feat/y')

    for (const run of [refused(world, 'move', 'FEAT-9'), refused(world, 'move', 'FEAT-9', 'feat/t')]) {
      assert.match(run.output, /FEAT-9/)
      assert.match(run.output, /compagnon/)
      assert.doesNotMatch(run.output, /fetch/)
      assert.doesNotMatch(run.output, /branches connues/)
    }
  })
})
