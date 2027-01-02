// Git reads of the history of the overview: a constant number of calls, whatever the number of
// branches, work items and commits.

import { atelierRootOf, DEFAULT_CONFIG } from '../common.mjs'
import { resolveTemplate } from '../conventions.mjs'
import { branchAttachments, commitsInWindow, historyDaysOf, parseCommitDetails, parseCommitGraph } from '../history.mjs'
import { documentVersions, firstDecisions } from '../history-decisions.mjs'
import { languageProblem, workItemVocabulary } from '../language.mjs'
import { parseHistory } from '../merge-commit.mjs'
import { catFileBatch, gitRaw } from './common.mjs'
import { mergeCommitHashes } from './merge-commit.mjs'

// The vocabulary of the documents of each work item, from the header of its shown version in `versions`
// (shownVersions), whatever its older versions say; null for an unknown language.
function vocabulariesOf(versions) {
  const headers = new Map(versions.map(({ id, data }) => [id, data]))
  return (id) => {
    const data = headers.get(id) ?? {}
    return languageProblem(data) ? null : workItemVocabulary(data)
  }
}

// Options that keep the output of `git log` free of what the git configuration of the user adds.
const PLAIN_LOG = ['log', '--no-show-signature', '--encoding=UTF-8']

// Every commit of the local branches, the known remote branches and HEAD. `--ignore-missing`: HEAD
// may have no commit.
const KNOWN_COMMITS = ['--ignore-missing', '--branches', '--remotes', 'HEAD']

// Those commits, each one once, children before parents.
function readCommitGraph(root) {
  return parseCommitGraph(gitRaw(root, [...PLAIN_LOG, '--topo-order', '--format=%H %ct %P', ...KNOWN_COMMITS, '--']))
}

// The commits of the window with their author, subject and message, read for them only (on stdin: no
// command line limit).
function readWindowCommits(root, graph, { generatedAt, historyDays }) {
  const commits = commitsInWindow(graph, generatedAt, historyDays)
  if (!commits.length) return []
  const input = commits.map(({ hash }) => `${hash}\n`).join('')
  const details = parseCommitDetails(gitRaw(root, [...PLAIN_LOG, '--no-walk=unsorted', '--stdin', '-z', '--format=%H%x00%an%x00%s%x00%B'], { input }))
  return commits.map((commit) => ({ ...commit, ...details.get(commit.hash) }))
}

// The signatures and verdicts of the known work items whose first commit may be in the window, from
// the documents of `root`: two git calls, the second one only when a document changed in the window.
function readDecisions(root, { workItemsDir, knownIds, graph, windowCommits, shallow, vocabularyOf }) {
  if (!windowCommits.length) return []
  const log = gitRaw(root, [...PLAIN_LOG, '--full-history', '--diff-merges=first-parent', '--root', '--raw', '--no-renames', '--no-abbrev', '-z', '--format=%x01%H %P', ...KNOWN_COMMITS, '--', workItemsDir])
  const windowHashes = new Set(windowCommits.map(({ hash }) => hash))
  const versions = documentVersions({ commits: parseHistory(log), workItemsDir, knownIds, windowHashes })
  const blobs = [...new Set(versions.map(({ blob }) => blob))]
  const texts = new Map(catFileBatch(root, blobs).flatMap((object, index) => (object ? [[blobs[index], object.content.toString('utf8')]] : [])))
  return firstDecisions({ graph, versions, texts, shallow, vocabularyOf })
}

// The merges of the known work items on `reference`, when the window has a commit to show them at. All
// of them are searched: a merge commit of the window may bring a much older closure. `kind`: merge,
// or closure in a companion (ADR 0017).
function readMerges(root, { workItemsDir, reference, knownIds, windowCommits, shallow, kind }) {
  if (!reference || !windowCommits.length) return []
  const found = mergeCommitHashes(root, workItemsDir, reference, [...knownIds.keys()], shallow)
  return [...found].flatMap(([id, hash]) => (hash ? [{ hash, id, kind }] : []))
}

// What historySection reads of a repository. `documents`: it holds the work item documents. `code`: it
// is the repository of the project, whose branches (`branches`) attach its bypasses.
function readRepository({ repository, root, template, documents, code }, config, { knownIds, generatedAt, historyDays, reference, branches, vocabularyOf }) {
  const shallow = gitRaw(root, ['rev-parse', '--is-shallow-repository']).trim() === 'true'
  const graph = readCommitGraph(root)
  const commits = readWindowCommits(root, graph, { generatedAt, historyDays })
  const { workItemsDir } = config
  const read = { workItemsDir, knownIds, windowCommits: commits, shallow }
  const kind = repository === 'companion' ? 'closure' : 'merge'
  const decisions = documents
    ? [...readDecisions(root, { ...read, graph, vocabularyOf }), ...readMerges(root, { ...read, reference, kind })]
    : []
  const attachments = code ? branchAttachments({ graph, ...branches }) : new Map()
  return { repository, template, shallow, commits, decisions, attachments }
}

// commitFormat of the project, null without convention; a refused one counts as none and is warned.
function subjectTemplate(config) {
  const { template = null, error } = resolveTemplate(config, 'commitFormat')
  if (error) {
    console.error(`Historique : seul « [<ID>] », en tête du sujet ou après son préfixe, rattache un commit du dépôt du projet par son sujet. ${error}`)
  }
  return template
}

// The repositories of the history: that of the project and, in a companion, the companion, which holds
// the documents and whose commits follow the default commitFormat (ADR 0022).
function repositoriesOf(projectRoot, config) {
  const companion = config.mode === 'companion'
  const project = { repository: 'project', root: projectRoot, template: subjectTemplate(config), documents: !companion, code: true }
  if (!companion) return [project]
  return [project, { repository: 'companion', root: atelierRootOf(projectRoot, config), template: DEFAULT_CONFIG.commitFormat, documents: true, code: false }]
}

// What historySection reads: the days of the window, the list of the repositories, their commits of the window
// and their decisions, and why the merges cannot be read. `warnings`: those of an ignored setting of the
// history. `knownIds` (a Map by id): the known work items. `reference`: revision of the reference branch in the
// repository of the documents, undefined when unknown. `branches`: { refs, versions, referenceBranch } for
// branchAttachments, the refs and the reference branch being those of the repository of the project; the versions
// also give the language of each work item.
export function historyInputs(projectRoot, config, generatedAt, knownIds, reference, branches) {
  const { historyDays, warnings } = historyDaysOf(config)
  const read = { knownIds, generatedAt, historyDays, reference, branches, vocabularyOf: vocabulariesOf(branches.versions) }
  return {
    historyDays,
    warnings,
    repositories: repositoriesOf(projectRoot, config).map((repository) => readRepository(repository, config, read)),
    mergesUnavailable: reference ? null : 'no-reference-branch',
  }
}
