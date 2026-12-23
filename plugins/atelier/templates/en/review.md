# Review : {{ID}} {{TITLE}}

<!-- Written by /atelier:review: one section per review (reviewer pass), the most recent last.
Scope: “slice N” (diff of the slice), “work item” (cross-cutting review after the last slice, and review of a single-slice work item: `## Review 1 : work item : …`) or “overall” (overall review of an EPIC with an integration branch); `atelier set-reviewed` requires a section of the current scope and refuses a `## Review …` title without a readable scope. Reviewed commit: the `head` of `atelier status --json`. Reviews of the same scope are numbered (`## Review 1 : slice 1 : …`, `## Review 2 : slice 1 : …`); a review 2 or later (rerun) adds under the base a line `- Fixes since review <n> : <commits>`.
Points: RB1, RB2… (blocking) and RD1, RD2… (to discuss), numbered continuously across the whole work item; next numbers from `atelier review-ids`. “Point” cell: `RB2. Title`; a point still open and carried over to a later review: `RB2 (carried over). Title`; a point whose severity changes: `RB4 (ex-RD3). Title`. No point: `None`.
Resolution of a point, the cell starts with one of these keywords: fixed (commit), test added, spec amended, accepted exception (by whom, why), dismissed (why), postponed (another work item, follow-up `Fn` of the “Follow-ups” section of the report, or `postponed (slice N)`), reclassified (`reclassified (RB4)`), not applicable. An empty cell or one without a keyword leaves the point open: `atelier set-reviewed` and `atelier close-check` then refuse.
Information: reviewer remarks with nothing to decide, without identifier; they are written as free text under the tables, never in a table. -->

## Review 1 : slice 1 : {{DATE}}
- Reviewed commit :
- Base :

### Blocking
| Point | File | Resolution |
|---|---|---|

### To discuss
| Point | File | Resolution |
|---|---|---|

- Information :
- Review summary :
