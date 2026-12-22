// Reads and pushes of the number registry (rules in ../registry.mjs): the branch of the repository holding the work
// items, read and written through git without ever touching HEAD, the index or the working tree; and the file of the
// numbers given without a reservation, in the common git directory of that repository.

import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { nextAdrNumber } from '../adr.mjs'
import { atelierRootOf, FIXED_NAMES } from '../common.mjs'
import { highestWorkItemNumber } from '../identifiers.mjs'
import {
  classifyNumberRegistryPush, classifyPendingNumber, isNumberRegistryIdFree, nextNumberRegistryId, NUMBER_REGISTRY_ADR_TYPE,
  NUMBER_REGISTRY_ATTEMPTS, NUMBER_REGISTRY_REASONS, numberRegistryCallLimit, numberRegistryCommit, numberRegistryCountersWith,
  numberRegistryIdAfter, numberRegistryNumberOf, numberRegistryPushArguments, numberRegistryReservation,
  readNumberRegistryPending, readNumberRegistrySubject, readNumberRegistryTip, renderNumberRegistryPending,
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

// The tip of the branch as just fetched: { tip, counters }, or { reason, message } when nothing can be reserved on it.
function fetchRegistry(context, remote, trackingRef) {
  const fetched = reach(context, ['fetch', '--no-tags', '--no-recurse-submodules', remote, `+refs/heads/${BRANCH}:${trackingRef}`])
  if (fetched.status !== 0) {
    // An absent branch is proven by the remote itself, never deduced from the failure or from a tracking ref.
    const listed = reach(context, ['ls-remote', '--exit-code', remote, `refs/heads/${BRANCH}`])
    if (listed.status === 2) return { reason: NUMBER_REGISTRY_REASONS.fetchFailed, message: `la branche ${BRANCH} n'existe pas sur le remote ${remote}` }
    return { reason: NUMBER_REGISTRY_REASONS.fetchFailed, message: `la récupération de la branche ${remote}/${BRANCH} a échoué (${failureOf(fetched)})` }
  }
  const tip = local(context.root, ['rev-parse', '--verify', trackingRef])
  const { counters, problem } = readTip(context.root, tip)
  if (problem) return { reason: NUMBER_REGISTRY_REASONS.notARegistry, message: `la branche ${remote}/${BRANCH} n'est pas un registre des numéros : ${problem}` }
  return { tip, counters }
}

// The commit holding `files`, on top of `parent`, built from the objects alone.
function registryCommit(root, parent, { files, subject }) {
  const entries = Object.entries(files).map(([name, content]) => `100644 blob ${local(root, ['hash-object', '-w', '--stdin'], content)}\t${name}\n`)
  const tree = local(root, ['mktree'], entries.join(''))
  return local(root, ['commit-tree', tree, '-p', parent, '-m', subject])
}

// The reservations read in the history of `head`, the most recent first.
function readReservations(root, head) {
  return gitRaw(root, ['log', '--format=%an%x00%aI%x00%s', head]).split('\n').flatMap((line) => {
    const [author, date, subject = ''] = line.split('\0')
    const reservation = readNumberRegistrySubject(subject)
    return reservation ? [{ ...reservation, author, date }] : []
  })
}

// The commits to push on top of the tip of `registry`: the catch-up of the pending `entries`, in their order, then
// the reservation asked by `request` ({ type, title }), if any. `written` holds the identifiers these commits
// reserve, `caughtUp` also those the registry already had.
function prepareCommits(root, { tip, counters }, { entries, request }) {
  let head = tip
  let current = counters
  const written = new Set()
  const caughtUp = new Set()
  const collisions = []
  const belowCounter = []
  for (const { id, title } of entries) {
    const reservations = isNumberRegistryIdFree(id, current) ? [] : readReservations(root, head)
    const { status, reservation } = classifyPendingNumber(id, current, reservations)
    if (status === 'collision') collisions.push({ id, title, reservation })
    else if (status === 'below-counter') belowCounter.push({ id, title })
    else caughtUp.add(id)
    if (status !== 'free') continue
    head = registryCommit(root, head, numberRegistryCommit({ counters: current, id, title }))
    current = numberRegistryCountersWith(current, id)
    written.add(id)
  }
  let id = null
  if (request) {
    const reservation = numberRegistryReservation({ counters: current, ...request })
    head = registryCommit(root, head, reservation)
    id = reservation.id
  }
  return { head, id, written, caughtUp: [...caughtUp], collisions, belowCounter }
}

// What holds of the catch-up of `commits` when they are not pushed: only what the registry already had.
function withoutPush({ written, caughtUp, collisions, belowCounter }) {
  return {
    caughtUp: caughtUp.filter((id) => !written.has(id)),
    collisions: collisions.filter(({ reservation }) => !written.has(reservation.id)),
    belowCounter,
  }
}

// Pushes the catch-up of `entries` and the reservation of `request` (null for a catch-up alone) in one go.
// → { id, caughtUp, collisions, belowCounter } once done (`id`: the number reserved for `request`, else null), or
// { reason, message, refused, ...catch-up } why not; `refused` is the highest number whose push was refused because
// the branch had advanced (0 without one): another clone may hold it.
function pushToRegistry(root, remote, { entries, request }) {
  const context = { root, env: remoteEnv(root), startedAt: Date.now() }
  const trackingRef = `refs/remotes/${remote}/${BRANCH}`
  let refused = 0
  for (let attempt = 1; attempt <= NUMBER_REGISTRY_ATTEMPTS; attempt += 1) {
    const registry = fetchRegistry(context, remote, trackingRef)
    if (registry.reason) return { ...registry, refused }
    const commits = prepareCommits(root, registry, { entries, request })
    const { head, id, caughtUp, collisions, belowCounter } = commits
    const done = { id, caughtUp, collisions, belowCounter }
    // Nothing to write: the registry already holds what could be caught up.
    if (head === registry.tip) return done
    beforePush?.()
    const pushed = reach(context, numberRegistryPushArguments(remote, head))
    if (pushed.status === 0) {
      // The push only follows with a fetch refspec covering the branch, which a partial clone lacks.
      runGit(root, ['update-ref', trackingRef, head])
      return done
    }
    const { retry, summary } = classifyNumberRegistryPush(pushed.stdout || '')
    const failure = summary ?? failureOf(pushed)
    if (!retry) {
      const message = `le push sur ${remote}/${BRANCH} a échoué (${failure})`
      return { reason: NUMBER_REGISTRY_REASONS.pushFailed, message, refused, ...withoutPush(commits) }
    }
    if (id) refused = numberRegistryNumberOf(id)
    if (attempt === NUMBER_REGISTRY_ATTEMPTS) {
      // Reads the counter once more, so that the number given back passes what the others took meanwhile.
      fetchRegistry(context, remote, trackingRef)
      const message = `${attempt} push refusés sur ${remote}/${BRANCH} (${failure})`
      return { reason: NUMBER_REGISTRY_REASONS.refused, message, refused, ...withoutPush(commits) }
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

// Replaces the content of the file by `entries`, atomically. → null, or why it could not be done.
function writePendingNumbers({ path, problem }, entries) {
  if (problem) return problem
  if (!path) return 'le dépôt git est introuvable'
  const temporary = `${path}.${process.pid}.tmp`
  try {
    writeFileSync(temporary, renderNumberRegistryPending(entries))
    renameSync(temporary, path)
    return null
  } catch (error) {
    try {
      rmSync(temporary, { force: true })
    } catch {
      // Nothing more to do: the message returned already says that the file could not be written.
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

// ---------- Reservation and catch-up ----------

const NO_CATCH_UP = { caughtUp: [], collisions: [], belowCounter: [] }

// pushToRegistry on the remote of the default branch, any failure given as a reason.
function reachRegistry(root, { remote, remotes }, task) {
  if (!remote) return { reason: NUMBER_REGISTRY_REASONS.noRemoteChosen, message: remoteRefusalMessage(remotes, 'default'), ...NO_CATCH_UP }
  try {
    return { ...NO_CATCH_UP, ...pushToRegistry(root, remote, task) }
  } catch (error) {
    // A git command of the local repository failed while preparing the push (no identity, for instance).
    return { reason: NUMBER_REGISTRY_REASONS.pushFailed, message: error.message, ...NO_CATCH_UP }
  }
}

// Reserves the next number of `type` on the remote of the default branch (ADR 0028), whatever the current branch,
// after the catch-up of the pending numbers.
// → { id, reserved, reason, message, caughtUp, collisions, belowCounter, problem, noteProblem, removeProblem }.
// Not reserved, the number is noted as pending, unless `noteProblem` says why not; `removeProblem` says why the
// numbers caught up stay in the file; `problem` is the one of readPendingNumbers. Without any remote there is no
// registry: `reason` is `no-remote` and nothing is noted. Arguments already validated.
export function reserveNumber(projectRoot, config, { type, title }) {
  const root = atelierRootOf(projectRoot, config)
  const chosen = defaultBranchRemote(root)
  if (!chosen.remote && !chosen.remotes.length) {
    return { ...nextUnreservedId(projectRoot, config, type), reserved: false, reason: NUMBER_REGISTRY_REASONS.noRemote, message: null, ...NO_CATCH_UP }
  }
  const { entries, problem } = readPendingNumbers(root)
  const { reason = null, message = null, refused = 0, id: reservedId, caughtUp, collisions, belowCounter } = reachRegistry(root, chosen, { entries, request: { type, title } })
  // Read again: another worktree may have written it meanwhile.
  const pending = readPendingNumbers(root)
  const kept = pending.entries.filter((entry) => !caughtUp.includes(entry.id))
  const outcome = { reason, message, caughtUp, collisions, belowCounter, problem }
  if (!reason) {
    const removeProblem = kept.length < pending.entries.length ? writePendingNumbers(pending, kept) : null
    return { ...outcome, id: reservedId, reserved: true, removeProblem }
  }
  const highest = Math.max(refused, highestKnownNumber(projectRoot, config, chosen.remote, type))
  const id = numberRegistryIdAfter(type, highest, pending.entries)
  const noteProblem = writePendingNumbers(pending, [...kept, { id, title: title.trim() }])
  return { ...outcome, id, reserved: false, noteProblem }
}

// The catch-up of the pending numbers alone, without any access to the network when there is none.
// → same outcome as reserveNumber, `id` null and `reserved` false.
export function syncPendingNumbers(projectRoot, config) {
  const root = atelierRootOf(projectRoot, config)
  const { entries, problem } = readPendingNumbers(root)
  const nothing = { id: null, reserved: false, reason: null, message: null, ...NO_CATCH_UP, problem }
  if (!entries.length) return nothing
  const chosen = defaultBranchRemote(root)
  if (!chosen.remote && !chosen.remotes.length) return { ...nothing, reason: NUMBER_REGISTRY_REASONS.noRemote }
  const { reason = null, message = null, caughtUp, collisions, belowCounter } = reachRegistry(root, chosen, { entries, request: null })
  const pending = readPendingNumbers(root)
  const kept = pending.entries.filter((entry) => !caughtUp.includes(entry.id))
  const removeProblem = kept.length < pending.entries.length ? writePendingNumbers(pending, kept) : null
  return { ...nothing, reason, message, caughtUp, collisions, belowCounter, removeProblem }
}

// Removes the pending number `id` from the file. → { problem }: why nothing was removed, or null.
export function dropPendingNumber(projectRoot, config, id) {
  const pending = readPendingNumbers(atelierRootOf(projectRoot, config))
  if (pending.problem) return { problem: `${id} n’est pas retiré : ${pending.problem}` }
  const kept = pending.entries.filter((entry) => entry.id !== id)
  if (kept.length === pending.entries.length) return { problem: `${id} n’est pas dans les numéros en attente.` }
  const failure = writePendingNumbers(pending, kept)
  return { problem: failure && `${id} n’est pas retiré : ${failure}` }
}
