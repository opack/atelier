// The official branch of a work item in a companion (ADR 0016, ADR 0050): the `branch:` of its only version, the
// one of the companion's current tree. The branches live in the project's repository, the facts of git come in as
// data (see lib/cli/pointer-official.mjs). Pure functions; imports no other module of the domain but the rule.

import { discardedCause } from './pointer-official.mjs'
import { VOCABULARY } from './vocabulary.mjs'

// The official branch of a work item declaring `declared` (its `branch:`, '' when empty), in the shape of the
// result of readOfficialBranch, plus `companion: true` and `declared`. `header` is the header data of the work item.
// Facts of git about branch `declared` in the project: `localTip` and `remoteTip` (tips of `b` and of `r/b`, null
// when absent), `remoteRef` (`r/b`, null when absent), `diverged` (neither tip contains the other), and
// `discardedTracks` ([{ ref, branch, local }]: remote refs of `b` on remotes the rule of the remote does not designate).
// - found: `b` exists in the project; `commit` is its tip, the most advanced of `b` and `r/b` (the source of a creation
//   or a fast-forward of `move`);
// - diverged: `b` and `r/b` have diverged;
// - unfound: `branch:` is empty or names a branch absent from the project.
export function companionOfficialBranch({ declared = '', header = null, localTip = null, remoteTip = null, remoteRef = null, diverged = false, localBehind = false, discardedTracks = [] }) {
  const base = { companion: true, declared, candidates: [], data: header, header, discarded: discardedTracks.map((track) => track.ref), discardedTracks, closedHolders: [], headHasVersion: false }
  if (!declared || !(localTip || remoteTip)) {
    return { ...base, kind: 'unfound', branch: null, ref: null, commit: null, holders: [], local: false, localBehind: false, remoteRef: null }
  }
  const holds = { branch: declared, holders: [declared], local: Boolean(localTip), remoteRef }
  if (diverged) {
    return { ...base, ...holds, kind: 'diverged', ref: declared, commit: null, localBehind: false }
  }
  return { ...base, ...holds, kind: 'found', ref: localTip ? declared : remoteRef, commit: !localTip || localBehind ? remoteTip : localTip, localBehind }
}

// Refusal of `use` and `move` when the official branch of `id` is not in the project: the refs discarded by the rule of the
// remote are named with the command that makes the branch follow one; else `move` is the remedy.
export function companionUnfoundRefusal(id, official) {
  const remedy = `Depuis la branche du projet qui doit la porter, lance « /atelier:move ${id} ».`
  if (!official.declared) {
    return `La branche officielle de ${id} est introuvable : « branch: » est vide dans la spec du compagnon. ${remedy}`
  }
  const cause = discardedCause(official.discardedTracks)
  const where = `${official.declared} n’existe dans le projet ni en local ni sur le remote que retient la règle du remote`
  return cause ? `La branche officielle de ${id} est introuvable : ${where}.${cause}` : `La branche officielle de ${id} est introuvable : ${where}. ${remedy}`
}

// Refusal of `move <id> <target>` when the official branch is not in the project and `target` is not either: there
// is no branch to create `target` from.
export function companionTargetRefusal(id, target, official) {
  const declared = official.declared || VOCABULARY.decisionEntry.noBranch
  return `La branche officielle de ${id} (${declared}) est introuvable dans le projet : ${target} n’y existe pas non plus, il n’y a pas de branche d’où la créer. Passe sur une branche existante du projet puis lance « /atelier:move ${id} », ou donne une branche existante du projet.`
}

// Refusal of `move` when the official branch of `id` exists only on remote refs the rule of the remote discards
// (null when there is none): the same refusal as `use` (the refs and the command that makes the branch follow one).
export function companionDiscardedRefusal(id, official) {
  return official.discardedTracks.length ? companionUnfoundRefusal(id, official) : null
}

// Refusal of `use` and `move` for a work item absent from the companion.
export function companionAbsentRefusal(id) {
  return `${id} est absent du compagnon (pas de dossier de chantier avec une spec) : vérifie l’identifiant, ou mets à jour le compagnon.`
}

// Refusal of `use` and `move` when `b` and its remote ref `r/b` of the project have diverged.
export function companionDivergedRefusal(official) {
  const remote = official.remoteRef
  return `${official.branch} et ${remote} ont divergé dans le projet : fusionne ${remote} dans ${official.branch}, puis relance la commande.`
}
