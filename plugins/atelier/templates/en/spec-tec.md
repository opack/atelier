---
id: {{ID}}
type: TEC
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

<!-- Technical work item without direct user impact: CI, tooling, dependencies, configuration, security, infra, migration.
Small task (ESLint rule, version bump): only sections 1, 2 and 5 are required. -->

## 1. What
<!-- The technical change, in one or two sentences. -->

## 2. Why
<!-- The trigger: risk, deprecation, deadline, recurring pain, vulnerability. What happens if nothing is done. -->

## 3. Scope
<!-- Services, environments involved; files only if they bound the scope, their list goes in plan.md. Out of scope. Optional for a small task. -->

## 4. Indirect impacts
<!-- Any visible behavior nonetheless? Data, deployment, costs, other developers. Optional for a small task.
Question if missing: what could still change for the user? -->

## 5. Verification
<!-- How is it proven to work: green CI, security rules test, deployment to an environment, before / after measurement.
A test of a behavior that is kept is lasting and stays; a test that only proves this work item (migration, removed form) and cannot be rewritten as an invariant is a one-off proof, removed before the review of the last slice that delivers code: name it in the plan, or without a plan in “One-off proofs”.
Format: - AC-1 : Given …, when …, then … -->

## 6. Rollback
<!-- How to undo it if it breaks in production. Optional for a small task. -->

## One-off proofs
<!-- Read only without a plan (a plan with a “Slices” section replaces it). Same format as in the plan, without the slices; “None.” if there are none. A proof names one test, never a group (describe).
- <what it proves> : `file › name` -->

## Amendments
<!-- After signature: one dated entry per change to the spec. A review point is cited there in one line that stands on its own: “SDn accepted: the threshold warns without blocking”. -->
