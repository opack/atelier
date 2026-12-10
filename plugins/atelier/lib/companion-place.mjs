// Placement of a companion relative to the project (FEAT-111): pure rules; the facts (is the folder ignored by git?)
// are gathered by cli/companion-roots.mjs and cli/companion.mjs.

import { relative, sep } from 'node:path'

// The anchored exclusion line (`/<relative path>/`) that makes git ignore `canonical`, a folder lying inside
// `rootCanonical` (both canonical); forward slashes whatever the platform.
export function anchoredExcludeLine(rootCanonical, canonical) {
  return `/${relative(rootCanonical, canonical).split(sep).join('/')}/`
}

// The reason a companion lying inside the project's tree is refused because git does not ignore it.
export function notIgnoredReason(companionPath, projectRoot, excludeLine) {
  return `Le compagnon ${companionPath} doit être un dépôt distinct du projet (${projectRoot}) : dans son arbre, git doit l’ignorer, sinon un \`git add -A\` l’ajouterait au dépôt du projet. Ajoute la ligne \`${excludeLine}\` au fichier d’exclusion commun de git (\`git rev-parse --git-path info/exclude\`), puis relance.`
}
