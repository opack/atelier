// Test-driven phases of a work item: freezing, refreezing and reopening the tests.
// Pure functions: no access to the disk, git or the environment.

import { escapeRegExp, specStatus } from './common.mjs'
import { workItemVocabulary } from './language.mjs'
import { sliceState, WORK_ITEM_REVIEW } from './slices.mjs'
import { ENTRY_START_OPTIONAL_DASH, parseAmendments } from './spec.mjs'
import { VOCABULARY, perVocabulary } from './vocabulary.mjs'

// ---------- Test-driven phases ----------

// TDD that applies to the current slice: `slice_tdd` (written by the atelier command from the
// plan) when set, otherwise the `tdd` of the work item.
export function effectiveTdd(workItem) {
  const data = workItem?.spec?.data ?? {}
  return declaredSliceTdd(data.slice_tdd) ?? data.tdd
}

// A slice TDD value read without case: 'yes' | 'no', or null when empty or unknown.
export function declaredSliceTdd(value) {
  const normalized = String(value ?? '').trim().toLowerCase()
  return ['yes', 'no'].includes(normalized) ? normalized : null
}

// The current slice when it is a numbered slice of a work item with several slices, else null.
export function numberedSlice(workItem) {
  const { model, slice } = sliceState(workItem)
  return model === 'sliced' && typeof slice === 'number' ? slice : null
}

// Whether a reopening of the tests is pending: the last reopening entry of the spec is not followed
// by a refreeze entry. The spec is read in its language.
function reopeningPending(workItem) {
  const vocabulary = workItemVocabulary(workItem?.spec?.data ?? {})
  return isRefreeze(parseAmendments(workItem?.spec?.body ?? '', vocabulary).entries, vocabulary)
}

// Refusal of freeze-tests and reopen-tests in a slice without TDD (phase « none » in a numbered
// slice of a work item with several slices), or null.
function sliceWithoutTddRefusal(workItem) {
  const slice = numberedSlice(workItem)
  if (slice === null || testDrivenPhase(workItem) !== 'none') {
    return null
  }
  return `la tranche ${slice} est sans TDD : pas de tests à figer ni à rouvrir, ils s’écrivent avec le code (/atelier:build).`
}

// Why `atelier freeze-tests` cannot start in the current phase, or null.
export function freezeTestsPhaseRefusal(workItem) {
  const withoutTdd = sliceWithoutTddRefusal(workItem)
  if (withoutTdd) {
    return withoutTdd
  }
  return testDrivenPhase(workItem) === 'writing-tests' ? null : 'ce chantier n’est pas en phase « tests d’abord ».'
}

// Refusal of freeze-tests when the last commit holds no test file; the declaration it cites is the
// one to write in the plan.
export function freezeWithoutTestMessage(vocabulary = VOCABULARY) {
  return `Le dernier commit ne contient aucun fichier de test. Commite les tests (et seulement les tests) avant de les figer. Une tranche qui n’a rien à tester se déclare « ${vocabulary.plan.tdd} : ${vocabulary.plan.no} » au plan ; en cours de tranche : atelier set-tdd no <raison>.`
}

// 'none'          : no « tests first » for the current slice: the work item or the slice does not
//                   follow TDD (decided by the human), or the review of the whole work item.
// 'writing-tests' : TDD, tests are being written; implementation code is forbidden.
// 'implementing'  : tests are committed and frozen; only implementation code may change.
// Tests frozen under TDD (of the work item or of the slice, or during the review of the whole
// work item) stay frozen whatever the plan says; a work item switched to `tdd: no` after the
// freeze, without slice TDD, has no frozen tests.
// During the review of the whole work item, tests are only written after a reopening, still
// pending.
export function testDrivenPhase(workItem) {
  const { model, slice } = sliceState(workItem)
  if (model === 'none') {
    return 'none'
  }
  const data = workItem?.spec?.data ?? {}
  if (data.tests_commit && (data.tdd === 'yes' || effectiveTdd(workItem) === 'yes' || slice === WORK_ITEM_REVIEW)) {
    return 'implementing'
  }
  if (slice === WORK_ITEM_REVIEW) {
    return (workItem.facts?.refreezing ?? reopeningPending(workItem)) ? 'writing-tests' : 'none'
  }
  return effectiveTdd(workItem) === 'yes' ? 'writing-tests' : 'none'
}

// Fixed labels of the entries written by the atelier command. `ai`: a reopening decided by the AI
// without the user, marked so that it does not make the slice resumed (see sliceResumed).
export function reopenTestsEntry(date, commit, reason, { ai = false } = {}, vocabulary = VOCABULARY) {
  const { reopened, leftFreeze, aiMarker } = vocabulary.amendmentEntries
  const marker = ai ? ` (${aiMarker})` : ''
  return `${date} : ${reopened} (${leftFreeze} : ${commit})${marker} : ${reason}`
}

export function refreezeTestsEntry(date, commit, vocabulary = VOCABULARY) {
  return `${date} : ${vocabulary.amendmentEntries.refrozen} : ${commit}`
}

// Whether freezing the tests now is a refreeze: the last reopening entry comes after the last
// refreeze entry (or there is none). Position decides, not dates.
export function isRefreeze(entries, vocabulary = VOCABULARY) {
  return lastPendingReopening(entries, vocabulary) !== null
}

// The last reopening entry when it is not followed by a refreeze entry, else null.
export function lastPendingReopening(entries, vocabulary = VOCABULARY) {
  const lastIndexOf = (label) => entries.findLastIndex((entry) => entry.replace(ENTRY_START_OPTIONAL_DASH, '').startsWith(label))
  const lastReopen = lastIndexOf(vocabulary.amendmentEntries.reopened)
  return lastReopen >= 0 && lastReopen > lastIndexOf(vocabulary.amendmentEntries.refrozen) ? entries[lastReopen] : null
}

// The start of the hash of a reopening entry, from its opening parenthesis; the space before the
// colon is optional.
const leftFreezeOf = perVocabulary((vocabulary) => new RegExp(`\\(${escapeRegExp(vocabulary.amendmentEntries.leftFreeze)}\\s?:([^)]*)`))

// The hash of the left freeze of the reopening not followed by a refreeze, as written (short or
// full), or null without a pending reopening or hash.
export function reopeningStartOf(entries, vocabulary = VOCABULARY) {
  const hash = lastPendingReopening(entries, vocabulary)?.match(leftFreezeOf(vocabulary))?.[1].trim()
  return hash || null
}

// Why `atelier reopen-tests` is refused for this work item, or null. `frozenBefore` is true when
// a slice of the work item froze tests (a `tests_commit` in the history of the spec): during the
// review of the whole work item, it allows a reopening even if the work item is not in TDD.
export function reopenTestsRefusal(workItem, { frozenBefore = false } = {}) {
  const data = workItem?.spec?.data ?? {}
  if (specStatus(workItem?.spec) !== 'signed') {
    return `La spec de ${workItem?.id ?? 'ce chantier'} n’est pas signée (statut : ${specStatus(workItem?.spec)}) : ses tests ne se rouvrent pas.`
  }
  const withoutTdd = sliceWithoutTddRefusal(workItem)
  if (withoutTdd) {
    return `${withoutTdd.charAt(0).toUpperCase()}${withoutTdd.slice(1)}`
  }
  const { slice } = sliceState(workItem)
  const tddFrozen = slice === WORK_ITEM_REVIEW ? data.tdd === 'yes' || frozenBefore : testDrivenPhase(workItem) !== 'none'
  if (!tddFrozen) {
    return `${workItem?.id ?? 'Ce chantier'} ne suit pas le TDD (tdd: ${data.tdd || '?'}) : il n’a pas de tests figés à rouvrir. Ajoute ou modifie les tests avec le code (/atelier:build).`
  }
  if (!data.tests_commit) {
    // « Tests d'abord » of a slice N > 1 or the review of the whole work item: the tests of the
    // previous slices are frozen. After a reopening, the tests are already reopened.
    if (data.slice_base && reopeningPending(workItem)) {
      return `tests déjà rouverts pour ${workItem.id} : modifie-les, commite-les puis fige-les (atelier freeze-tests).`
    }
    if (!(slice === WORK_ITEM_REVIEW || (typeof slice === 'number' && slice >= 2)) || !data.slice_base) {
      return `Les tests de ${workItem.id} ne sont pas figés : ils s’écrivent encore, rien à rouvrir (/atelier:write-tests).`
    }
  }
  return null
}

// Removed lines of a `git diff` output that no added line of the whole diff matches, per file (old
// path: a deleted or renamed file counts), in diff order: `[{ file, lines }]`, `lines` being the text
// of the removed lines. A moved line (another place, file or indentation) is matched; blank lines are
// ignored; lines are compared without whitespace and counted as a multiset (each added line matches
// one removed line only). Only lines inside hunks count; headers are read before the first hunk.
// Limit: in the second pass, a common line (`})`) lost by one file may take the added copy that belonged
// to another file; the freeze decision stays right, only the cited file may be approximate.
export function unmatchedRemovedLines(diff) {
  const removed = []
  const available = new Map()
  const availableByFile = new Map()
  let file = null
  let newFile = null
  let inHunk = false
  for (const line of diff.replace(/\r\n/g, '\n').split('\n')) {
    if (line.startsWith('diff --git ')) {
      file = newFile = null
      inHunk = false
    } else if (!inHunk && line.startsWith('--- ')) {
      file = line === '--- /dev/null' ? null : line.slice(4).replace(/\t$/, '').replace(/^a\//, '')
    } else if (!inHunk && line.startsWith('+++ ')) {
      newFile = line === '+++ /dev/null' ? null : line.slice(4).replace(/\t$/, '').replace(/^b\//, '')
    } else if (line.startsWith('@@')) {
      inHunk = true
    } else if (inHunk && line.startsWith('-')) {
      const text = line.slice(1)
      if (file && withoutSpaces(text)) removed.push({ file, text })
    } else if (inHunk && line.startsWith('+')) {
      const key = withoutSpaces(line.slice(1))
      if (key) {
        available.set(key, (available.get(key) ?? 0) + 1)
        if (newFile) {
          const own = availableByFile.get(newFile) ?? new Map()
          own.set(key, (own.get(key) ?? 0) + 1)
          availableByFile.set(newFile, own)
        }
      }
    }
  }
  // A removed line is matched first by an added line of its own file, so that a file of mere moves is
  // not blamed for the lines another file lost.
  const take = (pool, key) => {
    if (!(pool?.get(key) > 0)) return false
    pool.set(key, pool.get(key) - 1)
    return true
  }
  const remaining = []
  for (const entry of removed) {
    const key = withoutSpaces(entry.text)
    if (take(availableByFile.get(entry.file), key)) available.set(key, available.get(key) - 1)
    else remaining.push(entry)
  }
  const byFile = new Map()
  for (const { file: removedFile, text } of remaining) {
    const key = withoutSpaces(text)
    if (take(available, key)) continue
    if (!byFile.has(removedFile)) byFile.set(removedFile, [])
    byFile.get(removedFile).push(text)
  }
  return [...byFile].map(([name, lines]) => ({ file: name, lines }))
}

// A line without any whitespace, as `git diff --ignore-all-space` compares lines.
export function withoutSpaces(line) {
  return line.replace(/\s+/g, '')
}

// Test files whose changes in a `git diff` output (frozen state to HEAD) are not explained by merges
// of the default branch: a removed line, or an added line found in none of the merged versions of
// the file (`mergedLines(file)`: a Set of lines normalized by withoutSpaces). Deleted and binary
// files are left to git's file lists, as committedTestChanges does.
// Blank added lines are ignored; lines are compared without whitespace, like the diff (-w).
export function testFilesChangedByWorkItem(diff, mergedLines) {
  const files = new Set()
  let oldFile = null
  let newFile = null
  let inHunk = false
  for (const line of diff.replace(/\r\n/g, '\n').split('\n')) {
    if (line.startsWith('diff --git ')) {
      oldFile = newFile = null
      inHunk = false
    } else if (!inHunk && line.startsWith('--- ')) {
      oldFile = line === '--- /dev/null' ? null : line.slice(4).replace(/\t$/, '').replace(/^a\//, '')
    } else if (!inHunk && line.startsWith('+++ ')) {
      newFile = line === '+++ /dev/null' ? null : line.slice(4).replace(/\t$/, '').replace(/^b\//, '')
    } else if (line.startsWith('@@')) {
      inHunk = true
    } else if (inHunk && line.startsWith('-') && oldFile) {
      files.add(oldFile)
    } else if (inHunk && line.startsWith('+') && newFile) {
      const added = withoutSpaces(line.slice(1))
      if (added && !mergedLines(newFile).has(added)) files.add(newFile)
    }
  }
  return [...files]
}

// Why `atelier freeze-tests` is refused, or null. `sliceBaseIsAncestor` is false when the
// `slice_base` of the spec is no longer an ancestor of HEAD; `removedTestFiles` are the test
// files `{ file, lines }` with removed lines not found elsewhere since `slice_base` (see unmatchedRemovedLines).
export function freezeTestsRefusal({ workItem, sliceBaseIsAncestor, removedTestFiles }) {
  if (sliceBaseIsAncestor === false) {
    return `le début de la tranche (slice_base : ${workItem.spec.data.slice_base}) n’est plus un ancêtre de HEAD (rebase, historique réécrit). Seul l’utilisateur peut corriger slice_base dans l’en-tête de la spec.`
  }
  if (removedTestFiles.length && !reopeningPending(workItem)) {
    const cited = removedTestFiles.map(({ file, lines }) => [
      `- ${file}`,
      ...lines.slice(0, 3).map((line) => `    ${line.trim()}`),
      ...(lines.length > 3 ? ['    …'] : []),
    ].join('\n'))
    return `des tests des tranches précédentes ont été modifiés ou supprimés :\n${cited.join('\n')}\nOn ne fait qu’ajouter ou déplacer des tests (à l’identique). Si l’un d’eux doit vraiment changer : /atelier:amend si la spec change, puis /atelier:write-tests <raison>.`
  }
  return null
}

// Spec header values written by `atelier freeze-tests` at `commit`: the first freeze of a
// work item of the slice cycle also writes `slice: 1`.
export function freezeTestsValues(workItem, commit) {
  const { model } = sliceState(workItem)
  const firstOfCycle = model !== 'none' && !String(workItem.spec.data.slice ?? '').trim()
  return { tests_commit: commit, ...(firstOfCycle ? { slice: '1' } : {}) }
}

// Why `atelier set-tdd <value>` is refused for this work item, or null. In a numbered slice of a
// work item with several slices, it changes the TDD of that slice only: refused once its tests are
// frozen (the slice stays in TDD), and `no` refused while a reopening of the tests is pending.
export function setTddRefusal(workItem, value) {
  if (value === 'yes' && (workItem?.spec?.data?.type ?? '').toUpperCase() === 'EPIC') {
    return `${workItem.id} est un EPIC : il n’implémente rien, il reste en « tdd: no ».`
  }
  const slice = numberedSlice(workItem)
  if (slice === null || workItem.spec.data.status !== 'signed') {
    return null
  }
  if (testDrivenPhase(workItem) === 'implementing') {
    return `les tests de la tranche ${slice} sont figés (${workItem.spec.data.tests_commit}) : elle reste en TDD. Pour corriger ses tests, rouvre-les (atelier reopen-tests <raison>).`
  }
  if (value === 'no' && reopeningPending(workItem)) {
    return `des tests rouverts attendent d’être regelés (atelier freeze-tests) : la tranche ${slice} ne peut pas passer sans TDD avant.`
  }
  return null
}

// What `atelier set-tdd <value> <reason>` writes on `date`: the `tdd` of the work item, or the
// `slice_tdd` of the current numbered slice of a work item with several slices once signed. The
// amendment entry is null for a spec that is not signed.
export function setTddUpdate(workItem, value, date, reason = '') {
  const signed = workItem.spec.data.status === 'signed'
  const slice = signed ? numberedSlice(workItem) : null
  const entries = workItemVocabulary(workItem.spec.data).amendmentEntries
  const change = value === 'yes' ? entries.enabled : entries.disabled
  const suffix = reason ? ` : ${reason}` : ''
  if (slice !== null) {
    return { values: { slice_tdd: value }, entry: `${date} : ${entries.sliceTdd} ${slice} : ${change}${suffix}` }
  }
  // A slice TDD written outside a numbered slice (a plan with a single slice) follows the work item.
  const sliceTdd = String(workItem.spec.data.slice_tdd ?? '').trim() ? { slice_tdd: value } : {}
  return { values: { tdd: value, ...sliceTdd }, entry: signed ? `${date} : ${entries.tdd} ${change}${suffix}` : null }
}
