# Report : {{ID}} {{TITLE}}

<!-- Written at closing, from the spec, the decision log, the diff and review.md. Must be readable on its own.
For a FIX: sections 1, 2, 4, 7 and 8 are enough, plus the actual cause. -->

## 1. Summary
<!-- 3 lines: what was done, for whom, final state. -->

## 2. Delivered vs specified
| Criterion | Status | Test |
|---|---|---|

<!-- Deviations from the spec, and why. -->
<!-- Work item that had a one-off proof (nothing to write otherwise): one line per removed proof, from the trace in decisions.md: `file › name`, what it proved, commit where it was present, result of the last run. Then the PR that keeps this commit (`PR : <link>`; in a companion, the `PR du client` line under the title); without a PR, write “no PR at closing”: nothing guarantees that the commit survives. -->

## 3. Technical choices
<!-- Choices specific to the work item, one line each. A project-scope decision is not written here: refer to its ADR by number (“ADR NNNN : title”). -->

## 4. Main code elements
<!-- Entry points, modules / components / functions created or modified, with their role. What a newcomer should read first. -->

## 5. Discarded approaches
<!-- What was considered or tried then abandoned, and why. -->

## 6. Accepted debt
<!-- Accepted limits and shortcuts: nothing to do. One-off housekeeping (branch to delete) is done before closing and the version bump is done by the closing itself: neither debt nor follow-up. -->

## 7. Follow-ups
<!-- Work or checks to do later: one bullet `- F1 : …` per follow-up, numbered F1, F2… without gaps. “None.” if there are none.
- F1 : description of the follow-up.
- F2 : a follow-up already handled.
  - done on YYYY-MM-DD : by what (work item, commit).
- F3 : a dismissed follow-up.
  - dismissed on YYYY-MM-DD : why.
A follow-up is closed by a `done on` or `dismissed on` sub-item, or automatically when a done work item declares `rel_origin: <ID>/Fn`. After closing, a follow-up is neither renumbered nor deleted: it is closed from `/atelier:follow-ups`, with a dated sub-item, in a document commit under the name of the originating work item, description `close <ID>/Fn` (`docs(work-items): [<ID>] close <ID>/Fn` with the default convention), on the branch being worked on. -->

## 8. Review verdict
<!-- Taken from review.md: slice reviews and work item reviews, then one point per identifier (RB1, RD1…) with its final resolution, accepted exceptions included. -->
| Point | Resolution |
|---|---|

- Verdict :
- Validated by :
- Date :
