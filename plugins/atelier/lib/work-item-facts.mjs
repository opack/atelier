// Facts of a work item version, shared by the listing and the cross-branch index.
// Pure functions: no access to the disk, git or the environment.

import { lotsOfPlan } from './epic-lots.mjs'
import { isEpicHeader } from './integration.mjs'
import { workItemVocabulary } from './language.mjs'
import { headerProblem, isSpikeWithoutTdd, planSliceCount } from './slices.mjs'
import { planForm } from './slices-plan.mjs'
import { parseAmendments } from './spec.mjs'
import { isRefreeze } from './tdd.mjs'

// Why the documents of a work item cannot be read: { file (its spec, from the root of the repository of
// the documents), key, value } of the header value atelier does not know, or null.
export function unreadableCause(data, specFile) {
  const problem = headerProblem(data ?? {})
  return problem ? { file: specFile, ...problem } : null
}

// The problems of form (see planForm) that keep the slices of a work item from being read from its
// plan. An EPIC and a SPIKE without TDD have no slices to read. The status does not count, and the
// header must be readable.
function planFormProblems(data, planText) {
  if (isEpicHeader(data) || isSpikeWithoutTdd(data)) {
    return []
  }
  return planForm(planText, workItemVocabulary(data)).problems
}

// Why the slices of a work item cannot be read from its plan: { file (the plan, from the root of the
// repository of the documents), problems (see planFormProblems) }, or null.
export function unreadablePlanCause(data, planText, planFile) {
  const problems = planFormProblems(data, planText)
  return problems.length ? { file: planFile, problems } : null
}

// Facts read from a version of a work item (header, spec body, plan.md, files of its directory);
// the texts are dropped, only the facts stay: the header, the number of slices of the plan,
// whether a reopening of the tests is pending (`refreezing`), the lots of the plan of an EPIC
// (`lots`, lotsOfPlan; null for another work item) and the files. The documents are read in the
// language of the header; an unreadable work item has its cause (`unreadable`, see unreadableCause,
// `specFile` being its spec) and nothing read from them. `planUnreadable`: the work item is signed and
// its slices cannot be read from its plan (see planFormProblems).
export function versionFacts({ data, specBody, planText, files, specFile }) {
  const header = data ?? {}
  const unreadable = unreadableCause(header, specFile)
  if (unreadable) {
    return { data: header, sliceCount: 0, refreezing: false, lots: null, files: files ?? [], unreadable }
  }
  const vocabulary = workItemVocabulary(header)
  return {
    data: header,
    sliceCount: planSliceCount(planText, vocabulary),
    refreezing: isRefreeze(parseAmendments(specBody ?? '', vocabulary).entries, vocabulary),
    planUnreadable: header.status === 'signed' && planFormProblems(header, planText).length > 0,
    lots: isEpicHeader(data) ? lotsOfPlan(planText, vocabulary) : null,
    files: files ?? [],
  }
}
