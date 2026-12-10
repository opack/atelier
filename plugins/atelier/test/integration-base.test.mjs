import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { commit, git, makeRepository, pointTo, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// `atelier base --json` (TEC-96, slice 3): the bases and starting points that the skills read instead
// of asking git themselves (ADR 0026), on the remote of the rule (ADR 0028):
//   atelier base --json                  the active work item (review §2, close)
//   atelier base --json --parent <ID>    a work item to open under <ID> (new §3)
//   atelier base --json --no-parent      a work item to open without a parent (new §3)
// Contract:
//   { parent, epic, warning, base, mergeBase, defaultBranch, epics }
// `parent`: the parent considered (rel_parent of the active work item, <ID>, or null); `epic`: the EPIC
// whose integration branch is the base, null when it is the default branch; `warning`: the fallback
// warning (parent not found, cycle), or null.
// `base` and `defaultBranch`: { branch, remote, ref, error }, where `branch` is the short name of the
// branch, `remote` the remote of the rule for it, `ref` the reference to fetch from, start from, merge
// or compare with (short name: `upstream/main`, `epic/EPIC-1-x`…), null with `error` { reason, message },
// reason among missing, diverged, remote-unchosen, default-branch-unknown.
// `mergeBase`: full hash of the merge base of HEAD and `base.ref`, null without `base.ref`.
// `epics`: the open EPICs with an integration branch, from every branch: { id, branch, remote, ref, error },
// an EPIC whose ref is in error being listed with it, never dropped.
// Exit code 0 whenever the JSON is written, errors included.

const EPIC_BRANCH = 'epic/EPIC-1-x'
const CHILD_BRANCH = 'feat/FEAT-2-x'

function commitAll(directory, subject = 'docs(work-items): chantiers') {
  git(directory, 'add', '-A')
  commit(directory, subject)
}

// A bare repository declared as the remote `name` of `directory`.
function addRemote(directory, name) {
  const bare = temporaryDirectory(`atelier-tec96-${name}-`)
  git(bare, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', name, bare)
}

// Pushes `refspecs` to `name`, then fetches it.
function push(directory, name, ...refspecs) {
  git(directory, 'push', '-q', name, ...refspecs)
  git(directory, 'fetch', '-q', name)
}

// Pushes to `name`/`branch` a commit made on top of `branch`, without moving the local branch.
function pushAhead(directory, name, branch, back) {
  git(directory, 'switch', '-q', '-c', 'scratch', branch)
  commit(directory, `chore: ahead on ${name}`)
  push(directory, name, `scratch:${branch}`)
  git(directory, 'switch', '-q', back)
  git(directory, 'branch', '-q', '-D', 'scratch')
}

// `atelier base --json <options>` in `directory`: parsed, exit code 0 checked.
function baseOf(directory, ...options) {
  const run = atelierWithEnv(directory, {}, 'base', '--json', ...options)
  assert.equal(run.status, 0, run.output)
  return JSON.parse(run.stdout)
}

const mergeBaseOf = (directory, ref) => git(directory, 'merge-base', 'HEAD', ref).trim()
const byId = (epics) => [...epics].sort((a, b) => a.id.localeCompare(b.id))

// main: EPIC-1 (integration branch, committed on its own branch from main), its child FEAT-2 on
// CHILD_BRANCH started from the integration branch, pointed to.
function childOfIntegration(directory) {
  git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
  writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' } })
  commitAll(directory, 'docs(work-items): [EPIC-1] spec')
  git(directory, 'switch', '-q', '-c', CHILD_BRANCH)
  writeWorkItem(directory, { id: 'FEAT-2', tdd: 'yes', relations: { rel_parent: 'EPIC-1' } })
  commitAll(directory, 'docs(work-items): [FEAT-2] spec')
  pointTo(directory, 'FEAT-2')
}

describe('atelier base --json: the base of the active work item', () => {
  it('sans parent, sans origin : la branche par défaut lue sur l’unique remote, sa ref distante et la base de fusion avec HEAD [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-3-x')
    writeWorkItem(directory, { id: 'FEAT-3', tdd: 'yes' })
    commitAll(directory, 'docs(work-items): [FEAT-3] spec')
    pointTo(directory, 'FEAT-3')
    // The remote default branch moves ahead of the local one: the base is read on the remote.
    pushAhead(directory, 'upstream', 'main', 'feat/FEAT-3-x')

    const result = baseOf(directory)
    assert.equal(result.parent, null)
    assert.equal(result.epic, null)
    assert.equal(result.warning, null)
    const expected = { branch: 'main', remote: 'upstream', ref: 'upstream/main', error: null }
    assert.deepEqual(result.base, expected)
    assert.deepEqual(result.defaultBranch, expected)
    assert.equal(result.mergeBase, mergeBaseOf(directory, 'upstream/main'))
    assert.deepEqual(result.epics, [])
  })

  it('enfant d’un EPIC à branche d’intégration : celle-ci lue sur SON remote (celui qu’elle suit), pas sur celui de la branche courante, et la plus avancée [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    addRemote(directory, 'fork')
    push(directory, 'origin', 'main')
    push(directory, 'fork', 'main')
    childOfIntegration(directory)
    git(directory, 'push', '-q', '-u', 'origin', CHILD_BRANCH)
    // The integration branch tracks fork, which is ahead; origin holds an older copy of it.
    push(directory, 'origin', EPIC_BRANCH)
    push(directory, 'fork', EPIC_BRANCH)
    git(directory, 'config', `branch.${EPIC_BRANCH}.remote`, 'fork')
    git(directory, 'config', `branch.${EPIC_BRANCH}.merge`, `refs/heads/${EPIC_BRANCH}`)
    pushAhead(directory, 'fork', EPIC_BRANCH, CHILD_BRANCH)

    const result = baseOf(directory)
    assert.equal(result.parent, 'EPIC-1')
    assert.equal(result.epic, 'EPIC-1')
    assert.deepEqual(result.base, { branch: EPIC_BRANCH, remote: 'fork', ref: `fork/${EPIC_BRANCH}`, error: null })
    assert.equal(result.mergeBase, mergeBaseOf(directory, `fork/${EPIC_BRANCH}`))
    assert.deepEqual(result.defaultBranch, { branch: 'main', remote: 'origin', ref: 'origin/main', error: null })
  })

  it('branche d’intégration locale en avance sur sa distante : la locale [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    push(directory, 'origin', 'main')
    childOfIntegration(directory)
    push(directory, 'origin', EPIC_BRANCH)
    git(directory, 'switch', '-q', EPIC_BRANCH)
    commit(directory, 'chore: local ahead')
    git(directory, 'switch', '-q', CHILD_BRANCH)

    const { base } = baseOf(directory)
    assert.deepEqual(base, { branch: EPIC_BRANCH, remote: 'origin', ref: EPIC_BRANCH, error: null })
  })

  it('branche d’intégration divergée de sa distante : pas de ref, l’erreur diverged conseille la fusion depuis son remote, pas de base de fusion [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    addRemote(directory, 'fork')
    push(directory, 'origin', 'main')
    push(directory, 'fork', 'main')
    childOfIntegration(directory)
    push(directory, 'fork', EPIC_BRANCH)
    git(directory, 'config', `branch.${EPIC_BRANCH}.remote`, 'fork')
    pushAhead(directory, 'fork', EPIC_BRANCH, EPIC_BRANCH)
    commit(directory, 'chore: local diverges')
    git(directory, 'switch', '-q', CHILD_BRANCH)

    const result = baseOf(directory)
    assert.equal(result.base.branch, EPIC_BRANCH)
    assert.equal(result.base.remote, 'fork')
    assert.equal(result.base.ref, null)
    assert.equal(result.base.error.reason, 'diverged')
    assert.ok(result.base.error.message.includes(`git merge --no-edit fork/${EPIC_BRANCH}`), result.base.error.message)
    assert.equal(result.mergeBase, null)
  })

  it('branche par défaut sans remote choisi (plusieurs remotes sans origin) : pas de ref, l’erreur default-branch-unknown nomme les remotes et le renommage, code 0 [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'alpha')
    addRemote(directory, 'beta')
    push(directory, 'alpha', 'main')
    push(directory, 'beta', 'main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-3-x')
    writeWorkItem(directory, { id: 'FEAT-3', tdd: 'yes' })
    commitAll(directory, 'docs(work-items): [FEAT-3] spec')
    pointTo(directory, 'FEAT-3')

    const result = baseOf(directory)
    for (const branch of [result.base, result.defaultBranch]) {
      assert.equal(branch.remote, null)
      assert.equal(branch.ref, null)
      assert.equal(branch.error.reason, 'default-branch-unknown')
      assert.match(branch.error.message, /alpha/)
      assert.match(branch.error.message, /beta/)
      assert.match(branch.error.message, /git remote rename/)
    }
    assert.equal(result.mergeBase, null)
  })

})

describe('atelier base --json: the starting point of a work item to open', () => {
  it('--parent d’un EPIC à branche d’intégration, depuis la branche par défaut : sa branche et la ref à prendre [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main')
    childOfIntegration(directory)
    push(directory, 'upstream', EPIC_BRANCH)
    pushAhead(directory, 'upstream', EPIC_BRANCH, 'main')

    const result = baseOf(directory, '--parent', 'EPIC-1')
    assert.equal(result.parent, 'EPIC-1')
    assert.equal(result.epic, 'EPIC-1')
    assert.deepEqual(result.base, { branch: EPIC_BRANCH, remote: 'upstream', ref: `upstream/${EPIC_BRANCH}`, error: null })
  })

  it('--no-parent : la branche par défaut distante, même avec un chantier actif qui a un parent [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main')
    childOfIntegration(directory)
    pushAhead(directory, 'upstream', 'main', CHILD_BRANCH)

    const result = baseOf(directory, '--no-parent')
    assert.equal(result.parent, null)
    assert.equal(result.epic, null)
    assert.deepEqual(result.base, { branch: 'main', remote: 'upstream', ref: 'upstream/main', error: null })
  })

  it('--parent d’un EPIC introuvable : la branche par défaut et l’avertissement de repli [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    push(directory, 'origin', 'main')

    const result = baseOf(directory, '--parent', 'EPIC-404')
    assert.equal(result.epic, null)
    assert.match(result.warning, /EPIC-404/)
    assert.deepEqual(result.base, { branch: 'main', remote: 'origin', ref: 'origin/main', error: null })
  })
})

describe('atelier base --json: the open EPICs with an integration branch', () => {
  it('lus sur toutes les branches, selon la version de leur branche d’intégration ; sans l’option, ou done là, écartés [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    // EPIC-3 is signed on main but done on its integration branch: closed. EPIC-5 has no integration branch.
    writeWorkItem(directory, { id: 'EPIC-3', relations: { integration_branch: 'yes' } })
    writeWorkItem(directory, { id: 'EPIC-5' })
    commitAll(directory)
    push(directory, 'origin', 'main')
    git(directory, 'switch', '-q', '-c', 'epic/EPIC-3-x')
    writeWorkItem(directory, { id: 'EPIC-3', status: 'done', relations: { integration_branch: 'yes' } })
    commitAll(directory, 'docs(work-items): [EPIC-3] done')
    git(directory, 'switch', '-q', 'main')
    // EPIC-1: open, its integration branch only on the remote (not named after a local branch).
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' } })
    commitAll(directory, 'docs(work-items): [EPIC-1] spec')
    push(directory, 'origin', EPIC_BRANCH)
    git(directory, 'switch', '-q', 'main')
    git(directory, 'branch', '-q', '-D', EPIC_BRANCH)

    const { epics } = baseOf(directory, '--no-parent')
    assert.deepEqual(epics, [{ id: 'EPIC-1', branch: EPIC_BRANCH, remote: 'origin', ref: `origin/${EPIC_BRANCH}`, error: null }])
  })

  it('un EPIC ouvert dont la branche d’intégration a divergé, ou n’est que sur un autre remote que le sien, est listé avec son erreur [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    addRemote(directory, 'fork')
    push(directory, 'origin', 'main')
    // EPIC-1: local and origin diverged.
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' } })
    commitAll(directory, 'docs(work-items): [EPIC-1] spec')
    push(directory, 'origin', EPIC_BRANCH)
    pushAhead(directory, 'origin', EPIC_BRANCH, EPIC_BRANCH)
    commit(directory, 'chore: local diverges')
    git(directory, 'switch', '-q', 'main')
    // EPIC-7: only on fork, while the rule reads it on origin (no local branch, so no tracking).
    git(directory, 'switch', '-q', '-c', 'epic/EPIC-7-x')
    writeWorkItem(directory, { id: 'EPIC-7', relations: { integration_branch: 'yes' } })
    commitAll(directory, 'docs(work-items): [EPIC-7] spec')
    push(directory, 'fork', 'epic/EPIC-7-x')
    git(directory, 'switch', '-q', 'main')
    git(directory, 'branch', '-q', '-D', 'epic/EPIC-7-x')

    const epics = byId(baseOf(directory, '--no-parent').epics)
    assert.deepEqual(epics.map(({ id, branch, remote, ref }) => ({ id, branch, remote, ref })), [
      { id: 'EPIC-1', branch: EPIC_BRANCH, remote: 'origin', ref: null },
      { id: 'EPIC-7', branch: 'epic/EPIC-7-x', remote: 'origin', ref: null },
    ])
    assert.equal(epics[0].error.reason, 'diverged')
    assert.equal(epics[1].error.reason, 'missing')
  })

  it('l’EPIC actif à branche d’intégration, sur sa propre branche (clôture) : sa base est celle de son parent, sa branche est dans la liste [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    push(directory, 'origin', 'main')
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' } })
    commitAll(directory, 'docs(work-items): [EPIC-1] spec')
    git(directory, 'push', '-q', '-u', 'origin', EPIC_BRANCH)
    pointTo(directory, 'EPIC-1')

    const result = baseOf(directory)
    assert.equal(result.epic, null)
    assert.deepEqual(result.base, { branch: 'main', remote: 'origin', ref: 'origin/main', error: null })
    assert.deepEqual(result.epics, [{ id: 'EPIC-1', branch: EPIC_BRANCH, remote: 'origin', ref: `origin/${EPIC_BRANCH}`, error: null }])
  })
})

describe('atelier base --json: bases without a remote, missing or without a merge base', () => {
  it('dépôt sans aucun remote : la branche par défaut locale, sans remote, et la base de fusion avec HEAD [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-3-x')
    writeWorkItem(directory, { id: 'FEAT-3', tdd: 'yes' })
    commitAll(directory, 'docs(work-items): [FEAT-3] spec')
    pointTo(directory, 'FEAT-3')

    const result = baseOf(directory)
    const expected = { branch: 'main', remote: null, ref: 'main', error: null }
    assert.deepEqual(result.base, expected)
    assert.deepEqual(result.defaultBranch, expected)
    assert.equal(result.mergeBase, mergeBaseOf(directory, 'main'))
  })

  it('enfant d’un EPIC dont la branche d’intégration n’existe ni en local ni sur son remote : pas de ref, l’erreur missing, pas de base de fusion [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' } })
    commitAll(directory, 'docs(work-items): [EPIC-1] spec')
    push(directory, 'origin', 'main')
    git(directory, 'switch', '-q', '-c', CHILD_BRANCH)
    writeWorkItem(directory, { id: 'FEAT-2', tdd: 'yes', relations: { rel_parent: 'EPIC-1' } })
    commitAll(directory, 'docs(work-items): [FEAT-2] spec')
    pointTo(directory, 'FEAT-2')

    const result = baseOf(directory)
    assert.equal(result.epic, 'EPIC-1')
    assert.equal(result.base.branch, EPIC_BRANCH)
    assert.equal(result.base.remote, 'origin')
    assert.equal(result.base.ref, null)
    assert.equal(result.base.error.reason, 'missing')
    assert.equal(result.mergeBase, null)
  })

  it('branche par défaut sans ancêtre commun avec HEAD : pas de ref, l’erreur merge-base-missing nomme la ref, pas de base de fusion [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-3-x')
    writeWorkItem(directory, { id: 'FEAT-3', tdd: 'yes' })
    commitAll(directory, 'docs(work-items): [FEAT-3] spec')
    pointTo(directory, 'FEAT-3')
    // origin/main holds a history unrelated to HEAD (no common ancestor).
    git(directory, 'switch', '-q', '--orphan', 'unrelated')
    commit(directory, 'chore: unrelated history')
    push(directory, 'origin', 'unrelated:main')
    git(directory, 'switch', '-q', '-f', 'feat/FEAT-3-x')

    const result = baseOf(directory)
    assert.equal(result.base.branch, 'main')
    assert.equal(result.base.remote, 'origin')
    assert.equal(result.base.ref, null)
    assert.equal(result.base.error.reason, 'merge-base-missing')
    assert.match(result.base.error.message, /origin\/main/)
    assert.equal(result.mergeBase, null)
  })

  it('branche par défaut introuvable sur le remote choisi : le message conseille fetch et set-head sur ce remote ; sans remote choisi, ni l’un ni l’autre [TEC-96 AC-2]', () => {
    const chosen = makeRepository('main')
    addRemote(chosen, 'origin')
    git(chosen, 'switch', '-q', '-c', 'feat/FEAT-3-x')
    const { defaultBranch } = baseOf(chosen, '--no-parent')
    assert.equal(defaultBranch.error.reason, 'default-branch-unknown')
    assert.ok(defaultBranch.error.message.includes('git fetch origin'), defaultBranch.error.message)
    assert.ok(defaultBranch.error.message.includes('git remote set-head origin --auto'), defaultBranch.error.message)

    const unchosen = makeRepository('main')
    addRemote(unchosen, 'alpha')
    addRemote(unchosen, 'beta')
    const other = baseOf(unchosen, '--no-parent').defaultBranch
    assert.equal(other.error.reason, 'default-branch-unknown')
    assert.doesNotMatch(other.error.message, /git fetch|set-head/)
  })
})

describe('atelier base --json: the version of an EPIC read on the current branch', () => {
  it('la branche d’intégration est la branche courante et la ref retenue : sa version de l’arbre décide, un EPIC done là n’est pas listé même s’il est ouvert sur son remote [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    push(directory, 'origin', 'main')
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' } })
    commitAll(directory, 'docs(work-items): [EPIC-1] spec')
    git(directory, 'push', '-q', '-u', 'origin', EPIC_BRANCH)
    // The local integration branch, current, is ahead of origin: it is the ref of the rule, and EPIC-1 is done there.
    writeWorkItem(directory, { id: 'EPIC-1', status: 'done', relations: { integration_branch: 'yes' } })
    commitAll(directory, 'docs(work-items): [EPIC-1] done')

    assert.deepEqual(baseOf(directory, '--no-parent').epics, [])
  })
})
