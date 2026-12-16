import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { describe, it } from 'node:test'
import { commit, decisionsOf, decisionsPathOf, git, headOf, pointerOf, specOf, specPathOf, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { clientRepository, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { currentOf, entriesOfToday } from './helpers-move.mjs'

// `atelier use`, `use --here` and `move` in companion mode (ADR 0016, ADR 0050): the official branch of a work item
// is the `branch:` of its only version, the one of the companion's current tree; the branches exist, are switched to
// and are created in the project's repository; `--here` never fast-forwards (the documents are not in the code);
// `move` writes `branch:` and decisions.md in the companion, the pointer in the project.

const KEY = 'github.com/client/app'
const ORIGIN = { origin: `https://${KEY}.git` }

// A companion holding FEAT-1 that declares `declared` (committed on its main), registered for a project on main with
// the given `remotes` (`origin/main` known when origin is one of them). → { configDir, companion, project, run }.
function companionWorld({ declared = 'feat/x', remotes = ORIGIN } = {}) {
  const configDir = configDirectory()
  const companion = companionRepository([])
  writeWorkItem(companion, { id: 'FEAT-1', tdd: 'yes', relations: { branch: declared } })
  git(companion, 'add', '-A')
  commit(companion, 'docs(work-items): [FEAT-1] spec')
  const project = clientRepository(remotes)
  if ('origin' in remotes) git(project, 'update-ref', 'refs/remotes/origin/main', 'main')
  writeRegistry(configDir, { [KEY]: companion })
  return { configDir, companion, project, run: (...args) => inClient(project, configDir, ...args) }
}

// Creates `branch` in the project from `from` with one code commit on it, and leaves it checked out.
function projectBranch(project, branch, from = 'main') {
  git(project, 'switch', '-q', '-c', branch, from)
  writeFileSync(join(project, `${branch.replaceAll('/', '-')}.js`), `// ${branch}\n`)
  git(project, 'add', '-A')
  commit(project, `feat: ${branch}`)
}

// What a refused command or a command that only gives actions must leave untouched: the pointer and HEAD of the
// project, its current branch, the spec and decisions.md of FEAT-1 in the companion.
function stateOf({ companion, project }) {
  return { pointer: pointerOf(project), head: headOf(project), branch: currentOf(project), spec: specOf(companion, 'FEAT-1'), decisions: decisionsOf(companion, 'FEAT-1') }
}

// `atelier <args> --json` expected to give git actions only: exit 0, nothing written nor switched; → parsed output.
function actionsOf(world, ...args) {
  const before = stateOf(world)
  const run = world.run(...args, '--json')
  assert.equal(run.status, 0, run.output)
  assert.deepEqual(stateOf(world), before, 'rien n’est écrit, aucune action lancée par la CLI')
  return { result: JSON.parse(run.stdout), stderr: run.stderr }
}

// `atelier <args> --json` expected to be refused: non-zero exit, a message of atelier, no git action given, nothing
// written nor switched; → the run.
function refused(world, ...args) {
  const before = stateOf(world)
  const run = world.run(...args, '--json')
  assert.notEqual(run.status, 0, run.output)
  assert.match(run.output, /atelier : /)
  assert.doesNotMatch(run.stdout, /actions|switch|--ff-only/)
  assert.doesNotMatch(run.output, /TypeError|Cannot read|undefined/)
  assert.deepEqual(stateOf(world), before, 'rien n’est écrit ni basculé')
  return run
}

// Runs the git actions given by the command in the project, in order.
function runActions(project, actions) {
  actions.forEach((action) => git(project, ...action))
}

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
})
