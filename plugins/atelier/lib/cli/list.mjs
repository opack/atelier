// list command: the work items of the project, one per line (or as JSON).

import { resolve } from 'node:path'
import { workItemSteps, formatList, listEntry, listItem, parseListArguments, selectWorkItems } from '../list.mjs'
import { shownVersions } from '../list-versions.mjs'
import { atelierRootOf } from '../common.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { readWorkItemIndex } from './relations.mjs'
import { duplicateProblems, duplicatesPointer, formatProblems, problemsSection, problemsWarningMessage } from '../problems.mjs'
import { commandReady } from './ready.mjs'
import { problemsInputs } from './problems.mjs'
import { bypassPath } from './write-guard.mjs'

export function commandList(argumentList) {
  const options = parseListArguments(argumentList)
  if (options.error) {
    console.error(options.error)
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const branch = currentBranch(atelierRootOf(projectRoot, config))
  const { index, refs, branchRefs, symrefs } = readWorkItemIndex(projectRoot, config, branch)
  const companion = config.mode === 'companion'
  if (options.problems) {
    const inputs = problemsInputs(projectRoot, config, branchRefs, symrefs, { branch, refs })
    const section = problemsSection(index, { currentBranch: branch, companion, generatedAt: new Date().toISOString(), ...inputs })
    if (options.json) {
      console.log(JSON.stringify(section, null, 2))
    } else {
      for (const warning of section.warnings) {
        console.error(problemsWarningMessage(warning))
      }
      console.log(formatProblems(section, {
        absolute: (path) => resolve(inputs.worktreeRoot, path),
        bypassFile: (worktree) => bypassPath(resolve(inputs.worktreeRoot, worktree)),
      }))
    }
    return
  }
  if (options.ready) {
    commandReady(projectRoot, config, options, branch, index, refs)
    return
  }
  // Steps are computed on all the known versions, before any filter (an EPIC looks at its children).
  const versions = shownVersions(index, branch)
  const steps = workItemSteps(versions)
  const byId = new Map(versions.map((version) => [version.id, version]))
  const { selected, hiddenClosed } = selectWorkItems(versions.map((version) => listEntry(version)), options)
  const items = selected.map((entry) => {
    const { location, path, unreadable } = byId.get(entry.id)
    return listItem(entry, steps.get(entry.id), { location, path, unreadable })
  })
  console.log(options.json ? JSON.stringify(items, null, 2) : formatList(items, { hiddenClosed }))
  const pointer = options.json ? null : duplicatesPointer(duplicateProblems(index, { currentBranch: branch, companion }))
  if (pointer) {
    console.error(pointer)
  }
}
