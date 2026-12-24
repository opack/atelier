// Stop hook (gate): reads the state of the working tree and runs the checks when needed.

import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf } from '../common.mjs'
import { decideStop } from '../stop-hook.mjs'
import { testDrivenPhase } from '../tdd.mjs'
import { changedPathsBetween, gateStatePath, readGateState, runChecks, workingTreeId } from './checks.mjs'
import { ensureAtelierDirectory } from './companion.mjs'
import { findProjectRoot, loadConfig, readStandardInput, uncommittedFiles, uncommittedPathsWithSources } from './common.mjs'
import { activeWorkItem } from './identifiers.mjs'
import { activeUnreadable, unreadableText } from './language.mjs'
import { testFilesChangedSince } from './tdd.mjs'
import { readBypass } from './write-guard.mjs'

// ---------- Stop hook ----------

// The work item with facts in place of its texts (see sliceState and testDrivenPhase): a numbered slice
// takes the TDD of its header, and no reopening is read in the amendments.
function headerOnly(workItem) {
  return { ...workItem, facts: { sliceCount: 2, refreezing: false } }
}

// Stop hook: the decision itself is decideStop (lib/stop-hook.mjs). A failure does not block the
// agent, but the user is told that the end-of-turn checks did not run.
export function hookGate() {
  const input = readStandardInput()
  const projectRoot = input.cwd ? findProjectRoot(input.cwd) : findProjectRoot()
  try {
    gate(projectRoot)
  } catch (error) {
    console.log(JSON.stringify({ systemMessage: `atelier : contrôle de fin de tour impossible (${error.message}).` }))
  }
}

function gate(projectRoot) {
  const config = loadConfig(projectRoot)
  if (!config) {
    return
  }
  const { branch, workItem: active } = activeWorkItem(projectRoot, config)
  const unreadable = activeUnreadable(config, active)
  // The checks do not depend on the language: an unreadable work item keeps the phase its header gives.
  const workItem = unreadable ? headerOnly(active) : active
  const statePath = gateStatePath(projectRoot)
  ensureAtelierDirectory(projectRoot, config)
  const atelierRoot = atelierRootOf(projectRoot, config)
  const tree = workingTreeId(projectRoot)
  const inCompanion = config.mode === 'companion'
  const decision = decideStop({
    config,
    workItem,
    unreadable: unreadable ? unreadableText(projectRoot, config, workItem.id, unreadable) : undefined,
    bypass: readBypass(projectRoot, branch),
    changedFiles: uncommittedFiles(projectRoot),
    // In a companion the ADRs live in the companion, not in the code repository.
    changedPathsWithSources: uncommittedPathsWithSources(atelierRoot),
    tree,
    adrTree: inCompanion ? workingTreeId(atelierRoot, join(projectRoot, '.atelier', 'adr-index')) : undefined,
    adrRoot: inCompanion ? atelierRoot : null,
    changedTests: testDrivenPhase(workItem) === 'implementing'
      ? testFilesChangedSince(projectRoot, config, workItem.spec.data.tests_commit, workItem)
      : [],
    state: readGateState(projectRoot),
    codeFilesSince: (base) => changedPathsBetween(projectRoot, base, tree),
    runChecks: (plan, changed) => runChecks(projectRoot, config, plan, changed),
  })
  writeFileSync(statePath, JSON.stringify(decision.state, null, 2))
  if (decision.block) {
    console.error(decision.message)
    process.exit(2)
  }
  if (decision.message) {
    console.log(JSON.stringify({ systemMessage: decision.message }))
  }
}
