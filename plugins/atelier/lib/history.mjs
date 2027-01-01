// Section `history` of the overview (contract in types/overview.d.ts): the window of its last days,
// the bypasses, the attachment of its commits to the work items and the assembly of the section (the
// signatures and verdicts are found by history-decisions.mjs, the merges by merge-commit.mjs).
// Pure functions: no access to the disk, git or the environment.

import { bracketedIdentifier, subjectIdentifier } from './conventions.mjs'
import { declaredName } from './list-versions.mjs'
import { NUMBER_REGISTRY_ADR_TYPE, readNumberRegistrySubject } from './registry.mjs'
import { BYPASS_TRAILER } from './write-guard.mjs'

// Days of the window, replaced by `historyDays` of the configuration.
const HISTORY_DAYS = 90

// The window of the configuration (`historyDays`): { historyDays, warnings }. Absent: the default; another
// value than a strictly positive integer: the default, with a warning.
export function historyDaysOf(config) {
  const value = config?.historyDays
  if (value === undefined) {
    return { historyDays: HISTORY_DAYS, warnings: [] }
  }
  if (Number.isInteger(value) && value > 0) {
    return { historyDays: value, warnings: [] }
  }
  return { historyDays: HISTORY_DAYS, warnings: [{ code: 'invalid-history-days', value }] }
}

// Bounds, as ISO 8601, of the window of `historyDays` days that ends at `generatedAt`.
function historyWindow(generatedAt, historyDays) {
  const until = new Date(generatedAt)
  return { since: new Date(until.getTime() - historyDays * 24 * 60 * 60 * 1000).toISOString(), until: until.toISOString() }
}

// The commits of `git log --format=%H %ct %P`, in the order of git: [{ hash, committedAt (ISO 8601),
// parents }].
export function parseCommitGraph(output) {
  return output.split('\n').filter(Boolean).map((line) => {
    const [hash, seconds, ...parents] = line.split(' ').filter(Boolean)
    return { hash, committedAt: new Date(Number(seconds) * 1000).toISOString(), parents }
  })
}

// The commits committed within the window that ends at `generatedAt`, bounds included.
export function commitsInWindow(commits, generatedAt, historyDays = HISTORY_DAYS) {
  const { since, until } = historyWindow(generatedAt, historyDays)
  const [first, last] = [Date.parse(since), Date.parse(until)]
  return commits.filter(({ committedAt }) => Date.parse(committedAt) >= first && Date.parse(committedAt) <= last)
}

// Authors, subjects and messages printed by `git log -z --format=%H%x00%an%x00%s%x00%B`:
// Map hash → { author, subject, message }.
export function parseCommitDetails(output) {
  const fields = output.split('\0')
  const details = new Map()
  for (let index = 0; index + 3 < fields.length; index += 4) {
    details.set(fields[index], { author: fields[index + 1], subject: fields[index + 2], message: fields[index + 3] })
  }
  return details
}

// A name where a mail address of a common form is reduced to what comes before its « @ »; one of
// an unusual form is kept as it is.
export function withoutAddresses(name) {
  return name.replace(/([^\s@<>()[\]"',;]+)(?:@[^\s@<>()"',;]+)+/g, '$1')
}

// Reasons of the lines of a commit message that start with the bypass trailer, wherever they are,
// each one once, in the order of the message.
function bypassReasons(message) {
  const start = `${BYPASS_TRAILER}: `
  const reasons = message.split('\n').filter((line) => line.startsWith(start)).map((line) => line.slice(start.length).trim())
  return [...new Set(reasons.filter(Boolean))]
}

// The work items a commit is attached to by its branches: those whose `branch:` names a branch, local
// or remote, that contains it while the reference branch does not. Map hash → ids, empty when the reference
// branch is unknown. `graph` (parseCommitGraph): children before parents. `refs`: the branches,
// [{ branch (short name), local, commit (hash of its tip) }]. `versions` (shownVersions): the known work
// items. `referenceBranch`: short name of the reference branch, null when unknown.
export function branchAttachments({ graph, refs, versions, referenceBranch }) {
  const referenceTip = refs.find(({ branch }) => branch === referenceBranch)?.commit
  if (!referenceTip) {
    return new Map()
  }
  const attached = new Map()
  const attach = (hash, ids) => attached.set(hash, new Set([...(attached.get(hash) ?? []), ...ids]))
  const naming = Map.groupBy(versions, ({ data }) => data.branch)
  for (const ref of refs) {
    const named = naming.get(declaredName(ref))
    if (named) attach(ref.commit, named.map(({ id }) => id))
  }
  const delivered = new Set([referenceTip])
  for (const { hash, parents } of graph) {
    if (delivered.has(hash)) parents.forEach((parent) => delivered.add(parent))
    if (attached.has(hash)) parents.forEach((parent) => attach(parent, attached.get(hash)))
  }
  return new Map([...attached].filter(([hash]) => !delivered.has(hash)).map(([hash, ids]) => [hash, [...ids]]))
}

// What a commit without a work item is, `reservation` being what its subject reserves, if it does.
function unattachedKind(reservation, parents) {
  if (reservation) {
    return reservation.id.startsWith(`${NUMBER_REGISTRY_ADR_TYPE} `) ? 'adr-reservation' : 'work-item-reservation'
  }
  return parents.length > 1 ? 'merge' : 'other'
}

// Order of the decisions of a same commit.
const DECISION_KINDS = ['merge', 'closure', 'verdict', 'signature']

// The actions a commit is shown as, [{ id (null when unattached), decision, bypass or commit }]: its
// decisions and its bypass, otherwise the commit itself, attached by its subject (`id`), with its `kind`
// when it is not. A bypass belongs to the work item of the subject, else to those of the decisions, else
// to those of the branches (`byBranch`), else to none. `date` of a decision: null when that of its
// document is unreadable, absent for a merge, which its commit dates.
function actionsOf({ commit, kind, decisions, id, reasons, byBranch }) {
  const decided = [...decisions]
    .sort((a, b) => DECISION_KINDS.indexOf(a.kind) - DECISION_KINDS.indexOf(b.kind))
    .map(({ id: owner, kind, date, hash, ...value }) => ({ id: owner, decision: { kind, date: date ?? commit.committedAt, dateFromCommit: date === null, ...value, commit } }))
  let owners = id ? [id] : [...new Set(decided.map((action) => action.id))]
  if (!owners.length) owners = byBranch ?? [null]
  const bypassed = reasons.length ? owners.map((owner) => ({ id: owner, bypass: { commit, reasons } })) : []
  const shown = [...decided, ...bypassed]
  return shown.length ? shown : [{ id, commit: id ? commit : { ...commit, kind } }]
}

// The section, from `repositories`: [{ repository ('project' or 'companion'), template (commitFormat
// that attaches its commits, null for none: a `[<ID>]` announced by the subject attaches them too),
// shallow (history cut by a shallow clone), commits (those of the window: { hash, committedAt, parents,
// author, subject, message }, in the topological order of git), decisions (firstDecisions of its
// documents, and the merges as { hash, id, kind }), attachments (branchAttachments) }]. `knownIds`
// (has()): the known work items; the reservation of the number of one is attached to it, whatever
// `template`. `mergesUnavailable`: why the merges cannot be read, null when they can. Work items, their
// decisions, bypasses and commits come most recent first.
export function historySection({ generatedAt, historyDays = HISTORY_DAYS, knownIds, repositories, mergesUnavailable = null }) {
  const entries = repositories.flatMap(({ repository, template, commits, decisions = [], attachments = new Map() }) => {
    const decided = Map.groupBy(decisions, ({ hash }) => hash)
    return commits.map(({ hash, committedAt, parents = [], author, subject, message = '' }) => {
      const reservation = readNumberRegistrySubject(subject)
      const conventional = template === null ? null : subjectIdentifier(template, subject)
      const id = reservation?.id ?? conventional ?? bracketedIdentifier(subject)
      const commit = { repository, hash, committedAt, author: withoutAddresses(author), subject }
      // The bypasses are those of the project: a companion shows none.
      const reasons = repository === 'companion' ? [] : bypassReasons(message)
      const kind = unattachedKind(reservation, parents)
      return { commit, kind, decisions: decided.get(hash) ?? [], id: id && knownIds.has(id) ? id : null, reasons, byBranch: attachments.get(hash) }
    })
  })
  // Stable sort: commits of the same second keep the topological order.
  entries.sort((a, b) => Date.parse(b.commit.committedAt) - Date.parse(a.commit.committedAt))
  const actions = entries.flatMap(actionsOf)
  // Grouped in order of first appearance: the most recently active work item first.
  const attached = Map.groupBy(actions.filter(({ id }) => id), ({ id }) => id)
  return {
    historyDays,
    ...historyWindow(generatedAt, historyDays),
    incomplete: repositories.some(({ shallow }) => shallow),
    mergesUnavailable,
    unattachedCommits: actions.filter(({ id }) => !id).flatMap(({ commit }) => commit ?? []),
    workItems: [...attached].map(([id, own]) => ({ id, decisions: own.flatMap(({ decision }) => decision ?? []), bypasses: own.flatMap(({ bypass }) => bypass ?? []), commits: own.flatMap(({ commit }) => commit ?? []) })),
    unattachedBypasses: actions.filter(({ id }) => !id).flatMap(({ bypass }) => bypass ?? []),
  }
}
