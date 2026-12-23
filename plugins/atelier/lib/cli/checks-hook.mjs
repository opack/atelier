// hook-checks: the `PostToolUse` hook of the Bash tool. When the agent has itself run the configured command of
// the checks, successfully and from the project root, the pass is recorded as if atelier had run them (ADR 0027).
// It never blocks nor prints: in doubt, or on any failure, nothing is recorded and it ends with code 0.

import { isAbsolute } from 'node:path'
import { coversAllChecks, finishedCommandOf } from '../checks.mjs'
import { currentTreeId, recordFullGreen } from './checks.mjs'
import { findProjectRoot, loadConfig, readStandardInput } from './common.mjs'
import { comparablePath } from './companion-roots.mjs'

// Whether `cwd` (the folder of the shell after the command) is the folder the checks run from.
function isProjectRoot(cwd, projectRoot) {
  if (typeof cwd !== 'string' || !isAbsolute(cwd)) return false
  const folder = comparablePath(cwd)
  return folder !== null && folder === comparablePath(projectRoot)
}

// From the cheapest condition to the costliest: a command that is not a check runs no git on the working
// tree and reads no state.
function record(input) {
  const command = finishedCommandOf(input)
  if (command === null) return
  const projectRoot = findProjectRoot()
  if (!isProjectRoot(input.cwd, projectRoot)) return
  const config = loadConfig(projectRoot)
  if (!config || !coversAllChecks(config, command)) return
  const tree = currentTreeId(projectRoot, config)
  if (tree !== null) recordFullGreen(projectRoot, tree)
}

export function hookChecks() {
  try {
    record(readStandardInput())
  } catch {
    // Never disturb the agent: without a record, the checks simply run again.
  }
}
