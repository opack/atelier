// Git reads of the history of the overview: a constant number of calls, whatever the number of
// branches, work items and commits.

import { atelierRootOf } from '../common.mjs'
import { resolveTemplate } from '../conventions.mjs'
import { branchAttachments, commitsInWindow, parseCommitDetails, parseCommitGraph } from '../history.mjs'
import { documentVersions, firstDecisions } from '../history-decisions.mjs'
import { parseHistory } from '../merge-commit.mjs'
import { catFileBatch, gitRaw } from './common.mjs'
import { mergeCommitHashes } from './merge-commit.mjs'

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
function readWindowCommits(root, graph, generatedAt) {
  const commits = commitsInWindow(graph, generatedAt)
  if (!commits.length) return []
  const input = commits.map(({ hash }) => `${hash}\n`).join('')
  const details = parseCommitDetails(gitRaw(root, [...PLAIN_LOG, '--no-walk=unsorted', '--stdin', '-z', '--format=%H%x00%an%x00%s%x00%B'], { input }))
  return commits.map((commit) => ({ ...commit, ...details.get(commit.hash) }))
}

// The signatures and verdicts of the known work items whose first commit may be in the window, from
// the documents of `root`: two git calls, the second one only when a document changed in the window.
function readDecisions(root, { workItemsDir, knownIds, graph, windowCommits, shallow }) {
  if (!windowCommits.length) return []
  const log = gitRaw(root, [...PLAIN_LOG, '--full-history', '--diff-merges=first-parent', '--root', '--raw', '--no-renames', '--no-abbrev', '-z', '--format=%x01%H %P', ...KNOWN_COMMITS, '--', workItemsDir])
  const windowHashes = new Set(windowCommits.map(({ hash }) => hash))
  const versions = documentVersions({ commits: parseHistory(log), workItemsDir, knownIds, windowHashes })
  const blobs = [...new Set(versions.map(({ blob }) => blob))]
  const texts = new Map(catFileBatch(root, blobs).flatMap((object, index) => (object ? [[blobs[index], object.content.toString('utf8')]] : [])))
  return firstDecisions({ graph, versions, texts, shallow })
}

// The merges of the known work items on `reference`, when the window has a commit to show them at. All
// of them are searched: a merge commit of the window may bring a much older closure.
function readMerges(root, { workItemsDir, reference, knownIds, windowCommits }) {
  if (!reference || !windowCommits.length) return []
  const found = mergeCommitHashes(root, workItemsDir, reference, [...knownIds.keys()])
  return [...found].flatMap(([id, hash]) => (hash ? [{ hash, id, kind: 'merge' }] : []))
}

// What historySection reads of a repository; `documents`: it holds the work item documents. The
// branches attach the commits of that repository only: `branches` are those of the documents.
function readRepository({ repository, root, template, documents }, config, { knownIds, generatedAt, reference, branches }) {
  const shallow = gitRaw(root, ['rev-parse', '--is-shallow-repository']).trim() === 'true'
  const graph = readCommitGraph(root)
  const commits = readWindowCommits(root, graph, generatedAt)
  const { workItemsDir } = config
  const decisions = documents
    ? [...readDecisions(root, { workItemsDir, knownIds, graph, windowCommits: commits, shallow }), ...readMerges(root, { workItemsDir, reference, knownIds, windowCommits: commits })]
    : []
  const attachments = documents ? branchAttachments({ graph, ...branches }) : new Map()
  return { repository, template, shallow, commits, decisions, attachments }
}

// commitFormat of the project, null without convention; a refused one attaches nothing and is warned.
function subjectTemplate(config) {
  const { template = null, error } = resolveTemplate(config, 'commitFormat')
  if (error) {
    console.error(`Historique : aucun commit rattaché à un chantier par son sujet. ${error}`)
  }
  return template
}

// What historySection reads: the list of the repositories, their commits of the window and their
// decisions, and why the merges cannot be read. `knownIds` (a Map by id): the known work items.
// `reference`: revision of the reference branch, undefined when unknown. `branches`: { refs, versions,
// referenceBranch } for branchAttachments, from the refs already read with the index.
export function historyInputs(projectRoot, config, generatedAt, knownIds, reference, branches) {
  const repositories = [{ repository: 'project', root: projectRoot, template: subjectTemplate(config), documents: atelierRootOf(projectRoot, config) === projectRoot }]
  return {
    repositories: repositories.map((repository) => readRepository(repository, config, { knownIds, generatedAt, reference, branches })),
    mergesUnavailable: reference ? null : 'no-reference-branch',
  }
}
