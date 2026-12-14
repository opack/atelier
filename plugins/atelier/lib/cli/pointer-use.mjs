// `atelier use`: attaches a work item to the current branch (pointer entry and `branch:` header).

import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, FIXED_NAMES, toProjectRelativePath } from '../common.mjs'
import { workItemIdFromDirectoryName } from '../identifiers.mjs'
import { hasIntegrationBranch, isEpicHeader } from '../integration.mjs'
import { actionsText, branchHeaderProblem, decideUse, isOnBranch, specCommitDecision, withBranchHeader } from '../pointer.mjs'
import { ensureAtelierDirectory } from './companion.mjs'
import { committedFileText, findProjectRoot, requireConfig, uncommittedFiles } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { readOfficialBranch } from './pointer-official.mjs'
import { pointerPath, readPointer, readSpecHeaders } from './pointer.mjs'

// Hash of the blob git would store for the spec (its filters applied: `core.autocrlf`, attributes), of the
// file on disk or, with `text`, of that text as if it were the file.
function filteredHash(root, relativePath, specPath, text = null) {
  const input = text === null ? {} : { input: text }
  return execFileSync('git', ['hash-object', `--path=${relativePath}`, ...(text === null ? ['--', specPath] : ['--stdin'])], { cwd: root, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...input }).trim()
}

// The spec compared with HEAD of its own repository (the companion's in companion mode), judged by git
// (see specCommitDecision).
function specCommitOf(atelierRoot, specPath, branch) {
  const relativePath = toProjectRelativePath(atelierRoot, specPath)
  const headText = committedFileText(atelierRoot, relativePath)
  if (headText === null) {
    return specCommitDecision({ inHead: false })
  }
  const onDisk = filteredHash(atelierRoot, relativePath, specPath)
  const withBranch = withBranchHeader(headText, branch)
  return specCommitDecision({
    inHead: true,
    unchanged: onDisk === filteredHash(atelierRoot, relativePath, specPath, headText),
    branchOnly: withBranch !== null && onDisk === filteredHash(atelierRoot, relativePath, specPath, withBranch),
  })
}

// `atelier use <ID>`: attaches the work item to the current branch (pointer entry and `branch:` header).
export function commandUse(args) {
  const json = args.includes('--json')
  const [typedId] = args.filter((argument) => argument !== '--json')
  const fail = (message) => {
    console.error(`atelier : ${message}`)
    process.exit(1)
  }
  if (!typedId) {
    fail('Usage : atelier use <ID> [--json]')
  }
  // Any case, as `atelier path` and `open`; a trailing slug (a folder name) is also accepted.
  const id = workItemIdFromDirectoryName(typedId) ?? typedId
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const branch = currentBranch(projectRoot)
  const { entries, warning } = readPointer(projectRoot)
  if (warning) {
    console.error(warning)
  }
  const headers = readSpecHeaders(projectRoot, config)
  const here = headers.find((header) => header.id === id)
  // The rule of the official branch does not apply in a companion (not yet) nor to an EPIC without
  // integration branch, which is attached to the current branch.
  const applies = isOnBranch(branch) && atelierRootOf(projectRoot, config) === projectRoot && !(here && isEpicHeader(here.data) && !hasIntegrationBranch(here.data))
  const decision = decideUse({
    id,
    branch,
    headers,
    entries,
    changedFiles: uncommittedFiles(projectRoot),
    freePaths: config.freePaths,
    workItemsDir: config.workItemsDir,
    mode: config.mode,
    ignoreCase: config.ignoreCase,
    official: applies ? readOfficialBranch(projectRoot, config, id, branch) : null,
  })
  if (decision.refusal) {
    fail(decision.refusal)
  }
  decision.warnings.forEach((message) => console.error(`atelier : ${message}`))
  if (decision.actions) {
    // Nothing is written: the skill runs the actions, then runs the command again.
    console.log(json ? JSON.stringify({ id, actions: decision.actions }, null, 2) : actionsText(decision.actions))
    return
  }
  const specPath = join(here.directory, FIXED_NAMES.spec)
  try {
    if (decision.write) {
      const specText = withBranchHeader(readFileSync(specPath, 'utf8'), branch)
      if (specText === null) {
        fail(`la spec de ${id} n’a pas d’en-tête : impossible d’y écrire « branch: ».`)
      }
      const problem = branchHeaderProblem(specText, branch)
      if (problem) {
        fail(problem)
      }
      // The spec first: a failure leaves the pointer untouched.
      writeFileSync(specPath, specText)
    }
    ensureAtelierDirectory(projectRoot, config)
    writeFileSync(pointerPath(projectRoot), `${JSON.stringify({ ...entries, [branch]: id }, null, 2)}\n`)
  } catch (error) {
    fail(`écriture impossible (${error.message})`)
  }
  if (json) {
    const spec = { path: specPath, ...specCommitOf(atelierRootOf(projectRoot, config), specPath, branch) }
    console.log(JSON.stringify({ id, branch, spec }, null, 2))
    return
  }
  if (decision.write) {
    console.log(`branch: ${branch} (ajouté) : commite la spec.`)
  }
  console.log(`${id} est le chantier actif de la branche ${branch}.`)
}
