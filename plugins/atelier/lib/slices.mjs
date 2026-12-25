// Slices of a work item: their count in the plan and the slice in progress.
// Pure functions: no access to the disk, git or the environment.

import { posix } from 'node:path'

import { escapeRegExp, FIXED_NAMES, matchesAny, parseFrontMatter } from './common.mjs'
import { followUpClosingId, resolveTemplate } from './conventions.mjs'
import { criterionIds, listedCriteria } from './criteria.mjs'
import { workItemIdFromDirectoryName } from './identifiers.mjs'
import { languageMessage, languageProblem, workItemVocabulary } from './language.mjs'
import { ENTRY_START, parseAmendments } from './spec.mjs'
import { VOCABULARY, perVocabulary } from './vocabulary.mjs'

// The `slice` header value of the review of the whole work item, after its last slice; also the
// code of its scope. The same in every language.
export const WORK_ITEM_REVIEW = 'work-item'

// ---------- Header values ----------

// { key, value } when the header declares a `slice` that is neither a slice number, WORK_ITEM_REVIEW
// nor empty, else null.
export function sliceProblem(data) {
  const value = String(data.slice ?? '').trim()
  return value === '' || value === WORK_ITEM_REVIEW || /^[1-9]\d*$/.test(value) ? null : { key: 'slice', value }
}

// { key, value } of the first header value atelier does not know, which makes the documents of the
// work item unreadable, else null.
export function headerProblem(data) {
  return languageProblem(data) ?? sliceProblem(data)
}

// What is said of the problem (see headerProblem) of the spec `origin`.
export function headerProblemMessage(origin, { key, value }) {
  return key === 'language'
    ? languageMessage(origin, value)
    : `${origin} : « slice » vaut ${JSON.stringify(value)} (valeurs admises : numéro de tranche, ${WORK_ITEM_REVIEW}).`
}

// ---------- Slices ----------

// What is read with a vocabulary in a plan and in the amendments of a spec:
// - `slicesHeading`: the heading of the slices section of a plan;
// - `segmentSeparator`: the separator of the segments of a slice entry;
// - `coverageSegment`, `tddSegment`: the prefixes of its segments; spaces inside the coverage label match
//   any whitespace run; no `\b` after the TDD keyword, which may end with an accented letter;
// - `noCodeSegment`: the no-code segment closing a slice entry;
// - `reopeningEntry`: the start of an amendment entry recording a reopening or a refreeze of the tests;
// - `unattendedEntry`: the entries that do not make a slice resumed: a refreeze, and a reopening marked
//   as decided by the AI.
// The space before a colon is optional when reading.
const termsOf = perVocabulary((vocabulary) => {
  const { plan, amendmentEntries: entries } = vocabulary
  const separators = plan.segmentSeparators.map(escapeRegExp).join('|')
  return {
    slicesHeading: new RegExp(`^##\\s+${escapeRegExp(vocabulary.slices)}\\s*$`),
    segmentSeparator: new RegExp(`\\s+(?:${separators})\\s+`),
    coverageSegment: new RegExp(`^${escapeRegExp(plan.coverage).replace(/ +/g, '\\s+')}\\s*:`, 'i'),
    tddSegment: new RegExp(`^${escapeRegExp(plan.tdd)}\\s*:\\s*(${escapeRegExp(plan.yes)}|${escapeRegExp(plan.no)})(?![\\p{L}\\p{M}\\p{N}_])`, 'iu'),
    noCodeSegment: new RegExp(`\\s(?:${separators})\\s+${escapeRegExp(plan.noCode).replace(/ +/g, '\\s+')}\\s*$`, 'i'),
    reopeningEntry: new RegExp(`^(${escapeRegExp(entries.reopened)}|${escapeRegExp(entries.refrozen)})`),
    unattendedEntry: new RegExp(
      `^(${escapeRegExp(entries.refrozen)}\\s?: |${escapeRegExp(entries.reopened)} \\(${escapeRegExp(entries.leftFreeze)}\\s?: [^)]*\\) \\(${escapeRegExp(entries.aiMarker)}\\)\\s?: )`,
    ),
  }
})

// The slices heading of a French plan, for the dossier of decisions, which reads French only.
export const SLICES_HEADING = new RegExp(`^##\\s+${escapeRegExp(VOCABULARY.slices)}\\s*$`)

// Entries of a plan: the first-level numbered lines of its slices section (HTML comments
// and indented sub-lists ignored), in order, as { number, text }.
function sliceEntries(planText, vocabulary) {
  const { slicesHeading } = termsOf(vocabulary)
  const lines = (planText ?? '').replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '').split('\n')
  const start = lines.findIndex((line) => slicesHeading.test(line))
  if (start < 0) {
    return []
  }
  const entries = []
  for (const line of lines.slice(start + 1)) {
    if (/^#{1,2}\s/.test(line)) {
      break
    }
    const match = /^(\d+)\.\s(.*)$/.exec(line)
    if (match) {
      entries.push({ number: Number(match[1]), text: match[2] })
    }
  }
  return entries
}

// Slices of a plan: the first-level numbered entries of its slices section (HTML comments and
// indented sub-lists ignored), in order. Each slice gives its number, the AC listed in its coverage
// segment (any suffix after an identifier ignored) and its declared TDD: 'yes' | 'no', or null when
// the entry does not declare one.
export function planSlices(planText, vocabulary = VOCABULARY) {
  return sliceEntries(planText, vocabulary).map(({ number, text }) => ({ number, ...sliceAttributes(text, vocabulary) }))
}

// Whether the entry of slice `number` ends with the no-code segment (any segment separator of the
// vocabulary, case ignored): the slice delivers documents of the work item's folder only. Words in
// the title do not count, the segment must close the line.
export function sliceDeclaredNoCode(planText, number, vocabulary = VOCABULARY) {
  return noCodeSlices(planText, vocabulary).includes(number)
}

// Slice numbers declared without code deliverable, in plan order.
export function noCodeSlices(planText, vocabulary = VOCABULARY) {
  const { noCodeSegment } = termsOf(vocabulary)
  return sliceEntries(planText, vocabulary).filter((entry) => noCodeSegment.test(` ${entry.text}`)).map((entry) => entry.number)
}

// Criteria and TDD of one slice entry, read from its « — » (or « – ») separated segments:
// identifiers normalised to upper case, any text after the TDD keyword ignored.
function sliceAttributes(text, vocabulary) {
  const { segmentSeparator, coverageSegment, tddSegment } = termsOf(vocabulary)
  const segments = text.split(segmentSeparator)
  const coverage = segments.find((segment) => coverageSegment.test(segment.trim()))
  const criteria = [...new Set(criterionIds(coverage))]
  const declared = segments
    .map((segment) => tddSegment.exec(segment.trim()))
    .find(Boolean)
  const tdd = declared ? (declared[1].toLowerCase() === vocabulary.plan.yes.toLowerCase() ? 'yes' : 'no') : null
  return { criteria, tdd }
}

// Acceptance criteria of a spec body: the `AC-n` identifiers at the head of a list item
// (`- [ ] AC-1 :` or `- AC-1 :`, any list marker, any case), HTML comments ignored.
function specCriteria(body) {
  const text = (body ?? '').replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '')
  return [...new Set(listedCriteria(text))]
}

// Acceptance criteria of the slice in progress: those plan.md gives to the current slice (none when
// the plan no longer has it), all those of the spec for a work item with a single slice and for the
// review of the whole work item. Null without a spec, for an EPIC and for a SPIKE without TDD.
export function sliceCriteria(workItem) {
  const data = workItem?.spec?.data
  if (!data || (data.type ?? '').toUpperCase() === 'EPIC') {
    return null
  }
  const { model, slice } = sliceState(workItem)
  if (model === 'none') {
    return null
  }
  if (model === 'sliced' && slice !== WORK_ITEM_REVIEW) {
    return planSlices(workItem.plan, workItemVocabulary(data)).find((entry) => entry.number === slice)?.criteria ?? []
  }
  return specCriteria(workItem.spec.body)
}

// Problems of the plan of a work item, read in its language, checked by `atelier check-plan` before
// the plan is committed: no slice, a gap in the numbering, a slice number used twice, a slice
// without declared TDD, a TDD slice without criteria, a criterion of the spec covered by no slice,
// a criterion cited but absent from the spec. An EPIC is not checked: its lots have no TDD.
export function planProblems(workItem) {
  if ((workItem?.spec?.data?.type ?? '').toUpperCase() === 'EPIC') {
    return []
  }
  const vocabulary = workItemVocabulary(workItem?.spec?.data ?? {})
  const { plan } = vocabulary
  const [tddYes, tddNo] = [`${plan.tdd} : ${plan.yes}`, `${plan.tdd} : ${plan.no}`]
  const slices = planSlices(workItem?.plan, vocabulary)
  const specIds = specCriteria(workItem?.spec?.body)
  const problems = []
  if (!slices.length) {
    problems.push(`Aucune tranche : la section « ## ${vocabulary.slices} » du plan doit numéroter ses tranches (1., 2., …).`)
  }
  const numbers = [...new Set(slices.map((slice) => slice.number))].sort((a, b) => a - b)
  const missing = numbers.length ? Array.from({ length: numbers.at(-1) }, (_, index) => index + 1).filter((number) => !numbers.includes(number)) : []
  if (missing.length) {
    problems.push(`Numérotation des tranches trouée : ${missing.map((number) => `tranche ${number}`).join(', ')} absente(s) du plan.`)
  }
  const noCode = noCodeSlices(workItem?.plan, vocabulary)
  const seen = new Set()
  for (const { number, criteria, tdd } of slices) {
    if (seen.has(number)) {
      problems.push(`Tranche ${number} : numéro en double dans le plan.`)
    }
    seen.add(number)
    if (tdd === 'yes' && noCode.includes(number)) {
      problems.push(`Tranche ${number} : « ${tddYes} » incompatible avec « ${plan.noCode} » ; une tranche sans code se déclare « ${tddNo} ».`)
    }
    if (tdd === null) {
      problems.push(`Tranche ${number} : TDD non déclaré (« ${tddYes} » ou « ${tddNo} »).`)
    } else if (tdd === 'yes' && !criteria.length) {
      problems.push(`Tranche ${number} : « ${tddYes} » sans AC couvert ; une tranche qui n’a rien à tester se déclare « ${tddNo} ».`)
    }
    for (const id of criteria.filter((criterion) => !specIds.includes(criterion))) {
      problems.push(`${id} : cité par la tranche ${number}, absent de la spec.`)
    }
  }
  const covered = new Set(slices.flatMap((slice) => slice.criteria))
  for (const id of specIds.filter((criterion) => !covered.has(criterion))) {
    problems.push(`${id} : couvert par aucune tranche (segment à écrire : « ${plan.coverage} : ${id} »).`)
  }
  return problems
}

// Spec header values written by `atelier check-plan` on a plan without problems: the TDD of
// slice 1 into `slice_tdd`, only for a work item in the slice cycle (not an EPIC, not a SPIKE
// without TDD), while slice 1 has neither frozen tests (current, reopened or refrozen) nor a
// review, and only if `slice_tdd` is still empty (afterwards, the plan no longer changes it).
export function checkPlanValues(workItem) {
  const data = workItem?.spec?.data ?? {}
  if ((data.type ?? '').toUpperCase() === 'EPIC') {
    return {}
  }
  const written = String(data.slice ?? '').trim()
  if (String(data.slice_tdd ?? '').trim() || data.tests_commit || data.reviewed_commit || (written && written !== '1')) {
    return {}
  }
  // A reopening or a refreeze means tests were frozen (a reopening empties tests_commit).
  if (hasReopeningEntry(workItem) || sliceState(workItem).model === 'none') {
    return {}
  }
  const tdd = planSlices(workItem?.plan, workItemVocabulary(data)).find((slice) => slice.number === 1)?.tdd
  return tdd ? { slice_tdd: tdd } : {}
}

// Whether the amendments of the spec record a reopening or a refreeze of the tests.
export function hasReopeningEntry(workItem) {
  const vocabulary = workItemVocabulary(workItem?.spec?.data ?? {})
  const { reopeningEntry } = termsOf(vocabulary)
  return parseAmendments(workItem?.spec?.body ?? '', vocabulary).entries
    .some((entry) => reopeningEntry.test(entry.replace(ENTRY_START, '')))
}

// Number of slices of a plan: the highest slice number read by planSlices; 0 without slices.
export function planSliceCount(planText, vocabulary = VOCABULARY) {
  return planSlices(planText, vocabulary).reduce((count, slice) => Math.max(count, slice.number), 0)
}

// A SPIKE whose spec header does not set `tdd: yes`: outside the slice cycle. `type` is case-insensitive.
export function isSpikeWithoutTdd({ type, tdd } = {}) {
  return String(type ?? '').toUpperCase() === 'SPIKE' && tdd !== 'yes'
}

// A work item may carry `facts` ({ sliceCount, refreezing }, see versionFacts in
// work-item-facts.mjs) in place of the texts of its plan and spec. Only sliceState (sliceCount)
// and testDrivenPhase (refreezing) read them; the other rules still need the texts.
// Where the work item stands in its slices. `model`:
// 'none'   : SPIKE without TDD, outside the slice cycle;
// 'single' : a single slice (no plan, or a plan with at most one slice; a work item without `slice` is in slice 1);
// 'sliced' : several slices; `slice` is the current one (a number, or WORK_ITEM_REVIEW for the
//            review of the whole work item) and `sliceCount` the number of slices of the plan.
// `slice` and `sliceCount` are null unless the model is 'sliced'.
export function sliceState(workItem) {
  const data = workItem?.spec?.data ?? {}
  const flat = (model) => ({ model, slice: null, sliceCount: null })
  if (isSpikeWithoutTdd(data)) {
    return flat('none')
  }
  const written = String(data.slice ?? '').trim()
  const slice = written === WORK_ITEM_REVIEW ? WORK_ITEM_REVIEW : Number(written || 1)
  // The language is read only with a plan to read: a spec without one may declare an unknown language.
  const sliceCount = workItem?.facts?.sliceCount ?? (workItem?.plan ? planSliceCount(workItem.plan, workItemVocabulary(data)) : 0)
  if (sliceCount <= 1 && slice === 1) {
    return flat('single')
  }
  return { model: 'sliced', slice, sliceCount }
}

// « Tranche N/M », or « Tranche N (absente du plan) » once the plan no longer counts it.
export function sliceLabel(slice, sliceCount) {
  return slice > sliceCount ? `Tranche ${slice} (absente du plan)` : `Tranche ${slice}/${sliceCount}`
}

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

// Whether the current slice is declared without code deliverable in the plan of the working copy.
// Ignored in a companion, where the work item's folder is not in the code repository.
export function sliceIsDeclaredNoCode(config, workItem) {
  const { model, slice } = sliceState(workItem)
  return config.mode !== 'companion' && model === 'sliced' && slice !== WORK_ITEM_REVIEW && sliceDeclaredNoCode(workItem.plan, slice, workItemVocabulary(workItem.spec.data))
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

// ---------- Resumed slice ----------

// Whether the slice in progress is resumed (FEAT-77): the spec received, since the start of the
// slice, an amendment entry decided by the user (amendment, TDD, unmarked reopening).
// `startSpecText` is the spec at the start of the slice ('' when it did not exist there), null when
// the start cannot be read: resumed, so that the user validates. Both are read in the language of
// the current spec. Entries only append (write guard): earlier entries that changed, or an
// unreadable amendments section, also count as resumed.
export function sliceResumed(startSpecText, specText) {
  if (startSpecText === null) return true
  const vocabulary = workItemVocabulary(parseFrontMatter(specText).data)
  const [before, now] = [parseAmendments(startSpecText, vocabulary), parseAmendments(specText, vocabulary)]
  if (now.sectionCount > 1 || before.sectionCount > 1) return true
  if (before.entries.some((entry, index) => entry !== now.entries[index])) return true
  return now.entries.slice(before.entries.length).some((entry) => !termsOf(vocabulary).unattendedEntry.test(entry.replace(ENTRY_START, '')))
}
