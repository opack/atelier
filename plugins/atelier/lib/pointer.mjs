// Active work item: the pointer of the working copy, then the `branch:` header of the specs.
// Pure functions: no access to the disk, git or the environment.

import { matchesAny, nonCodePaths, parseFrontMatter, specStatus } from './common.mjs'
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

// Whether HEAD is on a branch (not detached): shared by the resolution, the session start and `use`.
export function isOnBranch(branch) {
  return Boolean(branch) && branch !== 'HEAD'
}

// ---------- Messages ----------

// The single text about a detached HEAD, shared by the messages and the decision of `use`.
const DETACHED_HEAD = 'HEAD détachée (rebase ou checkout d’un commit)'

// Message of `use` when the current branch cannot be read (null): a repository without commit.
const UNKNOWN_BRANCH = 'branche courante introuvable (dépôt sans commit ?) : fais un premier commit.'

// The single message "no active work item", shared by the write guard, the commands and the session
// start. With several candidates (work items declaring the branch) it names them; else it proposes
// to open a work item or to attach an existing one.
// A detached HEAD (rebase, checkout of a commit) has no branch: `branch` is 'HEAD' or empty. An
// unknown branch (undefined or null) is not a detached HEAD.
export function noActiveWorkItemMessage(candidates = [], branch = undefined) {
  if (branch !== undefined && branch !== null && !isOnBranch(branch)) {
    return `${DETACHED_HEAD} : aucun chantier actif. Reviens sur une branche avant d’écrire du code.`
  }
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
  if (!isOnBranch(branch)) {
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

// ---------- `atelier use` ----------

// Constructor of the git action that brings the working copy onto local branch `branch` (ADR 0026: the CLI
// computes the arguments, the skill runs them). The other actions of the rule (a branch created from a remote
// one, a fast-forward) are built the same way, here, as they come.
export function switchAction(branch) {
  return ['switch', branch]
}

// The commands to run, as shown to the user: `git switch feat/x`.
export function actionsText(actions) {
  return actions.map((action) => `git ${action.join(' ')}`).join('\n')
}

// Whether the rule of the official branch applies to `atelier use`: HEAD is on a branch, the work item is not
// in a companion, and it is not an EPIC without integration branch (attached to the current branch).
// `header` is the header data of the work item (null when unknown); `companion` whether the documents live in one.
export function officialRuleApplies({ branch, companion = false, header = null }) {
  return isOnBranch(branch) && !companion && !(header && isEpicHeader(header) && !hasIntegrationBranch(header))
}

// Decides `atelier use <id>` on `branch`. `headers` are the specs of the current tree ([{ id, data }]),
// `entries` the pointer entries, `changedFiles` the modified or untracked files, `freePaths`,
// `workItemsDir`, `mode` and `ignoreCase` come from the configuration. `official` is the official branch of
// the work item (see readOfficialBranch: { kind, branch, local, candidates, header, ... }); null when the rule
// does not apply (an EPIC without integration branch, which is attached to the current branch).
// Returns { refusal } (a message), { actions } (the git commands to run first, nothing is written) or
// { attach } (the work item becomes active on the current branch; `write` says whether `branch:` is to be
// written, when it is empty), with `warnings`.
export function decideUse({ id, branch, headers = [], entries = {}, changedFiles = [], freePaths = [], workItemsDir, mode, ignoreCase = false, official = null }) {
  if (branch === null || branch === undefined) {
    return { refusal: UNKNOWN_BRANCH }
  }
  if (!isOnBranch(branch)) {
    return { refusal: `${DETACHED_HEAD} : aucun chantier ne peut être rattaché. Reviens sur une branche, puis relance la commande.` }
  }
  const target = headers.find((header) => header.id === id)
  const absent = `${id} est absent de l’arbre courant (pas de dossier de chantier avec une spec). Vérifie l’identifiant, ou change de branche si le chantier vit ailleurs.`
  if (!official && !target) {
    return { refusal: absent }
  }
  if (official && !target && !official.header) {
    return { refusal: `${id} est introuvable dans l’arbre courant et dans les branches connues : vérifie l’identifiant, ou lance « git fetch » si le chantier vit sur un autre poste.` }
  }
  // An EPIC without integration branch found only elsewhere (`official` is given, `target` is absent): it is
  // not led on a branch of its own, so no switch. (Present in the tree, the rule does not apply: see officialRuleApplies.)
  if (official && !target && !officialRuleApplies({ branch, header: official.header })) {
    return { refusal: absent }
  }
  if (target && isClosed(target)) {
    return { refusal: `${id} est clos (statut : ${specStatus({ data: target.data })}) : il ne peut plus être rattaché à une branche.` }
  }
  const write = !target?.data?.branch
  if (official) {
    if (official.kind === 'ambiguous') {
      return { refusal: `La branche officielle de ${id} est ambiguë : ${official.candidates.join(', ')} portent chacune une version qui se déclare. Fusionne l’une dans l’autre (git), ou supprime la branche périmée (/atelier:branches).` }
    }
    if (official.kind === 'diverged') {
      return { refusal: `Les versions de ${id} sur ${official.branch} et sur son suivi distant ont divergé : fusionne le suivi distant dans ${official.branch}, puis relance la commande.` }
    }
    if (official.kind === 'unfound') {
      if (!target || !write) {
        return { refusal: `La branche officielle de ${id} est introuvable (aucune version ne déclare sa propre branche).` }
      }
    } else if (official.branch !== branch) {
      if (!official.local) {
        return { refusal: `La branche officielle de ${id} (${official.branch}) n’existe pas en local : crée-la avant de relancer la commande.` }
      }
      return { actions: [switchAction(official.branch)], warnings: [] }
    }
  }
  // Never attach what the current tree does not hold (the official branch is the current one, but the
  // version lives only on its remote ref). The detailed message comes with AC-32.
  if (!target) {
    return { refusal: absent }
  }
  const active = resolveActiveWorkItem({ branch, entries, headers }).id
  const leaving = active && active !== id ? headers.find((header) => header.id === active) : null
  const left = leaving && !isClosed(leaving) ? leaving : null
  const warnings = []
  if (left) {
    const code = changedFiles.filter((file) => !matchesAny(file, nonCodePaths({ freePaths, workItemsDir, mode }), ignoreCase))
    if (code.length) {
      const shown = code.slice(0, 5).join(', ')
      const more = code.length > 5 ? ` et ${code.length - 5} autre(s)` : ''
      return { refusal: `Modifications de code non commitées (${shown}${more}) : commite-les ou mets-les de côté avant de passer de ${left.id} à ${id}.` }
    }
    if (left.data?.tests_commit && !left.data?.reviewed_commit) {
      warnings.push(`${left.id} a des tests figés mais aucune revue enregistrée : tu le quittes sur cette branche.`)
    }
  }
  return { attach: true, write, warnings }
}

// Why `branch: <branch>` would not be read back as `branch` from the spec text (null when it would):
// a `#` (comment), a trailing quote or a duplicated `branch:` line change the value read.
export function branchHeaderProblem(text, branch) {
  if (parseFrontMatter(text).data.branch === branch) {
    return null
  }
  return `le nom de la branche « ${branch} » ne se relirait pas dans « branch: » de la spec (caractère spécial ou ligne branch: en double) : rien n’a été écrit.`
}

// Text of a spec with `branch: <branch>` in its header: the existing line replaced, else a line added
// at the end of the header. The rest is kept byte for byte, line endings included (mixed LF/CRLF),
// which is why this does not use setFrontMatterValues (it rewrites every separator as LF).
// null when the spec has no header.
export function withBranchHeader(text, branch) {
  const match = text.match(/^---(\r?\n)([\s\S]*?)(\r?\n)---/)
  if (!match) {
    return null
  }
  const [whole, , header, newline] = match
  const lines = header.split(/\r?\n/)
  const index = lines.findIndex((line) => line.startsWith('branch:'))
  const updated = index >= 0 ? lines.map((line, position) => (position === index ? `branch: ${branch}` : line)) : [...lines, `branch: ${branch}`]
  const separators = header.match(/\r?\n/g) ?? []
  const joined = updated.reduce((result, line, position) => result + (position > 0 ? (separators[position - 1] ?? newline) : '') + line, '')
  return `---${match[1]}${joined}${newline}---${text.slice(whole.length)}`
}

// What to do with a spec after `atelier use`: { commit, reason }. `commit` is no (nothing to commit), yes
// (only the `branch:` header differs: commit it without asking) or ask (ask the user first). `reason`:
// untracked (HEAD does not hold the spec), unchanged, branch-only or other-lines. The caller has git judge,
// with its filters (line endings, `core.autocrlf`): `inHead` (HEAD holds the spec), `unchanged` (the file on disk
// is, once filtered, the blob of HEAD), `branchOnly` (it is, once filtered, the blob of HEAD with the `branch:`
// line of the disk written in: see `withBranchHeader`).
export function specCommitDecision({ inHead, unchanged, branchOnly }) {
  if (!inHead) return { commit: 'ask', reason: 'untracked' }
  if (unchanged) return { commit: 'no', reason: 'unchanged' }
  return branchOnly ? { commit: 'yes', reason: 'branch-only' } : { commit: 'ask', reason: 'other-lines' }
}
