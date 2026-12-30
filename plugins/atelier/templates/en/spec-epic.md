---
id: {{ID}}
type: EPIC
title: {{TITLE}}
language: en
status: draft
tdd: no              # an EPIC implements nothing: always no
branch:              # filled in by `atelier use`, do not edit by hand
epic_delivery:       # whole | by_lot (empty: by_lot): whole delivers the EPIC at once through an integration branch; children start from the EPIC branch and are merged into it by merge commit, overall review before a single merge into the default branch; frozen at signature
created_at: {{DATE}}
signed_by:
signed_at:
---

# {{ID}} {{TITLE}}

<!-- Organizing work item: it implements nothing, it defines a broader body of work that other work items carry out
(attached by `rel_parent: {{ID}}` in their header). Steps: spec → signature → plan (breakdown) → child work items → closing.
Closing is possible when all children are closed and at least one of them is done; otherwise the EPIC is abandoned. -->

## 1. Vision
<!-- What will exist once the EPIC is delivered, from the user's point of view.
Questions if missing: who uses it, to do what? What shows that it is finished? -->

## 2. Why
<!-- The problem, the need, what is at stake. What happens if nothing is done. Why a set of work items rather than a single one. -->

## 3. Global acceptance criteria
<!-- What the whole must allow, verifiable once the child work items are delivered.
Format: - AC-1 : Given …, when …, then … -->

## 4. Ground rules
<!-- The rules shared by the child work items: functional choices (vocabulary, user journeys, business rules) and technical ones
(architecture, conventions, constraints). What is not set here is decided in each child. -->

## 5. Out of scope
<!-- What the EPIC does not cover, even though it might be expected there. -->

## Amendments
<!-- After signature: one dated entry per change to the spec. A review point is cited there in one line that stands on its own: “SDn accepted: the threshold warns without blocking”. -->
