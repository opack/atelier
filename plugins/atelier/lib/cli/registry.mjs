// Reads and pushes of the number registry (rules in ../registry.mjs): the branch of the repository holding the work
// items, read and written through git without ever touching HEAD, the index or the working tree; and the file of the
// numbers given without a reservation, in the common git directory of that repository.

import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { nextAdrNumber } from '../adr.mjs'
import { atelierRootOf, FIXED_NAMES } from '../common.mjs'
import { highestWorkItemNumber } from '../identifiers.mjs'
import {
  classifyNumberRegistryPush, nextNumberRegistryId, NUMBER_REGISTRY_ADR_TYPE, NUMBER_REGISTRY_ATTEMPTS, NUMBER_REGISTRY_NO_REMOTE,
  numberRegistryCallLimit, numberRegistryIdAfter, numberRegistryNumberOf, numberRegistryPushArguments, numberRegistryReservation,
  readNumberRegistryPending, readNumberRegistryTip, renderNumberRegistryPending,
} from '../registry.mjs'
import { maskedAddress, remoteRefusalMessage } from '../remote.mjs'
import { visibleAdrPaths } from './adr-inventory.mjs'
import { catFileBatch, gitOutput, gitRaw, PUSH_LIMIT_MS, remoteEnv, runGit } from './common.mjs'
import { usedIdentifiers } from './identifiers.mjs'
import { defaultBranchRemote } from './remote.mjs'

const BRANCH = FIXED_NAMES.numberRegistryBranch

let beforePush = null

// For the tests of concurrency only: called between the reading of the counter and each push (null to remove).
export function setNumberRegistryBeforePush(callback) {
  beforePush = callback
}

let timeLimits = null

// For the tests only: { perCall, budget } in milliseconds instead of the delays of a reservation (null to restore).
export function setNumberRegistryTimeLimits(limits) {
  timeLimits = limits
}

// Why git gave nothing back: the delay, git itself, or the end of its error output.
function failureOf(result) {
  if (result.error) return result.error.code === 'ETIMEDOUT' ? 'délai dépassé' : result.error.message
  return maskedAddress((result.stderr || '').trim()) || `git a échoué (code ${result.status})`
}

// git on the remote, without a prompt, within what remains of the time of the reservation.
function reach({ root, env, startedAt }, gitArguments) {
  const timeout = numberRegistryCallLimit({ startedAt, now: Date.now(), perCall: PUSH_LIMIT_MS, ...timeLimits })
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

// → { id } once pushed, or { reason, refused } why the number could not be reserved; `refused` is the highest number
// whose push was refused because the branch had advanced (0 without one): another clone may hold it.
function pushReservation(root, remote, { type, title }) {
  const context = { root, env: remoteEnv(root), startedAt: Date.now() }
  const trackingRef = `refs/remotes/${remote}/${BRANCH}`
  let refused = 0
  for (let attempt = 1; attempt <= NUMBER_REGISTRY_ATTEMPTS; attempt += 1) {
    const registry = fetchRegistry(context, remote, trackingRef)
    if (registry.reason) return { reason: registry.reason, refused }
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
    if (!retry) return { reason: `le push sur ${remote}/${BRANCH} a échoué (${failure})`, refused }
    refused = numberRegistryNumberOf(reservation.id)
    if (attempt === NUMBER_REGISTRY_ATTEMPTS) {
      // Reads the counter once more, so that the number given back passes what the others took meanwhile.
      fetchRegistry(context, remote, trackingRef)
      return { reason: `${attempt} push refusés sur ${remote}/${BRANCH} (${failure})`, refused }
    }
  }
}

// ---------- Pending numbers ----------

// null outside a git repository.
function pendingNumbersPath(root) {
  const commonDirectory = gitOutput(root, ['rev-parse', '--git-common-dir'])
  return commonDirectory === null ? null : join(resolve(root, commonDirectory), FIXED_NAMES.pendingNumbers)
}

// → { path, entries, problem }: an unreadable file is read as empty, and `problem` says why; it is never rewritten.
function readPendingNumbers(root) {
  const path = pendingNumbersPath(root)
  if (!path || !existsSync(path)) return { path, entries: [], problem: null }
  let result
  try {
    result = readNumberRegistryPending(readFileSync(path, 'utf8'))
  } catch (error) {
    result = { entries: null, problem: error.message }
  }
  const problem = result.problem && `le fichier des numéros en attente ${path} est illisible, il est lu comme vide et n’est pas réécrit : ${result.problem}`
  return { path, entries: result.entries ?? [], problem }
}

// Adds `entry` to the file, atomically. → null, or why it could not be noted.
function notePendingNumber({ path, entries, problem }, entry) {
  if (problem) return problem
  if (!path) return 'le dépôt git est introuvable'
  const temporary = `${path}.${process.pid}.tmp`
  try {
    writeFileSync(temporary, renderNumberRegistryPending([...entries, entry]))
    renameSync(temporary, path)
    return null
  } catch (error) {
    try {
      rmSync(temporary, { force: true })
    } catch {
      // Nothing more to do: the message returned already says that the number could not be noted.
    }
    return `l’écriture de ${path} a échoué (${error.message})`
  }
}

// ---------- Numbers without a reservation ----------

// The counters of the tracking ref of `remote`, null when it is missing or not a readable registry.
function trackedCounters(root, remote) {
  const tip = remote ? gitOutput(root, ['rev-parse', '--verify', '--quiet', `refs/remotes/${remote}/${BRANCH}^{commit}`]) : null
  return tip ? readTip(root, tip).counters : null
}

// The highest number of `type` given, as far as the clone knows without the network: the tracking ref when it is a
// readable registry, else what the current sources show.
function highestKnownNumber(projectRoot, config, remote, type) {
  const root = atelierRootOf(projectRoot, config)
  const counters = trackedCounters(root, remote)
  if (counters) return numberRegistryNumberOf(nextNumberRegistryId(type, counters)) - 1
  return type === NUMBER_REGISTRY_ADR_TYPE
    ? Number(nextAdrNumber(visibleAdrPaths(root, config), config)) - 1
    : highestWorkItemNumber(usedIdentifiers(projectRoot, config))
}

// The next identifier of `type`, without the network nor any write. → { id, problem } (see readPendingNumbers).
export function nextUnreservedId(projectRoot, config, type) {
  const root = atelierRootOf(projectRoot, config)
  const { entries, problem } = readPendingNumbers(root)
  const highest = highestKnownNumber(projectRoot, config, defaultBranchRemote(root).remote, type)
  return { id: numberRegistryIdAfter(type, highest, entries), problem }
}

// ---------- Reservation ----------

// Reserves the next number of `type` on the remote of the default branch (ADR 0028), whatever the current branch.
// → { id, reserved: true }, or { id, reserved: false, reason, noteProblem }: the number is then noted as pending,
// unless `noteProblem` says why not. Without any remote there is no registry: `reason` is NUMBER_REGISTRY_NO_REMOTE,
// nothing is noted and `problem` is the one of readPendingNumbers. Arguments already validated.
export function reserveNumber(projectRoot, config, { type, title }) {
  const root = atelierRootOf(projectRoot, config)
  const { remote, remotes } = defaultBranchRemote(root)
  if (!remote && !remotes.length) return { ...nextUnreservedId(projectRoot, config, type), reserved: false, reason: NUMBER_REGISTRY_NO_REMOTE }
  let outcome
  if (!remote) {
    outcome = { reason: remoteRefusalMessage(remotes, 'default') }
  } else {
    try {
      outcome = pushReservation(root, remote, { type, title })
    } catch (error) {
      outcome = { reason: error.message }
    }
  }
  if (outcome.id) return { id: outcome.id, reserved: true }
  const pending = readPendingNumbers(root)
  const highest = Math.max(outcome.refused ?? 0, highestKnownNumber(projectRoot, config, remote, type))
  const id = numberRegistryIdAfter(type, highest, pending.entries)
  const noteProblem = notePendingNumber(pending, { id, title: title.trim() })
  return { id, reserved: false, reason: outcome.reason, noteProblem }
}
