// The file of the numbers given without a reservation (rules in ../registry.mjs), in the common git directory of the
// repository holding the work items.

import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { atelierRootOf, FIXED_NAMES } from '../common.mjs'
import { readNumberRegistryPending, renderNumberRegistryPending } from '../registry.mjs'
import { gitOutput } from './common.mjs'

// ---------- Pending numbers ----------

// null outside a git repository.
function pendingNumbersPath(root) {
  const commonDirectory = gitOutput(root, ['rev-parse', '--git-common-dir'])
  return commonDirectory === null ? null : join(resolve(root, commonDirectory), FIXED_NAMES.pendingNumbers)
}

// → { path, entries, problem }: an unreadable file is read as empty, and `problem` says why; it is never rewritten.
export function readPendingNumbers(root) {
  const path = pendingNumbersPath(root)
  if (!path || !existsSync(path)) return { path, entries: [], problem: null }
  let result
  try {
    result = readNumberRegistryPending(readFileSync(path, 'utf8'))
  } catch (error) {
    result = { entries: null, problem: error.message }
  }
  const problem = result.problem && `le fichier des numéros en attente ${path} est illisible, il est lu comme vide et n’est pas réécrit : ${result.problem}`
  return { path, entries: result.entries ?? [], problem }
}

// Replaces the content of the file by `entries`, atomically. → null, or why it could not be done.
export function writePendingNumbers({ path, problem }, entries) {
  if (problem) return problem
  if (!path) return 'le dépôt git est introuvable'
  const temporary = `${path}.${process.pid}.tmp`
  try {
    writeFileSync(temporary, renderNumberRegistryPending(entries))
    renameSync(temporary, path)
    return null
  } catch (error) {
    try {
      rmSync(temporary, { force: true })
    } catch {
      // Nothing more to do: the message returned already says that the file could not be written.
    }
    return `l’écriture de ${path} a échoué (${error.message})`
  }
}

// Removes the pending number `id` from the file. → { problem }: why nothing was removed, or null.
export function dropPendingNumber(projectRoot, config, id) {
  const pending = readPendingNumbers(atelierRootOf(projectRoot, config))
  if (pending.problem) return { problem: `${id} n’est pas retiré : ${pending.problem}` }
  const kept = pending.entries.filter((entry) => entry.id !== id)
  if (kept.length === pending.entries.length) return { problem: `${id} n’est pas dans les numéros en attente.` }
  const failure = writePendingNumbers(pending, kept)
  return { problem: failure && `${id} n’est pas retiré : ${failure}` }
}
