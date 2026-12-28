// Delivery of a work item to the client, followed in a companion only (ADR 0068): what may be written
// in the header of its spec (`delivered_at`, `pr_url`).
// Pure functions: no access to the disk, git or the environment.

import { hasIntegrationBranch, isEpicHeader } from './integration.mjs'

// An absolute https address: nothing else is a link, and none can read as an option of a command.
const PR_URL_PATTERN = /^https:\/\/[^\s/]\S*$/

// A SPIKE delivers no code, nor does an EPIC without an integration branch.
function hasNothingToDeliver(header) {
  return (header.type ?? '').toUpperCase() === 'SPIKE' || (isEpicHeader(header) && !hasIntegrationBranch(header))
}

// Why the delivery of the work item `id` cannot be recorded, from its spec header, or null.
export function deliveryRefusal(id, header) {
  const status = header.status || 'draft'
  if (status !== 'done') {
    return `${id} n’est pas clos (statut : ${status}) : seul un chantier « done » se déclare livré.`
  }
  if (header.delivered_at) {
    return `${id} est déjà enregistré comme livré (delivered_at : ${header.delivered_at}).`
  }
  if (hasNothingToDeliver(header)) {
    return `${id} n’a rien à livrer chez le client (SPIKE, ou EPIC sans branche d’intégration).`
  }
  return null
}

// Why `url` cannot be recorded as the pull request of the work item `id`, or null.
export function prLinkRefusal(id, header, url) {
  if (!PR_URL_PATTERN.test(url)) {
    return `${id} : « ${url} » n’est pas un lien de PR. Donne son adresse complète, en https://.`
  }
  const status = header.status || 'draft'
  if (!['signed', 'done'].includes(status)) {
    return `${id} ne reçoit pas de lien de PR (statut : ${status}) : seul un chantier signé ou clos en reçoit un.`
  }
  return null
}
