// list command: the work items of the project, one per line (or as JSON).

import { workItemSteps, formatList, listEntry, listItem, parseListArguments, selectWorkItems } from '../list.mjs'
import { shownVersions } from '../list-versions.mjs'
import { atelierRootOf } from '../common.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { readWorkItemIndex } from './relations.mjs'
import { commandReady } from './ready.mjs'

// One work item with several directories in the current tree is listed once; the warning names them.
function warnDuplicates(index) {
  for (const { id, hereDirectories } of index.values()) {
    if (hereDirectories.length > 1) {
      console.error(`Attention : ${id} a plusieurs dossiers dans l’arbre courant (${hereDirectories.join(', ')}) ; un seul est listé.`)
    }
  }
}

export function commandList(argumentList) {
  const options = parseListArguments(argumentList)
  if (options.error) {
    console.error(options.error)
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const branch = currentBranch(atelierRootOf(projectRoot, config))
  const { index, refs } = readWorkItemIndex(projectRoot, config, branch)
  warnDuplicates(index)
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
    const { location, path } = byId.get(entry.id)
    return listItem(entry, steps.get(entry.id), { location, path })
  })
  console.log(options.json ? JSON.stringify(items, null, 2) : formatList(items, { hiddenClosed }))
}
