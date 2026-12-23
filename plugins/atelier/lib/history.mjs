// Section `history` of the overview (contract in types/overview.d.ts): the window of the last 30 days,
// the attachment of its commits to the work items and the assembly of the section (the signatures and
// verdicts are found by history-decisions.mjs, the merges by merge-commit.mjs).
// Pure functions: no access to the disk, git or the environment.

import { subjectIdentifier } from './conventions.mjs'

const HISTORY_DAYS = 30

// Bounds, as ISO 8601, of the window that ends at `generatedAt`.
function historyWindow(generatedAt) {
  const until = new Date(generatedAt)
  return { since: new Date(until.getTime() - HISTORY_DAYS * 24 * 60 * 60 * 1000).toISOString(), until: until.toISOString() }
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
export function commitsInWindow(commits, generatedAt) {
  const { since, until } = historyWindow(generatedAt)
  const [first, last] = [Date.parse(since), Date.parse(until)]
  return commits.filter(({ committedAt }) => Date.parse(committedAt) >= first && Date.parse(committedAt) <= last)
}

// Authors and subjects printed by `git log -z --format=%H%x00%an%x00%s`: Map hash → { author, subject }.
export function parseCommitDetails(output) {
  const fields = output.split('\0')
  const details = new Map()
  for (let index = 0; index + 2 < fields.length; index += 3) {
    details.set(fields[index], { author: fields[index + 1], subject: fields[index + 2] })
  }
  return details
}

// A name where a mail address of a common form is reduced to what comes before its « @ »; one of
// an unusual form is kept as it is.
export function withoutAddresses(name) {
  return name.replace(/([^\s@<>()[\]"',;]+)(?:@[^\s@<>()"',;]+)+/g, '$1')
}

// Order of the decisions of a same commit.
const DECISION_KINDS = ['merge', 'closure', 'verdict', 'signature']

// The actions a commit is shown as, [{ id (null when unattached), decision or commit }]: its
// decisions, otherwise the commit itself, attached by its subject. `date` of a decision: null when
// that of its document is unreadable, absent for a merge, which its commit dates.
function actionsOf(commit, decisions, id) {
  if (!decisions.length) {
    return [{ id, commit }]
  }
  return [...decisions]
    .sort((a, b) => DECISION_KINDS.indexOf(a.kind) - DECISION_KINDS.indexOf(b.kind))
    .map(({ id: owner, kind, date, hash, ...value }) => ({ id: owner, decision: { kind, date: date ?? commit.committedAt, dateFromCommit: date === null, ...value, commit } }))
}

// The section, from `repositories`: [{ repository ('project' or 'companion'), template (commitFormat
// that attaches its commits, null for none), shallow (history cut by a shallow clone), commits (those
// of the window: { hash, committedAt, author, subject }, in the topological order of git), decisions
// (firstDecisions of its documents, and the merges as { hash, id, kind }) }]. `knownIds` (has()): the
// known work items. `mergesUnavailable`: why the merges cannot be read, null when they can. Work items,
// their decisions and their commits come most recent first.
export function historySection({ generatedAt, knownIds, repositories, mergesUnavailable = null }) {
  const entries = repositories.flatMap(({ repository, template, commits, decisions = [] }) => {
    const decided = Map.groupBy(decisions, ({ hash }) => hash)
    return commits.map(({ hash, committedAt, author, subject }) => {
      const id = template === null ? null : subjectIdentifier(template, subject)
      const commit = { repository, hash, committedAt, author: withoutAddresses(author), subject }
      return { commit, decisions: decided.get(hash) ?? [], id: id && knownIds.has(id) ? id : null }
    })
  })
  // Stable sort: commits of the same second keep the topological order.
  entries.sort((a, b) => Date.parse(b.commit.committedAt) - Date.parse(a.commit.committedAt))
  const actions = entries.flatMap(({ commit, decisions, id }) => actionsOf(commit, decisions, id))
  // Grouped in order of first appearance: the most recently active work item first.
  const attached = Map.groupBy(actions.filter(({ id }) => id), ({ id }) => id)
  return {
    ...historyWindow(generatedAt),
    incomplete: repositories.some(({ shallow }) => shallow),
    mergesUnavailable,
    unattachedCount: actions.filter(({ id }) => !id).length,
    workItems: [...attached].map(([id, own]) => ({ id, decisions: own.flatMap(({ decision }) => decision ?? []), bypasses: [], commits: own.flatMap(({ commit }) => commit ?? []) })),
    unattachedBypasses: [],
  }
}
