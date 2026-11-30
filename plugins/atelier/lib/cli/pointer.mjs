// Active work item: reads the pointer file and the spec headers of the current tree.

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parseFrontMatter, FIXED_NAMES } from '../common.mjs'
import { workItemIdFromDirectoryName } from '../identifiers.mjs'
import { parsePointer } from '../pointer.mjs'

export function pointerPath(projectRoot) {
  return join(projectRoot, '.atelier', 'pointer.json')
}

// Entries of `.atelier/pointer.json`; a problem is reported on stderr: the file counts as empty when
// no valid entry remains, else only the invalid entries are ignored.
export function readPointerEntries(projectRoot) {
  const path = pointerPath(projectRoot)
  if (!existsSync(path)) {
    return {}
  }
  let text = null
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    // Reported below.
  }
  const { entries, problem } = text === null ? { entries: {}, problem: 'illisible' } : parsePointer(text)
  if (problem) {
    const outcome = Object.keys(entries).length === 0 ? 'il est traité comme vide' : 'les entrées invalides sont ignorées'
    console.error(`atelier : ${path} est illisible (${problem}) ; ${outcome}.`)
  }
  return entries
}

// Headers of the specs of the current tree (work item folders holding a spec), as [{ id, data }].
export function readSpecHeaders(projectRoot, config) {
  const workItemsRoot = join(projectRoot, config.workItemsDir)
  if (!existsSync(workItemsRoot)) {
    return []
  }
  const headers = []
  for (const name of readdirSync(workItemsRoot)) {
    const id = workItemIdFromDirectoryName(name)
    const specPath = join(workItemsRoot, name, FIXED_NAMES.spec)
    if (id && existsSync(specPath)) {
      try {
        headers.push({ id, data: parseFrontMatter(readFileSync(specPath, 'utf8')).data ?? {} })
      } catch {
        // A spec that cannot be read designates nothing.
      }
    }
  }
  return headers
}
