// Slices of a work item: their count in the plan and the slice in progress.
// Pure functions: no access to the disk, git or the environment.

import { escapeRegExp, parseFrontMatter, FIXED_NAMES } from './common.mjs'
import { criterionIds, listedCriteria } from './criteria.mjs'
import { languageMessage, languageProblem, workItemVocabulary } from './language.mjs'
import { ENTRY_START, parseAmendments } from './spec.mjs'
import { strictestLevel, SUPERVISION_LEVELS } from './supervision.mjs'
import { VOCABULARY, perVocabulary } from './vocabulary.mjs'

export { commitsWithFilesOfLog, deliveredFiles, sliceDocumentFiles, withoutAtelierWrites } from './slices-delivered.mjs'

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
// - `coverageSegment`, `tddSegment`, `supervisionSegment`: the prefixes of its segments; spaces inside the
//   coverage label match any whitespace run; no `\b` after the TDD keyword, which may end with an
//   accented letter;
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
    supervisionSegment: new RegExp(`^${escapeRegExp(plan.supervision)}\\s*:\\s*(.*)$`, 'i'),
    noCodeSegment: new RegExp(`\\s(?:${separators})\\s+${escapeRegExp(plan.noCode).replace(/ +/g, '\\s+')}\\s*$`, 'i'),
    reopeningEntry: new RegExp(`^(${escapeRegExp(entries.reopened)}|${escapeRegExp(entries.refrozen)})`),
    unattendedEntry: new RegExp(
      `^(${escapeRegExp(entries.refrozen)}\\s?: |${escapeRegExp(entries.reopened)} \\(${escapeRegExp(entries.leftFreeze)}\\s?: [^)]*\\) \\(${escapeRegExp(entries.aiMarker)}\\)\\s?: )`,
    ),
  }
})

// The line that opens the slices section of a plan.
export const slicesHeadingOf = (vocabulary = VOCABULARY) => termsOf(vocabulary).slicesHeading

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
// segment (any suffix after an identifier ignored), its declared TDD ('yes' | 'no') and its declared
// supervision level; null for the TDD or the level the entry does not declare.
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

// Criteria, TDD and supervision of one slice entry, read from its « — » (or « – ») separated segments:
// identifiers normalised to upper case, any text after the TDD keyword ignored.
function sliceAttributes(text, vocabulary) {
  const { segmentSeparator, coverageSegment, tddSegment, supervisionSegment } = termsOf(vocabulary)
  const segments = text.split(segmentSeparator)
  const coverage = segments.find((segment) => coverageSegment.test(segment.trim()))
  const criteria = [...new Set(criterionIds(coverage))]
  const declared = segments
    .map((segment) => tddSegment.exec(segment.trim()))
    .find(Boolean)
  const tdd = declared ? (declared[1].toLowerCase() === vocabulary.plan.yes.toLowerCase() ? 'yes' : 'no') : null
  return { criteria, tdd, supervision: declaredLevel(segments, supervisionSegment) }
}

// A level, exactly as written in SUPERVISION_LEVELS, alone or followed by a reason in parentheses. The
// closing one is not required: a dash inside the reason ends the segment before it.
const LEVEL_WITH_REASON = new RegExp(`^(${SUPERVISION_LEVELS.join('|')})(?:\\s*\\(.*)?$`)

// The level of the only supervision segment of an entry; null without one, with several or with another value.
function declaredLevel(segments, supervisionSegment) {
  const values = segments
    .map((segment) => supervisionSegment.exec(segment.trim())?.[1])
    .filter((value) => value !== undefined)
  if (values.length !== 1) {
    return null
  }
  return LEVEL_WITH_REASON.exec(values[0])?.[1] ?? null
}

// The strictest of the levels declared by `slices` (see planSlices), null without any.
export function strictestPlannedLevel(slices) {
  return strictestLevel(slices.map((slice) => slice.supervision))
}

// Acceptance criteria of a spec body: the `AC-n` identifiers at the head of a list item
// (`- [ ] AC-1 :` or `- AC-1 :`, any list marker, any case), HTML comments ignored.
function specCriteria(body) {
  const text = (body ?? '').replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '')
  return [...new Set(listedCriteria(text))]
}

// Acceptance criteria of the slice in progress: those plan.md gives to the current slice (none when
// the plan no longer has it), all those of the spec for a work item with a single slice and for the
// review of the whole work item. Null without a spec and for an EPIC.
export function sliceCriteria(workItem) {
  const data = workItem?.spec?.data
  if (!data || (data.type ?? '').toUpperCase() === 'EPIC') {
    return null
  }
  const { model, slice } = sliceState(workItem)
  if (model === 'sliced' && slice !== WORK_ITEM_REVIEW) {
    return planSlices(workItem.plan, workItemVocabulary(data)).find((entry) => entry.number === slice)?.criteria ?? []
  }
  return specCriteria(workItem.spec.body)
}

// Problems of the plan of a work item, read in its language, checked by `atelier check-plan` before
// the plan is committed: no slice, a gap in the numbering, a slice number used twice, a slice
// without declared TDD or supervision, a TDD slice without criteria, a criterion of the spec covered by
// no slice, a criterion cited but absent from the spec. An EPIC is not checked: its lots have no TDD.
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
  const admittedLevels = SUPERVISION_LEVELS.map((level) => `« ${plan.supervision} : ${level} »`).join(', ')
  for (const { number, criteria, tdd, supervision } of slices) {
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
    if (supervision === null) {
      problems.push(`Tranche ${number} : supervision non déclarée, répétée ou invalide (un seul segment parmi ${admittedLevels}, suivi au besoin d’une raison entre parenthèses).`)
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

// Number of slices of a plan: the highest slice number read by planSlices; 0 without slices.
export function planSliceCount(planText, vocabulary = VOCABULARY) {
  return planSlices(planText, vocabulary).reduce((count, slice) => Math.max(count, slice.number), 0)
}

// Whether a reopening of the tests is pending: the last reopening or refreeze entry of the amendments
// is a reopening. The spec is read in its language.
export function reopeningPending(workItem) {
  const vocabulary = workItemVocabulary(workItem?.spec?.data ?? {})
  const { reopeningEntry } = termsOf(vocabulary)
  const recorded = parseAmendments(workItem?.spec?.body ?? '', vocabulary).entries
    .map((entry) => reopeningEntry.exec(entry.replace(ENTRY_START, ''))?.[1])
    .filter(Boolean)
  return recorded.at(-1) === vocabulary.amendmentEntries.reopened
}

// A work item may carry `facts` ({ sliceCount, refreezing }, see versionFacts in
// work-item-facts.mjs) in place of the texts of its plan and spec. Only sliceState (sliceCount)
// and testDrivenPhase (refreezing) read them; the other rules still need the texts.
// Where the work item stands in its slices. `model`:
// 'single' : a single slice (no plan, or a plan with at most one slice; a work item without `slice` is in slice 1);
// 'sliced' : several slices; `slice` is the current one (a number, or WORK_ITEM_REVIEW for the
//            review of the whole work item) and `sliceCount` the number of slices of the plan.
// `slice` and `sliceCount` are null unless the model is 'sliced'.
export function sliceState(workItem) {
  const data = workItem?.spec?.data ?? {}
  const written = String(data.slice ?? '').trim()
  const slice = written === WORK_ITEM_REVIEW ? WORK_ITEM_REVIEW : Number(written || 1)
  // The language is read only with a plan to read: a spec without one may declare an unknown language.
  const sliceCount = workItem?.facts?.sliceCount ?? (workItem?.plan ? planSliceCount(workItem.plan, workItemVocabulary(data)) : 0)
  if (sliceCount <= 1 && slice === 1) {
    return { model: 'single', slice: null, sliceCount: null }
  }
  return { model: 'sliced', slice, sliceCount }
}

// The number of the slice in progress (1 for a single slice), or WORK_ITEM_REVIEW.
export const currentSlice = (workItem) => sliceState(workItem).slice ?? 1

// « Tranche N/M », or « Tranche N (absente du plan) » once the plan no longer counts it.
export function sliceLabel(slice, sliceCount) {
  return slice > sliceCount ? `Tranche ${slice} (absente du plan)` : `Tranche ${slice}/${sliceCount}`
}

// ---------- Conduct of the current slice ----------

// What the plan declares for the slice in progress, as { slice, tdd, supervision }, null for each value
// it does not declare; null for an EPIC. At the review of the whole work item, which has no TDD, the
// level is the strictest of the plan.
function plannedConduct(workItem) {
  const data = workItem?.spec?.data ?? {}
  if ((data.type ?? '').toUpperCase() === 'EPIC') {
    return null
  }
  const { slice } = sliceState(workItem)
  const slices = planSlices(workItem?.plan, workItemVocabulary(data))
  if (slice === WORK_ITEM_REVIEW) {
    return { slice, tdd: null, supervision: strictestPlannedLevel(slices) }
  }
  const number = slice ?? 1
  const entry = slices.find((candidate) => candidate.number === number)
  return { slice: number, tdd: entry?.tdd ?? null, supervision: entry?.supervision ?? null }
}

// The value in force in the header for `key` ('tdd' | 'supervision'), '' when missing.
const valueInForce = (workItem, key) => String(workItem?.spec?.data?.[`slice_${key}`] ?? '').trim()

// Whether a signed work item still lacks its plan: until `atelier check-plan` has accepted it, which the
// level in force in the header proves, or, for an EPIC, which has none, until plan.md exists.
export function needsPlan(workItem) {
  if (String(workItem.spec.data.type ?? '').toUpperCase() === 'EPIC') {
    return !workItem.files.includes(FIXED_NAMES.plan)
  }
  return !valueInForce(workItem, 'supervision')
}

// Spec header values written by `atelier check-plan` on a plan without problems: the planned TDD and
// level of the slice in progress that are missing from the header (afterwards, the plan no longer
// changes them). A TDD « no » that would leave frozen or reopened tests behind is not written (ADR 0072).
export function checkPlanValues(workItem) {
  const planned = plannedConduct(workItem)
  if (!planned) {
    return {}
  }
  const values = {}
  const leavesFreeze = planned.tdd === 'no' && (Boolean(workItem.spec?.data.tests_commit) || reopeningPending(workItem))
  if (planned.tdd && !leavesFreeze && !valueInForce(workItem, 'tdd')) {
    values.slice_tdd = planned.tdd
  }
  if (planned.supervision && !valueInForce(workItem, 'supervision')) {
    values.slice_supervision = planned.supervision
  }
  return values
}

// The values in force that differ from the plan, as { key, slice, inForce, planned }.
export function conductGaps(workItem) {
  const planned = plannedConduct(workItem)
  if (!planned) {
    return []
  }
  return ['tdd', 'supervision']
    .map((key) => ({ key, slice: planned.slice, inForce: valueInForce(workItem, key), planned: planned[key] }))
    .filter((gap) => gap.inForce && gap.planned && gap.inForce !== gap.planned)
}

// Whether the current slice is declared without code deliverable in the plan of the working copy.
// Ignored in a companion, where the work item's folder is not in the code repository.
export function sliceIsDeclaredNoCode(config, workItem) {
  const { model, slice } = sliceState(workItem)
  return config.mode !== 'companion' && model === 'sliced' && slice !== WORK_ITEM_REVIEW && sliceDeclaredNoCode(workItem.plan, slice, workItemVocabulary(workItem.spec.data))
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
