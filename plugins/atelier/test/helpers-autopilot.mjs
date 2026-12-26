// Shared by the autopilot tests (FEAT-79): the facts `autopilotDecision` reads.

// The summary of a signed FEAT, in slice 1 of 3 writing its tests, without proposed ADR; `workItem`
// and the other keys override it; `workItem: null` stands for no active work item. `workItem.tdd` is
// the `tdd` of the spec, which the CLI adds to the summary.
function facts({ workItem = {}, ...rest } = {}) {
  return {
    installed: true,
    mode: 'project',
    companionProblem: null,
    branch: 'feat/FEAT-20-x',
    workItem: workItem === null ? null : {
      id: 'FEAT-20',
      directory: '/p/docs/work-items/FEAT-20-x',
      title: 'Essai',
      type: 'FEAT',
      status: 'signed',
      tdd: 'yes',
      testDrivenPhase: 'writing-tests',
      testsCommit: null,
      slice: 1,
      sliceCount: 3,
      sliceTdd: 'yes',
      reviewedCommit: null,
      reviewState: 'none',
      codeCommitted: null,
      files: ['spec.md', 'plan.md'],
      supervision: 'light',
      supervisionProblem: null,
      ...workItem,
    },
    nextCommand: '/atelier:write-tests',
    proposedAdrs: [],
    ...rest,
  }
}

export { facts }
