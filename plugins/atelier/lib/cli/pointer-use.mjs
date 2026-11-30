// `atelier use`: attaches a work item to the current branch (pointer entry and `branch:` header).

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { FIXED_NAMES } from '../common.mjs'
import { branchNamesFromRefs, decideUse, withBranchHeader } from '../pointer.mjs'
import { findProjectRoot, git, requireConfig, uncommittedFiles } from './common.mjs'
import { currentBranch, findWorkItemDirectory } from './identifiers.mjs'
import { pointerPath, readPointer, readSpecHeaders } from './pointer.mjs'

// `atelier use <ID>`: attaches the work item to the current branch (pointer entry and `branch:` header).
export function commandUse([id]) {
  const fail = (message) => {
    console.error(`atelier : ${message}`)
    process.exit(1)
  }
  if (!id) {
    fail('Usage : atelier use <ID>')
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const branch = currentBranch(projectRoot)
  const { entries, warning } = readPointer(projectRoot)
  const refs = git(projectRoot, ['for-each-ref', '--format=%(refname)', 'refs/heads', 'refs/remotes']).split('\n')
  const decision = decideUse({
    id,
    branch,
    headers: readSpecHeaders(projectRoot, config),
    entries,
    changedFiles: uncommittedFiles(projectRoot),
    freePaths: config.freePaths,
    workItemsDir: config.workItemsDir,
    ignoreCase: config.ignoreCase,
    branches: branchNamesFromRefs(refs),
  })
  if (decision.refusal) {
    fail(decision.refusal)
  }
  const specPath = join(findWorkItemDirectory(projectRoot, config, id), FIXED_NAMES.spec)
  const specText = withBranchHeader(readFileSync(specPath, 'utf8'), branch)
  if (specText === null) {
    fail(`la spec de ${id} n’a pas d’en-tête : impossible d’y écrire « branch: ».`)
  }
  if (warning) {
    console.error(warning)
  }
  mkdirSync(join(projectRoot, '.atelier'), { recursive: true })
  writeFileSync(pointerPath(projectRoot), `${JSON.stringify({ ...entries, [branch]: id }, null, 2)}\n`)
  writeFileSync(specPath, specText)
  decision.warnings.forEach((message) => console.error(`atelier : ${message}`))
  console.log(`${id} est le chantier actif de la branche ${branch}.`)
}
