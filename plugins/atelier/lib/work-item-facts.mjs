// Facts of a work item version, shared by the listing and the cross-branch index.
// Pure functions: no access to the disk, git or the environment.

import { lotsOfPlan } from './epic-lots.mjs'
import { isEpicHeader } from './integration.mjs'
import { planSliceCount } from './slices.mjs'
import { parseAmendments } from './spec.mjs'
import { isRefreeze } from './tdd.mjs'
import { VOCABULARY } from './vocabulary.mjs'

// Facts read from a version of a work item (header, spec body, plan.md, files of its directory);
// the texts are dropped, only the facts stay: the header, the number of slices of the plan,
// whether a reopening of the tests is pending (`refreezing`), the lots of the plan of an EPIC
// (`lots`, lotsOfPlan; null for another work item) and the files.
export function versionFacts({ data, specBody, planText, files }) {
  const body = specBody ?? ''
  return {
    data: data ?? {},
    sliceCount: planSliceCount(planText, VOCABULARY),
    refreezing: isRefreeze(parseAmendments(body, VOCABULARY).entries, VOCABULARY),
    lots: isEpicHeader(data) ? lotsOfPlan(planText) : null,
    files: files ?? [],
  }
}
