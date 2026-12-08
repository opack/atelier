// `atelier use`: attaches a work item to the current branch (pointer entry and `branch:` header).

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { FIXED_NAMES } from '../common.mjs'
import { workItemIdFromDirectoryName } from '../identifiers.mjs'
import { branchHeaderProblem, branchNamesFromRefs, decideUse, withBranchHeader } from '../pointer.mjs'
import { ensureAtelierDirectory } from './companion.mjs'
import { findProjectRoot, git, requireConfig, uncommittedFiles } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { pointerPath, readPointer, readSpecHeaders } from './pointer.mjs'

// `atelier use <ID>`: attaches the work item to the current branch (pointer entry and `branch:` header).
export function commandUse([typedId]) {
  const fail = (message) => {
    console.error(`atelier : ${message}`)
    process.exit(1)
  }
  if (!typedId) {
    fail('Usage : atelier use <ID>')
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
  const refs = git(projectRoot, ['for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes']).split('\n')
  const headers = readSpecHeaders(projectRoot, config)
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
    branches: branchNamesFromRefs(refs),
  })
  if (decision.refusal) {
    fail(decision.refusal)
  }
  const target = headers.find((header) => header.id === id)
  const specPath = join(target.directory, FIXED_NAMES.spec)
  try {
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
    ensureAtelierDirectory(projectRoot, config)
    writeFileSync(pointerPath(projectRoot), `${JSON.stringify({ ...entries, [branch]: id }, null, 2)}\n`)
  } catch (error) {
    fail(`écriture impossible (${error.message})`)
  }
  decision.warnings.forEach((message) => console.error(`atelier : ${message}`))
  const previous = target.data?.branch
  if (previous !== branch) {
    // The old value is not named: the warning of an existing old branch does it where it matters.
    console.log(`branch: ${branch} (${previous ? 'valeur modifiée' : 'ajouté'}) : commite la spec.`)
  }
  console.log(`${id} est le chantier actif de la branche ${branch}.`)
}
