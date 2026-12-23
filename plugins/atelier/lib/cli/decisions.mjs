// `atelier decisions [--json]`: the dossier of decisions of the active work item. Reads the disk and
// git, writes nothing.

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, specStatus, FIXED_NAMES } from '../common.mjs'
import { datedEntry, decisionRecords, decisionsReport, parseBlame } from '../decisions.mjs'
import { rawLines } from '../decisions-entries.mjs'
import { isEpicHeader } from '../integration.mjs'
import { committedFileText, findProjectRoot, git, requireConfig, workItemFilePath } from './common.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'

function refuse(message) {
  console.error(`Dossier de décisions refusé : ${message}`)
  process.exit(2)
}

// Commit of each line of the working copy of a file (see parseBlame); empty for a file in no commit.
// A configured list of revisions to ignore would give another commit, or fail when absent.
function blame(root, path) {
  const result = spawnSync('git', ['blame', '--porcelain', '--no-textconv', '--no-ignore-revs-file', '--', path], { cwd: root, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  if (result.status === 0) {
    return parseBlame(result.stdout)
  }
  if (committedFileText(root, path) === null) {
    return []
  }
  throw new Error(result.error?.message || result.stderr?.trim() || 'git blame')
}

export function commandDecisions(options) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const { data } = workItem.spec
  if (isEpicHeader(data)) {
    refuse(`${workItem.id} est un EPIC, qui n’a pas de dossier de décisions.`)
  }
  if (specStatus(workItem.spec) === 'draft' || !data.signed_at) {
    refuse(`la spec de ${workItem.id} n’est pas signée.`)
  }
  // The documents live in the companion repository in companion mode.
  const root = atelierRootOf(projectRoot, config)
  const pathOf = (name) => workItemFilePath(root, workItem, name)
  const readText = (name) => {
    const filePath = join(workItem.directory, name)
    return existsSync(filePath) ? readFileSync(filePath, 'utf8') : null
  }
  const decisionsText = readText(FIXED_NAMES.decisions)
  // decisions.md at the commit of the signature (HEAD while the signature is not committed).
  let signedDecisionsText = null
  if (decisionsText !== null) {
    const signedLine = rawLines(readText(FIXED_NAMES.spec)).findIndex((line) => line.startsWith('signed_at:'))
    const signature = blame(root, pathOf(FIXED_NAMES.spec))[signedLine] ?? 'HEAD'
    signedDecisionsText = committedFileText(root, pathOf(FIXED_NAMES.decisions), signature)
  }
  const { records, unmarkedCount } = decisionRecords({ reviewText: workItem.reviewText, decisionsText, signedDecisionsText })
  const blames = new Map([...new Set(records.map((record) => record.file))].map((file) => [file, blame(root, pathOf(file))]))
  const rank = records.length ? new Map(git(root, ['rev-list', '--topo-order', 'HEAD']).split('\n').map((commit, index) => [commit, index])) : new Map()
  const dossier = { entries: records.map((record) => datedEntry(record, blames.get(record.file), rank)), unmarkedCount }
  console.log(options.includes('--json') ? JSON.stringify(dossier, null, 2) : decisionsReport(workItem.id, dossier))
}
