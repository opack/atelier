// Verdict on a local branch and result of `atelier branches --json` (schemaVersion: 2).

export type BranchVerdict = 'deletable' | 'manual' | 'kept';

export type BranchReasonCode =
  | 'reference-branch'
  /** Default branch, or a base that the project or a work item declares (ADR 0085). */
  | 'protected-branch'
  | 'current-branch'
  | 'worktree'
  | 'worktree-prunable'
  | 'ambiguous-work-item'
  | 'no-work-item-contained'
  | 'no-work-item'
  /** No proof possible: the delivery branch is unknown (base gone, or unreadable EPIC or work item spec). */
  | 'base-not-found'
  | 'work-item-absent'
  | 'work-item-abandoned'
  | 'work-item-open'
  /** No proof possible: the merge commit or the common base is not found. */
  | 'history-incomplete'
  | 'content-differs'
  /** Behind its remote branch, which carries the delivered content (ADR 0029). */
  | 'delivered-upstream'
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

export interface BranchUpstream {
  /** Remote-tracking branch, e.g. `origin/feat/FEAT-1-x`. */
  name: string;
  /** The remote branch no longer exists. */
  gone: boolean;
  /** Commits not pushed; null when the remote branch is gone. */
  ahead: number | null;
}

export interface BranchWorkItem {
  id: string;
  /**
   * Status on the branch where the work item is delivered (`draft` when the spec states none); null when absent
   * there, or when that branch is unknown.
   */
  status: string | null;
}

export interface BranchEntry {
  name: string;
  /** Work item of the branch; null when there is none or when it is ambiguous. */
  workItem: BranchWorkItem | null;
  verdict: BranchVerdict;
  reason: BranchReasonCode;
  /** Reason in French. */
  text: string;
  /** Null when the branch has no upstream configured. */
  upstream: BranchUpstream | null;
  /** With `--delete` only: the local branch was deleted. */
  deleted?: boolean;
  /** With `--delete` only: git's error when it refused the deletion, null otherwise. */
  error?: string | null;
  /** With `--delete` only: short hash the branch pointed to when it was deleted (to restore it by `git branch <name> <commit>`), null otherwise. */
  commit?: string | null;
}

export interface BranchesUnavailable {
  reason: 'no-reference' | 'companion';
  /** Explanation in French. */
  text: string;
}

/**
 * Output of `atelier branches --json`; exit code 1 when `unavailable` is set, or with `--delete`
 * when a name is refused or a deletion fails.
 */
export interface BranchesResult {
  schemaVersion: 2;
  /** Base of the project (`branchBase`, else the default branch); null only when unavailable. */
  referenceBranch: string | null;
  /** Remote of the reference branch; null when it is local. */
  remote: string | null;
  /** Paths of the worktrees whose folder is gone (`git worktree prune`). */
  prunableWorktrees: string[];
  /** Sorted by verdict (deletable, manual, kept), then by name; empty when unavailable. */
  branches: BranchEntry[];
  unavailable: BranchesUnavailable | null;
  /** Always present with `--delete` (empty when nothing is refused), absent without it. When non-empty, nothing is deleted and the exit code is 1. */
  refused?: BranchRefusal[];
}
