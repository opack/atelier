// The registry of the numbers (ADR 0055): the branch holding the last work item and ADR numbers given, one commit per
// number. Not the registry of the companions (ADR 0020). Pure functions: no access to the disk, git or the
// environment; the reads and pushes through git are in cli/registry.mjs.

import { FIXED_NAMES, WORK_ITEM_TYPES } from './common.mjs'

// The type that takes its number from the ADR counter, beside the work item types.
export const NUMBER_REGISTRY_ADR_TYPE = FIXED_NAMES.adr.toUpperCase()

export const NUMBER_REGISTRY_ATTEMPTS = 5

// A whole reservation never lasts longer.
export const NUMBER_REGISTRY_BUDGET_MS = 30000

// Counter → its file at the tip of the branch.
const COUNTER_FILES = { workItem: FIXED_NAMES.lastWorkItemId, adr: FIXED_NAMES.lastAdrId }

// ---------- Arguments ----------

// Why `type` and `title` cannot be reserved (usage error), or null. `type` is in upper case.
export function numberRegistryArgumentsProblem(type, title) {
  const types = [...WORK_ITEM_TYPES, NUMBER_REGISTRY_ADR_TYPE]
  if (!types.includes(type)) return `Type inconnu : ${type}. Types possibles : ${types.join(', ')}.`
  if (!title?.trim()) return 'Titre vide : donne le titre entre guillemets.'
  if (/[\r\n]/.test(title)) return 'Le titre doit tenir sur une seule ligne.'
  return null
}

// ---------- Strict reading of the tip ----------

// `files`: name → content of every entry at the tip (null for an entry that is not a file).
// → { counters: { workItem, adr }, problem: null }, or { counters: null, problem } naming the faulty element.
export function readNumberRegistryTip(files) {
  const refused = (problem) => ({ counters: null, problem })
  const expected = Object.values(COUNTER_FILES)
  const missing = expected.find((name) => !Object.hasOwn(files, name))
  if (missing) return refused(`le fichier ${missing} manque`)
  const extra = Object.keys(files).find((name) => !expected.includes(name))
  if (extra) return refused(`le fichier ${extra} est en trop`)
  const counters = {}
  for (const [counter, name] of Object.entries(COUNTER_FILES)) {
    const digits = files[name]?.match(/^(0|[1-9][0-9]*)\n$/)?.[1]
    if (digits === undefined || !Number.isSafeInteger(Number(digits))) {
      return refused(`le fichier ${name} ne contient pas un entier décimal sans zéro en tête suivi d'un saut de ligne (${JSON.stringify(files[name])})`)
    }
    counters[counter] = Number(digits)
  }
  return { counters, problem: null }
}

// ---------- Pending numbers ----------

// A work item identifier or `ADR NNNN`, as the registry writes them.
const IDENTIFIER = `(?:${WORK_ITEM_TYPES.join('|')})-[1-9][0-9]*|${NUMBER_REGISTRY_ADR_TYPE} (?:[0-9]{4}|[1-9][0-9]{4,})`

// The identifier, then the title from the first tabulation on: it may hold others.
const PENDING_LINE = new RegExp(`^(${IDENTIFIER})\t([^\r]*)$`)

// The file of the numbers given without a reservation, one `<ID>\t<title>` line each.
// → { entries: [{ id, title }], problem: null }, or { entries: null, problem } naming the faulty line.
export function readNumberRegistryPending(text) {
  const lines = text.split('\n')
  if (lines.at(-1) === '') lines.pop()
  const entries = []
  for (const [index, line] of lines.entries()) {
    const [, id, title] = line.match(PENDING_LINE) ?? []
    if (!title?.trim() || !Number.isSafeInteger(numberRegistryNumberOf(id))) {
      return { entries: null, problem: `la ligne ${index + 1} (${JSON.stringify(line)}) n'a pas la forme <ID>, tabulation, titre` }
    }
    entries.push({ id, title })
  }
  return { entries, problem: null }
}

export function renderNumberRegistryPending(entries) {
  return entries.map(({ id, title }) => `${id}\t${title}\n`).join('')
}

// ---------- Reservation ----------

// Why a number is not reserved, as stable codes (`reason` of `reserve --json`): no text for the user in them.
// Without any remote there is no registry: nothing is reserved, and nothing noted.
export const NUMBER_REGISTRY_REASONS = {
  noRemote: 'no-remote',
  noRemoteChosen: 'no-remote-chosen',
  fetchFailed: 'fetch-failed',
  notARegistry: 'not-a-registry',
  pushFailed: 'push-failed',
  refused: 'refused',
}

function identifierOf(type, number) {
  return type === NUMBER_REGISTRY_ADR_TYPE ? `${type} ${String(number).padStart(4, '0')}` : `${type}-${number}`
}

function counterOf(type) {
  return type === NUMBER_REGISTRY_ADR_TYPE ? FIXED_NAMES.adr : 'workItem'
}

function counterOfIdentifier(id) {
  return counterOf(id.split(/[- ]/)[0])
}

// The identifier of `type` following the counters read.
export function nextNumberRegistryId(type, counters) {
  return identifierOf(type, counters[counterOf(type)] + 1)
}

// The number an identifier of the registry carries (`FEAT-12` → 12, `ADR 0056` → 56).
export function numberRegistryNumberOf(id) {
  return Number(id.match(/[0-9]+$/)[0])
}

// The identifier of `type` following `highest`, the highest number seen elsewhere, and the numbers of the same
// counter among the `pending` entries.
export function numberRegistryIdAfter(type, highest, pending = []) {
  const sameCounter = pending.filter(({ id }) => counterOfIdentifier(id) === counterOf(type))
  return identifierOf(type, Math.max(highest, ...sameCounter.map(({ id }) => numberRegistryNumberOf(id))) + 1)
}

// Between the identifier and the title of a reservation subject.
const SUBJECT_SEPARATOR = ' · '

// The counters once `id` is given: its counter moves up to its number.
function numberRegistryCountersWith(counters, id) {
  return { ...counters, [counterOfIdentifier(id)]: numberRegistryNumberOf(id) }
}

// The commit reserving `id` on top of `counters`: its identifier, subject and whole tree.
export function numberRegistryCommit({ counters, id, title }) {
  const next = numberRegistryCountersWith(counters, id)
  const files = Object.fromEntries(Object.entries(COUNTER_FILES).map(([counter, name]) => [name, `${next[counter]}\n`]))
  return { id, subject: `${FIXED_NAMES.reserveWord} ${id}${SUBJECT_SEPARATOR}${title.trim()}`, files }
}

// ---------- Catch-up ----------

const RESERVATION_SUBJECT = new RegExp(`^${FIXED_NAMES.reserveWord} (${IDENTIFIER})${SUBJECT_SEPARATOR}(.*)$`)

// → { id, title } of a reservation subject, cut at its first separator; null for any other subject.
export function readNumberRegistrySubject(subject) {
  const [, id, title] = subject.match(RESERVATION_SUBJECT) ?? []
  return id ? { id, title } : null
}

// Whether the number of `id` is still to be given: the history of the registry then has nothing to say about it.
function isNumberRegistryIdFree(id, counters) {
  return numberRegistryNumberOf(id) > counters[counterOfIdentifier(id)]
}

// What becomes of the pending number `id`, given the counters and the reservations of the registry:
// `free` (to reserve), `reserved` (already, for this identifier), `collision` (with `reservation`, which took the
// number) or `below-counter` (passed without any reservation).
export function classifyPendingNumber(id, counters, reservations) {
  if (isNumberRegistryIdFree(id, counters)) return { status: 'free' }
  if (reservations.some((reservation) => reservation.id === id)) return { status: 'reserved' }
  const reservation = reservations.find((other) => counterOfIdentifier(other.id) === counterOfIdentifier(id) && numberRegistryNumberOf(other.id) === numberRegistryNumberOf(id))
  return reservation ? { status: 'collision', reservation } : { status: 'below-counter' }
}

// The commits of a push on top of `counters`: the catch-up of the pending `entries`, in their order, then the
// reservation asked by `request` ({ type, title }), if any. `reservations`: those read at the tip, the most recent
// first. → { commits: [{ id, title, counters }] (counters once the commit is made), written (identifiers of the
// pending entries these commits reserve), caughtUp (also those the registry already had),
// collisions: [{ id, title, reservation }], belowCounter: [{ id, title }], readCounters }.
export function planNumberRegistryCatchUp({ counters, entries, request, reservations }) {
  let current = counters
  let known = reservations
  const commits = []
  const written = new Set()
  const caughtUp = new Set()
  const collisions = []
  const belowCounter = []
  const reserve = (id, title) => {
    current = numberRegistryCountersWith(current, id)
    commits.push({ id, title, counters: current })
  }
  for (const { id, title } of entries) {
    const { status, reservation } = classifyPendingNumber(id, current, known)
    if (status === 'collision') collisions.push({ id, title, reservation })
    else if (status === 'below-counter') belowCounter.push({ id, title })
    else caughtUp.add(id)
    if (status !== 'free') continue
    reserve(id, title)
    written.add(id)
    known = [{ id, title: title.trim() }, ...known]
  }
  if (request) reserve(nextNumberRegistryId(request.type, current), request.title)
  return { commits, written, caughtUp: [...caughtUp], collisions, belowCounter, readCounters: counters }
}

// What holds of the catch-up of a `plan` that is not pushed: only what the registry already had, and the numbers
// already passed by the counters read.
export function numberRegistryCatchUpWithoutPush({ written, caughtUp, collisions, belowCounter, readCounters }) {
  return {
    caughtUp: caughtUp.filter((id) => !written.has(id)),
    collisions: collisions.filter(({ reservation }) => !written.has(reservation.id)),
    belowCounter: belowCounter.filter(({ id }) => !isNumberRegistryIdFree(id, readCounters)),
  }
}

// ---------- Push ----------

const REGISTRY_REF = `refs/heads/${FIXED_NAMES.numberRegistryBranch}`

// Never forced, never a deletion, and without the hooks of the repository: there is nothing to check in a registry commit.
export function numberRegistryPushArguments(remote, commit) {
  return ['push', '--porcelain', '--no-verify', remote, `${commit}:${REGISTRY_REF}`]
}

// Reasons of git when the remote branch advanced: seen by git itself, or by the remote while locking or moving the ref.
const BEHIND_REASONS = ['fetch first', 'non-fast-forward']
const LOCK_FAILURE = /cannot lock ref|failed to lock|failed to update ref/

// Outcome of a failed push from its `--porcelain` output, whatever the language of git: `retry` only when the remote
// branch advanced; `summary` is git's status of the ref, null when it stopped before giving one. A status starting
// with `[remote ` is the answer of the remote, any other one is git's own.
export function classifyNumberRegistryPush(output) {
  const line = output.split(/\r?\n/).map((text) => text.split('\t')).find(([flag, refs]) => flag === '!' && refs?.endsWith(`:${REGISTRY_REF}`))
  const summary = line?.[2] ?? null
  const reason = summary?.match(/\((.*)\)/)?.[1] ?? ''
  const retry = summary?.startsWith('[remote ') ? LOCK_FAILURE.test(reason) : BEHIND_REASONS.includes(reason)
  return { retry, summary }
}

// ---------- Time budget ----------

// Delay granted to the next call to the remote: `perCall` at most, within what remains of the budget. 0 when spent.
export function numberRegistryCallLimit({ startedAt, now, perCall, budget = NUMBER_REGISTRY_BUDGET_MS }) {
  return Math.max(0, Math.min(perCall, budget - (now - startedAt)))
}
