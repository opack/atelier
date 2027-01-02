## Process (atelier)
- Every change goes through a work item : `docs/work-items/<ID>-<slug>/`, branch `<type>/<ID>-<slug>` (recommended convention : atelier no longer reads the branch name, the active work item is designated with `/atelier:use <ID>`).
- No code or test change until `spec.md` has `status: signed` and its plan is accepted (`/atelier:plan`).
- Before declaring a task done : checks of `.claude/atelier.json` green.
- Commits : `<prefix>(<scope>): [<ID>] <description>`; PR title : `[<ID>] <title>`.
- Decision made during a work item : a dated entry in `decisions.md`.
- Project-scope decision : a proposed ADR (`adr/` folder of the work item, line `- Scope : project, ADR NNNN` in `decisions.md`), accepted by the user through `/atelier:adr` (it then moves to `docs/adr/`); comply with the ADRs in force (`atelier adr list`).
- Topic covering several deliverables : an EPIC first (`/atelier:new`), then work items attached by `rel_parent`; the other links are declared in the spec header (`rel_depends_on`, `rel_origin`, `rel_replaces`).
- Standing authorization, cloud sessions included, except in companion mode : push the branch of a work item (the one declared by `branch:` in its spec) without asking. It covers neither a protected branch (default branch or declared base), nor a force push, nor the deletion of a remote branch.
