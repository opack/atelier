// Git reads of the history of the overview: a constant number of calls, whatever the number of
// branches, work items and commits.

import { resolveTemplate } from '../conventions.mjs'
import { commitsInWindow, parseCommitDates, parseCommitDetails } from '../history.mjs'
import { gitRaw } from './common.mjs'

// Options that keep the output of `git log` free of what the git configuration of the user adds.
const PLAIN_LOG = ['log', '--no-show-signature', '--encoding=UTF-8']

// Every commit of the local branches, the known remote branches and HEAD, each one once, children
// before parents. `--ignore-missing`: HEAD may have no commit.
function readCommitDates(root) {
  return parseCommitDates(gitRaw(root, [...PLAIN_LOG, '--ignore-missing', '--topo-order', '--format=%H %ct', '--branches', '--remotes', 'HEAD', '--']))
}

// The commits of the window with their author and subject, read for them only (on stdin: no command
// line limit).
function readWindowCommits(root, generatedAt) {
  const commits = commitsInWindow(readCommitDates(root), generatedAt)
  if (!commits.length) return []
  const input = commits.map(({ hash }) => `${hash}\n`).join('')
  const details = parseCommitDetails(gitRaw(root, [...PLAIN_LOG, '--no-walk=unsorted', '--stdin', '-z', '--format=%H%x00%an%x00%s'], { input }))
  return commits.map((commit) => ({ ...commit, ...details.get(commit.hash) }))
}

// commitFormat of the project, null without convention; a refused one attaches nothing and is warned.
function subjectTemplate(config) {
  const { template = null, error } = resolveTemplate(config, 'commitFormat')
  if (error) {
    console.error(`Historique : aucun commit rattaché à un chantier par son sujet. ${error}`)
  }
  return template
}

// What historySection reads: the list of the repositories and their commits of the window.
export function historyInputs(projectRoot, config, generatedAt) {
  const repositories = [{ repository: 'project', root: projectRoot, template: subjectTemplate(config) }]
  return { repositories: repositories.map(({ repository, root, template }) => ({ repository, template, commits: readWindowCommits(root, generatedAt) })) }
}
