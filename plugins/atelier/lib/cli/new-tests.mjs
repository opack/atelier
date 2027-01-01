// new-tests command: the starting point of the new tests of the active work item, as JSON.

import { existsSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { matchesAny } from '../common.mjs'
import { newTests, testsStartOf } from '../new-tests.mjs'
import { parseAmendments } from '../spec.mjs'
import { catFileBatch, findProjectRoot, git, gitObjectExists, gitPaths, gitRaw, isAncestor, requireConfig } from './common.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'
import { requireReadablePlan, requireWorkItemVocabulary } from './language.mjs'
import { defaultBranchUnknownDetail } from './remote.mjs'
import { baseRefChoiceOf, integrationOfBase, mergeBaseOf, workItemBaseOf } from './integration.mjs'

class StartError extends Error {
  constructor(reason, message) {
    super(message)
    this.reason = reason
  }
}

// How a starting point is named; `vocabulary` is the one of the spec, whose keyword is cited.
const startLabel = (origin, vocabulary) => ({
  reopening: `le commit « ${vocabulary.amendmentEntries.leftFreeze} » de la réouverture`,
  slice_base: 'le début de la tranche (slice_base)',
  'merge-base': 'le merge-base avec la base de revue',
})[origin]

// Full hash of the commit `name`, or a start-missing error.
function resolveCommit(projectRoot, name, what) {
  if (!gitObjectExists(projectRoot, `${name}^{commit}`)) {
    throw new StartError('start-missing', `${what} (${name}) est introuvable dans le dépôt.`)
  }
  return git(projectRoot, ['rev-parse', `${name}^{commit}`])
}

// First stderr line of a failed git command starting with « fatal: » or « error: », else the first
// non-empty one, else the first of the error message.
function gitMessageOf(error) {
  const text = error.stderr?.toString() || error.message
  const lines = text.split('\n').map((line) => line.trim()).filter(Boolean)
  return lines.find((line) => /^(fatal|error):/.test(line)) ?? lines[0] ?? 'git'
}

// { start: { commit, origin }, mergeBase, warning } of the new tests of `workItem`, or throws a StartError.
function testsStartOfWorkItem(projectRoot, config, workItem, vocabulary) {
  const base = workItemBaseOf(projectRoot, config, workItem)
  const choice = baseRefChoiceOf(projectRoot, integrationOfBase(projectRoot, base))
  if (choice.error) {
    const reasons = { diverged: 'integration-diverged', 'remote-unchosen': 'remote-unchosen' }
    throw new StartError(reasons[choice.reason] ?? 'integration-missing', choice.error)
  }
  if (!choice.ref) {
    throw new StartError('default-branch-unknown', `branche par défaut introuvable (${defaultBranchUnknownDetail(projectRoot)}).`)
  }
  const { mergeBase, error } = mergeBaseOf(projectRoot, choice.ref)
  if (error) {
    throw new StartError(error.reason, error.message)
  }
  const start = testsStartOf({
    amendments: parseAmendments(workItem.spec.body ?? '', vocabulary).entries,
    sliceBase: workItem.spec.data.slice_base || null,
    mergeBase,
  }, vocabulary)
  if (!start.commit) {
    throw new StartError('start-missing', `la réouverture en cours n’indique pas de hash « ${vocabulary.amendmentEntries.leftFreeze} » lisible.`)
  }
  const commit = resolveCommit(projectRoot, start.commit, startLabel(start.origin, vocabulary))
  if (start.origin !== 'merge-base' && !isAncestor(projectRoot, commit, 'HEAD')) {
    throw new StartError('start-not-ancestor', `le point de départ ${commit} n’est plus un ancêtre de HEAD (rebase, historique réécrit).`)
  }
  return { start: { commit, origin: start.origin }, mergeBase, warning: base.warning ?? null }
}

// Test files (`config.testPaths`) of the tree of `commit` → { [file]: source }.
function testFilesAt(projectRoot, config, commit) {
  const entries = gitRaw(projectRoot, ['ls-tree', '-r', '-z', commit]).split('\0').filter(Boolean)
    .map((entry) => /^\d+ blob (\S+)\t([\s\S]*)$/.exec(entry))
    .filter((match) => match && matchesAny(match[2], config.testPaths, config.ignoreCase))
  const objects = catFileBatch(projectRoot, entries.map((match) => match[1]))
  return Object.fromEntries(entries.map((match, index) => {
    if (!objects[index]) throw new StartError('git', `le contenu du fichier de test ${match[2]} est introuvable dans git.`)
    return [match[2], objects[index].content.toString('utf8')]
  }))
}

// Test files of the working tree, tracked or not and not ignored, read from the disk (a deleted file is left out).
function testFilesOfWorkingTree(projectRoot, config) {
  const files = {}
  for (const file of gitPaths(projectRoot, ['ls-files', '-z', '--cached', '--others', '--exclude-standard'])) {
    const path = join(projectRoot, file)
    if (matchesAny(file, config.testPaths, config.ignoreCase) && existsSync(path) && statSync(path).isFile()) {
      files[file] = readFileSync(path, 'utf8')
    }
  }
  return files
}

export function commandNewTests() {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, workItem)
  requireReadablePlan(projectRoot, config, workItem)
  try {
    const { start, mergeBase, warning } = testsStartOfWorkItem(projectRoot, config, workItem, vocabulary)
    // A merge-base that is an ancestor of the starting point counts for nothing: only the starting point does (OD9).
    const baseIsOld = start.origin === 'merge-base' || isAncestor(projectRoot, mergeBase, start.commit)
    const lists = newTests({
      start: testFilesAt(projectRoot, config, start.commit),
      base: baseIsOld ? {} : testFilesAt(projectRoot, config, mergeBase),
      current: testFilesOfWorkingTree(projectRoot, config),
    })
    console.log(JSON.stringify({ testsStart: start, ...lists, ...(warning ? { warning } : {}) }))
  } catch (error) {
    console.log(JSON.stringify({ error: { reason: error.reason ?? 'git', message: gitMessageOf(error) } }))
    process.exitCode = 2
  }
}
