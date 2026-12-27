---
id: {{ID}}
type: FIX
title: {{TITLE}}
language: en
status: draft
tdd:                 # yes | no: human decision, required before signature
supervision:         # full | light | minimal: empty = project default (full), set at signature
branch:              # filled in by `atelier use`, do not edit by hand
created_at: {{DATE}}
source:
signed_by:
signed_at:
---

# {{ID}} {{TITLE}}

## 1. Problem
<!-- Observed, expected, impact (who, how many, severity), source (Sentry link / issue, release, platform). -->
- Observed :
- Expected :
- Impact :
- Source :

## 2. Reproduction
<!-- Steps, environment, data, account. Reproduced locally: yes / no (if no: how will the fix be proven?).
Question if missing: can it be reproduced? If not, what signal will prove it is fixed? -->

## 3. Probable cause
<!-- Hypothesis WITH its evidence (line of code, trace, breadcrumb). Confidence: high / medium / low.
Question if missing: what proves the cause, beyond intuition? -->

## 4. Proposed solution
<!-- Fix the cause, not the symptom (otherwise say so and why). Files touched: their list goes in plan.md.
Questions if missing: is the cause or the symptom being fixed? Does already corrupted data need to be repaired? -->

## 5. Non-regression criterion
<!-- Format: - [ ] AC-1 : Given …, when …, then … (the test fails before the fix). -->

## 6. Additional notes
<!-- Out of scope, temporary workaround, user communication, other places where this pattern exists. Optional. -->

## Amendments
<!-- After signature: one dated entry per change to the spec. A review point is cited there in one line that stands on its own: “SDn accepted: the threshold warns without blocking”. -->
