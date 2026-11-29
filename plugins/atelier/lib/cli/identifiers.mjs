// Active work item and identifiers in use, read from the branch, its commits and the work item folders.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseFrontMatter, FIXED_NAMES } from '../common.mjs'
import {
  branchNameIdentifiers,
  workItemIdFromCommitSubjects,
  workItemIdFromText,
  commitSubjectIdentifiers,
  nextWorkItemId,
} from '../identifiers.mjs'
import { findProjectRoot, gitOutput, requireConfig } from './common.mjs'

// ---------- Active work item and identifiers in use ----------

export function currentBranch(projectRoot) {
  return gitOutput(projectRoot, ['rev-parse', '--abbrev-ref', 'HEAD'])
}

export function findWorkItemDirectory(projectRoot, config, workItemId) {
  const workItemsRoot = join(projectRoot, config.workItemsDir)
  if (!existsSync(workItemsRoot)) {
    return null
  }
  const match = readdirSync(workItemsRoot).find(
    (name) => name === workItemId || name.startsWith(`${workItemId}-`),
  )
  return match ? join(workItemsRoot, match) : null
}

export function readWorkItem(projectRoot, config, workItemId) {
  const directory = findWorkItemDirectory(projectRoot, config, workItemId)
  if (!directory) {
    return { id: workItemId, directory: null, spec: null, files: [] }
  }
  const specPath = join(directory, FIXED_NAMES.spec)
  const spec = existsSync(specPath) ? parseFrontMatter(readFileSync(specPath, 'utf8')) : null
  const planPath = join(directory, FIXED_NAMES.plan)
  const plan = existsSync(planPath) ? readFileSync(planPath, 'utf8') : null
  const reviewPath = join(directory, FIXED_NAMES.review)
  const reviewText = existsSync(reviewPath) ? readFileSync(reviewPath, 'utf8') : null
  return { id: workItemId, directory, spec, files: readdirSync(directory), plan, reviewText }
}

// refs/remotes/origin/HEAD is missing from cloud clones, hence the fallbacks.
const BASE_REF_CANDIDATES = ['refs/remotes/origin/HEAD', 'origin/main', 'origin/master', 'main', 'master']

export function defaultBaseRef(projectRoot) {
  return BASE_REF_CANDIDATES.find(
    (ref) => gitOutput(projectRoot, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]) !== null,
  ) ?? null
}

// Subjects of the branch's own commits since `base`, newest first: the first-parent chain only, so
// that commits brought by a merge (of the integration branch of an EPIC, for instance) do not pass
// in front of those of the branch.
export function branchCommitSubjects(projectRoot, base) {
  const output = gitOutput(projectRoot, ['log', '-n', '200', '--first-parent', '--format=%s', `${base}..HEAD`])
  return output ? output.split('\n') : []
}

// Short name of the default branch behind a base ref: origin/HEAD → origin/main → main.
// null when origin/HEAD cannot be resolved: the default branch is then unknown.
export function defaultBranchName(projectRoot, base) {
  const resolved = base === 'refs/remotes/origin/HEAD'
    ? gitOutput(projectRoot, ['rev-parse', '--abbrev-ref', base])
    : base
  return resolved ? resolved.replace(/^origin\//, '') : null
}

function workItemIdFromBranchCommits(projectRoot, branch) {
  if (!branch || branch === 'HEAD') {
    return null
  }
  const base = defaultBaseRef(projectRoot)
  const defaultBranch = base && defaultBranchName(projectRoot, base)
  if (!defaultBranch || branch === defaultBranch) {
    return null
  }
  return workItemIdFromCommitSubjects(branchCommitSubjects(projectRoot, base))
}

// The branch name wins; otherwise, off the default branch, the branch's own commits tell.
export function activeWorkItem(projectRoot, config) {
  const branch = currentBranch(projectRoot)
  const branchId = workItemIdFromText(branch)
  if (branchId) {
    return { branch, workItem: readWorkItem(projectRoot, config, branchId), source: 'branch' }
  }
  const commitsId = workItemIdFromBranchCommits(projectRoot, branch)
  if (commitsId) {
    return { branch, workItem: readWorkItem(projectRoot, config, commitsId), source: 'commits' }
  }
  return { branch, workItem: null, source: null }
}

export function requireActiveWorkItem(projectRoot, config) {
  const { workItem } = activeWorkItem(projectRoot, config)
  if (!workItem?.directory || !workItem.spec) {
    console.error('Aucun chantier actif avec une spec sur cette branche.')
    process.exit(1)
  }
  return workItem
}

function gitLines(projectRoot, gitArguments) {
  try {
    return execFileSync('git', gitArguments, {
      cwd: projectRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).split('\n').filter(Boolean)
  } catch {
    // No git history yet: directory names are enough.
    return []
  }
}

// Each source has its own extraction rule: work item folders as they are, bracketed identifiers of
// commit subjects, identifiers opening a segment of branch names.
export function collectUsedIdentifiers(projectRoot, config) {
  const names = []
  const workItemsRoot = join(projectRoot, config.workItemsDir)
  if (existsSync(workItemsRoot)) {
    names.push(...readdirSync(workItemsRoot))
  }
  for (const subject of gitLines(projectRoot, ['log', '--all', '--format=%s', '-n', '5000'])) {
    names.push(...commitSubjectIdentifiers(subject))
  }
  for (const branch of gitLines(projectRoot, ['branch', '--all', '--format=%(refname:short)'])) {
    names.push(...branchNameIdentifiers(branch))
  }
  return names
}

export function commandNextId([type]) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  console.log(nextWorkItemId(type ?? '', collectUsedIdentifiers(projectRoot, config)))
}
