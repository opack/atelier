// Test commands: freeze-tests, reopen-tests, set-tdd, tests-changed, and the test files changed in git.

import { atelierRootOf, matchesAny, FIXED_NAMES } from '../common.mjs'
import { ERASED_TEST_TRACES, freezeTraceRefusal } from '../review-traces.mjs'
import { currentSlice } from '../slices.mjs'
import { parseAmendments } from '../spec.mjs'
import {
  effectiveTdd,
  freezeTestsPhaseRefusal,
  freezeTestsRefusal,
  freezeTestsValues,
  freezeWithoutTestMessage,
  isRefreeze,
  refreezeTestsEntry,
  reopenTestsEntry,
  reopenTestsRefusal,
  setTddRefusal,
  tddEntryTitle,
  testFilesChangedByWorkItem,
  unmatchedRemovedLines,
  withoutSpaces,
} from '../tdd.mjs'
import {
  workItemFilePath,
  findProjectRoot,
  git,
  gitPaths,
  gitRaw,
  isAncestorOfHead,
  requireConfig,
  today,
  uncommittedFiles,
} from './common.mjs'
import { addConductEntry } from './decisions-log.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'
import { integrationBranchOf, integrationRefsOf, withoutSpikeRevertedFiles } from './integration.mjs'
import { codeFilesSince } from './slices.mjs'
import { requireReadablePlan, requireWorkItemVocabulary } from './language.mjs'
import { appendAmendment, updateSpec } from './spec.mjs'

// ---------- Test commands ----------

function uncommittedTestFiles(projectRoot, config) {
  return uncommittedFiles(projectRoot).filter((file) => matchesAny(file, config.testPaths, config.ignoreCase))
}

// Test files changed by the work item itself since `base` (its commits and the resolution of its
// merges): files brought by a merge of the default branch, or of the integration branch of the
// work item's EPIC (`baseRefs`), do not count (see codeFilesSince).
function workItemTestFiles(projectRoot, config, base, baseRefs, to = 'HEAD') {
  return [...new Set(codeFilesSince(projectRoot, base, 'first-parent', baseRefs, to))]
    .filter((file) => matchesAny(file, config.testPaths, config.ignoreCase))
}

// Changes of `candidates` between `base` and `to`: the text diff (whitespace and line endings
// ignored), and the deleted and binary files, taken from git's file lists, as the text diff has no
// removed line for an empty or binary file and quotes unusual paths. Limited to the candidates, so
// the output stays small. `deleted` only serves committedTestChanges: the freeze reads deleted files
// through the removed-lines rule.
function candidatesDiff(projectRoot, base, candidates, to = 'HEAD') {
  const range = [base, to, '--', ...candidates.map((file) => `:(literal)${file}`)]
  const diff = gitRaw(projectRoot, ['-c', 'core.quotePath=false', 'diff', '--no-renames', '--no-color', '--no-ext-diff', '--src-prefix=a/', '--dst-prefix=b/', '--ignore-all-space', '--ignore-cr-at-eol', ...range])
  const deleted = gitPaths(projectRoot, ['diff', '--no-renames', '--name-only', '-z', '--diff-filter=D', ...range])
  // `--numstat -z` entries: "<added>\t<removed>\t<path>", "-" for both counts on a binary file.
  const binary = gitPaths(projectRoot, ['diff', '--no-renames', '--numstat', '-z', ...range])
    .filter((entry) => entry.startsWith('-\t-\t'))
    .map((entry) => entry.slice(4))
  return { diff, deleted, binary }
}

// Test files changed since the tests were frozen at `commit`: uncommitted ones, and committed ones
// that the work item itself touched (see workItemTestFiles) with a change that merges of the default
// branch do not explain (see testFilesChangedByWorkItem): a test file brought or extended by such a
// merge, conflict included, does not count. When `commit` is no longer an ancestor of HEAD (rebase
// after the freeze), the work item's history since the freeze cannot be read: the whole diff counts.
// `workItem` gives the integration branch whose merges do not count either; for a SPIKE whose work
// item review is recorded, files brought back to the base are excluded too (see
// withoutSpikeRevertedFiles). `index` reuses an index of work items already built.
export function testFilesChangedSince(projectRoot, config, commit, workItem, index = null) {
  let committed
  if (isAncestorOfHead(projectRoot, commit)) {
    const baseRefs = workItem ? integrationRefsOf(integrationBranchOf(projectRoot, config, workItem, index)) : []
    const candidates = workItemTestFiles(projectRoot, config, commit, baseRefs)
    committed = candidates.length ? committedTestChanges(projectRoot, commit, candidates) : []
  } else {
    committed = gitPaths(projectRoot, ['diff', '--name-only', '-z', commit, '--'])
      .filter((file) => matchesAny(file, config.testPaths, config.ignoreCase))
  }
  committed = withoutSpikeRevertedFiles(projectRoot, config, workItem, committed, index)
  return [...new Set([...committed, ...uncommittedTestFiles(projectRoot, config)])]
}

// Among `candidates`, the files whose changes since `commit` are not explained by the merged
// commits (second parents of the branch's own merges since `commit`, read along the first-parent
// chain: merges inside the default branch are already in those). Deleted and binary files count.
function committedTestChanges(projectRoot, commit, candidates) {
  const { diff, deleted, binary } = candidatesDiff(projectRoot, commit, candidates)
  const merged = git(projectRoot, ['rev-list', '--merges', '--first-parent', `${commit}..HEAD`]).split('\n').filter(Boolean)
  const cache = new Map()
  const mergedLines = (file) => {
    if (!cache.has(file)) {
      const lines = new Set()
      for (const merge of merged) {
        let text = ''
        try {
          text = gitRaw(projectRoot, ['show', `${merge}^2:${file}`])
        } catch {
          continue // the file does not exist on that side
        }
        for (const line of text.split('\n')) lines.add(withoutSpaces(line))
      }
      cache.set(file, lines)
    }
    return cache.get(file)
  }
  const changed = [...testFilesChangedByWorkItem(diff, mergedLines), ...deleted, ...binary]
  return [...new Set(changed)].filter((file) => candidates.includes(file))
}

// `files`: the test files present at `base` whose lines were changed or removed in `to` without
// reappearing in the diff, among the test files changed by the work item itself in between
// (`candidates`, see workItemTestFiles and candidatesDiff). Deleted files go through the
// removed-lines rule; binary files are always counted. The diff is limited to the candidates, so
// every unmatched entry is kept (a path quoted by git is cited, hence refused, never dropped silently).
export function testChangesBetween(projectRoot, config, base, baseRefs, to = 'HEAD') {
  const candidates = workItemTestFiles(projectRoot, config, base, baseRefs, to)
  if (!candidates.length) return { candidates, files: [] }
  const { diff, binary } = candidatesDiff(projectRoot, base, candidates, to)
  const unmatched = unmatchedRemovedLines(diff)
  const listed = new Set(unmatched.map(({ file }) => file))
  const binaryFiles = [...new Set(binary)]
    .filter((file) => candidates.includes(file) && !listed.has(file))
    .map((file) => ({ file, lines: [] }))
  return { candidates, files: [...unmatched, ...binaryFiles] }
}

// Step 3 of the TDD workflow: the tests must be committed before implementation starts.
export function commandFreezeTests() {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, workItem)
  requireReadablePlan(projectRoot, config, workItem)
  const phaseRefusal = freezeTestsPhaseRefusal(workItem)
  if (phaseRefusal) {
    console.error(`Gel refusé : ${phaseRefusal}`)
    process.exit(2)
  }
  const traceRefusal = freezeTraceRefusal(workItem)
  if (traceRefusal) {
    console.error(`Gel refusé : ${traceRefusal}`)
    process.exit(2)
  }
  const pending = uncommittedTestFiles(projectRoot, config)
  if (pending.length) {
    console.error(`Tests non commités, impossible de les figer :\n${pending.map((file) => `- ${file}`).join('\n')}\nCommite-les d’abord.`)
    process.exit(2)
  }
  const commit = git(projectRoot, ['rev-parse', '--short', 'HEAD'])
  const lastCommitFiles = gitPaths(projectRoot, ['show', '--name-only', '-z', '--format=', 'HEAD'])
  if (!lastCommitFiles.some((file) => matchesAny(file, config.testPaths, config.ignoreCase))) {
    console.error(freezeWithoutTestMessage(vocabulary))
    process.exit(2)
  }
  const sliceBase = workItem.spec.data.slice_base || null
  const sliceBaseIsAncestor = sliceBase ? isAncestorOfHead(projectRoot, sliceBase) : null
  const removedTestFiles = sliceBase && sliceBaseIsAncestor
    ? testChangesBetween(projectRoot, config, sliceBase, integrationRefsOf(integrationBranchOf(projectRoot, config, workItem))).files
    : []
  const refusal = freezeTestsRefusal({ workItem, sliceBaseIsAncestor, removedTestFiles })
  if (refusal) {
    console.error(`Gel refusé : ${refusal}`)
    process.exit(2)
  }
  const { specPath } = updateSpec(projectRoot, config, freezeTestsValues(workItem, commit))
  if (isRefreeze(parseAmendments(workItem.spec.body, vocabulary).entries, vocabulary)) {
    appendAmendment(specPath, refreezeTestsEntry(today(), commit, vocabulary))
  }
  console.log(`Tests figés au commit ${commit}. Phase suivante : implémentation, sans modifier les tests (/atelier:build).`)
}

// Whether a slice of the work item froze tests: a non-empty `tests_commit` in a committed
// version of the spec.
function testsFrozenBefore(projectRoot, config, workItem) {
  try {
    const atelierRoot = atelierRootOf(projectRoot, config)
    const specPath = workItemFilePath(atelierRoot, workItem, FIXED_NAMES.spec)
    return git(atelierRoot, ['log', '--format=%h', '-G', '^tests_commit: *[0-9a-f]', '--', specPath]) !== ''
  } catch {
    return false
  }
}

export function commandReopenTests(words) {
  const ai = words.includes('--ai')
  const reason = words.filter((word) => word !== '--ai').join(' ').trim()
  if (!reason) {
    console.error('Usage : atelier reopen-tests [--ai] <raison>')
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, workItem)
  requireReadablePlan(projectRoot, config, workItem)
  const refusal = reopenTestsRefusal(workItem, { frozenBefore: testsFrozenBefore(projectRoot, config, workItem) })
  if (refusal) {
    console.error(`Réouverture refusée : ${refusal}`)
    process.exit(2)
  }
  const { specPath } = updateSpec(projectRoot, config, { tests_commit: '', ...ERASED_TEST_TRACES })
  appendAmendment(specPath, reopenTestsEntry(today(), workItem.spec.data.tests_commit || workItem.spec.data.slice_base, reason, { ai }, vocabulary))
  console.log('Tests rouverts. Retour en phase « tests d’abord » : aucune implémentation jusqu’au prochain commit des tests.')
}

// Changes the TDD of the slice in progress and traces it in decisions.md. `--ai`: decided by the AI without
// the user.
export function commandSetTdd(words) {
  const ai = words.includes('--ai')
  const [value, ...reasonWords] = words.filter((word) => word !== '--ai')
  if (!['yes', 'no'].includes(value)) {
    console.error('Usage : atelier set-tdd [--ai] <yes|no> [raison]')
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const vocabulary = requireWorkItemVocabulary(projectRoot, config, workItem)
  requireReadablePlan(projectRoot, config, workItem)
  const refusal = setTddRefusal(workItem, value)
  if (refusal) {
    console.error(`TDD refusé : ${refusal}`)
    process.exit(2)
  }
  const slice = currentSlice(workItem)
  if (effectiveTdd(workItem) === value) {
    console.log(`Le TDD de la tranche ${slice} est déjà « ${value} » : rien n’est écrit.`)
    return
  }
  updateSpec(projectRoot, config, { slice_tdd: value })
  const title = tddEntryTitle(slice, value, vocabulary)
  addConductEntry(workItem, { date: today(), title, reason: reasonWords.join(' ').trim(), ai }, vocabulary)
  const outcome = value === 'yes'
    ? 'Tranche en TDD : tests écrits, commités et figés avant l’implémentation.'
    : 'Tranche sans TDD : pas de phase tests d’abord imposée.'
  console.log(`${outcome} Commite la spec et ${FIXED_NAMES.decisions}.`)
}

export function commandTestsChanged() {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const commit = workItem.spec.data.tests_commit
  if (!commit) {
    console.log('Tests pas encore figés.')
    return
  }
  const changed = testFilesChangedSince(projectRoot, config, commit, workItem)
  if (changed.length === 0) {
    console.log(`Aucun test modifié depuis le commit ${commit}.`)
    return
  }
  console.log(`Tests modifiés depuis le commit ${commit} :\n${changed.map((file) => `- ${file}`).join('\n')}`)
  process.exitCode = 2
}
