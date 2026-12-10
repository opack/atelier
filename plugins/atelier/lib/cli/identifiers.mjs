// Active work item and identifiers in use, read from the pointer, the spec headers and the work item folders.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, DEFAULT_CONFIG, parseFrontMatter, FIXED_NAMES, shortRefName } from '../common.mjs'
import {
  branchNameIdentifiers,
  commitSubjectIdentifiers,
  nextWorkItemId,
} from '../identifiers.mjs'
import { resolveTemplate, subjectIdentifier } from '../conventions.mjs'
import { noActiveWorkItemMessage, resolveActiveWorkItem } from '../pointer.mjs'
import { readPointerEntries, readSpecHeaders } from './pointer.mjs'
import { findProjectRoot, gitOutput, requireConfig } from './common.mjs'

// ---------- Active work item and identifiers in use ----------

export function currentBranch(projectRoot) {
  return gitOutput(projectRoot, ['rev-parse', '--abbrev-ref', 'HEAD'])
}

export function findWorkItemDirectory(projectRoot, config, workItemId) {
  const workItemsRoot = join(atelierRootOf(projectRoot, config), config.workItemsDir)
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
export const BASE_REF_CANDIDATES = ['refs/remotes/origin/HEAD', 'origin/main', 'origin/master', 'main', 'master']

// The same candidates as shown to the user (origin/HEAD, origin/main…).
export const BASE_REF_CANDIDATE_NAMES = BASE_REF_CANDIDATES.map(shortRefName)

export function defaultBaseRef(projectRoot) {
  return BASE_REF_CANDIDATES.find(
    (ref) => gitOutput(projectRoot, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]) !== null,
  ) ?? null
}

// Short name of the default branch behind a base ref: origin/HEAD → origin/main → main.
// null when origin/HEAD cannot be resolved: the default branch is then unknown.
export function defaultBranchName(projectRoot, base) {
  const resolved = base === 'refs/remotes/origin/HEAD'
    ? gitOutput(projectRoot, ['rev-parse', '--abbrev-ref', base])
    : base
  return resolved ? resolved.replace(/^origin\//, '') : null
}

// Reference branch as the ref the index knows it by (`origin/main`, `main`), or null when unknown:
// the default base ref, with origin/HEAD resolved to its target (the remote-tracking ref is read,
// never the local branch of the same name).
export function referenceBranchRef(projectRoot) {
  const base = defaultBaseRef(projectRoot)
  return base === 'refs/remotes/origin/HEAD' ? gitOutput(projectRoot, ['rev-parse', '--abbrev-ref', base]) || null : base
}

// The pointer entry of the branch, else the unique work item declaring it (see resolveActiveWorkItem).
export function activeWorkItem(projectRoot, config) {
  const branch = currentBranch(projectRoot)
  const { id, source, candidates } = resolveActiveWorkItem({
    branch,
    entries: readPointerEntries(projectRoot),
    headers: readSpecHeaders(projectRoot, config),
  })
  return { branch, workItem: id ? readWorkItem(projectRoot, config, id) : null, source, candidates }
}

export function requireActiveWorkItem(projectRoot, config) {
  const { branch, workItem, candidates } = activeWorkItem(projectRoot, config)
  if (!workItem?.directory || !workItem.spec) {
    console.error(noActiveWorkItemMessage(candidates, branch))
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

// In a companion, the three sources are the companion's: the code repository holds none of the identifiers.
// Each source has its own extraction rule: work item folders as they are, bracketed identifiers of
// commit subjects (and those following `commitTemplate`, when not null), identifiers opening a
// segment of branch names.
export function collectUsedIdentifiers(projectRoot, config, commitTemplate = null) {
  const names = []
  const atelierRoot = atelierRootOf(projectRoot, config)
  const workItemsRoot = join(atelierRoot, config.workItemsDir)
  if (existsSync(workItemsRoot)) {
    names.push(...readdirSync(workItemsRoot))
  }
  for (const subject of gitLines(atelierRoot, ['log', '--all', '--format=%s', '-n', '5000'])) {
    names.push(...commitSubjectIdentifiers(subject))
    const declared = commitTemplate === null ? null : subjectIdentifier(commitTemplate, subject)
    if (declared) names.push(declared)
  }
  for (const branch of gitLines(atelierRoot, ['branch', '--all', '--format=%(refname:short)'])) {
    names.push(...branchNameIdentifiers(branch))
  }
  return names
}

export function commandNextId([type]) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  // commitFormat only governs the project repository: the commits of a companion follow the default convention.
  const resolved = config.mode === 'companion' ? { template: DEFAULT_CONFIG.commitFormat } : resolveTemplate(config, 'commitFormat')
  if (resolved.error) {
    console.error(resolved.error)
    process.exit(1)
  }
  console.log(nextWorkItemId(type ?? '', collectUsedIdentifiers(projectRoot, config, resolved.template)))
}
