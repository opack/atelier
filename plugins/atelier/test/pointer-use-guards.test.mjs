import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierRun, commit, git, makeRepository, temporaryDirectory, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'

// Refusals and guards of `atelier use` when the official branch is elsewhere (FEAT-119, slice 2): a refusal
// exits non-zero and writes nothing; a warning goes to the standard error and leaves the actions unchanged.

const use = (directory, ...args) => atelierRun(directory, 'use', ...args)

const pointerOf = (directory) => {
  const path = join(directory, '.atelier', 'pointer.json')
  return existsSync(path) ? readFileSync(path, 'utf8') : null
}
const specPathOf = (directory, id) => join(workItemDirectoryOf(directory, id), 'spec.md')

// A repository on `main` whose remote `origin` is itself, `origin/main` known.
function repositoryWithOrigin() {
  const directory = makeRepository('main')
  git(directory, 'remote', 'add', 'origin', directory)
  git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
  return directory
}

// Creates `branch` from `from` with the `specs` committed on it (declaring `branch` unless they set it),
// and leaves it checked out.
function branchWith(directory, branch, specs, from = 'main') {
  git(directory, 'switch', '-q', '-c', branch, from)
  specs.forEach((spec) => writeWorkItem(directory, spec))
  git(directory, 'add', '-A')
  commit(directory, `docs(work-items): specs on ${branch}`)
}

// Commits a change of the folder of work item `id` (a note file) on the current branch.
function touchWorkItem(directory, id, text = 'note\n') {
  writeFileSync(join(workItemDirectoryOf(directory, id), 'notes.md'), text)
  git(directory, 'add', '-A')
  commit(directory, `docs(work-items): [${id}] notes`)
}

// A `use` expected to be refused: non-zero exit, no actions given, pointer and spec unchanged.
function assertRefused(directory, id, run, { pointer = null, spec = null } = {}) {
  assert.notEqual(run.status, 0, run.output)
  assert.doesNotMatch(run.stdout, /actions/)
  assert.doesNotMatch(run.output, /TypeError|Cannot read|undefined/)
  assert.equal(pointerOf(directory), pointer, 'pointeur intact')
  const path = specPathOf(directory, id)
  assert.equal(existsSync(path) ? readFileSync(path, 'utf8') : null, spec, 'spec intacte')
}

// A `use --json` expected to give actions: exit 0, nothing written; → the parsed output.
function actionsOf(directory, id) {
  const run = use(directory, id, '--json')
  assert.equal(run.status, 0, run.output)
  assert.equal(pointerOf(directory), null, 'pointeur intact')
  return { result: JSON.parse(run.stdout), stderr: run.stderr }
}

describe('atelier use: official branch only on a remote', () => {
  it('b seulement sur le remote de la règle : rend la création de b qui suit r/b [FEAT-119 AC-3]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    git(directory, 'branch', '-D', 'feat/x')

    const { result } = actionsOf(directory, 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', '-c', 'feat/x', '--track', 'origin/feat/x']] })
  })

  it('b existe en local sans X et r/b porte X : rend la bascule sur b, pas sa création [FEAT-119 AC-3, AC-6]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    git(directory, 'branch', '-f', 'feat/x', 'main')

    const { result, stderr } = actionsOf(directory, 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
    assert.match(stderr, /atelier : .*en retard.*origin\/feat\/x/)
  })

  it('refuse quand la règle du remote ne désigne aucun remote, ou quand b n’existe que sur un remote qu’elle ne désigne pas [FEAT-119 AC-3]', () => {
    // Two remotes without origin nor tracking: the rule designates none.
    const unchosen = makeRepository('main')
    git(unchosen, 'remote', 'add', 'a', unchosen)
    git(unchosen, 'remote', 'add', 'b', unchosen)
    branchWith(unchosen, 'feat/x', [{ id: 'FEAT-1' }])
    git(unchosen, 'update-ref', 'refs/remotes/a/feat/x', 'HEAD')
    git(unchosen, 'switch', '-q', '-c', 'autre', 'main')
    git(unchosen, 'branch', '-D', 'feat/x')
    const refused = use(unchosen, 'FEAT-1', '--json')
    assertRefused(unchosen, 'FEAT-1', refused)
    assert.match(refused.output, /atelier : .*FEAT-1/)

    // origin is the remote of the rule: upstream/feat/x is not a ref of feat/x.
    const other = repositoryWithOrigin()
    git(other, 'remote', 'add', 'upstream', other)
    branchWith(other, 'feat/x', [{ id: 'FEAT-1' }])
    git(other, 'update-ref', 'refs/remotes/upstream/feat/x', 'HEAD')
    git(other, 'switch', '-q', '-c', 'autre', 'main')
    git(other, 'branch', '-D', 'feat/x')
    const ignored = use(other, 'FEAT-1', '--json')
    assertRefused(other, 'FEAT-1', ignored)
    assert.match(ignored.output, /atelier : .*FEAT-1/)
  })

  it('X seulement sur des refs que la règle du remote écarte : le refus les cite, sans liste vide [FEAT-119 AC-3, AC-10]', () => {
    const unchosen = makeRepository('main')
    git(unchosen, 'remote', 'add', 'a', unchosen)
    git(unchosen, 'remote', 'add', 'b', unchosen)
    branchWith(unchosen, 'feat/x', [{ id: 'FEAT-1' }])
    git(unchosen, 'update-ref', 'refs/remotes/a/feat/x', 'HEAD')
    git(unchosen, 'switch', '-q', '-c', 'autre', 'main')
    git(unchosen, 'branch', '-D', 'feat/x')
    const refused = use(unchosen, 'FEAT-1', '--json')
    assertRefused(unchosen, 'FEAT-1', refused)
    assert.match(refused.output, /a\/feat\/x/)
    assert.match(refused.output, /\bremote\b/)
    assert.doesNotMatch(refused.output, /: \./)

    const other = repositoryWithOrigin()
    git(other, 'remote', 'add', 'upstream', other)
    branchWith(other, 'feat/x', [{ id: 'FEAT-1' }])
    git(other, 'update-ref', 'refs/remotes/upstream/feat/x', 'HEAD')
    git(other, 'switch', '-q', '-c', 'autre', 'main')
    git(other, 'branch', '-D', 'feat/x')
    const ignored = use(other, 'FEAT-1', '--json')
    assertRefused(other, 'FEAT-1', ignored)
    assert.match(ignored.output, /upstream\/feat\/x/)
    assert.match(ignored.output, /\bremote\b/)
    assert.doesNotMatch(ignored.output, /: \./)
  })
})

describe('atelier use: a switch needs a clean tree', () => {
  it('refuse la bascule en citant les fichiers modifiés ou non suivis ; un fichier ignoré ne compte pas [FEAT-119 AC-5]', () => {
    const directory = makeRepository('main')
    writeFileSync(join(directory, 'app.js'), 'export const a = 1\n')
    writeFileSync(join(directory, '.gitignore'), 'build/\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    writeFileSync(join(directory, 'app.js'), 'export const a = 2\n')
    writeFileSync(join(directory, 'brouillon.txt'), 'idée\n')
    const refused = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', refused)
    assert.match(refused.output, /app\.js/)
    assert.match(refused.output, /brouillon\.txt/)

    git(directory, 'checkout', '--', 'app.js')
    git(directory, 'clean', '-fq')
    // A document of another work item is a file like any other: it alone blocks the switch.
    mkdirSync(join(directory, 'docs', 'work-items'), { recursive: true })
    writeFileSync(join(directory, 'docs', 'work-items', 'brouillon.md'), 'idée\n')
    const documents = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', documents)
    assert.match(documents.output, /docs\/work-items\/brouillon\.md/)
    git(directory, 'clean', '-fdq')
    writeFileSync(join(directory, '.git', 'info', 'exclude'), 'local.log\n', { flag: 'a' })
    writeFileSync(join(directory, 'local.log'), 'trace\n')
    mkdirSync(join(directory, 'build'))
    writeFileSync(join(directory, 'build', 'out.js'), '\n')
    const { result } = actionsOf(directory, 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
  })
})

describe('atelier use: local branch behind its remote', () => {
  it('b locale en retard sur r/b (commit hors de X, puis version de X plus récente) : bascule sur b avec un avertissement qui nomme le retard, sans fast-forward [FEAT-119 AC-6]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    writeFileSync(join(directory, 'app.js'), 'export const a = 1\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const outside = actionsOf(directory, 'FEAT-1')
    assert.deepEqual(outside.result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
    assert.match(outside.stderr, /atelier : .*feat\/x.*en retard.*origin\/feat\/x/)

    git(directory, 'switch', '-q', 'feat/x')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    git(directory, 'switch', '-q', 'autre')

    const version = actionsOf(directory, 'FEAT-1')
    assert.deepEqual(version.result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
    assert.match(version.stderr, /atelier : .*feat\/x.*en retard.*origin\/feat\/x/)
  })

  it('b locale à jour : aucun avertissement de retard [FEAT-119 AC-6]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const { result, stderr } = actionsOf(directory, 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
    assert.doesNotMatch(stderr, /retard/)
  })
})

describe('atelier use: refusals of the official branch', () => {
  it('versions de X sur b et sur r/b divergentes : refuse en nommant la divergence et en proposant de fusionner r/b dans b [FEAT-119 AC-7]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    touchWorkItem(directory, 'FEAT-1', 'distante\n')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    touchWorkItem(directory, 'FEAT-1', 'locale\n')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const run = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', run)
    assert.match(run.output, /diverg/)
    assert.match(run.output, /fusionne origin\/feat\/x dans feat\/x/i)
  })

  it('pointes de b et r/b divergentes mais même version de X : pas de divergence, la bascule est rendue [FEAT-119 AC-7]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    writeFileSync(join(directory, 'distant.js'), '\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: distant')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    writeFileSync(join(directory, 'local.js'), '\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: local')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const { result, stderr } = actionsOf(directory, 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
    assert.doesNotMatch(stderr, /diverg/)
  })

  it('branche officielle extraite dans un autre worktree : refuse en donnant le chemin de ce worktree [FEAT-119 AC-8]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    const parent = temporaryDirectory('atelier-worktree-')
    git(directory, 'worktree', 'add', '-q', join(parent, 'wt'), 'feat/x')

    const run = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', run)
    assert.match(run.output.replaceAll('\\', '/'), new RegExp(`${basename(parent)}/wt`))
  })

  it('branche officielle ambiguë : refuse en listant les candidates, propose de fusionner ou /atelier:branches, sans orienter vers move [FEAT-119 AC-9]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/a', [{ id: 'FEAT-1' }])
    branchWith(directory, 'feat/b', [{ id: 'FEAT-1' }], 'main')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const run = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', run)
    assert.match(run.output, /feat\/a/)
    assert.match(run.output, /feat\/b/)
    assert.match(run.output, /[Ff]usionne/)
    assert.match(run.output, /\/atelier:branches/)
    assert.doesNotMatch(run.output, /move/)
  })

  it('branche officielle introuvable (branche déclarée supprimée, ou X seulement sur des branches qui ne se déclarent pas) : refuse en listant les branches où X existe et propose move [FEAT-119 AC-10]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/a', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }])
    branchWith(directory, 'feat/b', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }], 'main')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const elsewhere = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', elsewhere)
    assert.match(elsewhere.output, /introuvable/)
    assert.match(elsewhere.output, /feat\/a/)
    assert.match(elsewhere.output, /feat\/b/)
    assert.match(elsewhere.output, /move FEAT-1/)

    // From a branch that holds X with a non-empty `branch:` naming another branch: the same refusal.
    git(directory, 'switch', '-q', 'feat/a')
    const spec = readFileSync(specPathOf(directory, 'FEAT-1'), 'utf8')
    const here = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', here, { spec })
    assert.match(here.output, /feat\/b/)
    assert.match(here.output, /move FEAT-1/)
  })

  it('identifiant introuvable dans l’arbre courant et dans toutes les branches connues : refuse en le disant et en suggérant git fetch [FEAT-119 AC-12]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const run = use(directory, 'FEAT-404', '--json')
    assertRefused(directory, 'FEAT-404', run)
    assert.match(run.output, /FEAT-404/)
    assert.match(run.output, /introuvable/)
    assert.match(run.output, /git fetch/)
  })
})

describe('atelier use: work item closed in its official version', () => {
  it('X absent de l’arbre courant et clos dans sa version officielle : bascule avec un avertissement, puis refus une fois sur la branche [FEAT-119 AC-13]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1', status: 'done' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const { result, stderr } = actionsOf(directory, 'FEAT-1')
    assert.deepEqual(result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
    assert.match(stderr, /atelier : .*FEAT-1.*clos/)

    git(directory, 'switch', '-q', 'feat/x')
    const spec = readFileSync(specPathOf(directory, 'FEAT-1'), 'utf8')
    const refused = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', refused, { spec })
    assert.match(refused.output, /clos/)
  })

  it('le statut lu est celui de la version officielle, pas d’une autre branche qui porte X [FEAT-119 AC-13]', () => {
    // feat/a sorts before feat/x and holds a version of X that declares feat/x (not itself).
    const closedOfficial = makeRepository('main')
    branchWith(closedOfficial, 'feat/x', [{ id: 'FEAT-1', status: 'done' }])
    branchWith(closedOfficial, 'feat/a', [{ id: 'FEAT-1', relations: { branch: 'feat/x' } }], 'main')
    git(closedOfficial, 'switch', '-q', '-c', 'autre', 'main')
    const closed = actionsOf(closedOfficial, 'FEAT-1')
    assert.deepEqual(closed.result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
    assert.match(closed.stderr, /atelier : .*FEAT-1.*clos/)

    const openOfficial = makeRepository('main')
    branchWith(openOfficial, 'feat/x', [{ id: 'FEAT-1' }])
    branchWith(openOfficial, 'feat/a', [{ id: 'FEAT-1', status: 'done', relations: { branch: 'feat/x' } }], 'main')
    git(openOfficial, 'switch', '-q', '-c', 'autre', 'main')
    const open = actionsOf(openOfficial, 'FEAT-1')
    assert.deepEqual(open.result, { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
    assert.doesNotMatch(open.stderr, /clos/)
  })
})

describe('atelier use: the current branch behind its remote', () => {
  it('X absent de l’arbre courant mais déclaré sur origin/<branche courante> : refus propre, rien n’est écrit [FEAT-119 AC-32]', () => {
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'origin', directory)
    git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')

    const run = use(directory, 'FEAT-1', '--json')
    assert.notEqual(run.status, 0, run.output)
    assert.match(run.output, /atelier : .*FEAT-1/)
    assert.doesNotMatch(run.output, /TypeError|Cannot read|undefined/)
    assert.doesNotMatch(run.stdout, /actions/)
    assert.equal(pointerOf(directory), null, 'pointeur intact')
  })

  it('branche officielle égale à la branche courante, version officielle portée seulement par r/b : refuse en proposant de fusionner r/b dans b, X absent ou présent dans l’arbre [FEAT-119 AC-32]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')

    const absent = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', absent)
    assert.match(absent.output, /fusionne origin\/feat\/x dans feat\/x/i)

    git(directory, 'reset', '-q', '--hard', 'origin/feat/x')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    const spec = readFileSync(specPathOf(directory, 'FEAT-1'), 'utf8')
    const present = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', present, { spec })
    assert.match(present.output, /fusionne origin\/feat\/x dans feat\/x/i)
  })

  it('b en retard sur r/b d’un commit hors de X : b contient la version officielle, X est rattaché [FEAT-119 AC-32]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    writeFileSync(join(directory, 'app.js'), '\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')

    const run = use(directory, 'FEAT-1', '--json')
    assert.equal(run.status, 0, run.output)
    assert.doesNotMatch(run.output, /[Ff]usionne/)
    assert.equal(JSON.parse(run.stdout).actions, undefined)
    assert.deepEqual(JSON.parse(pointerOf(directory)), { 'feat/x': 'FEAT-1' })
  })
})
