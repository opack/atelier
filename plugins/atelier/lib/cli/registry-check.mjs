// `atelier reserve --check`: whether a given identifier can be taken back (rules in ../registry.mjs). Never changes the
// registry; an identifier that could not be verified is noted as pending, for the catch-up.

import { atelierRootOf } from '../common.mjs'
import {
  insertNumberRegistryPending, isNumberRegistryIdBeyondNext, NUMBER_REGISTRY_CHECK_STATUSES, NUMBER_REGISTRY_REASONS,
  NUMBER_REGISTRY_REFUSALS, numberRegistryFolderOf, numberRegistryReservationOf,
} from '../registry.mjs'
import { remoteRefusalMessage } from '../remote.mjs'
import { workItemFolders } from './identifiers.mjs'
import { readPendingNumbers, writePendingNumbers } from './registry-pending.mjs'
import { highestKnownNumber, readRemoteRegistry } from './registry.mjs'
import { defaultBranchRemote } from './remote.mjs'

// → { reservations } of the registry just fetched, or { reason, message } why it cannot be read.
function readRegistry(root, { remote, remotes }) {
  if (remote) return readRemoteRegistry(root, remote)
  if (remotes.length) return { reason: NUMBER_REGISTRY_REASONS.noRemoteChosen, message: remoteRefusalMessage(remotes, 'default') }
  return { reason: NUMBER_REGISTRY_REASONS.noRemote, message: 'le dépôt n’a aucun remote' }
}

// → { id, status, reason, message, reservation }, with { pendingProblem } when the pending numbers were read, and for
// an unverified identifier { noted, noteProblem } (see readPendingNumbers and writePendingNumbers). Arguments already
// validated.
export function checkWorkItemId(projectRoot, config, { id, title }) {
  const root = atelierRootOf(projectRoot, config)
  const chosen = defaultBranchRemote(root)
  // Before the folders: the fetch brings the branches where they are read.
  const registry = readRegistry(root, chosen)
  const outcome = { id, reason: null, message: null, reservation: null }
  const refused = (reason, message) => ({ ...outcome, status: NUMBER_REGISTRY_CHECK_STATUSES.refused, reason, message })

  const folder = numberRegistryFolderOf(id, workItemFolders(root, config))
  if (folder) {
    const place = folder.branch ? `sur la branche ${folder.branch}` : 'dans l’arbre courant'
    return refused(NUMBER_REGISTRY_REFUSALS.workItemExists, `le numéro est déjà porté par le dossier ${folder.name} ${place}`)
  }

  if (!registry.reason) {
    const reservation = numberRegistryReservationOf(id, registry.reservations)
    if (!reservation) return refused(NUMBER_REGISTRY_REFUSALS.notReserved, 'le numéro n’a jamais été réservé au registre')
    return { ...outcome, status: NUMBER_REGISTRY_CHECK_STATUSES.reserved, reservation }
  }

  const pending = readPendingNumbers(root)
  const highest = highestKnownNumber(projectRoot, config, chosen.remote, id.split('-')[0])
  if (isNumberRegistryIdBeyondNext(id, highest, pending.entries)) {
    const refusal = refused(NUMBER_REGISTRY_REFUSALS.beyondNextId, `le numéro dépasse le prochain numéro visible, et le registre n’est pas lu : ${registry.message}`)
    return { ...refusal, pendingProblem: pending.problem }
  }
  const unverified = { ...outcome, status: NUMBER_REGISTRY_CHECK_STATUSES.unverified, reason: registry.reason, message: registry.message, pendingProblem: pending.problem }
  // Without any remote there is no registry to catch up.
  if (registry.reason === NUMBER_REGISTRY_REASONS.noRemote) return { ...unverified, noted: false }
  const entries = insertNumberRegistryPending(pending.entries, { id, title: title.trim() })
  const noteProblem = entries === pending.entries ? null : writePendingNumbers(pending, entries)
  return { ...unverified, noted: !noteProblem && !pending.problem, noteProblem }
}
