# Report : {{ID}} {{TITLE}}

<!-- Written at closing. Readable on its own, without carrying the detail: a piece of information is written in one place only, the report refers to it in one line that says what it is about and what was decided.
For a FIX: sections 1, 2, 4, 6 and 7 are enough, plus the actual cause. -->

## 1. Summary
<!-- 3 lines: what was done, for whom, final state. -->

## 2. Delivered vs specified
| Criterion | Status | Test |
|---|---|---|

<!-- Deviations from the spec, and why. Document reported too long by `atelier commit-docs`, report included, that cannot be shortened: one line each, “<document> : <words> words for <limit>, because …”. -->
<!-- Removed one-off proof (nothing to write otherwise): one line each, from the trace in decisions.md: `file › name`, what it proved, commit where it was present, result of the last run, `PR : <link>` (in a companion, the `Client PR` line under the title) or “no PR at closing”: nothing then guarantees that the commit survives. -->

## 3. Technical choices
<!-- Only the choices useful to the next reader, one reference line each: “<what was chosen> (decisions.md, YYYY-MM-DD)” or “ADR NNNN : title”. Reasons and discarded options stay in decisions.md. -->

## 4. Main code elements
<!-- Entry points, modules / components / functions created or modified, with their role. What a newcomer should read first. -->

## 5. Accepted debt
<!-- Accepted limits and shortcuts: nothing to do. One-off housekeeping (branch to delete) is done before closing and the version bump is done by the closing itself: neither debt nor follow-up. -->

## 6. Follow-ups
<!-- Work or checks to do later: one bullet `- F1 : …` per follow-up, numbered F1, F2… without gaps. “None.” if there are none.
- F1 : description of the follow-up.
- F2 : a follow-up already handled.
  - done on YYYY-MM-DD : by what (work item, commit).
- F3 : a dismissed follow-up.
  - dismissed on YYYY-MM-DD : why.
A follow-up is closed by a `done on` or `dismissed on` sub-item, or automatically when a done work item declares `rel_origin: <ID>/Fn`. After closing, a follow-up is neither renumbered nor deleted: it is closed from `/atelier:follow-ups`, with a dated sub-item, in a document commit under the name of the originating work item, description `close <ID>/Fn` (`docs(work-items): [<ID>] close <ID>/Fn` with the default convention), on the branch being worked on. -->

## 7. Review verdict
<!-- Points and resolutions stay in review.md. Cite, in one line each, only those accepted as exceptions, dismissed or that amended the spec: “RDn dismissed: what it is about, why”. A postponed point appears only in “Follow-ups”.
The three lines below stay empty until the user's verdict. -->
Points and resolutions : `review.md`.

- Verdict :
- Validated by :
- Date :
