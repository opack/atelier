// `atelier decisions [--json]`: the dossier of decisions of the active work item. Reads the disk and
// git, writes nothing.

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { atelierRootOf, parseFrontMatter, specStatus, FIXED_NAMES } from '../common.mjs'
import { datedEntry, decisionRecords, decisionsReport, isToPresent, parseBlame, shallowWarning } from '../decisions.mjs'
import { rawLines } from '../decisions-entries.mjs'
import { lostBesideProofs, oneOffProofs } from '../decisions-proofs.mjs'
import { reopeningRecords, reopeningsOf, workItemReviewRecords } from '../decisions-frozen-tests.mjs'
import { sliceRecords, slicesBeforeHistory, slicesWithoutTdd, workItemReviewStart } from '../decisions-slices.mjs'
import { isEpicHeader } from '../integration.mjs'
import { reviewCodeFiles } from '../review.mjs'
import { supervisionInForce } from '../supervision.mjs'
import { catFileBatch, committedFileText, findProjectRoot, git, gitObjectExists, requireConfig, workItemFilePath } from './common.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'
import { baseRefOf, integrationBranchOf, integrationRefsOf } from './integration.mjs'
import { requireWorkItemVocabulary } from './language.mjs'
import { codeFilesSince } from './slices.mjs'
import { testChangesBetween } from './tdd.mjs'

function refuse(message) {
  console.error(`Dossier de décisions refusé : ${message}`)
  process.exit(2)
}

// Commit of each line of the working copy of a file (see parseBlame); empty for a file in no commit.
// A configured list of revisions to ignore would give another commit, or fail when absent.
function blame(root, path) {
  const result = spawnSync('git', ['blame', '--porcelain', '--no-textconv', '--no-ignore-revs-file', '--', path], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  if (result.status === 0) {
    return parseBlame(result.stdout)
  }
  if (committedFileText(root, path) === null) {
    return []
  }
  throw new Error(result.error?.message || result.stderr?.trim() || 'git blame')
}

// The commits where the history of a shallow clone stops; none for a complete repository.
function shallowCommitsOf(root) {
  const path = resolve(root, git(root, ['rev-parse', '--git-path', 'shallow']))
  return new Set(existsSync(path) ? readFileSync(path, 'utf8').split('\n').filter(Boolean) : [])
}

// The front matter of each version of spec.md, the working copy first, then the most recent commits.
function specHeaders(root, path, text) {
  const commits = git(root, ['log', '--topo-order', '--format=%H', '--', path]).split('\n').filter(Boolean)
  const versions = catFileBatch(root, commits.map((commit) => `${commit}:${path}`))
  return [text, ...versions.filter(Boolean).map((version) => version.content.toString('utf8'))]
    .map((version) => parseFrontMatter(version).data)
}

// What the test files lost between two commits of the code (see testChangesBetween).
// A binary file has no line and is always listed there: one added since `from` has lost nothing.
function comparisonBetween({ projectRoot, config, baseRefs }, from, to) {
  const { candidates, files } = testChangesBetween(projectRoot, config, from, baseRefs, to)
  return { from, to, candidates, files: files.filter(({ file, lines }) => lines.length || gitObjectExists(projectRoot, `${from}:${file}`)) }
}

// The test files that lost a line in each comparison, without the lines of the one-off proofs removed
// as a whole (see lostBesideProofs). The files of every comparison are read in a single git call.
function lostAfterProofs(projectRoot, proofs, comparisons) {
  const atStart = ({ from }, file) => `${from}:${file}`
  const atEnd = ({ to }, file) => `${to}:${file}`
  const proofFiles = new Set(proofs.map((proof) => proof.file))
  const concerned = ({ files }) => files.filter(({ file, lines }) => lines.length && proofFiles.has(file))
  const requests = [...new Set(comparisons.filter((comparison) => concerned(comparison).length).flatMap((comparison) => [
    ...concerned(comparison).map(({ file }) => atStart(comparison, file)),
    ...comparison.candidates.map((file) => atEnd(comparison, file)),
  ]))]
  const contents = new Map(catFileBatch(projectRoot, requests).map((object, index) => [requests[index], object?.content.toString('utf8') ?? null]))
  return (comparison) => {
    const ends = comparison.candidates.map((file) => ({ file, text: contents.get(atEnd(comparison, file)) ?? null })).filter(({ text }) => text !== null)
    return lostBesideProofs(comparison.files, proofs, (file) => contents.get(atStart(comparison, file)) ?? null, ends)
  }
}

// The slices without TDD that changed code, as { number, unknown, comparison }: unknown when a bound
// is not an ancestor of HEAD (`history`), so that what the slice changed cannot be read; else
// `comparison`, what its test files lost (see comparisonBetween). See slicesWithoutTdd.
function slicesChangingCode(code, integration, slices, history) {
  const { projectRoot, config, baseRefs } = code
  // From the end of the slice: from HEAD, a later merge of the base branch would move it forward.
  const workItemBase = (end) => {
    try {
      const ref = baseRefOf(projectRoot, integration)
      return ref ? git(projectRoot, ['merge-base', ref, end]) : null
    } catch {
      return null
    }
  }
  return slices.flatMap(({ number, end, start = workItemBase(end) }) => {
    if (!history.has(start) || (end !== 'HEAD' && !history.has(end))) {
      return [{ number, unknown: true }]
    }
    const files = codeFilesSince(projectRoot, start, null, baseRefs, end)
    return reviewCodeFiles(files, config).length ? [{ number, unknown: false, comparison: comparisonBetween(code, start, end) }] : []
  })
}

// The commit of `history` named by a hash, short or full; undefined when it is not an ancestor of HEAD.
const commitOf = (hash, history) => (hash ? [...history.keys()].find((commit) => commit.startsWith(hash)) : undefined)

// The reopenings of the spec, each with what it lost (`comparison`), or `unknown`; and what the
// review of the work item lost after a last slice without TDD (`review`) when no reopening was made
// during it: one left a freeze made before.
function frozenTestChanges(code, specText, headers, history, vocabulary) {
  const reopenings = reopeningsOf(specText, vocabulary).map((reopening) => {
    const from = commitOf(reopening.leftFreeze, history)
    const to = reopening.refrozen === null ? 'HEAD' : commitOf(reopening.refrozen, history)
    const unknown = !from || !to
    return { ...reopening, from, unknown, comparison: unknown ? null : comparisonBetween(code, from, to) }
  })
  const start = workItemReviewStart(headers)
  // The most recent commit has the lowest position.
  const reviewed = history.has(start) && !reopenings.some(({ from }) => from && history.get(from) <= history.get(start))
  return { reopenings, review: reviewed ? comparisonBetween(code, start, 'HEAD') : null }
}

// Position of each commit of HEAD, the most recent first.
const historyOf = (directory) => new Map(git(directory, ['rev-list', '--topo-order', 'HEAD']).split('\n').map((commit, index) => [commit, index]))

export function commandDecisions(options) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  // An unreadable work item gives no dossier.
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, workItem)
  const { data } = workItem.spec
  if (isEpicHeader(data)) {
    refuse(`${workItem.id} est un EPIC, qui n’a pas de dossier de décisions.`)
  }
  if (specStatus(workItem.spec) === 'draft' || !data.signed_at) {
    refuse(`la spec de ${workItem.id} n’est pas signée.`)
  }
  // The documents live in the companion repository in companion mode.
  const root = atelierRootOf(projectRoot, config)
  const pathOf = (name) => workItemFilePath(root, workItem, name)
  const readText = (name) => {
    const filePath = join(workItem.directory, name)
    return existsSync(filePath) ? readFileSync(filePath, 'utf8') : null
  }
  const specText = readText(FIXED_NAMES.spec)
  const signatureLine = rawLines(specText).findIndex((line) => line.startsWith('signed_at:'))
  const specBlame = blame(root, pathOf(FIXED_NAMES.spec))
  const decisionsText = readText(FIXED_NAMES.decisions)
  const shallow = shallowCommitsOf(root)
  const companion = root !== projectRoot
  const projectShallow = companion ? shallowCommitsOf(projectRoot) : shallow
  const warning = shallowWarning({ companion, projectShallow: projectShallow.size > 0, companionShallow: companion && shallow.size > 0 })
  // False in a shallow clone whose history starts after the signature.
  const signatureInHistory = !shallow.has(specBlame[signatureLine])
  // decisions.md at the commit of the signature (HEAD while the signature is not committed).
  const signedDecisionsText = decisionsText === null || !signatureInHistory
    ? null
    : committedFileText(root, pathOf(FIXED_NAMES.decisions), specBlame[signatureLine] ?? 'HEAD')
  // In companion mode, the documents and the code each have their own history.
  const rank = historyOf(root)
  const headers = specHeaders(root, pathOf(FIXED_NAMES.spec), specText)
  const codeHistory = companion ? historyOf(projectRoot) : rank
  const integration = integrationBranchOf(projectRoot, config, workItem)
  const code = { projectRoot, config, baseRefs: integrationRefsOf(integration) }
  const { reopenings, review } = frozenTestChanges(code, specText, headers, codeHistory, vocabulary)
  const sliceChanges = slicesChangingCode(code, integration, slicesWithoutTdd(headers), codeHistory)
  const proofs = oneOffProofs(workItem.plan, specText, vocabulary)
  const comparisons = [...reopenings, ...sliceChanges].map(({ comparison }) => comparison).concat(review).filter(Boolean)
  const lostIn = lostAfterProofs(projectRoot, proofs.proofs, comparisons)
  const lostOf = (comparison) => (comparison ? lostIn(comparison) : [])
  const frozenTests = [
    ...reopeningRecords(reopenings.map((reopening) => ({ ...reopening, lost: lostOf(reopening.comparison) })), vocabulary),
    ...workItemReviewRecords(lostOf(review), vocabulary),
  ]
  const changing = [
    ...(signatureInHistory ? [] : slicesBeforeHistory(headers, workItem.plan, vocabulary)),
    ...sliceChanges.map((slice) => ({ ...slice, lost: lostOf(slice.comparison) })),
  ]
  const slices = sliceRecords({ slices: changing, planText: workItem.plan, signedWithoutTdd: data.tdd === 'no', signatureLine: signatureLine + 1 }, vocabulary)
  const { records, unmarkedCount } = decisionRecords({ reviewText: workItem.reviewText, decisionsText, signedDecisionsText, frozenTests, slices, proofs }, vocabulary)
  const blames = new Map([...new Set(records.map((record) => record.file))]
    .map((file) => [file, file === FIXED_NAMES.spec ? specBlame : blame(root, pathOf(file))]))
  const toPresent = isToPresent(supervisionInForce(data).supervision, records)
  const dossier = { toPresent, warning, entries: records.map((record) => datedEntry(record, blames.get(record.file), rank, shallow)), unmarkedCount, signatureInHistory }
  console.log(options.includes('--json') ? JSON.stringify(dossier, null, 2) : decisionsReport(workItem.id, dossier))
}
