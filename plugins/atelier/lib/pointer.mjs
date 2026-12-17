// Active work item: the pointer of the working copy, then the `branch:` header of the specs.
// Pure functions: no access to the disk, git or the environment.

import { matchesAny, nonCodePaths, parseFrontMatter, specStatus } from './common.mjs'
import { hasIntegrationBranch, isEpicHeader } from './integration.mjs'
import { CLOSED_STATUSES } from './relations.mjs'
import { companionAbsentRefusal, companionDivergedRefusal } from './pointer-companion.mjs'
import { shallowAdvice, unfoundRefusal, unknownRefusal } from './pointer-fetch.mjs'

export { unknownRefusal }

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
export const DETACHED_HEAD = 'HEAD détachée (rebase ou checkout d’un commit)'

// Message of `use` when the current branch cannot be read (null): a repository without commit.
export const UNKNOWN_BRANCH = 'branche courante introuvable (dépôt sans commit ?) : fais un premier commit.'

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

// The fork of the active work item: { branch } when the `branch:` of the current tree names a branch other than
// the current one, else null (empty `branch:`, EPIC without integration branch, detached HEAD, closed work item (done, abandoned)). `header` is the
// header data of the work item in the current tree. Only the current tree is read (ADR 0050).
export function forkOf({ branch, header }) {
  const declared = header?.branch
  if (!declared || typeof declared !== 'string' || !isOnBranch(branch) || declared === branch) return null
  if (!isLedOnABranch({ data: header }) || isClosed({ data: header })) return null
  return { branch: declared }
}

// ---------- Resolution ----------

export function isClosed(header) {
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

// The action that creates local branch `branch` tracking the remote ref `remoteRef` (`r/b`) and switches to it.
export function trackAction(branch, remoteRef) {
  return ['switch', '-c', branch, '--track', remoteRef]
}

// The action that fast-forwards the current branch to `ref` (`b` or `r/b`), the official version of `use --here`.
export function fastForwardAction(ref) {
  return ['merge', '--ff-only', ref]
}

// The commands to run, as shown to the user: `git switch feat/x`.
export function actionsText(actions) {
  return actions.map((action) => `git ${action.join(' ')}`).join('\n')
}

// Whether the rule of the official branch applies to `atelier use`: HEAD is on a branch, the work item is not
// in a companion, and it is not an EPIC without integration branch (attached to the current branch).
// `header` is the header data of the work item (null when unknown); `companion` whether the documents live in one
// (the CLIs of use and move no longer pass it: they read the companion's rule by readCompanionOfficial).
export function officialRuleApplies({ branch, companion = false, header = null }) {
  return isOnBranch(branch) && !companion && !(header && isEpicHeader(header) && !hasIntegrationBranch(header))
}

// Refusal that proposes to merge the remote branch of the official branch into it.
export function mergeRefusal(reason, official) {
  const remote = official.remoteRef ?? official.ref
  return `${reason} : fusionne ${remote} dans ${official.branch}, puis relance la commande.`
}

// Refusal for an official branch that is ambiguous: the candidates are named.
export function ambiguousRefusal(id, official, shallow = false) {
  return `La branche officielle de ${id} est ambiguë : ${official.candidates.join(', ')} portent chacune une version qui se déclare. Fusionne l’une dans l’autre (git), ou supprime la branche périmée (/atelier:branches).${shallowAdvice(shallow)}`
}

// The files cited in a message: the first five, then the count of the others.
export function filesShown(files) {
  const more = files.length > 5 ? ` et ${files.length - 5} autre(s)` : ''
  return `${files.slice(0, 5).join(', ')}${more}`
}

// Refusal for a work item absent from the current tree.
export function absentRefusal(id) {
  return `${id} est absent de l’arbre courant (pas de dossier de chantier avec une spec). Vérifie l’identifiant, ou change de branche si le chantier vit ailleurs.`
}

// Refusal for versions of the work item that diverged between the official branch and its remote ref.
export function divergedRefusal(id, official, shallow = false) {
  return mergeRefusal(`Les versions de ${id} sur ${official.branch} et sur ${official.remoteRef ?? 'son suivi distant'} ont divergé`, official) + shallowAdvice(shallow)
}

// Refusal for an operation (`what`) that needs a clean tree: the files are cited.
export function cleanTreeRefusal(what, changedFiles) {
  return `${what} exige un arbre propre : fichiers modifiés ou non suivis (${filesShown(changedFiles)}). Commite-les ou mets-les de côté, puis relance la commande.`
}

// Refusal for a branch (`label`) already checked out in another worktree.
export function worktreeRefusal(label, path) {
  return `${label} est déjà extraite dans un autre worktree : ${path}. Lance la commande depuis ce worktree.`
}

// Warning for a work item closed in its official version, so it cannot be attached.
export function closedThereWarning(id, official) {
  return `${id} est clos dans sa version officielle (${official.branch}) : il ne pourra pas y être rattaché.`
}

// Why the switch to the official branch of `id` cannot be proposed (null when it can): a tree that is not
// clean (the files are cited), a branch already checked out in another worktree (its path is given).
function switchRefusal({ id, official, changedFiles, worktrees }) {
  if (changedFiles.length) {
    return cleanTreeRefusal(`Une bascule vers ${official.branch} (branche de ${id})`, changedFiles)
  }
  const other = worktrees.find((worktree) => worktree.branch === official.branch)
  return other ? worktreeRefusal(`${official.branch} (branche de ${id})`, other.path) : null
}

// Decision of `use --here` for a work item whose official branch is not the current one (a fork: no switch):
// HEAD holds the official version → null (attach), HEAD behind it → the fast-forward, else a refusal.
// `facts` are { holds, behind }: HEAD contains the version commit, HEAD is an ancestor of the tip of `official.ref`.
function forkDecision({ id, official, changedFiles, facts, shallow = false }) {
  if (facts.holds) {
    return null
  }
  if (!facts.behind) {
    return { refusal: `HEAD ne contient pas la version officielle de ${id} (${official.branch}) et n’en est pas un ancêtre : la branche courante a divergé. Fusionne ${official.ref} dans la branche courante (git), puis relance la commande.${shallowAdvice(shallow)}` }
  }
  if (changedFiles.length) {
    return { refusal: cleanTreeRefusal(`La mise à jour de la branche courante sur la version officielle de ${id} (${official.ref})`, changedFiles) }
  }
  return { actions: [fastForwardAction(official.ref)], warnings: [] }
}

// The guards of an attachment on `branch` that leaves another active work item: a refusal for uncommitted code
// (not the documents), a warning for frozen tests without a review. Shared by `use` and `move`.
// → { refusal } or { warnings }.
export function leavingGuard({ id, branch, headers = [], entries = {}, changedFiles = [], freePaths = [], workItemsDir, mode, ignoreCase = false }) {
  const active = resolveActiveWorkItem({ branch, entries, headers }).id
  const leaving = active && active !== id ? headers.find((header) => header.id === active) : null
  const left = leaving && !isClosed(leaving) ? leaving : null
  const warnings = []
  if (left) {
    const code = changedFiles.filter((file) => !matchesAny(file, nonCodePaths({ freePaths, workItemsDir, mode }), ignoreCase))
    if (code.length) {
      const shown = filesShown(code)
      return { refusal: `Modifications de code non commitées (${shown}) : commite-les ou mets-les de côté avant de passer de ${left.id} à ${id}.` }
    }
    if (left.data?.tests_commit && !left.data?.reviewed_commit) {
      warnings.push(`${left.id} a des tests figés mais aucune revue enregistrée : tu le quittes sur cette branche.`)
    }
  }
  return { warnings }
}

// Decides `atelier use <id>` on `branch`. `headers` are the specs of the current tree ([{ id, data }]),
// `entries` the pointer entries, `changedFiles` the modified or untracked files, `freePaths`,
// `workItemsDir`, `mode` and `ignoreCase` come from the configuration, `worktrees` are the worktrees of the
// repository ([{ path, branch }]). `official` is the official branch of the work item (see readOfficialBranch:
// { kind, branch, ref, local, localBehind, remoteRef, candidates, holders, data, header, ... }, plus `headHasVersion`
// (the official branch is the current one, its version is on the remote ref only and HEAD already contains it)
// and `discardedTracks` ([{ ref, branch, local }]: the discarded remote refs `r/b`, `local` whether `b` exists); null when the rule
// does not apply (an EPIC without integration branch, which is attached to the current branch).
// With `here` (`--here`, a fork: the work item becomes active on the current branch, `branch:` unchanged): the
// current branch must not be `defaultBranch` (unless it is the official branch of the work item, found or diverged
// from its remote ref), and `forkFacts` ({ holds, behind }, see forkDecision) tell whether HEAD holds the
// official version, else it is fast-forwarded to it (never a switch).
// `fetched` is the outcome of the fetch of the remote ({ outcome, message }), null when none was made yet: on a path
// where the work item or its official branch is not found, the decision then asks for it ({ fetch: { branch } },
// `branch` the declared branch of a companion whose remote is to fetch, else null) instead of refusing; with an
// outcome it never asks again (undefined: no fetch is asked, the refusal advises one).
// Returns { refusal } (a message), { fetch }, { actions } (the git commands to run first, nothing is written) or
// { attach } (the work item becomes active on the current branch; `write` says whether `branch:` is to be
// written, when it is empty), with `warnings`.
export function decideUse({ id, branch, headers = [], entries = {}, changedFiles = [], freePaths = [], workItemsDir, mode, ignoreCase = false, official = null, worktrees = [], here = false, defaultBranch = null, forkFacts = null, fetched = undefined, shallow = false }) {
  if (branch === null || branch === undefined) {
    return { refusal: UNKNOWN_BRANCH }
  }
  if (!isOnBranch(branch)) {
    return { refusal: `${DETACHED_HEAD} : aucun chantier ne peut être rattaché. Reviens sur une branche, puis relance la commande.` }
  }
  // An EPIC without integration branch is attached to the current branch whatever the flag: `--here` is `use`.
  const known = headers.find((candidate) => candidate.id === id)?.data ?? official?.header ?? null
  const fork = here && !(known && isEpicHeader(known) && !hasIntegrationBranch(known))
  // On its official branch (found, or diverged from its remote ref), even the default one, `--here` follows the
  // path of `use`. An ambiguous or unfound rule has no branch (null): the refusal stands.
  if (fork && defaultBranch && branch === defaultBranch && official?.branch !== branch) {
    return { refusal: `${branch} est la branche par défaut : un chantier ne s’y rattache pas avec --here. Passe sur une branche de travail, puis relance la commande.` }
  }
  const target = headers.find((header) => header.id === id)
  const absent = absentRefusal(id)
  if (!official && !target) {
    return { refusal: absent }
  }
  if (official && !target && !official.header) {
    if (official.companion) {
      return { refusal: companionAbsentRefusal(id) }
    }
    return fetched === null ? { fetch: { branch: null } } : { refusal: unknownRefusal(id, fetched) }
  }
  // An EPIC without integration branch found only elsewhere (`official` is given, `target` is absent): it is
  // not led on a branch of its own, so no switch. (Present in the tree, the rule does not apply: see officialRuleApplies.)
  if (official && !target && !officialRuleApplies({ branch, header: official.header })) {
    return { refusal: absent }
  }
  if (target && isClosed(target)) {
    return { refusal: `${id} est clos (statut : ${specStatus({ data: target.data })}) : il ne peut plus être rattaché à une branche.` }
  }
  const write = !target?.data?.branch && !(fork && official && official.branch !== branch)
  const warnings = []
  if (official) {
    if (official.kind === 'ambiguous') {
      return { refusal: ambiguousRefusal(id, official, shallow) }
    }
    if (official.kind === 'diverged') {
      return { refusal: official.companion ? companionDivergedRefusal(official) + shallowAdvice(shallow) : divergedRefusal(id, official, shallow) }
    }
    if (official.kind === 'unfound') {
      if (!target || !write || fork) {
        // No fetch for the first attachment (`branch:` empty): it follows `/atelier:new`, which fetched.
        if (fetched === null && (!target || target.data?.branch)) {
          return { fetch: { branch: official.companion ? official.declared : null } }
        }
        return { refusal: unfoundRefusal(id, official, fetched) }
      }
    } else if (official.branch === branch) {
      // `headHasVersion`: HEAD already holds the version carried by the remote ref, so there is nothing to merge.
      if (official.ref !== branch && !official.headHasVersion) {
        return { refusal: mergeRefusal(`La version officielle de ${id} n’est portée que par ${official.ref}`, official) }
      }
    } else if (fork) {
      const forked = forkDecision({ id, official, changedFiles, facts: forkFacts ?? { holds: false, behind: false }, shallow })
      if (forked) {
        // The fast-forward brings the official version: closed there and absent here, X could not be attached.
        if (forked.actions && !target && isClosed({ data: official.data ?? {} })) {
          forked.warnings.push(closedThereWarning(id, official))
        }
        return forked
      }
    } else {
      const refusal = switchRefusal({ id, official, changedFiles, worktrees })
      if (refusal) {
        return { refusal }
      }
      if (!target && isClosed({ data: official.data ?? {} })) {
        warnings.push(closedThereWarning(id, official))
      }
      if (official.local && official.localBehind) {
        warnings.push(`${official.branch} est en retard sur ${official.remoteRef} : la bascule ne la met pas à jour (fusionne ${official.remoteRef} dans ${official.branch} une fois dessus).`)
      }
      return { actions: [official.local ? switchAction(official.branch) : trackAction(official.branch, official.ref)], warnings }
    }
  }
  // Never attach what the current tree does not hold (the official branch is the current one, but the
  // version lives only on its remote ref and HEAD lacks it: that is AC-32, handled by mergeRefusal). What reaches
  // here without the work item in the tree is the official branch being the current one, with its version in
  // HEAD (carried by the branch or, `headHasVersion`, already contained from its remote ref), but the folder of
  // the work item deleted on disk without a commit.
  if (!target) {
    return { refusal: absent }
  }
  const guard = leavingGuard({ id, branch, headers, entries, changedFiles, freePaths, workItemsDir, mode, ignoreCase })
  if (guard.refusal) {
    return guard
  }
  warnings.push(...guard.warnings)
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
