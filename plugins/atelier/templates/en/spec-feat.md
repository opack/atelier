---
id: {{ID}}
type: FEAT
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

## 1. Context
<!-- Why now? Who is affected? What problem (not the solution)?
Questions if missing: what user problem, observed where? What happens if nothing is done? -->

## 2. Description
<!-- Expected behavior, from the user's point of view. State explicitly what is out of scope.
Questions if missing: what is out of scope? What is the smallest useful version? -->

## 3. Technical notes
<!-- Constraints, dependencies; files only if they bound the scope, their list goes in plan.md. Optional. -->

## 4. Open questions
<!-- Questions to settle before or during design. Answers go in decisions.md. Optional. -->

## 5. Acceptance criteria
<!-- Format: - [ ] AC-1 : Given …, when …, then …
Each one verifiable: by an automated test, or by the observable means that the spec names (review, CI, deployment, measurement). Consider edge cases: empty, duplicate, offline, unauthorized user, large volume.
Questions if missing: can each criterion become a test, or be verified by an observable means that the spec names? What happens if the list is empty, very large, if the user lacks the permission, if the network drops? -->

## 6. Non-functional
<!-- One line each, or “N/A” + reason.
Questions if missing: who can read / write what, and where is authorization checked on the server side? What realistic volume? How is it used with a keyboard and a screen reader? -->
- Security / authorization :
- Performance :
- Accessibility :
- Personal data :
- Compatibility :

## 7. Test data
<!-- Datasets, accounts, cases to reproduce. Optional. -->

## Amendments
<!-- After signature: one dated entry per change to the spec (date, what, why). A review point is cited there in one line that stands on its own: “SDn accepted: the threshold warns without blocking”. -->
