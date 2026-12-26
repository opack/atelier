import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { groupVersions, officialBranch, splitRemoteRef } from '../lib/pointer-official.mjs'
import { isClosed } from '../lib/pointer.mjs'
import { atelierRun, commit, git, makeRepository, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'

// The official branch of a work item (ADR 0048), observed through `atelier use <id> --json` run from a
// branch that does not hold it: the switch it gives names the official branch.

function switchTarget(directory, id) {
  const run = atelierRun(directory, 'use', id, '--json')
  assert.equal(run.status, 0, run.output)
  return JSON.parse(run.stdout)
}

describe('official branch: the self-declared version that contains the others', () => {
  it('X déplacé de a vers b, puis un commit sur a qui ne touche pas X : depuis une troisième branche, la branche officielle est b [FEAT-119 AC-24]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'feat/a')
    writeWorkItem(directory, { id: 'FEAT-1' })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] spec')
    // What `move` leaves: b created from a, `branch: feat/b` committed on b.
    git(directory, 'switch', '-q', '-c', 'feat/b')
    const specPath = join(workItemDirectoryOf(directory, 'FEAT-1'), 'spec.md')
    writeFileSync(specPath, readFileSync(specPath, 'utf8').replace('branch: feat/a', 'branch: feat/b'))
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] move')
    // Later work on a, outside X: the tip of a is newer, its version of X is not.
    git(directory, 'switch', '-q', 'feat/a')
    writeWorkItem(directory, { id: 'FEAT-2' })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-2] spec')
    git(directory, 'switch', '-q', '-c', 'feat/c', 'main')

    assert.deepEqual(switchTarget(directory, 'FEAT-1'), { id: 'FEAT-1', actions: [['switch', 'feat/b']] })
  })
})

describe('official branch: the remote of a branch is the one it tracks (ADR 0028)', () => {
  it('b suit upstream et seule upstream/b porte une version qui se déclare : b est la branche officielle ; sans suivi, upstream/b est ignorée [FEAT-119 AC-24]', () => {
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'origin', directory)
    git(directory, 'remote', 'add', 'upstream', directory)
    git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
    git(directory, 'switch', '-q', '-c', 'feat/x')
    writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: '' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] spec')
    // upstream/feat/x is ahead: its version of FEAT-1 declares feat/x; the local feat/x stays behind.
    writeWorkItem(directory, { id: 'FEAT-1' })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] branch')
    git(directory, 'update-ref', 'refs/remotes/upstream/feat/x', 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    git(directory, 'config', 'branch.feat/x.remote', 'upstream')
    git(directory, 'config', 'branch.feat/x.merge', 'refs/heads/feat/x')
    git(directory, 'switch', '-q', '-c', 'feat/c', 'main')

    assert.deepEqual(switchTarget(directory, 'FEAT-1'), { id: 'FEAT-1', actions: [['switch', 'feat/x']] })

    // Without tracking, the remote of feat/x is origin: upstream/feat/x is not one of its refs.
    git(directory, 'config', '--unset', 'branch.feat/x.remote')
    const run = atelierRun(directory, 'use', 'FEAT-1', '--json')
    assert.notEqual(run.status, 0, run.output)
    assert.match(run.output, /introuvable/)

    // Tracking upstream, the remote of feat/x is upstream whatever refs exist: origin/feat/x is not one of its refs.
    git(directory, 'config', 'branch.feat/x.remote', 'upstream')
    git(directory, 'update-ref', 'refs/remotes/origin/feat/x', 'refs/remotes/upstream/feat/x')
    git(directory, 'update-ref', '-d', 'refs/remotes/upstream/feat/x')
    const tracked = atelierRun(directory, 'use', 'FEAT-1', '--json')
    assert.notEqual(tracked.status, 0, tracked.output)
    assert.match(tracked.output, /introuvable/)
  })
})

describe('groupVersions: a remote ref joins the branch whose remote it is', () => {
  const local = (name) => ({ name, local: true, declared: name, commit: null, current: false })
  const remote = (name) => ({ name, local: false, declared: '', commit: null, current: false })
  const branchesOf = (groups) => groups.map((group) => [group.branch, group.local?.name ?? null, group.remote?.name ?? null])

  it('upstream/feat/x rejoint feat/x quand upstream est son remote, et aucun groupe sinon [FEAT-119 AC-24]', () => {
    const versions = [local('feat/x'), remote('upstream/feat/x'), remote('origin/feat/x')]
    assert.deepEqual(branchesOf(groupVersions(versions, () => 'upstream')), [['feat/x', 'feat/x', 'upstream/feat/x']])
    assert.deepEqual(branchesOf(groupVersions(versions, () => 'origin')), [['feat/x', 'feat/x', 'origin/feat/x']])
    assert.deepEqual(branchesOf(groupVersions(versions, () => null)), [['feat/x', 'feat/x', null]])
  })

  it('un remote dont le nom contient « / » : a/b/c rejoint c quand a/b est son remote, pas b/c [FEAT-119 AC-24]', () => {
    const remoteOf = (branch) => (branch === 'c' ? 'a/b' : 'origin')
    assert.deepEqual(branchesOf(groupVersions([local('c'), remote('a/b/c')], remoteOf)), [['c', 'c', 'a/b/c']])
    assert.deepEqual(branchesOf(groupVersions([remote('a/b/c')], () => 'a')), [['b/c', null, 'a/b/c']])
    // Without a local ref, a remote ref of another remote than the one of its branch still joins no group.
    assert.deepEqual(groupVersions([remote('upstream/feat/y')], () => 'origin'), [])
    assert.deepEqual(groupVersions([remote('a/b/c')], () => 'origin'), [])
  })
})

describe('officialBranch: a branch is closed when any of its kept refs holds a closed version', () => {
  // As the CLI does (lib/cli/pointer-official.mjs): the version is closed when its header is.
  const isClosedVersion = (version) => isClosed({ data: version.data ?? {} })
  const version = (name, local, status) => ({ name, local, declared: 'feat/x', commit: null, current: false, data: { status, branch: 'feat/x' } })
  const closedHoldersOf = (groups) => officialBranch({ groups, isClosedVersion, contains: () => false, independent: (commits) => commits }).closedHolders

  it('main local porte X ouvert (en retard), origin/main porte X clos : main est une branche où X est clos ; ouvert des deux côtés : elle ne l’est pas [FEAT-119 AC-25]', () => {
    assert.deepEqual(closedHoldersOf([{ branch: 'main', local: version('main', true, 'in-progress'), remote: version('origin/main', false, 'done') }]), ['main'])
    assert.deepEqual(closedHoldersOf([{ branch: 'main', local: version('main', true, 'in-progress'), remote: version('origin/main', false, 'in-progress') }]), [])
  })

  it('main local porte X clos et origin/main X ouvert, ou les deux X clos : main est une branche où X est clos, nommée une seule fois [FEAT-119 AC-25]', () => {
    assert.deepEqual(closedHoldersOf([{ branch: 'main', local: version('main', true, 'done'), remote: version('origin/main', false, 'in-progress') }]), ['main'])
    assert.deepEqual(closedHoldersOf([{ branch: 'main', local: version('main', true, 'done'), remote: version('origin/main', false, 'done') }]), ['main'])
  })
})

describe('splitRemoteRef: a remote ref splits on the longest known remote', () => {
  it('sépare le remote et la branche, au plus long remote connu, sinon au premier segment [FEAT-119 AC-3]', () => {
    assert.equal(splitRemoteRef('upstream/feat/x', ['origin', 'upstream']).branch, 'feat/x')
    assert.equal(splitRemoteRef('team/fork/feat/x', ['team', 'team/fork', 'origin']).branch, 'feat/x')
    assert.equal(splitRemoteRef('gone/feat/x', ['origin']).branch, 'feat/x')
    assert.equal(splitRemoteRef('upstream/feat/x', ['up', 'origin']).branch, 'feat/x')
  })
})
