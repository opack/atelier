// conventions command (names of branch and subjects of commit built from the declared conventions,
// and `reserves-id`: whether an identifier is read by next-id for a branch) and check-commits (subjects
// of the commits of the active work item against commitFormat). Reads the disk and git.

import { join } from 'node:path'
import { FIXED_NAMES, toProjectRelativePath } from '../common.mjs'
import { buildBranchName, buildCommitSubject, closesFollowUp, reservesIdentifier, resolveTemplate, subjectConforms } from '../conventions.mjs'
import { findProjectRoot, git, requireConfig } from './common.mjs'
import { BASE_REF_CANDIDATE_NAMES, currentBranch, requireActiveWorkItem } from './identifiers.mjs'
import { baseRefOf, integrationBranchOf, integrationRefsOf } from './integration.mjs'
import { readSpecHeaders } from './pointer.mjs'
import { refsToExclude } from './slices.mjs'

function fail(message) {
  console.error(message)
  process.exit(1)
}

// Resolved template of `key`, or the end of the command on a refused one.
function templateOrFail(config, key) {
  const resolved = resolveTemplate(config, key)
  if (resolved.error) fail(resolved.error)
  return resolved.template
}

function print(built) {
  if (built.error) fail(built.error)
  console.log(built.value)
}

const USAGE = 'Usage : atelier conventions branch <TYPE> <ID> <slug> | atelier conventions commit <prefix> <scope> <ID> <description> | atelier conventions reserves-id <ID> [<branche>]'

export function commandConventions([subcommand, ...values]) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  if (subcommand === 'reserves-id' && (values.length === 1 || values.length === 2)) {
    const companion = config.mode === 'companion'
    // commitFormat does not govern a companion: an invalid one must not fail the command.
    const template = companion ? null : templateOrFail(config, 'commitFormat')
    const [id, branch = currentBranch(projectRoot)] = values
    const reserved = reservesIdentifier(id, branch, template, companion)
    return console.log(reserved
      ? companion
        ? `oui : next-id lit ${id.toUpperCase()} dans le compagnon (dossiers, commits et branches du compagnon), quelles que soient les conventions du projet.`
        : `oui : next-id lit ${id.toUpperCase()} (branche ${branch} ou format de commit).`
      : `non : next-id ne lira pas ${id.toUpperCase()} (ni la branche ${branch} ni le format de commit ne le portent).`)
  }
  if (subcommand === 'branch' && values.length === 3) {
    const template = templateOrFail(config, 'branchFormat')
    if (template === null) fail('Aucune convention de branche n’est déclarée (branchFormat à null) : reste sur la branche courante ou demande un nom à l’utilisateur.')
    const [type, id, slug] = values
    return print(buildBranchName(template, { type, id, slug }))
  }
  if (subcommand === 'commit' && values.length === 4) {
    const template = templateOrFail(config, 'commitFormat')
    const [prefix, scope, id, description] = values
    return print(buildCommitSubject(template, { prefix, scope, id, description }))
  }
  fail(USAGE)
}

// ---------- check-commits ----------

// Identifiers `<ID>` may take: the active work item and every work item (closed or not) whose
// `branch:` header is the current branch.
function acceptedIds(projectRoot, config, workItem) {
  const branch = currentBranch(projectRoot)
  const shared = readSpecHeaders(projectRoot, config).filter((header) => branch && header.data.branch === branch).map((header) => header.id)
  return [...new Set([workItem.id, ...shared])]
}

// Commits of the work item, oldest first, as [{ hash, subject }]: first parent from the base, merges
// left out, nothing reachable from the base or from the default branch, and starting from the commit
// that added the spec when it is in that range.
function workItemCommits(projectRoot, config, workItem, baseRef, integration) {
  const from = git(projectRoot, ['merge-base', baseRef, 'HEAD'])
  const range = [`${from}..HEAD`, ...refsToExclude(projectRoot, from, integrationRefsOf(integration)).map((ref) => `^${ref}`)]
  const log = git(projectRoot, ['log', '--first-parent', '--no-merges', '--reverse', '--format=%H%x00%h%x00%s', ...range])
  const commits = log ? log.split('\n').map((line) => { const [hash, short, subject] = line.split('\0'); return { hash, short, subject } }) : []
  const specPath = config.mode === 'companion' ? null : toProjectRelativePath(projectRoot, join(workItem.directory, FIXED_NAMES.spec))
  // In companion mode the spec lives in the companion repository (even one placed inside the project's tree): the range stays that of the merge-base.
  if (specPath === null) return commits
  const added = git(projectRoot, ['log', '--diff-filter=A', '--format=%H', `${from}..HEAD`, '--', specPath]).split('\n').filter(Boolean).pop()
  const start = commits.findIndex((commit) => commit.hash === added)
  return start >= 0 ? commits.slice(start) : commits
}

// Checks the subjects of the commits of the active work item against commitFormat. Exit code: 0
// without problem (or without convention), 2 with non-conforming commits, 1 when the check cannot be
// made (refused template, no active work item, unknown or unusable base). A commit closing a follow-up
// of another work item (FEAT-45) is not reported.
export function commandCheckCommits() {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const template = templateOrFail(config, 'commitFormat')
  if (template === null) return
  const workItem = requireActiveWorkItem(projectRoot, config)
  let baseRef
  let integration
  try {
    integration = integrationBranchOf(projectRoot, config, workItem)
    baseRef = baseRefOf(projectRoot, integration)
  } catch (error) {
    fail(error.message)
  }
  if (!baseRef) fail(`Branche par défaut inconnue (ni ${BASE_REF_CANDIDATE_NAMES.join(', ni ')}) : les commits du chantier ne peuvent pas être lus.`)
  const ids = acceptedIds(projectRoot, config, workItem)
  const wrong = workItemCommits(projectRoot, config, workItem, baseRef, integration).filter((commit) => !subjectConforms(template, commit.subject, ids) && !closesFollowUp(template, commit.subject))
  if (!wrong.length) return
  console.error(`Commits qui ne suivent pas commitFormat :\n${wrong.map((commit) => `- ${commit.short} ${commit.subject}`).join('\n')}\nFormat attendu : ${template}`)
  process.exit(2)
}
