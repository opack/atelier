// Reads and pushes of the number registry (rules in ../registry.mjs): the branch of the repository holding the work
// items, read and written through git without ever touching HEAD, the index or the working tree.

import { nextAdrNumber } from '../adr.mjs'
import { atelierRootOf, FIXED_NAMES } from '../common.mjs'
import { highestWorkItemNumber } from '../identifiers.mjs'
import {
  classifyNumberRegistryPush, nextNumberRegistryId, NUMBER_REGISTRY_ADR_TYPE, NUMBER_REGISTRY_ATTEMPTS, numberRegistryCallLimit,
  numberRegistryIdAfter, numberRegistryPushArguments, numberRegistryReservation, readNumberRegistryTip,
} from '../registry.mjs'
import { maskedAddress, remoteRefusalMessage } from '../remote.mjs'
import { visibleAdrPaths } from './adr.mjs'
import { catFileBatch, gitOutput, gitRaw, remoteEnv, runGit } from './common.mjs'
import { PUSH_LIMIT_MS } from './commit-docs.mjs'
import { usedIdentifiers } from './identifiers.mjs'
import { defaultBranchRemote } from './remote.mjs'

const BRANCH = FIXED_NAMES.numberRegistryBranch

let beforePush = null

// For the tests of concurrency only: called between the reading of the counter and each push (null to remove).
export function setNumberRegistryBeforePush(callback) {
  beforePush = callback
}

// Why git gave nothing back: the delay, git itself, or the end of its error output.
function failureOf(result) {
  if (result.error) return result.error.code === 'ETIMEDOUT' ? 'délai dépassé' : result.error.message
  return maskedAddress((result.stderr || '').trim()) || `git a échoué (code ${result.status})`
}

// git on the remote, without a prompt, within what remains of the time of the reservation.
function reach({ root, env, startedAt }, gitArguments) {
  const timeout = numberRegistryCallLimit({ startedAt, now: Date.now(), perCall: PUSH_LIMIT_MS })
  if (timeout === 0) return { status: null, stdout: '', stderr: 'durée totale de la réservation dépassée' }
  return runGit(root, gitArguments, { env, timeout })
}

// git on the local repository; an error ends the reservation.
function local(root, gitArguments, input) {
  const result = runGit(root, gitArguments, { input })
  if (result.status !== 0) throw new Error(failureOf(result))
  return result.stdout.trim()
}

// The counters at `commit` (see readNumberRegistryTip).
function readTip(root, commit) {
  const entries = gitRaw(root, ['ls-tree', '-z', commit]).split('\0').filter(Boolean).map((line) => {
    const tab = line.indexOf('\t')
    const [, type, id] = line.slice(0, tab).split(' ')
    return { name: line.slice(tab + 1), type, id }
  })
  const blobs = catFileBatch(root, entries.filter(({ type }) => type === 'blob').map(({ id }) => id))
  const contents = new Map(blobs.map(({ id, content }) => [id, content.toString('utf8')]))
  return readNumberRegistryTip(Object.fromEntries(entries.map(({ name, id }) => [name, contents.get(id) ?? null])))
}

// The tip of the branch as just fetched: { tip, counters }, or { reason } when nothing can be reserved on it.
function fetchRegistry(context, remote, trackingRef) {
  const fetched = reach(context, ['fetch', '--no-tags', '--no-recurse-submodules', remote, `+refs/heads/${BRANCH}:${trackingRef}`])
  if (fetched.status !== 0) {
    // An absent branch is proven by the remote itself, never deduced from the failure or from a tracking ref.
    const listed = reach(context, ['ls-remote', '--exit-code', remote, `refs/heads/${BRANCH}`])
    if (listed.status === 2) return { reason: `la branche ${BRANCH} n'existe pas sur le remote ${remote}` }
    return { reason: `la récupération de la branche ${remote}/${BRANCH} a échoué (${failureOf(fetched)})` }
  }
  const tip = local(context.root, ['rev-parse', '--verify', trackingRef])
  const { counters, problem } = readTip(context.root, tip)
  if (problem) return { reason: `la branche ${remote}/${BRANCH} n'est pas un registre des numéros : ${problem}` }
  return { tip, counters }
}

// The commit holding `files`, on top of `parent`, built from the objects alone.
function registryCommit(root, parent, { files, subject }) {
  const entries = Object.entries(files).map(([name, content]) => `100644 blob ${local(root, ['hash-object', '-w', '--stdin'], content)}\t${name}\n`)
  const tree = local(root, ['mktree'], entries.join(''))
  return local(root, ['commit-tree', tree, '-p', parent, '-m', subject])
}

// → { id } once pushed, or { reason } why the number could not be reserved.
function pushReservation(root, remote, { type, title }) {
  const context = { root, env: remoteEnv(root), startedAt: Date.now() }
  const trackingRef = `refs/remotes/${remote}/${BRANCH}`
  for (let attempt = 1; attempt <= NUMBER_REGISTRY_ATTEMPTS; attempt += 1) {
    const registry = fetchRegistry(context, remote, trackingRef)
    if (registry.reason) return registry
    const reservation = numberRegistryReservation({ counters: registry.counters, type, title })
    const commit = registryCommit(root, registry.tip, reservation)
    beforePush?.()
    const pushed = reach(context, numberRegistryPushArguments(remote, commit))
    if (pushed.status === 0) {
      // The push only follows with a fetch refspec covering the branch, which a partial clone lacks.
      runGit(root, ['update-ref', trackingRef, commit])
      return { id: reservation.id }
    }
    const { retry, summary } = classifyNumberRegistryPush(pushed.stdout || '')
    const failure = summary ?? failureOf(pushed)
    if (!retry) return { reason: `le push sur ${remote}/${BRANCH} a échoué (${failure})` }
    if (attempt === NUMBER_REGISTRY_ATTEMPTS) return { reason: `${attempt} push refusés sur ${remote}/${BRANCH} (${failure})` }
  }
}

// The number to give without a reservation: above the tracking ref when it is a readable registry, else above what
// the current sources show.
function unreservedId(projectRoot, config, remote, type) {
  const root = atelierRootOf(projectRoot, config)
  const tip = remote ? gitOutput(root, ['rev-parse', '--verify', '--quiet', `refs/remotes/${remote}/${BRANCH}^{commit}`]) : null
  const counters = tip ? readTip(root, tip).counters : null
  if (counters) return nextNumberRegistryId(type, counters)
  const highest = type === NUMBER_REGISTRY_ADR_TYPE
    ? Number(nextAdrNumber(visibleAdrPaths(root, config), config)) - 1
    : highestWorkItemNumber(usedIdentifiers(projectRoot, config))
  return numberRegistryIdAfter(type, highest)
}

// Reserves the next number of `type` on the remote of the default branch (ADR 0028), whatever the current branch.
// → { id, reserved: true }, or { id, reserved: false, reason }. Arguments already validated.
export function reserveNumber(projectRoot, config, { type, title }) {
  const root = atelierRootOf(projectRoot, config)
  const { remote, remotes } = defaultBranchRemote(root)
  let outcome
  if (!remote) {
    outcome = { reason: remotes.length ? remoteRefusalMessage(remotes, 'default') : 'le dépôt n’a aucun remote' }
  } else {
    try {
      outcome = pushReservation(root, remote, { type, title })
    } catch (error) {
      outcome = { reason: error.message }
    }
  }
  if (outcome.id) return { id: outcome.id, reserved: true }
  return { id: unreservedId(projectRoot, config, remote, type), reserved: false, reason: outcome.reason }
}
