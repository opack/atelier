// Delivery of a work item to the client, followed in a companion only (ADR 0078): what may be written
// in the header of its spec (`delivered_at`) and what the overview says of it.
// Pure functions: no access to the disk, git or the environment.

import { hasIntegrationBranch, isEpicHeader } from './integration.mjs'

// A SPIKE delivers no code, nor does an EPIC without an integration branch.
function hasNothingToDeliver(header) {
  return (header.type ?? '').toUpperCase() === 'SPIKE' || (isEpicHeader(header) && !hasIntegrationBranch(header))
}

// Codes of the deliveries that are established.
const DELIVERED_CODES = ['recorded', 'proven', 'nothing-to-deliver']

// Delivery of a done work item, from its spec header and the answer of git (`proof`, undefined when it
// was not sought): { code, at, cause } (`delivery` in types/overview.d.ts), or null when nothing is known.
export function deliveryOf(header, proof) {
  if (header.delivered_at) {
    return { code: 'recorded', at: header.delivered_at }
  }
  if (hasNothingToDeliver(header)) {
    return { code: 'nothing-to-deliver' }
  }
  return proof ?? null
}

export function isDelivered(delivery) {
  return DELIVERED_CODES.includes(delivery?.code)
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
