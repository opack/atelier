// Refusals of `use` and `move` for a work item or an official branch that is not found, once the remote has been fetched (or not).
// Pure functions: the outcome of the fetch comes in as data (see fetchRemote in lib/cli/remote.mjs).

import { discardedCause, discardedOnlyRefusal } from './pointer-official.mjs'
import { companionUnfoundRefusal } from './pointer-companion.mjs'

// What `fetched` ({ outcome, message }, null or undefined while no fetch was made) adds to a refusal: the cause that
// kept the remote from being fetched, else nothing.
export function fetchNote(fetched) {
  if (!fetched?.message) return ''
  // One line ending with a full stop: line breaks and blank lines of the message become single spaces.
  const flat = fetched.message.split(/[\r\n]+/).map((line) => line.trim()).filter(Boolean).join(' ')
  return flat ? ` Récupération du remote impossible : ${flat}${flat.endsWith('.') ? '' : '.'}` : ''
}

// Refusal for a work item found nowhere (neither in the current tree nor in the known branches). Advises a fetch only
// while none was made (`fetched` undefined).
export function unknownRefusal(id, fetched = undefined) {
  const base = `${id} est introuvable dans l’arbre courant et dans les branches connues : vérifie l’identifiant`
  return fetched ? `${base}.${fetchNote(fetched)}` : `${base}, ou lance « git fetch » si le chantier vit sur un autre poste.`
}

// Refusal for an official branch that is not found (kind `unfound`), after the fetch `fetched`.
export function unfoundRefusal(id, official, fetched) {
  const note = fetchNote(fetched)
  if (official.companion) {
    return `${companionUnfoundRefusal(id, official)}${note}`
  }
  const cause = discardedCause(official.discardedTracks ?? [])
  if (official.holders.length === 0) {
    return `${discardedOnlyRefusal(id, cause)}${note}`
  }
  return `La branche officielle de ${id} est introuvable (aucune version ne déclare sa propre branche). Branches où ${id} existe : ${official.holders.join(', ')}. Depuis l’une d’elles, lance « /atelier:move ${id} ».${cause}${note}`
}

// The cause that kept the remote from being fetched, as the warning of a command that goes on (the `move` remedy):
// null when there is none (fetch done, no remote, or the second read found nothing).
export function fetchWarning(fetched) {
  return fetchNote(fetched).trim() || null
}

// Advice added to a refusal that rests on an ancestry test when the repository is shallow (`shallow`): the history may
// be cut, so the test may answer « no » for want of it. Only the user deepens it (ADR 0052).
export function shallowAdvice(shallow) {
  return shallow ? ' Le dépôt est superficiel, son historique est peut-être tronqué : lance « git fetch --unshallow », puis relance la commande.' : ''
}
