// Fields of the spec header: those written only by the atelier command, and the closed list of those atelier
// knows. Pure functions: no access to the disk, git or the environment.

import { INTEGRATION_FIELD } from './integration.mjs'
import { CLOSED_STATUSES, RELATION_FIELDS } from './relations.mjs'

// Header fields of the traces of the reviewers' passes (see review-traces.mjs).
export const REVIEW_TRACE_FIELDS = ['spec_reviewed_at', 'tests_reviewed_at', 'overfit_checked_at', 'adrs_reviewed']

// Header fields written only by the atelier command (sign, set-status, freeze-tests, reopen-tests,
// set-reviewed, check-plan, set-tdd, set-supervision, use, record-review, record-delivery).
export const COMMAND_SPEC_FIELDS = ['status', 'signed_by', 'signed_at', 'done_at', 'tests_commit', 'reviewed_commit', 'reviewed_companion_commit', 'slice', 'slice_base', 'last_slice', 'slice_tdd', 'slice_supervision', 'branch', 'delivered_at', ...REVIEW_TRACE_FIELDS]

// `source` and `notion` are written by /atelier:new.
const KNOWN_FIELDS = new Set([...COMMAND_SPEC_FIELDS, 'id', 'type', 'title', 'created_at', 'source', 'notion', 'language', INTEGRATION_FIELD, ...Object.values(RELATION_FIELDS)])

const UPDATES_PAGE_URL = 'https://opack.github.io/atelier/reference/mises-a-jour'

// One problem per header key atelier does not know; none for a closed work item, whose keys are not read.
export function unknownFieldProblems(data) {
  if (CLOSED_STATUSES.includes(data.status)) {
    return []
  }
  return Object.keys(data)
    .filter((key) => !KNOWN_FIELDS.has(key))
    .map((key) => `En-tête : clé « ${key} » inconnue d’atelier. Retire-la, par amendement si la spec est signée (voir ${UPDATES_PAGE_URL}).`)
}

// Told apart by the address of the updates page, which only these problems give.
export const isUnknownFieldProblem = (problem) => problem.includes(UPDATES_PAGE_URL)
