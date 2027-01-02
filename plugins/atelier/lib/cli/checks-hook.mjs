// hook-checks: the `PostToolUse` hook of the Bash tool. When the agent has itself run the configured command of
// a check, successfully and from the project root, the pass is recorded; once every configured command has passed
// on the same state, it counts as if atelier had run the checks (ADR 0027). It never blocks: in doubt, or on any
// failure, nothing is recorded and it ends with code 0. It only speaks up about a faulty `gate.json`.

import { isAbsolute } from 'node:path'
import { finishedCommandOf, isCheckCommand, readableGateState, withPassedCommand } from '../checks.mjs'
import { currentTreeId, readGateState, writeGateState } from './checks.mjs'
import { findProjectRoot, loadConfig, readStandardInput } from './common.mjs'
import { comparablePath } from './companion-roots.mjs'

// Whether `cwd` (the folder of the shell after the command) is the folder the checks run from.
function isProjectRoot(cwd, projectRoot) {
  if (typeof cwd !== 'string' || !isAbsolute(cwd)) return false
  const folder = comparablePath(cwd)
  return folder !== null && folder === comparablePath(projectRoot)
}

// The parsed content of `gate.json`, `undefined` when it cannot be read or parsed.
function gateContent(projectRoot) {
  try {
    return readGateState(projectRoot)
  } catch {
    return undefined
  }
}

// From the cheapest condition to the costliest: a command that is not a check runs no git on the working
// tree and reads no state. Returns the message to show about the state, or null.
function record(input) {
  const command = finishedCommandOf(input)
  if (command === null) return null
  const projectRoot = findProjectRoot()
  if (!isProjectRoot(input.cwd, projectRoot)) return null
  const config = loadConfig(projectRoot)
  if (!config || !isCheckCommand(config, command)) return null
  const tree = currentTreeId(projectRoot, config)
  if (tree === null) return null
  // Read just before writing, after the tree: another check may have ended in between.
  const { state, problem } = readableGateState(gateContent(projectRoot))
  try {
    writeGateState(projectRoot, withPassedCommand(state, tree, config, command))
  } catch {
    // Only a cache: the check simply runs again. The faulty state is still reported.
  }
  return problem
}

export function hookChecks() {
  try {
    const problem = record(readStandardInput())
    if (problem) console.log(JSON.stringify({ systemMessage: problem }))
  } catch {
    // Never disturb the agent: without a record, the checks simply run again.
  }
}
