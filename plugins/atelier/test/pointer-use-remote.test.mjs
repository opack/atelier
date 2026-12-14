import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierRun, commit, git, makeRepository, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'

// `atelier use` when the official branch is only on a remote ref, or only on refs the remote rule sets aside
// (FEAT-119): a refusal exits non-zero and writes nothing.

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

  it('refs écartées par la règle du remote : le refus propose, pour chacune, la commande qui fait suivre b à r/b [FEAT-119 AC-3, AC-10]', () => {
    const unchosen = makeRepository('main')
    git(unchosen, 'remote', 'add', 'a', unchosen)
    git(unchosen, 'remote', 'add', 'b', unchosen)
    branchWith(unchosen, 'feat/x', [{ id: 'FEAT-1' }])
    git(unchosen, 'update-ref', 'refs/remotes/a/feat/x', 'HEAD')
    git(unchosen, 'switch', '-q', '-c', 'autre', 'main')
    git(unchosen, 'branch', '-D', 'feat/x')
    const refused = use(unchosen, 'FEAT-1', '--json')
    assertRefused(unchosen, 'FEAT-1', refused)
    assert.match(refused.output, /git branch --track feat\/x a\/feat\/x/)

    const other = repositoryWithOrigin()
    git(other, 'remote', 'add', 'upstream', other)
    branchWith(other, 'feat/x', [{ id: 'FEAT-1' }])
    git(other, 'update-ref', 'refs/remotes/upstream/feat/x', 'HEAD')
    git(other, 'switch', '-q', '-c', 'autre', 'main')
    git(other, 'branch', '-D', 'feat/x')
    const ignored = use(other, 'FEAT-1', '--json')
    assertRefused(other, 'FEAT-1', ignored)
    assert.match(ignored.output, /git branch --track feat\/x upstream\/feat\/x/)
    assert.doesNotMatch(ignored.output, /remote origin/)
  })

  it('plusieurs refs écartées, et des branches retenues qui portent X : le refus propose la commande pour chaque ref, avec move [FEAT-119 AC-3, AC-10]', () => {
    const two = makeRepository('main')
    git(two, 'remote', 'add', 'a', two)
    git(two, 'remote', 'add', 'b', two)
    branchWith(two, 'feat/x', [{ id: 'FEAT-1' }])
    git(two, 'update-ref', 'refs/remotes/a/feat/x', 'HEAD')
    git(two, 'update-ref', 'refs/remotes/b/feat/x', 'HEAD')
    git(two, 'switch', '-q', '-c', 'autre', 'main')
    git(two, 'branch', '-D', 'feat/x')
    const refused = use(two, 'FEAT-1', '--json')
    assertRefused(two, 'FEAT-1', refused)
    assert.match(refused.output, /git branch --track feat\/x a\/feat\/x/)
    assert.match(refused.output, /git branch --track feat\/x b\/feat\/x/)

    const held = repositoryWithOrigin()
    git(held, 'remote', 'add', 'upstream', held)
    branchWith(held, 'feat/x', [{ id: 'FEAT-1' }])
    git(held, 'update-ref', 'refs/remotes/upstream/feat/x', 'HEAD')
    branchWith(held, 'feat/a', [{ id: 'FEAT-1', relations: { branch: 'feat/disparue' } }], 'main')
    git(held, 'switch', '-q', '-c', 'autre', 'main')
    git(held, 'branch', '-D', 'feat/x')
    const unfound = use(held, 'FEAT-1', '--json')
    assertRefused(held, 'FEAT-1', unfound)
    assert.match(unfound.output, /feat\/a/)
    assert.match(unfound.output, /move FEAT-1/)
    assert.match(unfound.output, /git branch --track feat\/x upstream\/feat\/x/)
    assert.doesNotMatch(unfound.output, /remote origin/)
  })

  it('branche locale b déjà présente et X seulement sur une ref écartée r/b : le refus propose de faire suivre r/b à b, pas de la créer [FEAT-119 AC-3]', () => {
    const directory = repositoryWithOrigin()
    git(directory, 'remote', 'add', 'upstream', directory)
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'update-ref', 'refs/remotes/upstream/feat/x', 'HEAD')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    git(directory, 'branch', '-f', 'feat/x', 'main')

    const run = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', run)
    assert.match(run.output, /git branch --set-upstream-to=upstream\/feat\/x feat\/x/)
    assert.doesNotMatch(run.output, /git branch --track feat\/x upstream\/feat\/x/)
  })

  it('refs écartées, une branche locale présente et l’autre non : la commande se choisit ref par ref [FEAT-119 AC-3]', () => {
    const directory = repositoryWithOrigin()
    git(directory, 'remote', 'add', 'upstream', directory)
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    git(directory, 'update-ref', 'refs/remotes/upstream/feat/x', 'HEAD')
    git(directory, 'update-ref', 'refs/remotes/upstream/feat/y', 'HEAD')
    git(directory, 'switch', '-q', '-c', 'autre', 'main')
    git(directory, 'branch', '-D', 'feat/x')
    git(directory, 'branch', 'feat/y', 'main')

    const run = use(directory, 'FEAT-1', '--json')
    assertRefused(directory, 'FEAT-1', run)
    assert.match(run.output, /git branch --track feat\/x upstream\/feat\/x/)
    assert.match(run.output, /git branch --set-upstream-to=upstream\/feat\/y feat\/y/)
    assert.doesNotMatch(run.output, /--track feat\/y upstream\/feat\/y/)
    assert.doesNotMatch(run.output, /--set-upstream-to=upstream\/feat\/x/)
  })
})
