// Verdict on a local branch (`atelier branches`). The `--json` contract (schemaVersion: 1) is not
// declared here yet.

export type BranchVerdict = 'deletable' | 'manual' | 'kept';

export type BranchReasonCode =
  | 'reference-branch'
  | 'default-branch'
  | 'current-branch'
  | 'worktree'
  | 'worktree-prunable'
  | 'ambiguous-work-item'
  | 'no-work-item-contained'
  | 'no-work-item'
  | 'work-item-absent'
  | 'work-item-abandoned'
  | 'work-item-open'
  | 'history-incomplete'
  | 'content-differs'
  | 'delivered';

export interface BranchJudgment {
  name: string;
  verdict: BranchVerdict;
  reason: BranchReasonCode;
  /** Reason in French. */
  text: string;
}

export interface BranchRefusal {
  name: string;
  /** Reason code of the judgment, or `unknown` for a branch that does not exist. */
  reason: BranchReasonCode | 'unknown';
  text: string;
}
