# Plan : {{ID}} {{TITLE}}

## Approach
<!-- 2 to 5 lines: the chosen solution and why this one rather than another. -->

## Files and layers touched
<!-- - path : role of the change -->

## Slices
<!-- One top-level numbered entry per slice, in order: atelier reads the number of slices from them.
Each slice: deliverable on its own, reviewable in under 15 minutes; tests, build and review are done per slice.
A slice keeps its number; only upcoming slices are removed from the plan.
Each slice declares its TDD: a slice with nothing to test (doc, site, version) declares “TDD : no”; “TDD : yes” requires at least one AC.
Each slice declares its supervision: “full”, “light” or “minimal”, followed by a reason in parentheses when needed.
1. <slice> — ACs covered : AC-1, AC-2 — TDD : yes|no — Supervision : full|light|minimal
In minimal supervision, a slice without TDD of a “tdd: yes” work item carries its reason: “TDD : no (reason)”.
A slice that only delivers documents of the work item folder (log, proposed ADR…) ends with “— no code deliverable” (necessarily “TDD : no”):
2. <slice> — ACs covered : AC-3 — TDD : no — Supervision : full — no code deliverable -->

## One-off proofs
<!-- Tests that only validate this work item (migration, renaming, removed form, values from before a REF) and cannot be rewritten as a lasting invariant: removed from the suite before the review of the last slice that delivers code. “None.” if there are none. A proof names one test, never a group (describe).
- <what it proves> : `file › name` — written in slice N, removed in slice M -->

## Risks and caveats
<!-- - risk : mitigation -->
