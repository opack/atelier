// Placement of a companion relative to the project (FEAT-111): pure rules; the facts (is the folder ignored by git?
// which worktrees are linked?) are gathered by cli/companion-place.mjs.

import { basename, dirname, join, relative, sep } from 'node:path'
import { insideTree, isWithin } from './companion.mjs'

// The anchored exclusion line (`/<relative path>/`) that makes git ignore `canonical`, a folder lying inside
// `rootCanonical` (both canonical); forward slashes whatever the platform.
export function anchoredExcludeLine(rootCanonical, canonical) {
  return `/${relative(rootCanonical, canonical).split(sep).join('/')}/`
}

// The reason a companion lying inside the project's tree is refused because git does not ignore it.
export function notIgnoredReason(companionPath, projectRoot, excludeLine) {
  return `Le compagnon ${companionPath} doit être un dépôt distinct du projet (${projectRoot}) : dans son arbre, git doit l’ignorer, sinon un \`git add -A\` l’ajouterait au dépôt du projet. Ajoute la ligne \`${excludeLine}\` au fichier d’exclusion commun de git (\`git rev-parse --git-path info/exclude\`), puis relance.`
}

// The default place of a companion: the `.atelier/companion` folder of the main working copy `main`.
export function defaultCompanionPlace(main) {
  return join(main, '.atelier', 'companion')
}

// The root of the main working copy, the one that holds the common git directory `commonDirectory`; null for a bare
// repository or a git directory kept apart from any working root.
export function mainCopyOf({ commonDirectory, bare }) {
  return !bare && basename(commonDirectory) === '.git' ? dirname(commonDirectory) : null
}

// Whether the path `written` of a companion reaches `canonical` through a link. `base` is the farthest ancestor of
// `written` (itself included) that resolves to the project root `rootCanonical`, null when none does (the farthest,
// so that a link from the tree to the root, `alias -> .`, is not taken for the root). Below such an
// ancestor the folder `written` names is `rootCanonical` plus the rest of the path: a link in between makes it
// resolve elsewhere. With no such ancestor (a link outside the project, `~/shortcut` to `<project>/.atelier`), the
// path is a link as soon as it resolves into the project's tree. A project that lies under a link above its root
// has its own ancestor and is not concerned.
export function reachedThroughLink({ rootCanonical, base, written, canonical, ignoreCase = false }) {
  if (base === null) return insideTree(rootCanonical, canonical, ignoreCase)
  const expected = join(rootCanonical, relative(base, written))
  return (ignoreCase ? expected.toLowerCase() : expected) !== (ignoreCase ? canonical.toLowerCase() : canonical)
}

// The refusal of a place git could not be asked about: a fact that is unknown never counts as an acceptance.
function unverified(companion, what) {
  return `Le compagnon ${companion} : atelier n’a pas pu vérifier sa place avec git (${what}) ; corrige le dépôt du projet ou relance la commande.`
}

// What forbids the companion at `canonical` (null: allowed), given the facts about the project `root` (canonical):
// - `companion`: the path as shown to the user (the one registered), `canonical` the one judged (default: the same);
// - `rootLogical`: the project root as the user writes it, for messages (default: `root`);
// - `ignored`: git ignores the folder; `gitDirectory`: the common git directory; `linkedWorktrees`: roots of the
//   linked worktrees (not the main working copy); `tracked`: git tracks files inside the folder; `throughLink`:
//   the folder is reached through a link; `ignoreCase`: paths compare without case. A fact that is `null` could not
//   be established by git: the place is refused (`ignored` and `tracked` count only for a folder inside the tree).
// Outside the tree only the project itself, a folder that holds it, a link, the git directory and a linked worktree
// are forbidden; inside it also `.atelier` itself and tracked files, and the folder must be ignored by git.
export function placementProblem({ root, companion, canonical = companion, rootLogical = root, ignored, gitDirectory, linkedWorktrees, tracked, throughLink, ignoreCase }) {
  const inTree = insideTree(root, canonical, ignoreCase)
  if (!inTree && (isWithin(root, canonical, ignoreCase) || isWithin(canonical, root, ignoreCase))) {
    return `Le compagnon ${companion} doit être un dépôt distinct du projet (${rootLogical}) : ni le même dossier, ni dans son arbre, ni un dossier qui le contient.`
  }
  if (throughLink) {
    return `Le compagnon ${companion} est atteint par un lien depuis le projet (${rootLogical}) : écris son chemin réel, sans lien, pour qu’atelier juge sa place.`
  }
  if (throughLink === null) return unverified(companion, 'liens')
  if (linkedWorktrees === null) return unverified(companion, 'worktrees liés')
  if (gitDirectory === null) return unverified(companion, 'dossier git')
  if (linkedWorktrees.some((worktree) => isWithin(worktree, canonical, ignoreCase))) {
    return `Le compagnon ${companion} ne peut pas vivre dans un worktree lié du dépôt : place-le dans la copie principale, ou hors du projet.`
  }
  if (isWithin(gitDirectory, canonical, ignoreCase)) {
    return `Le compagnon ${companion} ne peut pas vivre dans le dossier git du projet (${gitDirectory}).`
  }
  if (!inTree) return null
  if (isWithin(canonical, join(root, '.atelier'), ignoreCase) && isWithin(join(root, '.atelier'), canonical, ignoreCase)) {
    return `Le compagnon ${companion} ne peut pas être le dossier .atelier lui-même : place-le dans un sous-dossier (par exemple .atelier/companion).`
  }
  if (tracked === null) return unverified(companion, 'fichiers suivis')
  if (tracked) {
    return `Le compagnon ${companion} contient des fichiers suivis par git dans le projet (${rootLogical}) : choisis un dossier qui n’en contient aucun.`
  }
  if (ignored === null) return unverified(companion, 'exclusion')
  return ignored ? null : notIgnoredReason(companion, rootLogical, anchoredExcludeLine(root, canonical))
}

// `text` with the credentials of the addresses it holds masked: `user:secret@` or a lone token before the host of an
// http(s) or ftp address, up to the last `@` before the host (a raw `@` in a secret, as git reads it). The user of an
// ssh address (`ssh://git@host/…`) is no secret and stays.
export function maskedAddress(text) {
  return text.replace(/\b([a-z][a-z0-9+.-]*:\/\/)([^/\s'"?#]*)@/gi, (whole, scheme, userinfo) => (
    userinfo.includes(':') || /^(https?|ftps?):\/\//i.test(scheme) ? `${scheme}***@` : whole
  ))
}
