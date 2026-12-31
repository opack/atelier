---
id: {{ID}}
type: SPIKE
title: {{TITLE}}
language: en
status: draft
tdd: no              # no by default for a SPIKE; yes remains possible (full process: slices, test freeze, reviews)
supervision:         # full | light | minimal: empty = project default (full), set at signature
branch:              # filled in by `atelier use`, do not edit by hand
created_at: {{DATE}}
signed_by:
signed_at:
---

# {{ID}} {{TITLE}}

<!-- Time-boxed exploration. The code produced is throwaway: it is never merged, the work item is (spec, report, decisions.md, ADR). The deliverable is an answer. -->
<!-- Before closing, `/atelier:close` removes the code and tests from the branch. -->

## 1. Question to answer
<!-- A single question, answerable by yes / no or by a choice between options. -->

## 2. Why
<!-- What decision is waiting for this answer? -->

## 3. Budget
<!-- Maximum time. Beyond it, stop and write down what is known. -->

## 4. What counts as an answer
<!-- Criteria to decide between options (measured performance, feasibility, cost, complexity). -->

## 5. Options to explore
<!-- Options considered. Optional. -->

## Amendments
<!-- After signature: one dated entry per change to the spec. A review point is cited there in one line that stands on its own: “SDn accepted: the threshold warns without blocking”. -->
