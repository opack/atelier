// Git reads of the merge commit of a work item and of the comparison of a branch with it.

import { atelierRootOf } from '../common.mjs'
import { branchPaths, differingFiles, findMergeCommits, isDoneSpec, parseHistory, parseMergeBases, specBlobs } from '../merge-commit.mjs'
import { catFileBatch, catFileBatchCheck, gitRaw } from './common.mjs'

// Merge commit of each work item on `reference`: Map id → full hash, null when the work item is not
// `done` there, is absent, or becomes `done` at the limit of a shallow history. Git calls in the
// repository `root`: 3 (shallow history, log, cat-file), 2 when no spec has a blob, none without
// identifiers. `shallow`: given by a caller that already knows it, one call less.
export function mergeCommitHashes(root, workItemsDir, reference, ids, shallow = undefined) {
  if (!ids.length) {
    return new Map()
  }
  shallow ??= gitRaw(root, ['rev-parse', '--is-shallow-repository']).trim() === 'true'
  const log = gitRaw(root, ['log', '--no-show-signature', '--first-parent', '--diff-merges=first-parent', '--root', '--raw', '--no-renames', '--no-abbrev', '-z', '--format=%x01%H %P', reference, '--', workItemsDir])
  const commits = parseHistory(log)
  const blobs = specBlobs(commits, ids, workItemsDir)
  const doneBlobs = new Set(catFileBatch(root, blobs).flatMap((object, index) => (object && isDoneSpec(object.content.toString('utf8')) ? [blobs[index]] : [])))
  return findMergeCommits({ commits, ids, doneBlobs, shallow, workItemsDir })
}

// The same with short hashes, in the repository of the work items of the project: one more git call
// when a merge commit is found.
export function mergeCommits(projectRoot, config, reference, ids) {
  const root = atelierRootOf(projectRoot, config)
  const found = mergeCommitHashes(root, config.workItemsDir, reference, ids)
  const hashes = [...new Set([...found.values()].filter(Boolean))]
  const shortHashes = hashes.length ? gitRaw(root, ['log', '--no-walk=unsorted', '--format=%h', ...hashes]).split('\n').filter(Boolean) : []
  return new Map([...found].map(([id, hash]) => [id, hash && shortHashes[hashes.indexOf(hash)]]))
}

// Content of branches compared with their merge commit: Map name → { commit, base, differingFiles }.
// `base` is the common base of the branch and `reference`, null when outside the (shallow) history;
// `differingFiles` is null when it cannot be computed (no commit, no base), else the files touched by
// the commits of the branch (those reachable from it and not from `reference`) whose blob at the last
// commit of the branch is not the one at the merge commit. The branch is given as `refs/heads/<name>` (so
// that a tag of the same name is never taken), or as the full `ref` of its entry: the upstream of the
// branch, `refs/remotes/<upstream>` or `refs/heads/<upstream>` (the same comparison applied to it; the
// Map key stays `name`). The optional `cache` (Map ref → { base, paths }, owned by the caller and shared
// between calls with the same `reference`) keeps the base and the analysis of the history of a ref, so
// that a ref is never asked twice, within a call or between calls. Git calls: one rev-parse for all
// the bases not cached (and the full hashes of the commits), one log per distinct ref with a commit and a
// base, one cat-file for all the blobs, asked with full hashes only, and never for a path that cat-file
// cannot read (line break, carriage return, U+FFFD, submodule: such a path always differs). A merge
// commit on the branch is listed with `--diff-merges=combined`: it lists only the files that differ from
// all its parents (conflict resolutions, changes of the merge itself), so that a merge of the reference
// into the branch does not count the files it brings from the reference (ADR 0025).
export function contentDeliveries(projectRoot, reference, branches, cache = new Map()) {
  const refOf = ({ name, ref }) => ref ?? `refs/heads/${name}`
  const deliveries = new Map(branches.map(({ name, commit }) => [name, { commit: commit ?? null, base: null, differingFiles: null }]))
  const judged = branches.filter(({ commit }) => commit)
  if (!judged.length) {
    return deliveries
  }
  const newRefs = [...new Set(judged.map(refOf).filter((ref) => !cache.has(ref)))]
  const commitsAsked = [...new Set(judged.map(({ commit }) => commit))]
  const revisions = gitRaw(projectRoot, ['rev-parse', ...newRefs.map((ref) => `${reference}...${ref}`), ...commitsAsked.map((commit) => `${commit}^{commit}`)])
  const { bases, commits: fullHashes } = parseMergeBases(revisions, newRefs.length)
  newRefs.forEach((ref, index) => {
    if (!bases[index]) {
      cache.set(ref, { base: null, paths: null })
      return
    }
    const log = gitRaw(projectRoot, ['log', '--diff-merges=combined', '--root', '--raw', '--no-renames', '--no-abbrev', '-z', '--format=%x01%H %P', `${reference}..${ref}`, '--'])
    cache.set(ref, { base: bases[index], paths: branchPaths(parseHistory(log)) })
  })
  const fullOf = new Map(commitsAsked.map((commit, index) => [commit, fullHashes[index]]))
  const compared = judged.flatMap((branch) => {
    const ref = refOf(branch)
    const { base, paths } = cache.get(ref)
    if (!base) {
      return []
    }
    deliveries.get(branch.name).base = base
    return [{ name: branch.name, ref, full: fullOf.get(branch.commit), paths }]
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
