import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierRun, commit, git, makeRepository, pointTo, specData, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'

// `atelier use` switching to the official branch of a work item (FEAT-119, slice 1): the CLI computes
// the git actions, writes nothing and exits 0; with `--json` it gives `{ id, actions }`, `actions` being
// the ordered list of git arguments.

const use = (directory, ...args) => atelierRun(directory, 'use', ...args)

const pointerOf = (directory) => {
  const path = join(directory, '.atelier', 'pointer.json')
  return existsSync(path) ? readFileSync(path, 'utf8') : null
}
const specPathOf = (directory, id) => join(workItemDirectoryOf(directory, id), 'spec.md')
const specOf = (directory, id) => (existsSync(specPathOf(directory, id)) ? readFileSync(specPathOf(directory, id), 'utf8') : null)

// `atelier use <id> --json` expected to succeed: its standard output, parsed.
function useJson(directory, id, ...args) {
  const run = use(directory, id, '--json', ...args)
  assert.equal(run.status, 0, run.output)
  return JSON.parse(run.stdout)
}

// Creates `branch` from `from` with the `specs` committed on it (declaring `branch` unless they set it),
// and leaves it checked out.
function branchWith(directory, branch, specs, from = 'main') {
  git(directory, 'switch', '-q', '-c', branch, from)
  specs.forEach((spec) => writeWorkItem(directory, spec))
  git(directory, 'add', '-A')
  commit(directory, `docs(work-items): specs on ${branch}`)
}

// Checks the result `run` of a `use` that only gives actions: exit 0, nothing written.
function assertNothingWritten(directory, id, run, { pointer, spec }) {
  assert.equal(run.status, 0, run.output)
  assert.equal(pointerOf(directory), pointer, 'pointeur intact')
  assert.equal(specOf(directory, id), spec, 'spec intacte')
}

describe('atelier use: the official branch is the current one', () => {
  it('rattache X sans toucher à sa spec quand sa branche officielle est la branche courante [FEAT-119 AC-1]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    const before = specOf(directory, 'FEAT-1')
    const result = useJson(directory, 'FEAT-1')
    assert.equal(result.id, 'FEAT-1')
    assert.equal(result.branch, 'feat/x')
    assert.equal(result.actions, undefined, 'aucune action git')
    assert.deepEqual(result.spec, { path: specPathOf(directory, 'FEAT-1'), commit: 'no', reason: 'unchanged' })
    assert.equal(specOf(directory, 'FEAT-1'), before, 'branch: non modifié')
    assert.deepEqual(JSON.parse(pointerOf(directory)), { 'feat/x': 'FEAT-1' })
  })

  it('garde les garde-fous en quittant un autre chantier actif de la branche : refus sur du code non commité, avertissement sur des tests figés sans revue [FEAT-119 AC-1]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'dev', [{ id: 'FEAT-1' }, { id: 'FEAT-2' }, { id: 'FEAT-3', tdd: 'yes', relations: { tests_commit: 'abc1234' } }])
    mkdirSync(join(directory, 'src'), { recursive: true })
    writeFileSync(join(directory, 'src', 'app.js'), 'export const a = 1\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')

    pointTo(directory, 'FEAT-1')
    writeFileSync(join(directory, 'src', 'app.js'), 'export const a = 2\n')
    const pointer = pointerOf(directory)
    const spec = specOf(directory, 'FEAT-2')
    const refused = use(directory, 'FEAT-2')
    assert.notEqual(refused.status, 0, refused.output)
    assert.match(refused.output, /non commit/)
    assert.match(refused.output, /src\/app\.js/)
    assert.equal(pointerOf(directory), pointer, 'pointeur intact')
    assert.equal(specOf(directory, 'FEAT-2'), spec, 'spec intacte')

    git(directory, 'checkout', '--', 'src/app.js')
    pointTo(directory, 'FEAT-3')
    const warned = use(directory, 'FEAT-2')
    assert.equal(warned.status, 0, warned.output)
    assert.match(warned.stderr, /FEAT-3.*tests figés.*revue/)
    assert.deepEqual(JSON.parse(pointerOf(directory)).dev, 'FEAT-2')
  })
})

describe('atelier use: switch to the official branch', () => {
  it('X absent de l’arbre courant : rend la bascule sur sa branche officielle locale sans rien écrire, puis le rattache une fois dessus [FEAT-119 AC-2]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    const declared = specOf(directory, 'FEAT-1')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const run = use(directory, 'FEAT-1', '--json')
    assertNothingWritten(directory, 'FEAT-1', run, { pointer: null, spec: null })
    assert.deepEqual(JSON.parse(run.stdout), { id: 'FEAT-1', actions: [['switch', 'feat/x']] })

    git(directory, 'switch', '-q', 'feat/x')
    const attached = useJson(directory, 'FEAT-1')
    assert.equal(attached.branch, 'feat/x')
    assert.equal(attached.actions, undefined)
    assert.equal(specOf(directory, 'FEAT-1'), declared, 'branch: non modifié')
    assert.deepEqual(JSON.parse(pointerOf(directory)), { 'feat/x': 'FEAT-1' })
  })

  it('X présent dans l’arbre courant mais déclaré sur une autre branche existante : rend la bascule, sans modifier branch: [FEAT-119 AC-4]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'copie', 'feat/x')
    pointTo(directory, 'FEAT-9', 'ailleurs')
    const state = { pointer: pointerOf(directory), spec: specOf(directory, 'FEAT-1') }

    const run = use(directory, 'FEAT-1', '--json')
    assertNothingWritten(directory, 'FEAT-1', run, state)
    assert.deepEqual(JSON.parse(run.stdout), { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
    assert.equal(specData(directory, 'FEAT-1').branch, 'feat/x')
  })

  it('sans --json : affiche les commandes git à lancer, n’écrit rien et sort avec le code 0 [FEAT-119 AC-14]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')

    const run = use(directory, 'FEAT-1')
    assertNothingWritten(directory, 'FEAT-1', run, { pointer: null, spec: null })
    assert.match(run.stdout, /^.*git switch feat\/x\s*$/m)
    assert.doesNotMatch(run.stdout, /chantier actif/)
  })
})

describe('atelier use: empty or uncommitted branch header', () => {
  it('X avec branch: vide et une branche officielle introuvable : rattaché à la branche courante, branch: y est écrit (chantier neuf) [FEAT-119 AC-11]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'feat/neuf')
    writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: '' } })

    const result = useJson(directory, 'FEAT-1')
    assert.equal(result.branch, 'feat/neuf')
    assert.equal(result.actions, undefined)
    assert.equal(specData(directory, 'FEAT-1').branch, 'feat/neuf')
    assert.deepEqual(JSON.parse(pointerOf(directory)), { 'feat/neuf': 'FEAT-1' })
  })

  it('X avec branch: vide ici mais une branche officielle trouvée ailleurs : bascule, sans écrire branch: [FEAT-119 AC-11, AC-4]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: '' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): FEAT-1 on main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    const state = { pointer: pointerOf(directory), spec: specOf(directory, 'FEAT-1') }

    const run = use(directory, 'FEAT-1', '--json')
    assertNothingWritten(directory, 'FEAT-1', run, state)
    assert.deepEqual(JSON.parse(run.stdout), { id: 'FEAT-1', actions: [['switch', 'feat/x']] })
  })

  it('branch: sur le disque vaut la branche courante sans être commité (spec jamais commitée) : rattaché sans action ni refus [FEAT-119 AC-31]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'feat/neuf')
    writeWorkItem(directory, { id: 'FEAT-1' })
    const before = specOf(directory, 'FEAT-1')

    const result = useJson(directory, 'FEAT-1')
    assert.equal(result.branch, 'feat/neuf')
    assert.equal(result.actions, undefined)
    assert.equal(specOf(directory, 'FEAT-1'), before)
    assert.deepEqual(JSON.parse(pointerOf(directory)), { 'feat/neuf': 'FEAT-1' })
  })

  it('branch: sur le disque vaut la branche courante, changé sans être commité (move pas encore commité) : la version courante l’emporte à commit égal [FEAT-119 AC-31]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/a', [{ id: 'FEAT-1' }])
    git(directory, 'switch', '-q', '-c', 'feat/b')
    const path = specPathOf(directory, 'FEAT-1')
    writeFileSync(path, readFileSync(path, 'utf8').replace('branch: feat/a', 'branch: feat/b'))
    const before = specOf(directory, 'FEAT-1')

    const result = useJson(directory, 'FEAT-1')
    assert.equal(result.branch, 'feat/b')
    assert.equal(result.actions, undefined)
    assert.equal(specOf(directory, 'FEAT-1'), before)
    assert.deepEqual(JSON.parse(pointerOf(directory)), { 'feat/b': 'FEAT-1' })
  })
})

describe('atelier use: EPIC without integration branch', () => {
  it('rattaché à la branche courante sans action git, branch: écrit seulement s’il était vide ; absent de l’arbre courant, refusé [FEAT-119 AC-15]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'EPIC-5', relations: { branch: 'lots' } })
    writeWorkItem(directory, { id: 'EPIC-6', relations: { branch: '' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): epics')
    // `lots` holds the version of EPIC-5 that declares it: a work item led on a branch would switch there.
    git(directory, 'branch', 'lots')
    branchWith(directory, 'epic/ailleurs', [{ id: 'EPIC-7' }])
    git(directory, 'switch', '-q', '-c', 'dev', 'main')

    const declared = specOf(directory, 'EPIC-5')
    const attached = useJson(directory, 'EPIC-5')
    assert.equal(attached.branch, 'dev')
    assert.equal(attached.actions, undefined, 'aucune bascule')
    assert.equal(specOf(directory, 'EPIC-5'), declared, 'branch: rempli, non modifié')
    assert.equal(JSON.parse(pointerOf(directory)).dev, 'EPIC-5')

    const empty = useJson(directory, 'EPIC-6')
    assert.equal(empty.actions, undefined)
    assert.equal(specData(directory, 'EPIC-6').branch, 'dev', 'branch: vide, rempli')

    const pointer = pointerOf(directory)
    const absent = use(directory, 'EPIC-7', '--json')
    assert.notEqual(absent.status, 0, absent.output)
    assert.match(absent.output, /EPIC-7/)
    assert.match(absent.output, /absent de l’arbre courant/)
    assert.doesNotMatch(absent.stdout, /actions/)
    assert.equal(pointerOf(directory), pointer, 'pointeur intact')
  })

  it('un EPIC à branche d’intégration se mène sur sa branche : bascule rendue sans rien écrire, présent ou absent de l’arbre courant [FEAT-119 AC-15]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'epic/x', [{ id: 'EPIC-8', relations: { integration_branch: 'yes' } }])
    git(directory, 'switch', '-q', '-c', 'copie', 'epic/x')
    const present = { pointer: pointerOf(directory), spec: specOf(directory, 'EPIC-8') }
    const fromCopy = use(directory, 'EPIC-8', '--json')
    assertNothingWritten(directory, 'EPIC-8', fromCopy, present)
    assert.deepEqual(JSON.parse(fromCopy.stdout), { id: 'EPIC-8', actions: [['switch', 'epic/x']] })

    git(directory, 'switch', '-q', '-c', 'dev', 'main')
    const fromDev = use(directory, 'EPIC-8', '--json')
    assertNothingWritten(directory, 'EPIC-8', fromDev, { pointer: null, spec: null })
    assert.deepEqual(JSON.parse(fromDev.stdout), { id: 'EPIC-8', actions: [['switch', 'epic/x']] })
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
})
