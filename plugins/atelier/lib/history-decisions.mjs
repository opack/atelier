// Human decisions of the history of the overview (ADR 0060): what a version of a document carries,
// and the first commit of the known history that carries it. The git author is never read.
// Pure functions: no access to the disk, git or the environment.

import { FIXED_NAMES, escapeRegExp, isRealDate, parseFrontMatter, specStatus, visibleLines } from './common.mjs'
import { workItemDocument } from './merge-commit.mjs'
import { VOCABULARY } from './vocabulary.mjs'

// A date as written in a document, null when it is not a readable YYYY-MM-DD.
const writtenDate = (text) => (isRealDate(text) ? text : null)

// The signature a spec carries, null without one.
function signatureOf(text) {
  const spec = parseFrontMatter(text)
  const { signed_by: signedBy, signed_at: signedAt } = spec.data
  return signedBy && signedAt && specStatus(spec) !== 'draft' ? { date: writtenDate(signedAt), signedBy } : null
}

// Value of the first « - <label> : value » line, empty when there is none.
function reportLine(lines, label) {
  const pattern = new RegExp(`^- ${escapeRegExp(label)}\\s*:(.*)$`)
  return lines.map((line) => pattern.exec(line)).find(Boolean)?.[1].trim() ?? ''
}

// The verdict a report carries, null while its line is empty.
export function verdictOf(text, vocabulary = VOCABULARY) {
  const lines = visibleLines(text)
  const verdict = reportLine(lines, vocabulary.report.verdict)
  return verdict ? { date: writtenDate(reportLine(lines, vocabulary.report.date)), verdict } : null
}

// The decision each document of a work item can carry.
const DOCUMENT_DECISIONS = {
  [FIXED_NAMES.spec]: { kind: 'signature', read: signatureOf },
  // Without a vocabulary (unknown language of the work item), a report is not read.
  [FIXED_NAMES.report]: { kind: 'verdict', read: (text, vocabulary) => (vocabulary ? verdictOf(text, vocabulary) : null) },
}

// The work item and the name of a document that can carry a decision, null for any other path.
function documentOf(path, workItemsDir) {
  const document = workItemDocument(path, workItemsDir)
  return document && Object.hasOwn(DOCUMENT_DECISIONS, document.name) ? document : null
}

// The versions of the documents to read, from `commits` (parseHistory): those of the known work items
// that have a document changed by one of the commits of `windowHashes`, as [{ hash, id, name, blob }].
// A decision of the window can be of no other work item.
export function documentVersions({ commits, workItemsDir, knownIds, windowHashes }) {
  const changes = commits.flatMap(({ hash, changes: own }) => own.flatMap(({ status, blob, path }) => {
    const document = documentOf(path, workItemsDir)
    return document && knownIds.has(document.id) ? [{ hash, status, blob, ...document }] : []
  }))
  const changed = new Set(changes.filter(({ hash }) => windowHashes.has(hash)).map(({ id }) => id))
  return changes
    .filter(({ id, status }) => status !== 'D' && changed.has(id))
    .map(({ hash, id, name, blob }) => ({ hash, id, name, blob }))
}

// The first commit of a decision among the commits that write it (`carriers`: hashes). A commit with
// an ancestor among them is never the first; between unrelated ones, the earliest commit date, then
// the smallest hash. `graph`: [{ hash, parents, committedAt }], children before parents.
function firstCommit(graph, carriers) {
  const carried = new Set()
  const firsts = []
  for (let index = graph.length - 1; index >= 0; index -= 1) {
    const { hash, parents } = graph[index]
    if (parents.some((parent) => carried.has(parent))) {
      carried.add(hash)
    } else if (carriers.has(hash)) {
      carried.add(hash)
      firsts.push(graph[index])
    }
  }
  return firsts.sort((a, b) => Date.parse(a.committedAt) - Date.parse(b.committedAt) || (a.hash < b.hash ? -1 : 1))[0]
}

// The signatures and verdicts of the work items of `versions` (documentVersions), each at its first
// commit: [{ hash, id, kind, date (null when unreadable), signedBy or verdict }]. `texts`: blob →
// content. `vocabularyOf`: id → vocabulary of the documents of the work item, null when its language
// is unknown. In a `shallow` history, a commit without parent is its limit and proves nothing: a
// decision whose first known commit is one of them is shown nowhere.
export function firstDecisions({ graph, versions, texts, shallow, vocabularyOf }) {
  const carried = versions.flatMap(({ hash, id, name, blob }) => {
    const { kind, read } = DOCUMENT_DECISIONS[name]
    const value = texts.has(blob) ? read(texts.get(blob), vocabularyOf(id)) : null
    return value ? [{ hash, id, kind, ...value }] : []
  })
  return [...Map.groupBy(carried, ({ id, kind }) => `${id} ${kind}`).values()].flatMap((decisions) => {
    const byHash = new Map(decisions.map((decision) => [decision.hash, decision]))
    const first = firstCommit(graph, byHash)
    return first && !(shallow && first.parents.length === 0) ? [byHash.get(first.hash)] : []
  })
}
