// `atelier move` (ADR 0050): the current branch becomes the official branch of a work item. Pure functions: the
// facts of git come in as data (see lib/cli/pointer-move.mjs).

import { VOCABULARY } from './vocabulary.mjs'
import { shellArgument } from './integration.mjs'
import { absentRefusal, ambiguousRefusal, cleanTreeRefusal, closedThereWarning, divergedRefusal, DETACHED_HEAD, fastForwardAction, isClosed, isOnBranch, leavingGuard, officialRuleApplies, protectedRefusal, switchAction, trackAction, UNKNOWN_BRANCH, worktreeRefusal } from './pointer.mjs'
import { fetchNote, fetchWarning, shallowAdvice, unknownRefusal } from './pointer-fetch.mjs'
import { discardedCause, discardedOnlyRefusal } from './pointer-official.mjs'
import { companionAbsentRefusal, companionDiscardedRefusal, companionDivergedRefusal, companionTargetRefusal } from './pointer-companion.mjs'
import { FIXED_NAMES, specStatus } from './common.mjs'

// What `from` says when the work item declares no branch, in the messages of the command.
const NO_BRANCH = VOCABULARY.decisionEntry.noBranch

// The ref that carries the official version and is the source of a creation or a fast-forward: the local branch
// unless it is behind its remote ref, else the remote ref.
export function officialSource(official) {
  return official.ref === official.branch && !official.localBehind ? official.branch : (official.remoteRef ?? official.ref)
}

// The dated entry of decisions.md for a move of `id` from branch `from` to branch `to`, with its optional `reason`.
// `fromExists` says whether the old branch still carries the work item (official branch not found) or still exists
// (found): the consequence only says so when it does. Written in the language of `vocabulary`, the one of the work
// item.
export function moveEntry({ date, id, from, to, reason = '', fromExists = true, companion = false }, vocabulary = VOCABULARY) {
  const terms = vocabulary.decisionEntry
  const lines = [`## ${date} : ${terms.title} ${id} : ${from === NO_BRANCH ? terms.noBranch : from} → ${to}`]
  if (reason.trim()) {
    lines.push(`- ${terms.reason} : ${reason.trim()}`)
  }
  lines.push(`- ${terms.consequence} : ${fromExists ? `${from} ${companion ? terms.inProject : terms.staleHeader} ` : ''}${to} ${terms.authoritative}.`)
  return lines.join('\n')
}

// Messages shared by the found and the unfound paths.
// Why `to` cannot become the official branch of `id` (see protectionOf), or null.
function targetRefusal({ id, to, branch, protection, defaultBranch }) {
  const blocked = protection ?? (to === defaultBranch ? { name: to, followed: false } : null)
  if (!blocked) {
    return null
  }
  // `git branch --unset-upstream` alone would untrack the current branch.
  const untrack = to === branch ? undefined : `git branch --unset-upstream ${shellArgument(to)}`
  return protectedRefusal({ branch: to, protection: blocked, defaultBranch, consequence: `elle ne peut pas devenir la branche officielle de ${id}`, untrack })
}

function staleBranchWarning(from, defaultBranch, companion = false) {
  if (companion) {
    return `la branche ${from} existe encore dans le projet.`
  }
  return `la branche ${from} existe encore, avec un en-tête périmé${from === defaultBranch ? '' : ' : juge-la avec /atelier:branches'}.`
}

function discardedTargetRefusal(to, discarded, fetched) {
  return `${to} n’existe que sur des refs distantes écartées.${discardedCause(discarded.map((ref) => ({ ref, branch: to, local: false })))}${fetchNote(fetched)}`
}

// Whether the rule of the official branch applies to `id`: not an EPIC without integration branch, judged on its
// header in the current tree, else on the one of its official version (`official.header`, data only).
export function moveRuleApplies({ branch, header = null, official = null }) {
  return officialRuleApplies({ branch, header: header?.data ?? official?.header ?? null })
}

// Decides `atelier move <id> [target]` from the current `branch`. `header` is the spec of the work item in the
// current tree ({ id, data }, null when absent); `official` is the official branch (see readOfficialBranch);
// `defaultBranch`, `protection` (why the branch to reach is protected, see protectionOf, null when it is not),
// `changedFiles` and `worktrees` ([{ path, branch }]) are facts of git; `destination` describes
// the branch to reach (the target, else the current one): { local (it exists locally), remoteRef (its remote ref
// `r/b` when it has no local branch, else null), discarded (the refs `r/b` of the remotes the rule does not
// designate, when it has no local branch nor designated remote ref), holds (it contains the official version), behind (it is an
// ancestor of the official source) }.
// `fetched` is the outcome of the fetch of the remote ({ outcome, message }), null when none was made yet: on the path
// where the official branch, or the target branch, is not found, the decision then asks for it ({ fetch: { branch } },
// `branch` the branch whose remote is to fetch, null for the default branch) instead of refusing or creating; with an
// outcome it never asks again (undefined: no fetch is asked). `shallow`: the repository is a shallow clone.
// `headers`, `entries`, `freePaths`, `workItemsDir`, `mode` and `ignoreCase` feed the guards of an attachment (see leavingGuard).
// → { refusal }, { actions, warnings } (git to run first, nothing is written) or { move, from, to, fromExists, warnings }.
export function decideMove({ id, branch, target = null, header = null, official, defaultBranch = null, protection = null, changedFiles = [], worktrees = [], destination, headers = [], entries = {}, freePaths = [], workItemsDir, mode, ignoreCase = false, fetched = undefined, shallow = false }) {
  if (branch === null || branch === undefined) {
    return { refusal: UNKNOWN_BRANCH }
  }
  if (!isOnBranch(branch)) {
    return { refusal: `${DETACHED_HEAD} : aucun chantier ne peut être déplacé. Reviens sur une branche, puis relance la commande.` }
  }
  if (!moveRuleApplies({ branch, header, official })) {
    return { refusal: `${id} n’a pas de branche officielle (EPIC sans branche d’intégration) : il se rattache à la branche courante par /atelier:use.` }
  }
  if (header && isClosed(header)) {
    return { refusal: `${id} est clos (statut : ${specStatus({ data: header.data })}) : il ne peut plus changer de branche officielle.` }
  }
  if (official.kind === 'unfound') {
    if (!official.header) {
      if (official.companion) {
        return { refusal: companionAbsentRefusal(id) }
      }
      return fetched === null ? { fetch: { branch: null } } : { refusal: unknownRefusal(id, fetched) }
    }
    return decideUnfoundMove({ id, branch, target, header, official, defaultBranch, protection, changedFiles, worktrees, destination, headers, entries, freePaths, workItemsDir, mode, ignoreCase, fetched })
  }
  if (official.kind === 'ambiguous') {
    return { refusal: ambiguousRefusal(id, official, shallow) }
  }
  if (official.kind === 'diverged') {
    return { refusal: official.companion ? companionDivergedRefusal(official) + shallowAdvice(shallow) : divergedRefusal(id, official, shallow) }
  }
  const to = target ?? branch
  const blocked = targetRefusal({ id, to, branch, protection, defaultBranch })
  if (blocked) {
    return { refusal: blocked }
  }
  if (to === official.branch) {
    return { refusal: `${to} est déjà la branche officielle de ${id} : rien à déplacer ; si le déplacement n’est pas encore commité, commite la spec et ${FIXED_NAMES.decisions}.` }
  }
  const switching = to !== branch
  if (switching) {
    if (changedFiles.length) {
      return { refusal: cleanTreeRefusal(`Une bascule vers ${to}`, changedFiles) }
    }
    const other = worktrees.find((worktree) => worktree.branch === to)
    if (other) {
      return { refusal: worktreeRefusal(to, other.path) }
    }
  }
  const source = officialSource(official)
  // Closed in its official version and absent here: it could not be attached once on the branch (as `use`).
  const warnings = !header && isClosed({ data: official.data ?? {} }) ? [closedThereWarning(id, official)] : []
  if (switching && !destination.local && !destination.remoteRef) {
    if (fetched === null) {
      return { fetch: { branch: to } }
    }
    const discarded = destination.discarded ?? []
    if (discarded.length) {
      return { refusal: discardedTargetRefusal(to, discarded, fetched) }
    }
    // Not fetched (the remote is unknown or the fetch failed): creating the branch would make it diverge from its remote.
    if (fetched?.message) {
      return { refusal: `${to} est absente des refs connues : la créer en local la ferait diverger si elle existe sur le remote.${fetchNote(fetched)}` }
    }
    return { actions: [['switch', '--no-track', '-c', to, source]], warnings }
  }
  const actions = switching ? [destination.local ? switchAction(to) : trackAction(to, destination.remoteRef)] : []
  if (!destination.holds) {
    if (!destination.behind) {
      return { refusal: `${to} ne contient pas la version officielle de ${id} (${official.branch}) et n’en est pas un ancêtre : la branche a divergé. Fusionne ${source} dans ${to} (git), puis relance la commande.${shallowAdvice(shallow)}` }
    }
    if (!switching && changedFiles.length) {
      return { refusal: cleanTreeRefusal(`La mise à jour de ${to} sur la version officielle de ${id} (${source})`, changedFiles) }
    }
    actions.push(fastForwardAction(source))
  }
  if (actions.length) {
    return { actions, warnings }
  }
  if (!header) {
    return { refusal: absentRefusal(id) }
  }
  const exists = official.local || Boolean(official.remoteRef)
  const guard = leavingGuard({ id, branch, headers, entries, changedFiles, freePaths, workItemsDir, mode, ignoreCase })
  if (guard.refusal) {
    return guard
  }
  const stale = exists ? [staleBranchWarning(official.branch, defaultBranch, official.companion)] : []
  return { move: true, from: official.branch, to, fromExists: exists, warnings: [...stale, ...guard.warnings] }
}

// `move` when the official branch cannot be found (AC-25): the move is the remedy, allowed from any unprotected
// branch that holds the work item, without containment. A target is only switched to when it holds the work item.
function decideUnfoundMove({ id, branch, target, header, official, defaultBranch, protection, changedFiles, worktrees, destination, headers, entries, freePaths, workItemsDir, mode, ignoreCase, fetched }) {
  const to = target ?? branch
  const blocked = targetRefusal({ id, to, branch, protection, defaultBranch })
  if (blocked) {
    return { refusal: blocked }
  }
  // The fetch comes before any refusal and before the remedy; in a companion only when its declared branch is missing
  // from the project (the companion itself is never fetched: ADR 0018).
  if (fetched === null && (!official.companion || official.declared)) {
    return { fetch: { branch: official.companion ? official.declared : null } }
  }
  const note = fetchNote(fetched)
  // Why the fetch did not succeed, for the remedy that goes on without it.
  const fetchWarnings = fetched?.message ? [fetchWarning(fetched)] : []
  const discardedOnly = official.companion ? companionDiscardedRefusal(id, official) : null
  if (discardedOnly) {
    return { refusal: `${discardedOnly}${note}` }
  }
  const holders = official.holders ?? []
  if (to !== branch) {
    if (changedFiles.length) {
      return { refusal: cleanTreeRefusal(`Une bascule vers ${to}`, changedFiles) }
    }
    const other = worktrees.find((worktree) => worktree.branch === to)
    if (other) {
      return { refusal: worktreeRefusal(to, other.path) }
    }
    const discarded = destination?.discarded ?? []
    if (discarded.length && !destination.local && !destination.remoteRef) {
      return { refusal: discardedTargetRefusal(to, discarded, fetched) }
    }
    const reachable = destination?.local || destination?.remoteRef
    // In a companion the documents are not in the code: any branch of the project can be switched to.
    if (official.companion && !reachable) {
      return { refusal: `${companionTargetRefusal(id, to, official)}${note}` }
    }
    if (!official.companion && (!holders.includes(to) || !reachable)) {
      return { refusal: `${to} ne porte pas ${id} (branches où il existe : ${holders.join(', ') || 'aucune'}) : le déplacement ne peut se faire que depuis une branche qui le porte.${note}` }
    }
    return { actions: [destination.local ? switchAction(to) : trackAction(to, destination.remoteRef)], warnings: fetchWarnings }
  }
  if (!header) {
    const cause = discardedCause(official.discardedTracks ?? [])
    if (!holders.length && cause) {
      return { refusal: `${discardedOnlyRefusal(id, cause)}${note}` }
    }
    return { refusal: holders.length ? `${id} est absent de l’arbre courant. Branches où ${id} existe : ${holders.join(', ')}. Passe sur l’une d’elles, puis relance la commande.${cause}${note}` : absentRefusal(id) }
  }
  const guard = leavingGuard({ id, branch, headers, entries, changedFiles, freePaths, workItemsDir, mode, ignoreCase })
  if (guard.refusal) {
    return guard
  }
  const from = header.data?.branch ?? ''
  const declaredExists = Boolean(from) && holders.includes(from)
  const others = holders.filter((holder) => holder !== to)
  const warnings = [...fetchWarnings]
  if (declaredExists) {
    warnings.push(staleBranchWarning(from, defaultBranch, official.companion))
  }
  if (others.length) {
    warnings.push(`${id} existe aussi sur : ${others.join(', ')}.`)
  }
  for (const closed of (official.closedHolders ?? []).filter((holder) => holder !== to)) {
    warnings.push(`${id} est clos sur ${closed} : ce déplacement le rouvre ici.`)
  }
  return { move: true, from: from || NO_BRANCH, to, fromExists: declaredExists, warnings: [...warnings, ...guard.warnings] }
}
