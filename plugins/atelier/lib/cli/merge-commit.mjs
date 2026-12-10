// Git reads of the merge commit of a work item and of the comparison of a branch with it.

import { atelierRootOf } from '../common.mjs'
import { branchPaths, differingFiles, findMergeCommits, isDoneSpec, parseHistory, parseMergeBases, specBlobs } from '../merge-commit.mjs'
import { catFileBatch, catFileBatchCheck, gitRaw } from './common.mjs'

// Merge commit of each work item on `reference`: Map id → short hash, null when the work item is not
// `done` there, is absent, or becomes `done` at the limit of a shallow history. Git calls: 4 (shallow
// history, log, cat-file, short hashes), 3 when no merge commit is found, 2 when no spec has a blob, none
// without identifiers.
export function mergeCommits(projectRoot, config, reference, ids) {
  if (!ids.length) {
    return new Map()
  }
  const root = atelierRootOf(projectRoot, config)
  const shallow = gitRaw(root, ['rev-parse', '--is-shallow-repository']).trim() === 'true'
  const log = gitRaw(root, ['log', '--first-parent', '--diff-merges=first-parent', '--root', '--raw', '--no-renames', '--no-abbrev', '-z', '--format=%x01%H %P', reference, '--', config.workItemsDir])
  const commits = parseHistory(log)
  const blobs = specBlobs(commits, ids, config.workItemsDir)
  const doneBlobs = new Set(catFileBatch(root, blobs).flatMap((object, index) => (object && isDoneSpec(object.content.toString('utf8')) ? [blobs[index]] : [])))
  const found = findMergeCommits({ commits, ids, doneBlobs, shallow, workItemsDir: config.workItemsDir })
  const hashes = [...new Set([...found.values()].filter(Boolean))]
  const shortHashes = hashes.length ? gitRaw(root, ['log', '--no-walk=unsorted', '--format=%h', ...hashes]).split('\n').filter(Boolean) : []
  return new Map([...found].map(([id, hash]) => [id, hash && shortHashes[hashes.indexOf(hash)]]))
}

// Content of branches compared with their merge commit: Map name → { commit, base, differingFiles }.
// `base` is the common base of the branch and `reference`, null when outside the (shallow) history;
// `differingFiles` is null when it cannot be computed (no commit, no base), else the files touched by
// the commits of the branch (those reachable from it and not from `reference`) whose blob at the last
// commit of the branch is not the one at the merge commit. The branch is given as `refs/heads/<name>` (so
// that a tag of the same name is never taken), or as the full `ref` of its entry (a remote branch,
// `refs/remotes/<upstream>`: the same comparison applied to it; the Map key stays `name`). Git calls: one rev-parse for all
// the bases (and the full hashes of the commits), one log per branch with a commit and a base, one
// cat-file for all the blobs, asked with full hashes only, and never for a path that cat-file cannot read
// (line break, carriage return, U+FFFD, submodule: such a path always differs). A merge
// commit on the branch is listed with `--diff-merges=combined`: it lists only the files that differ from
// all its parents (conflict resolutions, changes of the merge itself), so that a merge of the reference
// into the branch does not count the files it brings from the reference (ADR 0025).
export function contentDeliveries(projectRoot, reference, branches) {
  const refOf = ({ name, ref }) => ref ?? `refs/heads/${name}`
  const deliveries = new Map(branches.map(({ name, commit }) => [name, { commit: commit ?? null, base: null, differingFiles: null }]))
  const judged = branches.filter(({ commit }) => commit)
  if (!judged.length) {
    return deliveries
  }
  const revisions = gitRaw(projectRoot, ['rev-parse', ...judged.map((branch) => `${reference}...${refOf(branch)}`), ...judged.map(({ commit }) => `${commit}^{commit}`)])
  const { bases, commits: fullHashes } = parseMergeBases(revisions, judged.length)
  const compared = judged.flatMap((branch, index) => {
    if (!bases[index]) {
      return []
    }
    deliveries.get(branch.name).base = bases[index]
    const log = gitRaw(projectRoot, ['log', '--diff-merges=combined', '--root', '--raw', '--no-renames', '--no-abbrev', '-z', '--format=%x01%H %P', `${reference}..${refOf(branch)}`, '--'])
    const commits = parseHistory(log)
    return [{ name: branch.name, ref: refOf(branch), full: fullHashes[index], paths: branchPaths(commits) }]
  })
  const requests = compared.flatMap(({ ref, full, paths: { comparable } }) => comparable.flatMap((path) => [`${ref}:${path}`, `${full}:${path}`]))
  const found = catFileBatchCheck(projectRoot, requests)
  let offset = 0
  for (const { name, paths } of compared) {
    const { comparable } = paths
    const branchBlobs = new Map(comparable.map((path, index) => [path, found[offset + 2 * index]]))
    const mergeBlobs = new Map(comparable.map((path, index) => [path, found[offset + 2 * index + 1]]))
    offset += 2 * comparable.length
    deliveries.get(name).differingFiles = differingFiles(paths, branchBlobs, mergeBlobs)
  }
  return deliveries
}
