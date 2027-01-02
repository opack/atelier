// Stop hook (gate): reads the state of the working tree and runs the checks when needed.

import { join } from 'node:path'
import { atelierRootOf } from '../common.mjs'
import { decideStop } from '../stop-hook.mjs'
import { testDrivenPhase } from '../tdd.mjs'
import { changedPathsBetween, readGateState, runChecks, workingTreeId, writeGateState } from './checks.mjs'
import { ensureAtelierDirectory } from './companion.mjs'
import { findProjectRoot, loadConfig, readStandardInput, uncommittedFiles, uncommittedPathsWithSources } from './common.mjs'
import { activeWorkItem } from './identifiers.mjs'
import { activeUnreadable, unreadableText } from './language.mjs'
import { testFilesChangedSince } from './tdd.mjs'
import { shownBaseOf } from './integration.mjs'
import { readBypass } from './write-guard.mjs'

// ---------- Stop hook ----------

// The work item with facts in place of its texts, so that neither the plan nor the amendments are read.
function headerOnly(workItem) {
  return { ...workItem, facts: { sliceCount: 0, refreezing: false } }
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
  // The checks do not depend on the language: an unreadable header leaves the phase it gives. With an
  // unreadable plan the spec is still read, or a pending reopening of the tests would be lost.
  const workItem = unreadable && !unreadable.problems ? headerOnly(active) : active
  ensureAtelierDirectory(projectRoot, config)
  const atelierRoot = atelierRootOf(projectRoot, config)
  const tree = workingTreeId(projectRoot)
  const inCompanion = config.mode === 'companion'
  const decision = decideStop({
    config,
    workItem,
    unreadable: unreadable ? unreadableText(projectRoot, config, workItem.id, unreadable, workItem.spec.data) : undefined,
    bypass: readBypass(projectRoot, branch),
    changedFiles: uncommittedFiles(projectRoot),
    // In a companion the ADRs live in the companion, not in the code repository.
    changedPathsWithSources: uncommittedPathsWithSources(atelierRoot),
    tree,
    adrTree: inCompanion ? workingTreeId(atelierRoot, join(projectRoot, '.atelier', 'adr-index')) : undefined,
    adrRoot: inCompanion ? atelierRoot : null,
    changedTests: testDrivenPhase(workItem) === 'implementing'
      ? testFilesChangedSince(projectRoot, config, workItem.spec.data.tests_commit, workItem, null, shownBaseOf)
      : [],
    state: readGateState(projectRoot),
    codeFilesSince: (base) => changedPathsBetween(projectRoot, base, tree),
    runChecks: (plan, changed) => runChecks(projectRoot, config, plan, changed),
  })
  writeGateState(projectRoot, decision.state)
  if (decision.block) {
    console.error(decision.message)
    process.exit(2)
  }
  if (decision.message) {
    console.log(JSON.stringify({ systemMessage: decision.message }))
  }
}
