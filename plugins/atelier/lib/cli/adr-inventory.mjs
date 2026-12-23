// Inventory of the ADR files: the current tree and the ADR folders of the other branches. Reads the disk and git.
// Apart from cli/adr.mjs so that the number registry reads it without an import cycle with `adr new`.

import { existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { FIXED_NAMES, parseTreeEntries } from '../common.mjs'
import { catFileBatch, gitOutput, gitRaw } from './common.mjs'
import { currentBranch } from './identifiers.mjs'

const NAME = FIXED_NAMES.adr

// ---------- Inventory ----------

// Files (atelier-root-relative posix paths) under a folder of the current tree, sub-folders included.
function filesUnder(atelierRoot, relativeDirectory) {
  const root = join(atelierRoot, relativeDirectory)
  if (!existsSync(root)) {
    return []
  }
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const path = `${relativeDirectory}/${entry.name}`
    return entry.isDirectory() ? filesUnder(atelierRoot, path) : [path]
  })
}

// ADR files of the current tree, uncommitted ones included.
export function currentTreePaths(atelierRoot, config) {
  const workItemsRoot = join(atelierRoot, config.workItemsDir)
  const workItemFolders = existsSync(workItemsRoot) ? readdirSync(workItemsRoot) : []
  return [
    ...filesUnder(atelierRoot, config.adrDir),
    ...workItemFolders.flatMap((name) => filesUnder(atelierRoot, `${config.workItemsDir}/${name}/${NAME}`)),
  ]
}

// Files of the ADR folders of every other branch (local and remote), with a number of git calls that
// depends on the depth of the folders, not on the number of branches: the refs, then each level of trees
// read in one `git cat-file --batch`.
export function otherBranchesPaths(atelierRoot, config, current) {
  if (gitOutput(atelierRoot, ['rev-parse', '--git-dir']) === null) {
    return []
  }
  const refs = gitRaw(atelierRoot, ['for-each-ref', '--format=%(refname)%00%(symref)', 'refs/heads', 'refs/remotes'])
    .split('\n')
    .map((line) => line.split('\0'))
    .filter(([ref, symref]) => ref && !symref && (current === null || ref !== `refs/heads/${current}`))
    .map(([ref]) => ref)
  const trees = new Map() // tree id → entries
  const load = (requests) => {
    const objects = catFileBatch(atelierRoot, requests)
    return objects.map((object) => {
      if (object?.type !== 'tree') {
        return null
      }
      const id = object.id
      if (!trees.has(id)) {
        trees.set(id, parseTreeEntries(object.content, id.length / 2))
      }
      return id
    })
  }
  const isDirectory = (entry) => entry.mode === '40000'
  // Level 1: the ADR folder and the work items folder of each ref.
  const adrRoots = load(refs.map((ref) => `${ref}:${config.adrDir}`))
  const itemsRoots = load(refs.map((ref) => `${ref}:${config.workItemsDir}`))
  // Level 2: the adr folder of each work item folder.
  const workItemFolders = [...new Set(itemsRoots.filter(Boolean))].flatMap((id) => trees.get(id).filter(isDirectory).map((entry) => entry.id))
  const adrFolders = load([...new Set(workItemFolders)].map((id) => `${id}:${NAME}`))
  const itemFolderOf = new Map() // work item folder tree id → adr folder tree id
  ;[...new Set(workItemFolders)].forEach((id, index) => itemFolderOf.set(id, adrFolders[index]))
  const walk = (id, path) => {
    const entries = trees.get(id) ?? []
    return entries.flatMap((entry) => (isDirectory(entry) ? (trees.has(entry.id) ? walk(entry.id, `${path}/${entry.name}`) : []) : [`${path}/${entry.name}`]))
  }
  // Following levels: sub-folders of the ADR folders, one batch per level.
  let pending = [...new Set([...adrRoots, ...adrFolders].filter(Boolean))]
  while (pending.length) {
    const subFolders = pending.flatMap((id) => trees.get(id).filter(isDirectory).map((entry) => entry.id)).filter((id) => !trees.has(id))
    const unique = [...new Set(subFolders)]
    load(unique)
    pending = unique.filter((id) => trees.has(id))
  }
  return refs.flatMap((ref, index) => {
    const adrRoot = adrRoots[index]
    const paths = adrRoot ? walk(adrRoot, config.adrDir) : []
    const itemsRoot = itemsRoots[index]
    const itemPaths = itemsRoot
      ? trees.get(itemsRoot).filter(isDirectory).flatMap((entry) => (itemFolderOf.get(entry.id) ? walk(itemFolderOf.get(entry.id), `${config.workItemsDir}/${entry.name}/${NAME}`) : []))
      : []
    return [...paths, ...itemPaths]
  })
}

// ADR files the current tree and the other branches show: the sources of the numbering.
export function visibleAdrPaths(atelierRoot, config) {
  return [...currentTreePaths(atelierRoot, config), ...otherBranchesPaths(atelierRoot, config, currentBranch(atelierRoot))]
}
