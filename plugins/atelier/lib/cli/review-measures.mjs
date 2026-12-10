// `atelier review-measures --json --base <commit>`: the measures the reviewer reads instead of asking git (ADR 0026).
// `files`: the text files touched by the diff (no Markdown, JSON or binary file).

import { catFileBatch, findProjectRoot, git, gitObjectExists, gitRaw, isAncestor } from './common.mjs'
import { defaultBaseRef } from './identifiers.mjs'
import { mergeBaseOf } from './integration.mjs'
import { defaultBranchUnknownDetail } from './remote.mjs'
import { countLines, measuredFiles, mergeOrigin, parseBinaryPaths, parseMergeLog, parseNameStatus } from '../review-measures.mjs'

const USAGE = 'Usage : atelier review-measures --json --base <commit>'

// Lines of each path at `revision` (0 for a path that is not there), counted in one `git cat-file --batch`.
function linesAt(root, revision, paths) {
  const objects = catFileBatch(root, paths.map((path) => `${revision}:${path}`))
  return new Map(paths.map((path, i) => [path, objects[i] ? countLines(objects[i].content.toString('utf8')) : 0]))
}

export function commandReviewMeasures(rest) {
  const at = rest.indexOf('--base')
  const base = at >= 0 ? rest[at + 1] : undefined
  if (!rest.includes('--json') || !base || base.startsWith('--')) {
    console.error(USAGE)
    process.exit(1)
  }
  const root = findProjectRoot()
  if (!gitObjectExists(root, `${base}^{commit}`)) {
    console.error(`atelier : « ${base} » n’est pas un commit. ${USAGE}`)
    process.exit(1)
  }
  const baseHash = git(root, ['rev-parse', `${base}^{commit}`])
  const found = mergeBaseOf(root, baseHash)
  if (found.error) {
    console.error(`atelier : ${found.error.message}`)
    process.exit(1)
  }
  const compared = found.mergeBase
  const binary = parseBinaryPaths(gitRaw(root, ['diff', '--numstat', '-z', '-M', `${baseHash}...HEAD`]))
  const entries = parseNameStatus(gitRaw(root, ['diff', '--name-status', '-z', '-M', `${baseHash}...HEAD`])).filter((entry) => !binary.has(entry.path))
  const atBase = linesAt(root, compared, entries.filter((entry) => entry.status !== 'added').map((entry) => entry.previousPath ?? entry.path))
  const atHead = linesAt(root, 'HEAD', entries.filter((entry) => entry.status !== 'deleted').map((entry) => entry.path))
  const files = measuredFiles(entries, (path) => atBase.get(path), (path) => atHead.get(path))

  const defaultRef = defaultBaseRef(root)
  const reachable = defaultRef ? (commit) => isAncestor(root, commit, defaultRef) : null
  const merges = parseMergeLog(gitRaw(root, ['log', '--first-parent', '--merges', '--reverse', '--format=%H%x00%P%x00%s', `${baseHash}..HEAD`]))
    .map(({ commit, secondParent, subject }) => ({ commit, subject, from: mergeOrigin(secondParent, reachable) }))
  const warning = defaultRef ? null : `branche par défaut inconnue (${defaultBranchUnknownDetail(root)}) : l’origine des fusions n’est pas déterminée`
  console.log(JSON.stringify({ base: baseHash, files, merges, warning }, null, 2))
}
