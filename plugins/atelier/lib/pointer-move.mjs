// `atelier move` (ADR 0050): the current branch becomes the official branch of a work item. Pure functions: the
// facts of git come in as data (see lib/cli/pointer-move.mjs).

import { VOCABULARY } from './vocabulary.mjs'
import { absentRefusal, ambiguousRefusal, cleanTreeRefusal, closedThereWarning, divergedRefusal, DETACHED_HEAD, fastForwardAction, isClosed, isOnBranch, leavingGuard, officialRuleApplies, switchAction, trackAction, UNKNOWN_BRANCH, unknownRefusal, worktreeRefusal } from './pointer.mjs'
import { FIXED_NAMES, specStatus } from './common.mjs'

const ENTRY_TERMS = VOCABULARY.decisionEntry

// The ref that carries the official version and is the source of a creation or a fast-forward: the local branch
// unless it is behind its remote ref, else the remote ref.
export function officialSource(official) {
  return official.ref === official.branch && !official.localBehind ? official.branch : (official.remoteRef ?? official.ref)
}

// The dated entry of decisions.md for a move of `id` from branch `from` to branch `to`, with its optional `reason`.
export function moveEntry({ date, id, from, to, reason = '' }) {
  const lines = [`## ${date} : ${ENTRY_TERMS.title} ${id} : ${from} → ${to}`]
  if (reason.trim()) {
    lines.push(`- ${ENTRY_TERMS.reason} : ${reason.trim()}`)
  }
  lines.push(`- ${ENTRY_TERMS.consequence} : ${from} existe encore avec son en-tête périmé ; ${to} fait foi.`)
  return lines.join('\n')
}

// Whether the rule of the official branch applies to `id`: not an EPIC without integration branch, judged on its
// header in the current tree, else on the one of its official version (`official.header`, data only).
export function moveRuleApplies({ branch, header = null, official = null }) {
  return officialRuleApplies({ branch, header: header?.data ?? official?.header ?? null })
}

// Decides `atelier move <id> [target]` from the current `branch`. `header` is the spec of the work item in the
// current tree ({ id, data }, null when absent); `official` is the official branch (see readOfficialBranch);
// `defaultBranch`, `changedFiles` and `worktrees` ([{ path, branch }]) are facts of git; `destination` describes
// the branch to reach (the target, else the current one): { local (it exists locally), remoteRef (its remote ref
// `r/b` when it has no local branch, else null), discarded (the refs `r/b` of the remotes the rule does not
// designate, when it has no local branch nor designated remote ref), holds (it contains the official version), behind (it is an
// ancestor of the official source) }.
// `headers`, `entries`, `freePaths`, `workItemsDir`, `mode` and `ignoreCase` feed the guards of an attachment (see leavingGuard).
// → { refusal }, { actions, warnings } (git to run first, nothing is written) or { move, from, to, warnings }.
export function decideMove({ id, branch, target = null, header = null, official, defaultBranch = null, changedFiles = [], worktrees = [], destination, headers = [], entries = {}, freePaths = [], workItemsDir, mode, ignoreCase = false }) {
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
      return { refusal: unknownRefusal(id) }
    }
    return { refusal: `La branche officielle de ${id} est introuvable (aucune version ne déclare sa propre branche) : le déplacement n’est pas encore possible.` }
  }
  if (official.kind === 'ambiguous') {
    return { refusal: ambiguousRefusal(id, official) }
  }
  if (official.kind === 'diverged') {
    return { refusal: divergedRefusal(id, official) }
  }
  const to = target ?? branch
  if (to === defaultBranch) {
    return { refusal: `${to} est la branche par défaut : elle ne peut pas devenir la branche officielle de ${id}. Passe sur une branche de travail, puis relance la commande.` }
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
    const discarded = destination.discarded ?? []
    if (discarded.length) {
      return { refusal: `${to} n’existe que sur des refs distantes écartées : ${discarded.join(', ')} (leur remote n’est pas celui que retient la règle du remote). Pour faire suivre la branche à la ref voulue : git branch --track ${to} ${discarded[0]}, puis relance la commande.` }
    }
    return { actions: [['switch', '--no-track', '-c', to, source]], warnings }
  }
  const actions = switching ? [destination.local ? switchAction(to) : trackAction(to, destination.remoteRef)] : []
  if (!destination.holds) {
    if (!destination.behind) {
      return { refusal: `${to} ne contient pas la version officielle de ${id} (${official.branch}) et n’en est pas un ancêtre : la branche a divergé. Fusionne ${source} dans ${to} (git), puis relance la commande.` }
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
  const invitation = official.branch === defaultBranch ? '' : ' : juge-la avec /atelier:branches'
  const stale = exists ? [`la branche ${official.branch} existe encore, avec un en-tête périmé${invitation}.`] : []
  return { move: true, from: official.branch, to, warnings: [...stale, ...guard.warnings] }
}
