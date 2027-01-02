// Active work item: reads the pointer file and the spec headers of the current tree; also writes `branch:` and
// the pointer entry (writeBranchAndPointer).

import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, parseFrontMatter, FIXED_NAMES } from '../common.mjs'
import { workItemIdFromDirectoryName } from '../identifiers.mjs'
import { INVALID_ENTRIES, parsePointer } from '../pointer.mjs'
import { branchHeaderProblem, withBranchHeader } from '../pointer-spec.mjs'
import { ensureAtelierDirectory } from './companion.mjs'

export function pointerPath(projectRoot) {
  return join(projectRoot, '.atelier', 'pointer.json')
}

// Entries of `.atelier/pointer.json`; a problem is reported on stderr: the file counts as empty when
// it cannot be read or parsed, else only its invalid entries are ignored.
export function readPointerEntries(projectRoot) {
  const { entries, warning } = readPointer(projectRoot)
  if (warning) {
    console.error(warning)
  }
  return entries
}

// Entries of the pointer and the warning about its problem (null when none).
export function readPointer(projectRoot) {
  const path = pointerPath(projectRoot)
  if (!existsSync(path)) {
    return { entries: {}, warning: null }
  }
  let text = null
  try {
    text = readFileSync(path, 'utf8')
  } catch {
    // Reported below.
  }
  const { entries, problem } = text === null ? { entries: {}, problem: 'lecture impossible' } : parsePointer(text)
  let warning = null
  if (problem === INVALID_ENTRIES) {
    warning = `atelier : ${path} contient des entrées invalides, ignorées.`
  } else if (problem) {
    warning = `atelier : ${path} est illisible (${problem}) ; il est traité comme vide.`
  }
  return { entries, warning }
}

// Headers of the specs of the current tree (work item folders holding a spec), as [{ id, data, directory }].
export function readSpecHeaders(projectRoot, config) {
  const workItemsRoot = join(atelierRootOf(projectRoot, config), config.workItemsDir)
  if (!existsSync(workItemsRoot)) {
    return []
  }
  const headers = []
  for (const name of readdirSync(workItemsRoot)) {
    const id = workItemIdFromDirectoryName(name)
    const specPath = join(workItemsRoot, name, FIXED_NAMES.spec)
    if (id && existsSync(specPath)) {
      try {
        headers.push({ id, data: parseFrontMatter(readFileSync(specPath, 'utf8')).data ?? {}, directory: join(workItemsRoot, name) })
      } catch {
        // A spec that cannot be read designates nothing.
      }
    }
  }
  return headers
}

// Writes, in this order so a failure leaves the rest untouched: `branch:` of the spec (when `writeBranch`), then
// `alsoWrite()` (other files of the work item), then the pointer entry of `branch`. `fail` reports a refusal.
export function writeBranchAndPointer({ projectRoot, config, id, branch, entries, specPath, writeBranch, fail, alsoWrite = null }) {
  try {
    if (writeBranch) {
      const specText = withBranchHeader(readFileSync(specPath, 'utf8'), branch)
      if (specText === null) {
        fail(`la spec de ${id} n’a pas d’en-tête : impossible d’y écrire « branch: ».`)
      }
      const problem = branchHeaderProblem(specText, branch)
      if (problem) {
        fail(problem)
      }
      writeFileSync(specPath, specText)
    }
    alsoWrite?.()
    ensureAtelierDirectory(projectRoot, config)
    writeFileSync(pointerPath(projectRoot), `${JSON.stringify({ ...entries, [branch]: id }, null, 2)}\n`)
  } catch (error) {
    fail(`écriture impossible (${error.message})`)
  }
}
