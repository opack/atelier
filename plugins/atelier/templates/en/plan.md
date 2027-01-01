# Plan : {{ID}} {{TITLE}}

## Approach
<!-- 2 to 5 lines: the chosen solution. Discarded options and reasons go in decisions.md. -->

## Files and layers touched
<!-- - path : role of the change -->

## Slices
<!-- One “### N. <title>” subsection per slice, in order, a table of configuration right under its title, then free text.
Each slice: deliverable on its own, reviewable in under 15 minutes; tests, build and review are done per slice.
A slice keeps its number; only upcoming slices are removed from the plan.
Fields: “ACs covered” (if the slice covers any), “TDD” (yes or no, always), “Supervision” (full, light or minimal, in lower case, always), “Deliverable” (no code), “Agent `<name>`” (optional: `<model>` / `<effort>`, or one of the two; subagents: implementer, overfit-checker, reviewer, test-writer, test-reviewer).
“Detail” is free; it carries the reason of a slice that delivers code without TDD (“TDD” row) and the reason of a level that departs from the desired one (“Supervision” row).
A slice with nothing to test (doc, site, version) declares “TDD : no”; “TDD : yes” requires at least one AC.
A slice that only delivers documents of the work item folder (log, proposed ADR…) carries “Deliverable : no code” (necessarily “TDD : no”).
The optional “Review of the work item” subsection configures the final review and only takes “Agent” fields.

### 1. <slice>

| Field            | Value           | Detail            |
|------------------|-----------------|-------------------|
| ACs covered      | AC-1, AC-2      |                   |
| TDD              | yes             |                   |
| Supervision      | full            |                   |
| Agent `reviewer` | `opus` / `high` | <why this choice> |

<free text>

### 2. <slice>

| Field       | Value   | Detail   |
|-------------|---------|----------|
| ACs covered | AC-3    |          |
| TDD         | no      | <reason> |
| Supervision | light   | <reason> |
| Deliverable | no code |          |

### Review of the work item

| Field            | Value   | Detail            |
|------------------|---------|-------------------|
| Agent `reviewer` | `fable` | <why this choice> |
-->

## One-off proofs
<!-- Tests that only validate this work item (migration, renaming, removed form, values from before a REF) and cannot be rewritten as a lasting invariant: removed from the suite before the review of the last slice that delivers code. “None.” if there are none. A proof names one test, never a group (describe).
- <what it proves> : `file › name` — written in slice N, removed in slice M -->

## Risks and caveats
<!-- - risk : mitigation -->
