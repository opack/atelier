// Protected branches (ADR 0085): the default branch, the base of the project and the bases that known work items
// declare. atelier attaches no new work item to one, nor pushes to it. This rule is that of the repository of the
// project only. Pure functions: no access to the disk, git or the environment.

import { headerDeclaredBase, isEpicHeader } from './integration.mjs'
import { isClosed, isLedOnABranch } from './pointer.mjs'

const versionsOf = (entry) => [entry.here, ...entry.branches.map((version) => version.data)].filter(Boolean)

// Branches where an open work item is led, an EPIC delivered lot by lot being led on none: Map branch →
// { id, isEpic }. A work item closed in any version is closed: a status never goes back.
export function ledBranches(index) {
  const led = new Map()
  for (const entry of index.values()) {
    const versions = versionsOf(entry)
    if (versions.some((data) => isClosed({ data }))) {
      continue
    }
    for (const data of versions.filter((version) => version.branch && isLedOnABranch({ data: version }))) {
      led.set(data.branch, { id: entry.id, isEpic: isEpicHeader(data) })
    }
  }
  return led
}

// Names of the protected branches. A base declared by a work item (`index`, see buildWorkItemIndex), closed ones
// included, is not protected while an open work item is led on it. `defaultBranch` and `projectBase` are null or
// absent when unknown or not declared.
export function protectedBranches({ index, defaultBranch, projectBase }) {
  const led = ledBranches(index)
  const declared = [...index.values()]
    .flatMap(versionsOf)
    .map((data) => headerDeclaredBase(data)?.branch)
    .filter((branch) => !led.has(branch))
  return new Set([defaultBranch, projectBase, ...declared].filter(Boolean))
}

// Why the local branch `branch`, which follows `upstream` (null: nothing), is protected among `names`:
// { name (the protected branch), followed (true when it is `upstream`) }, or null.
export function protectionOf(branch, upstream, names) {
  if (names.has(branch)) {
    return { name: branch, followed: false }
  }
  return names.has(upstream) ? { name: upstream, followed: true } : null
}
