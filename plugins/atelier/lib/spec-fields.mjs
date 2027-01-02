// Fields of the spec header: those written only by the atelier command, and the closed list of those atelier
// knows. Pure functions: no access to the disk, git or the environment.

import { BRANCH_BASE_FIELD, EPIC_DELIVERY_FIELD } from './integration.mjs'
import { RELATION_FIELDS } from './relations.mjs'

// Header fields of the traces of the reviewers' passes (see review-traces.mjs).
export const REVIEW_TRACE_FIELDS = ['spec_reviewed_at', 'tests_reviewed_at', 'overfit_checked_at', 'adrs_reviewed']

// Header fields written only by the atelier command (sign, set-status, freeze-tests, reopen-tests,
// set-reviewed, check-plan, set-tdd, set-supervision, use, record-review, record-delivery).
export const COMMAND_SPEC_FIELDS = ['status', 'signed_by', 'signed_at', 'done_at', 'tests_commit', 'reviewed_commit', 'reviewed_companion_commit', 'slice', 'slice_base', 'last_slice', 'slice_tdd', 'slice_supervision', 'branch', 'delivered_at', ...REVIEW_TRACE_FIELDS]

// `source` and `notion` are written by /atelier:new.
const KNOWN_FIELDS = new Set([...COMMAND_SPEC_FIELDS, 'id', 'type', 'title', 'created_at', 'source', 'notion', 'language', EPIC_DELIVERY_FIELD, BRANCH_BASE_FIELD, ...Object.values(RELATION_FIELDS)])

const UPDATES_PAGE_URL = 'https://opack.github.io/atelier/reference/mises-a-jour'

export const isKnownField = (key) => KNOWN_FIELDS.has(key)

// The header keys atelier does not know, empty ones included, whatever the status.
export const unknownFields = (data) => Object.keys(data).filter((key) => !isKnownField(key))

export const unknownFieldText = (key) => `clé d’en-tête inconnue « ${key} » (voir ${UPDATES_PAGE_URL}).`
