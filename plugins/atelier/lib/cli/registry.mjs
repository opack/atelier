// Reads and pushes of the number registry (rules in ../registry.mjs): the branch of the repository holding the work
// items, read and written through git without ever touching HEAD, the index or the working tree; created from the
// sources when the remote has none. The file of the numbers given without a reservation is in registry-pending.mjs,
// the check of a given identifier in registry-check.mjs.

import { nextAdrNumber } from '../adr.mjs'
import { atelierRootOf, FIXED_NAMES } from '../common.mjs'
import { highestWorkItemNumber } from '../identifiers.mjs'
import {
  classifyNumberRegistryPush, nextNumberRegistryId, NUMBER_REGISTRY_ADR_TYPE, NUMBER_REGISTRY_ATTEMPTS,
  NUMBER_REGISTRY_REASONS, numberRegistryCallLimit, numberRegistryCatchUpWithoutPush, numberRegistryCommit,
  numberRegistryIdAfter, numberRegistryNumberOf, numberRegistryPushArguments, numberRegistryRootCommit,
  numberRegistryRootCounters, planNumberRegistryCatchUp, readNumberRegistrySubject, readNumberRegistryTip,
} from '../registry.mjs'
import { maskedAddress, remoteRefusalMessage } from '../remote.mjs'
import { visibleAdrPaths } from './adr-inventory.mjs'
import { catFileBatch, gitOutput, gitRaw, PUSH_LIMIT_MS, remoteEnv, runGit } from './common.mjs'
import { usedIdentifiers, workItemFolders } from './identifiers.mjs'
import { readPendingNumbers, writePendingNumbers } from './registry-pending.mjs'
import { defaultBranchRemote } from './remote.mjs'

const BRANCH = FIXED_NAMES.numberRegistryBranch
const NO_CATCH_UP = { caughtUp: [], collisions: [], belowCounter: [] }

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
    if (listed.status === 2) return { reason: NUMBER_REGISTRY_REASONS.noRegistry, message: `la branche ${BRANCH} n'existe pas sur le remote ${remote}` }
    return { reason: NUMBER_REGISTRY_REASONS.fetchFailed, message: `la récupération de la branche ${remote}/${BRANCH} a échoué (${failureOf(fetched)})` }
  }
  const tip = local(context.root, ['rev-parse', '--verify', trackingRef])
  const { counters, problem } = readTip(context.root, tip)
  if (problem) return { reason: NUMBER_REGISTRY_REASONS.notARegistry, message: `la branche ${remote}/${BRANCH} n'est pas un registre des numéros : ${problem}` }
  return { tip, counters }
}

// Every branch of the remote, by an explicit refspec: a partial clone does not follow them.
// → null, or { reason, message } when they could not be fetched.
function fetchBranches(context, remote) {
  const fetched = reach(context, ['fetch', '--no-tags', '--no-recurse-submodules', remote, `+refs/heads/*:refs/remotes/${remote}/*`])
  if (fetched.status === 0) return null
  return { reason: NUMBER_REGISTRY_REASONS.fetchFailed, message: `la récupération des branches de ${remote} a échoué (${failureOf(fetched)})` }
}

// The registry to create: its root commit, built from the sources once every branch is fetched.
// → { tip, counters, created: true }, or { reason, message }.
function bootstrapRegistry(context, remote, rootCounters) {
  const failure = fetchBranches(context, remote)
  if (failure) return failure
  const counters = rootCounters()
  return { tip: registryCommit(context.root, null, numberRegistryRootCommit(counters)), counters, created: true }
}

// The registry of `remote` and the branches, as just fetched, without writing anything on the remote:
// → { reservations } when it is readable, else { reason, message }.
export function readRemoteRegistry(root, remote) {
  const context = { root, env: remoteEnv(root), startedAt: Date.now() }
  try {
    const registry = fetchRegistry(context, remote, `refs/remotes/${remote}/${BRANCH}`)
    // The folders of the branches are still worth reading when only the registry is at fault.
    const failure = registry.reason === NUMBER_REGISTRY_REASONS.fetchFailed ? null : fetchBranches(context, remote)
    if (registry.reason) return registry
    return failure ?? { reservations: readReservations(root, registry.tip) }
  } catch (error) {
    // A git command of the local repository failed while reading what was fetched.
    return { reason: NUMBER_REGISTRY_REASONS.fetchFailed, message: error.message }
  }
}

// The commit holding `files`, on top of `parent` (null for a commit without parent), built from the objects alone.
function registryCommit(root, parent, { files, subject }) {
  const entries = Object.entries(files).map(([name, content]) => `100644 blob ${local(root, ['hash-object', '-w', '--stdin'], content)}\t${name}\n`)
  const tree = local(root, ['mktree'], entries.join(''))
  return local(root, ['commit-tree', tree, ...(parent ? ['-p', parent] : []), '-m', subject])
}

// The reservations read in the history of `head`, the most recent first.
function readReservations(root, head) {
  return gitRaw(root, ['log', '--format=%an%x00%aI%x00%s', head]).split('\n').flatMap((line) => {
    const [author, date, subject = ''] = line.split('\0')
    const reservation = readNumberRegistrySubject(subject)
    return reservation ? [{ ...reservation, author, date }] : []
  })
}

// The plan of the push on top of the tip of `registry` (see planNumberRegistryCatchUp), and its commits built:
// → { plan, head, id (the number reserved for `request`, else null), collisions }.
function prepareCommits(root, { tip, counters }, { entries, request }) {
  const reservations = entries.length ? readReservations(root, tip) : []
  const plan = planNumberRegistryCatchUp({ counters, entries, request, reservations })
  let head = tip
  const built = new Map()
  for (const commit of plan.commits) {
    head = registryCommit(root, head, numberRegistryCommit(commit))
    built.set(commit.id, head)
  }
  // A reservation of this very pass has its author and date once its commit is built.
  const collisions = plan.collisions.map((collision) => {
    const commit = built.get(collision.reservation.id)
    if (!commit) return collision
    const [author, date] = gitRaw(root, ['show', '-s', '--format=%an%x00%aI', commit]).trim().split('\0')
    return { ...collision, reservation: { ...collision.reservation, author, date } }
  })
  return { plan, head, id: request ? plan.commits.at(-1).id : null, collisions }
}

// What holds of a catch-up that is not pushed: nothing on a registry that was never created.
function withoutPush({ created }, plan) {
  return created ? NO_CATCH_UP : numberRegistryCatchUpWithoutPush(plan)
}

// The counters of a registry to create: the sources of `next-id` and of the ADR numbering, the work item folders
// being read on every branch.
function sourceCounters(projectRoot, config, pending) {
  const root = atelierRootOf(projectRoot, config)
  const names = [...usedIdentifiers(projectRoot, config), ...workItemFolders(root, config).map(({ name }) => name)]
  return numberRegistryRootCounters({ names, adrPaths: visibleAdrPaths(root, config), pending, config })
}

// Pushes the catch-up of `entries` and the reservation of `request` (null for a catch-up alone) in one go, on a
// registry first created from `rootCounters` when the remote has none.
// → { id, caughtUp, collisions, belowCounter, created } once done (`id`: the number reserved for `request`, else
// null; `created`: the remote where the registry was just created, else null), or
// { reason, message, refused, ...catch-up } why not; `refused` is the highest number whose push was refused because
// the branch had advanced (0 without one): another clone may hold it.
function pushToRegistry(root, remote, { entries, request, rootCounters }) {
  const context = { root, env: remoteEnv(root), startedAt: Date.now() }
  const trackingRef = `refs/remotes/${remote}/${BRANCH}`
  let refused = 0
  for (let attempt = 1; attempt <= NUMBER_REGISTRY_ATTEMPTS; attempt += 1) {
    let registry = fetchRegistry(context, remote, trackingRef)
    if (registry.reason === NUMBER_REGISTRY_REASONS.noRegistry) registry = bootstrapRegistry(context, remote, rootCounters)
    if (registry.reason) return { ...registry, refused }
    const { plan, head, id, collisions } = prepareCommits(root, registry, { entries, request })
    const done = { id, caughtUp: plan.caughtUp, collisions, belowCounter: plan.belowCounter }
    // Nothing to write: the registry already holds what could be caught up.
    if (head === registry.tip && !registry.created) return done
    beforePush?.()
    const pushed = reach(context, numberRegistryPushArguments(remote, head))
    if (pushed.status === 0) {
      // The push only follows with a fetch refspec covering the branch, which a partial clone lacks.
      runGit(root, ['update-ref', trackingRef, head])
      return { ...done, created: registry.created ? remote : null }
    }
    const { retry, summary } = classifyNumberRegistryPush(pushed.stdout || '')
    const failure = summary ?? failureOf(pushed)
    if (!retry) {
      const message = `le push sur ${remote}/${BRANCH} a échoué (${failure})`
      return { reason: NUMBER_REGISTRY_REASONS.pushFailed, message, refused, ...withoutPush(registry, plan) }
    }
    if (id) refused = numberRegistryNumberOf(id)
    if (attempt === NUMBER_REGISTRY_ATTEMPTS) {
      // Reads the counter once more, so that the number given back passes what the others took meanwhile.
      fetchRegistry(context, remote, trackingRef)
      const message = `${attempt} push refusés sur ${remote}/${BRANCH} (${failure})`
      return { reason: NUMBER_REGISTRY_REASONS.refused, message, refused, ...withoutPush(registry, plan) }
    }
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
export function highestKnownNumber(projectRoot, config, remote, type) {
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
// → { id, reserved, reason, message, caughtUp, collisions, belowCounter, created, problem, noteProblem,
// removeProblem }.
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
  const rootCounters = () => sourceCounters(projectRoot, config, entries)
  const { reason = null, message = null, refused = 0, id: reservedId, caughtUp, collisions, belowCounter, created = null } = reachRegistry(root, chosen, { entries, request: { type, title }, rootCounters })
  // Read again: another worktree may have written it meanwhile.
  const pending = readPendingNumbers(root)
  const kept = pending.entries.filter((entry) => !caughtUp.includes(entry.id))
  const outcome = { reason, message, caughtUp, collisions, belowCounter, created, problem }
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
  const rootCounters = () => sourceCounters(projectRoot, config, entries)
  const { reason = null, message = null, caughtUp, collisions, belowCounter, created = null } = reachRegistry(root, chosen, { entries, request: null, rootCounters })
  const pending = readPendingNumbers(root)
  const kept = pending.entries.filter((entry) => !caughtUp.includes(entry.id))
  const removeProblem = kept.length < pending.entries.length ? writePendingNumbers(pending, kept) : null
  return { ...nothing, reason, message, caughtUp, collisions, belowCounter, created, removeProblem }
}
