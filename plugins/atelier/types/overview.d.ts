// Contract of `atelier overview --json` (FEAT-87, ADR 0024): data in codes, no displayed text.
// A change that is not compatible increments `schemaVersion`.

export type OverviewModel = {
  schemaVersion: 7
  generatedAt: string
  mode: 'project' | 'companion'
  referenceBranch: string | null
  // The fetch of the remote of the default branch made before the reads: after `failed`, `timeout` or
  // `remote-unchosen`, the refs may be behind those of the remote.
  fetch: { outcome: 'done' | 'failed' | 'timeout' | 'no-remote' | 'remote-unchosen' }
  workItems: OverviewWorkItem[]
  relations: OverviewRelation[]
  ready: ReadySection
  followUps: OverviewFollowUp[]
  problems: ProblemsSection
  history: HistorySection
  unavailable: Unavailable[]
}

export type OverviewWorkItem = {
  id: string
  type: string
  title: string
  status: string
  step: 'draft' | 'plan' | 'tests' | 'build' | 'reviewed' | 'work-item-review' | 'done' | 'abandoned' | 'epic-children' | 'epic-close' | 'epic-abandon' | 'plan-unreadable' | 'unreadable'
  // `delivered`: in a project, done in the branch where it is delivered (its base, or that of its EPIC delivered
  // as a whole); in a companion, done in the shown version
  // and its `delivery` recorded, proven or with nothing to deliver. `done`: done in the shown version,
  // its delivery not established. `signed`: signed and not started, not
  // judged: its base is unknown, or it is unreadable.
  state: 'draft' | 'ready' | 'blocked' | 'signed' | 'in-progress' | 'done' | 'delivered' | 'abandoned'
  // Why it cannot start: for a draft and a signed work item not started, EPIC included; else empty.
  causes: BlockingCause[]
  // Order of the lot that cites it in the plan of its parent EPIC, or null.
  lot: number | null
  // With the step 'unreadable' only.
  unreadable?: OverviewUnreadable
  slice: OverviewSlice | null
  branch: string | null
  location: string | null
  closed: boolean
  // Done in the shown version but not delivered: in a project, not done in the branch where it is delivered
  // (false when that branch is unknown or gone); in a companion, its `delivery` not established (false when
  // its base is gone).
  awaitingDelivery: boolean
  // In a companion, for a work item done in the shown version; else null, as when no proof was sought.
  delivery: OverviewDelivery | null
  parent: string[]
  dependsOn: string[]
  origin: string[]
  replaces: string[]
  createdAt: string | null
  documents: OverviewDocuments
}

// The review and the report of a work item in the current tree of the repository of the documents, from its
// root, with `/` as separator; null without the file.
export type OverviewDocuments = {
  review: string | null
  report: string | null
}

// Delivery to the client, in a companion. `recorded`: written in the spec, `at` being that day.
// `proven` and `not-proven`: whether git proves that the reviewed code is in the branch of the project where
// the work item is delivered; `unverifiable`: git cannot answer, `cause` saying why. `nothing-to-deliver`: a SPIKE, or an
// EPIC without an integration branch.
export type OverviewDelivery =
  | { code: 'recorded'; at: string }
  | { code: 'proven' | 'not-proven' | 'nothing-to-deliver' }
  | { code: 'unverifiable'; cause: 'commit-not-found' | 'no-reference-branch' | 'incomplete-history' | 'timeout' | 'git-failed' | 'base-not-found' }

// Why the documents of a work item cannot be read: the header key or value of its spec that atelier does
// not know. `file`: the spec, from the root of the repository of the documents.
export type OverviewUnreadable = {
  file: string
  key: string
  value: string
}

export type OverviewSlice = {
  current: number
  count: number
}

export type OverviewRelation = {
  source: string
  relation: 'parent' | 'depends-on' | 'origin' | 'replaces'
  target: string
  followUp?: string
  targetKnown: boolean
}

export type ReadySection = {
  ready: ReadyItem[]
  blocked: BlockedItem[]
  // Work items not signed, apart from the ready and the blocked ones (`causes` empty without cause).
  drafts: BlockedItem[]
  wip: WipState
  warnings: ReadyWarning[]
}

export type ReadyItem = {
  id: string
  type: string
  title: string
  status: string
  step: string
  location: string | null
  parent: string[]
}

export type BlockedItem = ReadyItem & {
  causes: BlockingCause[]
}

export type BlockingCause =
  | { cause: 'not-found'; dependency: string }
  | { cause: 'abandoned'; dependency: string; status: 'abandoned' }
  | { cause: 'not-done'; dependency: string; status: string }
  | { cause: 'not-in-base'; dependency: string; status: 'done'; branches: string[]; uncommitted: boolean }
  | { cause: 'base-unavailable'; branch: string; reason: 'missing' | 'diverged' }

export type WipState = {
  limit: number | null
  count: number
  reached: boolean
}

export type ReadyWarning =
  | { code: 'no-reference-branch' }
  | { code: 'base-fallback'; id: string; reason: 'parent-not-found' | 'parent-cycle'; parent: string }
  | { code: 'invalid-wip-limit'; value: unknown }
  | { code: 'invalid-epic-priority'; value: unknown }
  | { code: 'unknown-epic'; id: string }

// A follow-up not closed of a done work item's report, as `atelier follow-ups --json`. `state`: `open`
// when no work item resumes it, else that of the most advanced one of `by`.
export type OverviewFollowUp = {
  id: string
  origin: string
  text: string
  state: 'open' | 'draft' | 'signed' | 'blocked' | 'ready' | 'in-progress' | 'done' | 'delivered'
  closedAt: string
  by: OverviewFollowUpCiter[]
}

export type OverviewFollowUpCiter = {
  id: string
  // As the `state` of its work item; an abandoned one resumes nothing.
  state: 'draft' | 'signed' | 'blocked' | 'ready' | 'in-progress' | 'done' | 'delivered'
  branches: string[]
}

// Inconsistencies among the work items (FEAT-89).
export type ProblemsSection = {
  duplicates: DuplicateProblem[]
  stale: StaleProblem[]
  bypasses: BypassProblem[]
  epicPlans: EpicPlanProblem[]
  staleDays: number
  warnings: ProblemsWarning[]
}

// An inconsistency between the plan of an EPIC not closed and its children. `orders`: the orders of
// the lots citing `workItem` (an order is repeated when a lot cites it several times); `parents`: the parents of `workItem` (none of them the EPIC);
// `problems`: those of an invalid plan.
export type EpicPlanProblem =
  | { epic: string; code: 'invalid-plan'; problems: EpicPlanLotProblem[] }
  | { epic: string; code: 'unknown-work-item' | 'cited-twice'; workItem: string; orders: number[] }
  | { epic: string; code: 'other-parent'; workItem: string; orders: number[]; parents: string[] }
  | { epic: string; code: 'not-in-plan'; workItem: string }

// A problem of an invalid plan (`order`: null when it is not about a lot).
export type EpicPlanLotProblem = {
  code: 'several-tables' | 'empty-table' | 'invalid-order' | 'duplicate-order' | 'cell-count' | 'malformed-cell'
  order: number | null
  workItems: string[]
}

// A signed work item judged on the last commit of its branch (`lastCommitAt`, ISO 8601; `stale`: more
// than `staleDays` days old), or whose branch exists neither locally nor remotely.
export type StaleProblem =
  | { id: string; lastCommitAt: string; stale: boolean }
  | { id: string; code: 'branch-not-found' }

// The bypass of a worktree (`worktree`: its path relative to the root of the documents repository,
// `.` for the main worktree of a project, `../…` in a companion). `checkedOut`: the branch checked out
// in the worktree (null: detached HEAD); `workItems`: the work items whose `branch:` names `branch`;
// `forgotten`: null when active. A file that is not a JSON object with `branch`, `reason` and `at` is
// `unreadable`.
export type BypassProblem =
  | {
      worktree: string
      branch: string
      reason: string
      at: string
      checkedOut: string | null
      workItems: string[]
      forgotten: null | 'branch-not-found' | 'work-item-closed'
    }
  | { worktree: string; code: 'unreadable' }

export type ProblemsWarning =
  | { code: 'invalid-stale-days'; value: unknown }
  | { code: 'invalid-history-days'; value: unknown }
  | { code: 'no-reference-branch' }
  | { code: 'worktree-other-volume' }
  // The plan of `epic` is not checked: the base it takes, declared by `key`, cannot be read. `remotes`: with
  // `remote-unchosen` only.
  | { code: 'epic-base-unavailable'; epic: string; key: 'branchBase' | 'branch_base'; value: unknown; reason: 'base-invalid' | 'remote-unchosen' | 'base-missing'; remote: string | null; remotes?: string[] }

// `locations`: the trees where the duplicate occurs (null: the current tree, else a branch).
export type DuplicateProblem =
  | { kind: 'same-tree'; id: string; directories: string[]; locations: (string | null)[] }
  | { kind: 'number'; number: number; workItems: DuplicateWorkItem[] }
  | { kind: 'branch'; id: string; branches: string[] }

export type DuplicateWorkItem = {
  id: string
  versions: DuplicateVersion[]
}

export type DuplicateVersion = {
  location: string | null
  directory: string
}

// The actions of the last `historyDays` days (FEAT-90; 90, replaced by `historyDays` of the configuration),
// judged on the commit date, between `since` and `until` (`generatedAt`). `workItems`: those with an action in
// the window, the most recently active first. `unattachedCommits`: commits of the window shown nowhere else,
// the most recent first. `incomplete`: commits are missing from the history. `mergesUnavailable`: why the
// merges cannot be read, null when they can.
export type HistorySection = {
  historyDays: number
  since: string
  until: string
  incomplete: boolean
  mergesUnavailable: 'no-reference-branch' | null
  unattachedCommits: UnattachedCommit[]
  workItems: HistoryWorkItem[]
  unattachedBypasses: HistoryBypass[]
}

// Most recent first in each list.
export type HistoryWorkItem = {
  id: string
  decisions: HistoryDecision[]
  bypasses: HistoryBypass[]
  commits: HistoryCommit[]
}

// `hash`: full; `repository`: the repository that holds the commit; `author`: a mail address of a
// common form is reduced to what comes before its « @ », one of an unusual form is kept as it is.
export type HistoryCommit = {
  repository: 'project' | 'companion'
  hash: string
  committedAt: string
  author: string
  subject: string
}

// A commit without a work item. `kind`: the reservation of the number of an ADR, or of a work item that is
// not known (that of a known one is in its `commits`), a commit with several parents, or any other one.
export type UnattachedCommit = HistoryCommit & {
  kind: 'adr-reservation' | 'work-item-reservation' | 'merge' | 'other'
}

// A human decision. `date`: a day (YYYY-MM-DD) as written in the document, or the full `committedAt`
// of `commit`, which it always is when `dateFromCommit`; a merge or a closure has the latter,
// `dateFromCommit` false. `closure`: what a merge is in a companion, where it is read (ADR 0017).
export type HistoryDecision = {
  kind: 'signature' | 'verdict' | 'merge' | 'closure'
  date: string
  dateFromCommit: boolean
  signedBy?: string
  verdict?: string
  commit: HistoryCommit
}

// A commit of the project whose message has lines `Atelier-Bypass: <reason>`: `reasons`, each one once, in
// the order of the message. It is shown under each work item it is attached to, and never among their `commits`.
export type HistoryBypass = {
  commit: HistoryCommit
  reasons: string[]
}

export type Unavailable = {
  section: string
  reason: string
}
