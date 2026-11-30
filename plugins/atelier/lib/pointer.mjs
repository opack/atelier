// Active work item: the pointer of the working copy, then the `branch:` header of the specs.
// Pure functions: no access to the disk, git or the environment.

import { specStatus } from './common.mjs'
import { hasIntegrationBranch, isEpicHeader } from './integration.mjs'
import { CLOSED_STATUSES } from './relations.mjs'

// ---------- Pointer content ----------

// Problem of a readable pointer whose invalid entries only are dropped (the valid ones are kept).
export const INVALID_ENTRIES = 'entrées invalides'

// Entries of the pointer (`{ "<branch>": "<ID>" }`) from its text. Unreadable content (invalid
// JSON, not an object) gives no entry and a problem; a value that is not a non-empty string is
// dropped and reported as the problem INVALID_ENTRIES, the valid entries are kept.
// Returns { entries, problem }.
export function parsePointer(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    return { entries: {}, problem: 'JSON invalide' }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return { entries: {}, problem: 'contenu inattendu' }
  }
  const entries = {}
  let problem = null
  for (const [branch, id] of Object.entries(data)) {
    if (typeof id === 'string' && id) {
      entries[branch] = id
    } else {
      problem = INVALID_ENTRIES
    }
  }
  return { entries, problem }
}

// ---------- Messages ----------

// The single message "no active work item", shared by the write guard, the commands and the session
// start. With several candidates (work items declaring the branch) it names them; else it proposes
// to open a work item or to attach an existing one.
export function noActiveWorkItemMessage(candidates = []) {
  if (candidates.length >= 2) {
    return `Aucun chantier actif sur cette branche : ${candidates.join(', ')} la déclarent tous. Choisis celui à poursuivre avec /atelier:use <ID> (par exemple /atelier:use ${candidates[0]}).`
  }
  return 'Aucun chantier actif sur cette branche. Ouvre un chantier avec /atelier:new, ou rattache un chantier existant avec /atelier:use <ID>.'
}

// Ids of the non-closed work items of the tree declaring no `branch:`, which `/atelier:use` can
// attach. `headers` as [{ id, data }]. EPICs without integration branch are left out.
export function unattachedWorkItems(headers) {
  return headers
    .filter((header) => !header.data?.branch && !isClosed(header) && isLedOnABranch(header))
    .map((header) => header.id)
}

// ---------- Resolution ----------

function isClosed(header) {
  return CLOSED_STATUSES.includes(specStatus({ data: header.data }))
}

// An EPIC without integration branch is not led on any branch: never a candidate of the fallback.
function isLedOnABranch(header) {
  return !isEpicHeader(header.data) || hasIntegrationBranch(header.data)
}

// Resolves the active work item of `branch`. `entries` come from parsePointer; `headers` are the
// specs of the current tree, as [{ id, data }]. A detached HEAD has no active work item.
// Order: usable pointer entry, unique non-closed work item declaring the branch, closed work item
// designated by the pointer, nothing. Returns { id, source, candidates }: `source` is 'pointer',
// 'header' or null; `candidates` are the non-closed work items declaring the branch, only when the
// fallback finds several (else []).
export function resolveActiveWorkItem({ branch, entries = {}, headers = [] }) {
  if (!branch || branch === 'HEAD') {
    return { id: null, source: null, candidates: [] }
  }
  const designated = headers.find((header) => header.id === entries[branch])
  if (designated && !isClosed(designated)) {
    return { id: designated.id, source: 'pointer', candidates: [] }
  }
  const found = headers
    .filter((header) => header.data?.branch === branch && !isClosed(header) && isLedOnABranch(header))
    .map((header) => header.id)
  if (found.length === 1) {
    return { id: found[0], source: 'header', candidates: [] }
  }
  const candidates = found.length > 1 ? found : []
  if (designated) {
    return { id: designated.id, source: 'pointer', candidates }
  }
  return { id: null, source: null, candidates }
}
