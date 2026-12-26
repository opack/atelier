// Active work item and identifiers in use, read from the pointer, the spec headers and the work item folders.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, DEFAULT_CONFIG, parseFrontMatter, parseTreeEntries, FIXED_NAMES, shortRefName } from '../common.mjs'
import {
  branchNameIdentifiers,
  commitSubjectIdentifiers,
} from '../identifiers.mjs'
import { resolveTemplate, subjectIdentifier } from '../conventions.mjs'
import { noActiveWorkItemMessage, resolveActiveWorkItem } from '../pointer.mjs'
import { defaultBranchCandidatesOf, defaultBranchRemote } from './remote.mjs'
import { readPointerEntries, readSpecHeaders } from './pointer.mjs'
import { catFileBatch, gitOutput, gitRaw } from './common.mjs'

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

// The refs that may designate the default branch come from the rule of the remote (cli/remote.mjs):
// <R>/HEAD is missing from cloud clones, hence <R>/main and <R>/master.

// Resolved once per repository root and per call of `main` (ADR 0033: emptied by clearBaseRefCache at the
// start of each call): only the fetches of the not-found path (`decideWithFetch`) and of `overview` move
// these refs during a call, and each then empties this cache.
const baseRefByRoot = new Map()
const abbreviatedByRef = new Map()

export function clearBaseRefCache() {
  baseRefByRoot.clear()
  abbreviatedByRef.clear()
}

export function defaultBaseRef(projectRoot) {
  if (!baseRefByRoot.has(projectRoot)) {
    baseRefByRoot.set(projectRoot, defaultBranchCandidatesOf(projectRoot).candidates.find(
      (ref) => gitOutput(projectRoot, ['rev-parse', '--verify', '--quiet', `${ref}^{commit}`]) !== null,
    ) ?? null)
  }
  return baseRefByRoot.get(projectRoot)
}

// `rev-parse --abbrev-ref <ref>`, read once per root and ref.
function abbreviatedRef(projectRoot, ref) {
  const key = `${projectRoot}\0${ref}`
  if (!abbreviatedByRef.has(key)) abbreviatedByRef.set(key, gitOutput(projectRoot, ['rev-parse', '--abbrev-ref', ref]))
  return abbreviatedByRef.get(key)
}

// Short name of the default branch behind a base ref: <R>/HEAD → <R>/main → main.
// null when <R>/HEAD cannot be resolved: the default branch is then unknown.
export function defaultBranchName(projectRoot, base) {
  const resolved = base.endsWith('/HEAD')
    ? abbreviatedRef(projectRoot, base)
    : shortRefName(base)
  if (!resolved) return null
  const remote = defaultBranchRemote(projectRoot).remote
  return remote && resolved.startsWith(`${remote}/`) ? resolved.slice(remote.length + 1) : resolved
}

// Reference branch as the ref the index knows it by (`origin/main`, `main`), or null when unknown:
// the default base ref, with <R>/HEAD resolved to its target (the remote-tracking ref is read,
// never the local branch of the same name).
export function referenceBranchRef(projectRoot, base = defaultBaseRef(projectRoot)) {
  if (!base) return null
  return base.endsWith('/HEAD') ? abbreviatedRef(projectRoot, base) || null : shortRefName(base)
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

// The work item folders of the current tree (uncommitted ones included, `branch` null), then those of every local and
// remote branch: [{ name, branch }].
export function workItemFolders(atelierRoot, config) {
  const workItemsRoot = join(atelierRoot, config.workItemsDir)
  const current = existsSync(workItemsRoot) ? readdirSync(workItemsRoot).map((name) => ({ name, branch: null })) : []
  if (gitOutput(atelierRoot, ['rev-parse', '--git-dir']) === null) return current
  const branches = gitRaw(atelierRoot, ['for-each-ref', '--format=%(refname)%00%(symref)', 'refs/heads', 'refs/remotes'])
    .split('\n')
    .map((line) => line.split('\0'))
    .filter(([ref, symref]) => ref && !symref)
    .map(([ref]) => ref)
  const trees = catFileBatch(atelierRoot, branches.map((ref) => `${ref}:${config.workItemsDir}`))
  return [...current, ...branches.flatMap((ref, index) => {
    const tree = trees[index]
    if (tree?.type !== 'tree') return []
    return parseTreeEntries(tree.content, tree.id.length / 2).filter(({ mode }) => mode === '40000').map(({ name }) => ({ name, branch: shortRefName(ref) }))
  })]
}

// The identifiers the current sources show, or the end of the command on an invalid commit convention.
export function usedIdentifiers(projectRoot, config) {
  // commitFormat only governs the project repository: the commits of a companion follow the default convention.
  const resolved = config.mode === 'companion' ? { template: DEFAULT_CONFIG.commitFormat } : resolveTemplate(config, 'commitFormat')
  if (resolved.error) {
    console.error(resolved.error)
    process.exit(1)
  }
  return collectUsedIdentifiers(projectRoot, config, resolved.template)
}
