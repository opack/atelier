---
id: {{ID}}
type: REF
title: {{TITLE}}
language: en
status: draft
tdd:                 # yes | no: human decision, required before signature
supervision:         # full | light | minimal: empty = project default (full), set at signature
branch:              # filled in by `atelier use`, do not edit by hand
created_at: {{DATE}}
signed_by:
signed_at:
---

# {{ID}} {{TITLE}}

<!-- Golden rule: behavior does not change. If it changes, it is a FEAT or a FIX. -->

## 1. Scope
<!-- Modules, layers involved; files only if they bound the scope, their list goes in plan.md. State explicitly what is out of scope. -->

## 2. Why now
<!-- The pain, measurable if possible: recurring bugs, lost time, duplication, blocked feature.
Question if missing: what concrete benefit, and by when? -->

## 3. Current state → target state
<!-- What exists, what is wanted. -->

## 4. Non-regression proof
<!-- Existing tests that cover the area; characterization tests to add BEFORE touching the code; remaining manual checks.
A characterization test of a behavior that is kept is lasting and stays; a test that freezes the exact values from before the REF is a one-off proof, removed before the review of the last slice that delivers code: name it in the plan, or without a plan in “One-off proofs”.
Question if missing: would the current tests detect a regression here? -->

## 5. Strategy
<!-- Small, reversible steps, each mergeable on its own.
Question if missing: can it be split so that each step is mergeable on its own? -->

## 6. Risks
<!-- What can break, impact on data, performance, migration. Optional. -->

## 7. Completion criterion
<!-- When to stop? What is deliberately left as is?
Format: - AC-1 : Given …, when …, then … -->

## One-off proofs
<!-- Read only without a plan (a plan with a “Slices” section replaces it). Same format as in the plan, without the slices; “None.” if there are none. A proof names one test, never a group (describe).
- <what it proves> : `file › name` -->

## Amendments
<!-- After signature: one dated entry per change to the spec. A review point is cited there in one line that stands on its own: “SDn accepted: the threshold warns without blocking”. -->
