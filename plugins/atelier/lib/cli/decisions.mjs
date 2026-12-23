// `atelier decisions [--json]`: the dossier of decisions of the active work item. Reads the disk and
// git, writes nothing.

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, parseFrontMatter, specStatus, FIXED_NAMES } from '../common.mjs'
import { datedEntry, decisionRecords, decisionsReport, parseBlame } from '../decisions.mjs'
import { rawLines } from '../decisions-entries.mjs'
import { sliceRecords, slicesWithoutTdd } from '../decisions-slices.mjs'
import { isEpicHeader } from '../integration.mjs'
import { reviewCodeFiles } from '../review.mjs'
import { catFileBatch, committedFileText, findProjectRoot, git, requireConfig, workItemFilePath } from './common.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'
import { baseRefOf, integrationBranchOf, integrationRefsOf } from './integration.mjs'
import { codeFilesSince } from './slices.mjs'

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

// The front matter of each version of spec.md, the working copy first, then the most recent commits.
function specHeaders(root, path, text) {
  const commits = git(root, ['log', '--topo-order', '--format=%H', '--', path]).split('\n').filter(Boolean)
  const versions = catFileBatch(root, commits.map((commit) => `${commit}:${path}`))
  return [text, ...versions.filter(Boolean).map((version) => version.content.toString('utf8'))]
    .map((version) => parseFrontMatter(version).data)
}

// The slices without TDD that changed code, as { number, unknown }: unknown when a bound is not an
// ancestor of HEAD (`history`), so that what the slice changed cannot be read. See slicesWithoutTdd.
function slicesChangingCode(projectRoot, config, workItem, slices, history) {
  if (!slices.length) {
    return []
  }
  const integration = integrationBranchOf(projectRoot, config, workItem)
  const workItemBase = () => {
    try {
      const ref = baseRefOf(projectRoot, integration)
      return ref ? git(projectRoot, ['merge-base', ref, 'HEAD']) : null
    } catch {
      return null
    }
  }
  return slices.flatMap(({ number, start = workItemBase(), end }) => {
    if (!history.has(start) || (end !== 'HEAD' && !history.has(end))) {
      return [{ number, unknown: true }]
    }
    const files = codeFilesSince(projectRoot, start, null, integrationRefsOf(integration), end)
    return reviewCodeFiles(files, config).length ? [{ number, unknown: false }] : []
  })
}

// Position of each commit of HEAD, the most recent first.
const historyOf = (directory) => new Map(git(directory, ['rev-list', '--topo-order', 'HEAD']).split('\n').map((commit, index) => [commit, index]))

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
  const specText = readText(FIXED_NAMES.spec)
  const signatureLine = rawLines(specText).findIndex((line) => line.startsWith('signed_at:'))
  const specBlame = blame(root, pathOf(FIXED_NAMES.spec))
  const decisionsText = readText(FIXED_NAMES.decisions)
  // decisions.md at the commit of the signature (HEAD while the signature is not committed).
  const signedDecisionsText = decisionsText === null ? null : committedFileText(root, pathOf(FIXED_NAMES.decisions), specBlame[signatureLine] ?? 'HEAD')
  // In companion mode, the documents and the code each have their own history.
  const rank = historyOf(root)
  const headers = specHeaders(root, pathOf(FIXED_NAMES.spec), specText)
  const changing = slicesChangingCode(projectRoot, config, workItem, slicesWithoutTdd(headers), root === projectRoot ? rank : historyOf(projectRoot))
  const slices = sliceRecords({ slices: changing, planText: workItem.plan, signedWithoutTdd: data.tdd === 'no', signatureLine: signatureLine + 1 })
  const { records, unmarkedCount } = decisionRecords({ reviewText: workItem.reviewText, decisionsText, signedDecisionsText, slices })
  const blames = new Map([...new Set(records.map((record) => record.file))]
    .map((file) => [file, file === FIXED_NAMES.spec ? specBlame : blame(root, pathOf(file))]))
  const dossier = { entries: records.map((record) => datedEntry(record, blames.get(record.file), rank)), unmarkedCount }
  console.log(options.includes('--json') ? JSON.stringify(dossier, null, 2) : decisionsReport(workItem.id, dossier))
}
