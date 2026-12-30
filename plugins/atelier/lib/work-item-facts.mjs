// Facts of a work item version, shared by the listing and the cross-branch index.
// Pure functions: no access to the disk, git or the environment.

import { lotsOfPlan } from './epic-lots.mjs'
import { headerProblem } from './header.mjs'
import { isEpicHeader } from './integration.mjs'
import { workItemVocabulary } from './language.mjs'
import { planSliceCount } from './slices.mjs'
import { parseAmendments } from './spec.mjs'
import { isRefreeze } from './tdd.mjs'

// Why the documents of a work item cannot be read: { file (its spec, from the root of the repository of
// the documents), key, value } of the header key or value atelier does not know, or null.
export function unreadableCause(data, specFile) {
  const problem = headerProblem(data ?? {})
  return problem ? { file: specFile, ...problem } : null
}

// Facts read from a version of a work item (header, spec body, plan.md, files of its directory);
// the texts are dropped, only the facts stay: the header, the number of slices of the plan,
// whether a reopening of the tests is pending (`refreezing`), the lots of the plan of an EPIC
// (`lots`, lotsOfPlan; null for another work item) and the files. The documents are read in the
// language of the header; an unreadable work item has its cause (`unreadable`, see unreadableCause,
// `specFile` being its spec) and nothing read from them.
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
    lots: isEpicHeader(data) ? lotsOfPlan(planText, vocabulary) : null,
    files: files ?? [],
  }
}
