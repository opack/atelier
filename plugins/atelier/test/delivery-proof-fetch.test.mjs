import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { pathToFileURL } from 'node:url'
import { commitFiles, git, temporaryDirectory } from './helpers.mjs'
import { clientRepository, configDirectory, writeRegistry } from './helpers-companion.mjs'
import { CLIENT, deliveryIn, develop, followed, NOT_PROVEN, PROVEN, reviewedAt, squashMerge, UNKNOWN_COMMIT, unverifiable, unverifiableLines } from './helpers-delivery.mjs'
import { tracedRun } from './helpers-pointer.mjs'

// The reviewed commits that the clone of the client project lacks (squash merge, branch deleted): `atelier overview`
// asks the remote for them by their hash before it seeks the proof of delivery (delivery-proof.test.mjs).

const OTHER_UNKNOWN_COMMIT = 'fedcba9876543210fedcba9876543210fedcba98'

// The remote of the client, built once, never changed by a test: `address`, and `commits`, the reviewed ones. The
// branches of `squashed`, `twice` (two commits) and `waiting` (not merged) are deleted, the one of `kept` is not.
let remoteBuilt = null
function clientRemote() {
  if (!remoteBuilt) {
    const remote = clientRepository()
    commitFiles(remote, { 'src/app.js': 'application\n' }, 'chore: sources')
    const commits = {
      squashed: develop(remote, 'squashed', { 'src/squashed.js': 'un\n' }),
      twice: develop(remote, 'twice', { 'src/twice-1.js': 'un\n' }, { 'src/twice-2.js': 'deux\n' }),
      waiting: develop(remote, 'waiting', { 'src/waiting.js': 'pas fusionné\n' }),
      kept: develop(remote, 'kept', { 'src/kept.js': 'un\n' }),
    }
    for (const branch of ['squashed', 'twice', 'kept']) {
      squashMerge(remote, branch)
    }
    git(remote, 'branch', '-q', '-D', 'squashed', 'twice', 'waiting')
    remoteBuilt = { address: pathToFileURL(remote).href, commits }
  }
  return remoteBuilt
}

// A clone of the remote, which it names `remoteName`, made with `options`, and its companion holding `workItems`.
// A clone by address takes only what the branches of the remote reach. Git reaches the https address of the client
// in the local remote.
function clonedWorld(workItems, { remoteName = 'origin', options = [] } = {}) {
  const { address } = clientRemote()
  const parent = temporaryDirectory('atelier-delivery-clone-')
  git(parent, 'clone', '-q', '-o', remoteName, ...options, address, 'app')
  const project = join(parent, 'app')
  git(project, 'remote', 'set-url', remoteName, `https://${CLIENT}.git`)
  git(project, 'config', `url.${address}.insteadOf`, `https://${CLIENT}.git`)
  return followed(project, workItems)
}

// `atelier overview --json` in the project (exit code 0 checked): its model, its run, and its `git fetch` processes,
// the first one being the usual fetch of the remote.
function overviewWithFetches({ project, companion }) {
  const configDir = configDirectory()
  writeRegistry(configDir, { [CLIENT]: companion })
  const { run: result, fetches } = tracedRun(project, ['overview', '--json'], { CLAUDE_CONFIG_DIR: configDir })
  assert.equal(result.status, 0, result.output)
  return { model: JSON.parse(result.stdout), result, fetches }
}

const refsOf = (directory) => git(directory, 'for-each-ref')

describe('reviewed commits absent from the clone, some of them unknown to the remote', () => {
  // Read once, at the first test that needs it.
  let read = null
  function overview() {
    if (!read) {
      const { commits } = clientRemote()
      // An unknown commit before the ones to fetch, another after them.
      const world = clonedWorld([
        reviewedAt('FEAT-1', UNKNOWN_COMMIT), reviewedAt('FEAT-2', commits.squashed), reviewedAt('FEAT-3', commits.twice),
        reviewedAt('FEAT-4', commits.waiting), reviewedAt('FEAT-5', OTHER_UNKNOWN_COMMIT),
      ])
      const refsBefore = refsOf(world.project)
      read = { ...overviewWithFetches(world), project: world.project, refsBefore, refsAfter: refsOf(world.project) }
    }
    return read
  }

  it('commit que le remote a encore : récupéré, le code livré est prouvé et le code en attente ne l’est pas [FEAT-146 AC-17]', () => {
    const { model } = overview()
    assert.deepEqual(['FEAT-2', 'FEAT-3', 'FEAT-4'].map((id) => deliveryIn(model, id)), [PROVEN, PROVEN, NOT_PROVEN])
  })

  it('récupérer un commit revu ne crée aucune référence [FEAT-146 AC-17]', () => {
    const { model, refsBefore, refsAfter } = overview()
    // Holds only once the commit has been fetched.
    assert.deepEqual(deliveryIn(model, 'FEAT-2'), PROVEN)
    assert.equal(refsAfter, refsBefore)
  })

  // Git writes the objects of a small fetch one by one, the commit first: cut there, it would leave a commit without
  // its files, never asked for again. A pack is kept whole or not at all.
  it('commit récupéré : gardé dans un paquet avec ses fichiers, jamais comme objet isolé [FEAT-146 AC-17]', () => {
    const { model, project } = overview()
    const { squashed } = clientRemote().commits
    // Holds only once the commit has been fetched.
    assert.deepEqual(deliveryIn(model, 'FEAT-2'), PROVEN)
    assert.equal(existsSync(join(project, '.git', 'objects', squashed.slice(0, 2), squashed.slice(2))), false, `${squashed} est un objet isolé`)
  })

  it('commit introuvable même sur le remote : livraison non vérifiable, cause dite une fois pour ces seuls chantiers [FEAT-146 AC-3]', () => {
    const { model, result } = overview()
    assert.deepEqual(['FEAT-1', 'FEAT-5'].map((id) => deliveryIn(model, id)), [unverifiable('commit-not-found'), unverifiable('commit-not-found')])
    const said = unverifiableLines(result)
    assert.equal(said.length, 1, result.stderr)
    assert.match(said[0], /introuvable/)
    assert.deepEqual(said[0].match(/FEAT-\d+/g), ['FEAT-1', 'FEAT-5'])
  })
})

describe('requests of the reviewed commits to the remote', () => {
  it('seul un commit absent dont la preuve est cherchée est demandé, une seule fois et sans invite [FEAT-146 AC-17]', () => {
    const { commits } = clientRemote()
    const world = clonedWorld([
      reviewedAt('FEAT-1', commits.squashed),
      reviewedAt('FEAT-2', commits.kept),
      { id: 'FEAT-3', status: 'signed', relations: { reviewed_commit: UNKNOWN_COMMIT } },
      { id: 'FEAT-4', status: 'done', relations: { reviewed_commit: UNKNOWN_COMMIT, delivered_at: '2026-12-20' } },
      // Known to the remote, but not a full hash.
      reviewedAt('FEAT-5', 'main'),
    ])
    const first = overviewWithFetches(world)
    assert.deepEqual(deliveryIn(first.model, 'FEAT-1'), PROVEN)
    assert.deepEqual(deliveryIn(first.model, 'FEAT-5'), unverifiable('commit-not-found'))
    assert.deepEqual(first.fetches.map(({ prompt }) => prompt), ['0', '0'])
    const request = first.fetches.find(({ args }) => args.some((argument) => argument.includes(commits.squashed)))
    assert.ok(request, JSON.stringify(first.fetches))
    const unexpected = request.args.filter((argument) => argument.includes(commits.kept) || argument.includes(UNKNOWN_COMMIT) || /^\+?main\b/.test(argument))
    assert.deepEqual(unexpected, [])

    // The commit is now in the clone.
    const second = overviewWithFetches(world)
    assert.deepEqual(deliveryIn(second.model, 'FEAT-1'), PROVEN)
    assert.equal(second.fetches.length, 1, JSON.stringify(second.fetches))
  })

  it('remote injoignable : aucun commit ne lui est demandé ; de nouveau joignable, il donne le commit [FEAT-146 AC-3, AC-17]', () => {
    const { address, commits } = clientRemote()
    const world = clonedWorld([reviewedAt('FEAT-1', commits.squashed)])
    git(world.project, 'config', '--rename-section', `url.${address}`, `url.${address}-injoignable`)
    const unreachable = overviewWithFetches(world)
    assert.deepEqual(unreachable.model.fetch, { outcome: 'failed' })
    assert.deepEqual(deliveryIn(unreachable.model, 'FEAT-1'), unverifiable('commit-not-found'))
    assert.equal(unreachable.fetches.length, 1, JSON.stringify(unreachable.fetches))

    git(world.project, 'config', '--rename-section', `url.${address}-injoignable`, `url.${address}`)
    assert.deepEqual(deliveryIn(overviewWithFetches(world).model, 'FEAT-1'), PROVEN)
  })

  it('remote qui refuse un commit hors de ses branches : non vérifiable, sans priver les autres chantiers du leur [FEAT-146 AC-3, AC-17]', () => {
    const { commits } = clientRemote()
    // The clone knows `main` only: `kept`, the tip of another branch, is absent from it too.
    const world = clonedWorld([reviewedAt('FEAT-1', commits.squashed), reviewedAt('FEAT-2', commits.kept)], { options: ['--single-branch'] })
    // Before the version 2 of its protocol, git serves only the commits that the remote advertises.
    git(world.project, 'config', 'protocol.version', '0')
    const { model } = overviewWithFetches(world)
    assert.deepEqual(['FEAT-1', 'FEAT-2'].map((id) => deliveryIn(model, id)), [unverifiable('commit-not-found'), PROVEN])
  })

  it('dix commits inconnus du remote : huit demandes au plus [FEAT-146 AC-3]', () => {
    const world = clonedWorld([...'123456789a'].map((digit, index) => reviewedAt(`FEAT-${index + 1}`, digit.repeat(40))))
    const { model, fetches } = overviewWithFetches(world)
    assert.deepEqual(model.workItems.map(({ id }) => deliveryIn(model, id)), Array(10).fill(unverifiable('commit-not-found')))
    // The usual fetch of the remote comes first.
    const requests = fetches.length - 1
    assert.ok(requests >= 1 && requests <= 8, `${requests} demandes`)
  })
})

describe('reviewed commit absent from a shallow clone', () => {
  it('commit récupéré et livraison prouvée sans approfondir le clone [FEAT-146 AC-17]', () => {
    const { commits } = clientRemote()
    // The clone goes down to the start of the work items, not to the first commit. Its remote is not `origin`: the
    // commit is asked of the remote of the rule (ADR 0028).
    const { project, companion } = clonedWorld([reviewedAt('FEAT-1', commits.squashed)], { remoteName: 'amont', options: ['--depth', '4'] })
    const boundary = () => readFileSync(join(project, '.git', 'shallow'), 'utf8')
    const before = boundary()
    const { model } = overviewWithFetches({ project, companion })
    assert.deepEqual(deliveryIn(model, 'FEAT-1'), PROVEN)
    assert.equal(boundary(), before)
  })
})
