// What a slice delivers, among the files of the commits made since its start.
// Pure functions: no access to the disk, git or the environment.

import { posix } from 'node:path'

import { FIXED_NAMES, matchesAny } from './common.mjs'
import { followUpClosingId, resolveTemplate } from './conventions.mjs'
import { workItemIdFromDirectoryName } from './identifiers.mjs'

// Files of each commit of `commits` ({ subject, files }) without what atelier itself writes in the
// folder of another work item (FIX-130), which no slice delivers: the report of the work item whose
// follow-up the commit closes (see followUpClosingId; a refused `commitFormat` recognises none), and
// the plans of the parent EPIC (`parentPlans`, relative to the project root), whatever the commit.
// Nothing is removed in companion mode (`workItemFolder` null): those documents are not in the code
// repository.
export function withoutAtelierWrites(commits, { workItemFolder, parentPlans, config }) {
  if (workItemFolder === null) {
    return commits.map(({ files }) => files)
  }
  const { template, error } = resolveTemplate(config, 'commitFormat')
  const fold = (path) => (config.ignoreCase ? path.toLowerCase() : path)
  const workItemsFolder = fold(posix.dirname(workItemFolder))
  const isReportOf = (file, id) => fold(posix.basename(file)) === fold(FIXED_NAMES.report)
    && fold(posix.dirname(posix.dirname(file))) === workItemsFolder
    && workItemIdFromDirectoryName(posix.basename(posix.dirname(file))) === id.toUpperCase()
  return commits.map(({ subject, files }) => {
    const closed = error ? null : followUpClosingId(template, subject)
    return files.filter((file) => (
      !matchesAny(file, parentPlans, config.ignoreCase) && !(closed && isReportOf(file, closed))
    ))
  })
}

// Files delivered by a slice among `files` (committed since its start, see withoutAtelierWrites): all
// of them except those of the active work item's own folder (`workItemFolder`, relative to the project
// root, no trailing slash) and `.atelier/**`; in a slice in TDD (`testDriven`), test files
// (`config.testPaths`) do not count either, they are committed and frozen before the implementation.
// A sibling folder sharing the prefix of the work item's folder is not part of it.
export function deliveredFiles(files, { workItemFolder, testDriven, config }) {
  // No folder of the work item in the code repository (companion mode): only `.atelier/` is excluded.
  const excluded = workItemFolder === null ? ['.atelier/**'] : [`${workItemFolder}/**`, '.atelier/**']
  return [...new Set(files.filter((file) => (
    !matchesAny(file, excluded, config.ignoreCase)
    && !(testDriven && matchesAny(file, config.testPaths, config.ignoreCase))
  )))]
}

// Files of the work item's own folder (`workItemFolder`) that a slice declared without code
// deliverable delivers, from `commits` (one list of files per commit): all of them except spec.md
// and review.md, taken only from commits that touch neither spec.md nor review.md (the
// review commit of the previous slice, made after the start of the slice, does not count).
export function sliceDocumentFiles(commits, { workItemFolder, config }) {
  if (workItemFolder === null) {
    return []
  }
  const own = [`${workItemFolder}/**`]
  const reviewDocuments = [`${workItemFolder}/${FIXED_NAMES.spec}`, `${workItemFolder}/${FIXED_NAMES.review}`]
  const files = commits
    .filter((files) => !files.some((file) => matchesAny(file, reviewDocuments, config.ignoreCase)))
    .flat()
  return [...new Set(files.filter((file) => matchesAny(file, own, config.ignoreCase) && !matchesAny(file, reviewDocuments, config.ignoreCase)))]
}

// Byte 0x01 (`%x01`) starting each commit in the log of codeCommitsWithFilesSince, never part of a path.
const COMMIT_MARK = '\x01'

// Commits from the output of a `git log -z --name-only --format=%x01%H%x09%P%x09%s`: { hash, parents,
// subject, files } each.
export function commitsWithFilesOfLog(output) {
  const commits = []
  for (const token of output.split('\0')) {
    const value = token.replace(/^\n+/, '')
    if (value.startsWith(COMMIT_MARK)) {
      const [hash, parents, ...subject] = value.slice(COMMIT_MARK.length).split('\t')
      commits.push({ hash, parents: parents.split(' ').filter(Boolean), subject: subject.join('\t'), files: [] })
    } else if (value && commits.length) {
      commits.at(-1).files.push(value)
    }
  }
  return commits
}
