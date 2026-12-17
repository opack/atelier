import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierRun, commit, git, makeRepository, pointTo, specData, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { assertRefused, branchWith, pointerOf, repositoryWithOrigin, specOf, specPathOf, touchWorkItem } from './helpers-pointer.mjs'

// `atelier use <ID> --here` (FEAT-119, slice 3): a fork, the work item becomes active on the current branch for
// this working copy only, `branch:` unchanged; a fast-forward of the current branch is given first when it does not
// hold the official version. An action or a refusal writes nothing.

const use = (directory, ...args) => atelierRun(directory, 'use', ...args)

// Commits a code file on the current branch (a commit that does not touch any work item).
function commitCode(directory, text = 'export const a = 1\n') {
  mkdirSync(join(directory, 'src'), { recursive: true })
  writeFileSync(join(directory, 'src', 'app.js'), text)
  git(directory, 'add', '-A')
  commit(directory, 'feat: app')
}

describe('atelier use --here: fork on the current branch', () => {
  it('HEAD contient la version officielle : X devient actif sur la branche courante, sans action git ni modification de la spec [FEAT-119 AC-16]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'fork')
    commitCode(directory)
    const before = specOf(directory, 'FEAT-1')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assert.equal(run.status, 0, run.output)
    const result = JSON.parse(run.stdout)
    assert.equal(result.id, 'FEAT-1')
    assert.equal(result.branch, 'fork')
    assert.equal(result.actions, undefined, 'aucune action git')
    assert.deepEqual(result.spec, { path: specPathOf(directory, 'FEAT-1'), commit: 'no', reason: 'unchanged' })
    assert.equal(specOf(directory, 'FEAT-1'), before, 'branch: inchangé')
    assert.deepEqual(JSON.parse(pointerOf(directory)), { fork: 'FEAT-1' })
    assert.equal(git(directory, 'rev-parse', '--abbrev-ref', 'HEAD').trim(), 'fork', 'aucune bascule')
  })

  it('garde les garde-fous en quittant un autre chantier actif de la branche : refus sur du code non commité, avertissement sur des tests figés sans revue [FEAT-119 AC-16]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    branchWith(directory, 'fork', [{ id: 'FEAT-2' }, { id: 'FEAT-3', tdd: 'yes', relations: { tests_commit: 'abc1234' } }], 'feat/x')
    commitCode(directory)
    const spec = specOf(directory, 'FEAT-1')

    pointTo(directory, 'FEAT-2')
    writeFileSync(join(directory, 'src', 'app.js'), 'export const a = 2\n')
    const pointer = pointerOf(directory)
    const refused = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', refused, { pointer, spec })
    assert.match(refused.output, /non commit/)
    assert.match(refused.output, /src\/app\.js/)

    git(directory, 'checkout', '--', 'src/app.js')
    pointTo(directory, 'FEAT-3')
    const warned = use(directory, 'FEAT-1', '--here', '--json')
    assert.equal(warned.status, 0, warned.output)
    assert.match(warned.stderr, /atelier : .*FEAT-3.*tests figés.*revue/)
    assert.equal(JSON.parse(warned.stdout).actions, undefined)
    assert.equal(JSON.parse(pointerOf(directory)).fork, 'FEAT-1')
    assert.equal(specOf(directory, 'FEAT-1'), spec, 'spec intacte')
  })

  it('fork qui a commité sur le dossier de X : HEAD contient toujours la version officielle, X devient actif sans action git [FEAT-119 AC-16]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'fork')
    touchWorkItem(directory, 'FEAT-1', 'décision du fork\n')
    const before = specOf(directory, 'FEAT-1')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assert.equal(run.status, 0, run.output)
    assert.equal(JSON.parse(run.stdout).actions, undefined, 'aucune action git')
    assert.equal(JSON.parse(run.stdout).branch, 'fork')
    assert.deepEqual(JSON.parse(pointerOf(directory)), { fork: 'FEAT-1' })
    assert.equal(specOf(directory, 'FEAT-1'), before, 'spec intacte')
  })

  it('sans action git, un arbre qui n’est pas propre n’empêche pas le fork : seuls les garde-fous du rattachement s’appliquent [FEAT-119 AC-16]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'fork')
    commitCode(directory)
    writeFileSync(join(directory, 'src', 'app.js'), 'export const a = 2\n')

    const alone = use(directory, 'FEAT-1', '--here', '--json')
    assert.equal(alone.status, 0, alone.output)
    assert.equal(JSON.parse(alone.stdout).actions, undefined)
    assert.deepEqual(JSON.parse(pointerOf(directory)), { fork: 'FEAT-1' })

    // Leaving another active work item with only a work item document modified: accepted.
    const leaving = makeRepository('main')
    branchWith(leaving, 'feat/x', [{ id: 'FEAT-1' }])
    branchWith(leaving, 'fork', [{ id: 'FEAT-2' }], 'feat/x')
    pointTo(leaving, 'FEAT-2')
    writeFileSync(join(workItemDirectoryOf(leaving, 'FEAT-2'), 'notes.md'), 'en cours\n')
    const left = use(leaving, 'FEAT-1', '--here', '--json')
    assert.equal(left.status, 0, left.output)
    assert.equal(JSON.parse(left.stdout).actions, undefined)
    assert.equal(JSON.parse(pointerOf(leaving)).fork, 'FEAT-1')
  })

  it('sur la branche officielle elle-même, use X --here équivaut à use X [FEAT-119 AC-16]', () => {
    const here = makeRepository('main')
    branchWith(here, 'feat/x', [{ id: 'FEAT-1' }])
    const plain = makeRepository('main')
    branchWith(plain, 'feat/x', [{ id: 'FEAT-1' }])

    const withHere = use(here, 'FEAT-1', '--here', '--json')
    const without = use(plain, 'FEAT-1', '--json')
    assert.equal(withHere.status, 0, withHere.output)
    assert.equal(without.status, 0, without.output)
    // The spec path differs between the two repositories only.
    const relative = (run, directory) => {
      const result = JSON.parse(run.stdout)
      assert.equal(result.spec.path, specPathOf(directory, 'FEAT-1'))
      return { ...result, spec: { ...result.spec, path: null } }
    }
    assert.deepEqual(relative(withHere, here), relative(without, plain))
    assert.equal(JSON.parse(withHere.stdout).branch, 'feat/x')
    assert.deepEqual(JSON.parse(pointerOf(here)), JSON.parse(pointerOf(plain)))
    assert.equal(withHere.stderr, without.stderr)
  })

  it('sur la branche officielle en retard sur r/b (version officielle seulement sur r/b), use X --here refuse comme use X, sans avance rapide [FEAT-119 AC-16]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    const spec = specOf(directory, 'FEAT-1')

    const withHere = use(directory, 'FEAT-1', '--here', '--json')
    const without = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', withHere, { spec })
    assert.doesNotMatch(withHere.stdout, /--ff-only/)
    assert.match(withHere.output, /fusionne origin\/feat\/x dans feat\/x/i)
    assert.equal(withHere.status, without.status)
    assert.equal(withHere.stderr, without.stderr)
  })

  it('commit de code seul sur la branche officielle après le départ du fork : sa version ne change pas, X devient actif sans action git [FEAT-119 AC-16]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'fork')
    commitCode(directory)
    git(directory, 'switch', '-q', 'fork')
    const before = specOf(directory, 'FEAT-1')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assert.equal(run.status, 0, run.output)
    assert.equal(JSON.parse(run.stdout).actions, undefined, 'aucune avance rapide pour un commit qui ne touche pas X')
    assert.deepEqual(JSON.parse(pointerOf(directory)), { fork: 'FEAT-1' })
    assert.equal(specOf(directory, 'FEAT-1'), before, 'spec intacte')
  })

  it('EPIC sans branche d’intégration : use EPIC --here équivaut à use EPIC, sur la branche par défaut aussi [FEAT-119 AC-15, AC-16]', () => {
    const epics = () => {
      const directory = makeRepository('main')
      writeWorkItem(directory, { id: 'EPIC-5', relations: { branch: 'lots' } })
      writeWorkItem(directory, { id: 'EPIC-6', relations: { branch: '' } })
      git(directory, 'add', '-A')
      commit(directory, 'docs(work-items): epics')
      return directory
    }
    const here = epics()
    const plain = epics()
    const withoutPath = (run) => ({ ...JSON.parse(run.stdout), spec: { ...JSON.parse(run.stdout).spec, path: null } })
    for (const id of ['EPIC-5', 'EPIC-6']) {
      const withHere = use(here, id, '--here', '--json')
      const without = use(plain, id, '--json')
      assert.equal(withHere.status, 0, withHere.output)
      assert.equal(JSON.parse(withHere.stdout).actions, undefined)
      assert.deepEqual(withoutPath(withHere), withoutPath(without))
      assert.equal(withHere.stderr, without.stderr)
    }
    assert.equal(specData(here, 'EPIC-5').branch, 'lots', 'branch: rempli, non modifié')
    assert.equal(specData(here, 'EPIC-6').branch, 'main', 'branch: vide, rempli')
    assert.deepEqual(JSON.parse(pointerOf(here)), { main: 'EPIC-6' })

    // From another branch than `branch:` and the default branch, `lots` existing (a work item would fork or switch).
    const fromDev = () => {
      const directory = epics()
      git(directory, 'branch', 'lots')
      branchWith(directory, 'epic/ailleurs', [{ id: 'EPIC-7' }])
      git(directory, 'switch', '-q', '-c', 'dev', 'main')
      return directory
    }
    const hereDev = fromDev()
    const plainDev = fromDev()
    for (const id of ['EPIC-5', 'EPIC-6']) {
      const withHere = use(hereDev, id, '--here', '--json')
      const without = use(plainDev, id, '--json')
      assert.equal(withHere.status, 0, withHere.output)
      assert.equal(JSON.parse(withHere.stdout).actions, undefined)
      assert.deepEqual(withoutPath(withHere), withoutPath(without))
      assert.equal(withHere.stderr, without.stderr)
    }
    assert.equal(specData(hereDev, 'EPIC-5').branch, 'lots', 'branch: rempli, non modifié')
    assert.equal(specData(hereDev, 'EPIC-6').branch, 'dev', 'branch: vide, rempli')
    assert.deepEqual(JSON.parse(pointerOf(hereDev)), { dev: 'EPIC-6' })

    // Absent from the current tree (HEAD ancestor of its branch): refused as by `use`, never a fast-forward.
    const pointer = pointerOf(hereDev)
    const absent = use(hereDev, 'EPIC-7', '--here', '--json')
    assertRefused(hereDev, 'EPIC-7', absent, { pointer })
    assert.match(absent.output, /absent de l’arbre courant/)
    assert.equal(absent.stderr, use(hereDev, 'EPIC-7', '--json').stderr)
  })
})

describe('atelier use --here: fast-forward to the official version', () => {
  it('HEAD ancêtre de la version officielle : rend la fusion en avance rapide sur la branche officielle, sans rien écrire, puis rattache une fois à jour [FEAT-119 AC-17]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'fork')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', 'fork')
    const head = git(directory, 'rev-parse', 'HEAD').trim()
    const spec = specOf(directory, 'FEAT-1')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(JSON.parse(run.stdout), { id: 'FEAT-1', actions: [['merge', '--ff-only', 'feat/x']] })
    assert.equal(pointerOf(directory), null, 'pointeur intact')
    assert.equal(specOf(directory, 'FEAT-1'), spec, 'spec intacte')
    assert.equal(git(directory, 'rev-parse', 'HEAD').trim(), head, 'aucune action lancée par la CLI')

    git(directory, 'merge', '-q', '--ff-only', 'feat/x')
    const attached = use(directory, 'FEAT-1', '--here', '--json')
    assert.equal(attached.status, 0, attached.output)
    assert.equal(JSON.parse(attached.stdout).actions, undefined)
    assert.deepEqual(JSON.parse(pointerOf(directory)), { fork: 'FEAT-1' })
  })

  it('X absent de l’arbre courant, HEAD ancêtre de la version officielle : rend la même fusion en avance rapide [FEAT-119 AC-17]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'claude/session', 'main')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(JSON.parse(run.stdout), { id: 'FEAT-1', actions: [['merge', '--ff-only', 'feat/x']] })
    assert.equal(pointerOf(directory), null, 'pointeur intact')
  })

  it('version officielle portée seulement par r/b (b locale en retard) : la fusion vise la ref distante [FEAT-119 AC-17]', () => {
    const directory = repositoryWithOrigin()
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'fork')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    git(directory, 'switch', '-q', 'fork')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(JSON.parse(run.stdout), { id: 'FEAT-1', actions: [['merge', '--ff-only', 'origin/feat/x']] })
    assert.equal(pointerOf(directory), null, 'pointeur intact')
  })

  it('HEAD qui n’est pas ancêtre de la version officielle : refus, rien n’est écrit [FEAT-119 AC-17]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'fork')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', 'fork')
    commitCode(directory)
    const spec = specOf(directory, 'FEAT-1')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', run, { spec })
    assert.match(run.output, /FEAT-1/)
    assert.match(run.output, /feat\/x/)
  })

  it('fusion en avance rapide nécessaire sur un arbre qui n’est pas propre : refus qui cite les fichiers [FEAT-119 AC-17]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'branch', 'fork')
    touchWorkItem(directory, 'FEAT-1')
    git(directory, 'switch', '-q', 'fork')
    writeFileSync(join(directory, 'brouillon.txt'), 'en cours\n')
    const spec = specOf(directory, 'FEAT-1')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assertRefused(directory, 'FEAT-1', run, { spec })
    assert.match(run.output, /brouillon\.txt/)
    // A fork never switches: the refusal is about the fast-forward, not a switch to feat/x.
    assert.doesNotMatch(run.output, /bascule/i)
  })

  it('sans --json : affiche la commande git merge --ff-only à lancer, n’écrit rien et sort avec le code 0 [FEAT-119 AC-17]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'claude/session', 'main')

    const run = use(directory, 'FEAT-1', '--here')
    assert.equal(run.status, 0, run.output)
    assert.match(run.stdout, /^.*git merge --ff-only feat\/x\s*$/m)
    assert.doesNotMatch(run.stdout, /chantier actif/)
    assert.equal(pointerOf(directory), null, 'pointeur intact')
  })

  it('X absent de l’arbre courant et clos dans sa version officielle : la fusion en avance rapide est rendue avec un avertissement qui dit que X y est clos [FEAT-119 AC-13, AC-17]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1', status: 'done' }])
    git(directory, 'switch', '-q', '-c', 'claude/session', 'main')

    const run = use(directory, 'FEAT-1', '--here', '--json')
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(JSON.parse(run.stdout), { id: 'FEAT-1', actions: [['merge', '--ff-only', 'feat/x']] })
    assert.match(run.stderr, /atelier : .*FEAT-1.*clos/)
    assert.equal(pointerOf(directory), null, 'pointeur intact')

    // X open in its official version: the same fast-forward, without the warning.
    const open = makeRepository('main')
    branchWith(open, 'feat/x', [{ id: 'FEAT-1' }])
    git(open, 'switch', '-q', '-c', 'claude/session', 'main')
    const opened = use(open, 'FEAT-1', '--here', '--json')
    assert.equal(opened.status, 0, opened.output)
    assert.deepEqual(JSON.parse(opened.stdout), { id: 'FEAT-1', actions: [['merge', '--ff-only', 'feat/x']] })
    assert.doesNotMatch(opened.stderr, /clos/)
  })
})
