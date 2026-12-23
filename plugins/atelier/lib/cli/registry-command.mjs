// `atelier reserve <TYPE> '<titre>'`: validates the arguments before any access to the remote, then reserves.
// `atelier reserve --sync`: the catch-up of the pending numbers alone; `--drop <ID>`: forgets one of them;
// `--check <ID> '<titre>'`: whether a given identifier can be taken back.
// `atelier next-id <TYPE>`: the identifier that would come next, read without the network and without any write.
// The messages and the exit code of a reservation also serve `atelier adr new`.

import { FIXED_NAMES, WORK_ITEM_TYPES } from '../common.mjs'
import { nextWorkItemId } from '../identifiers.mjs'
import {
  NUMBER_REGISTRY_CHECK_STATUSES, NUMBER_REGISTRY_REASONS, numberRegistryArgumentsProblem, numberRegistryCheckProblem,
} from '../registry.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { checkWorkItemId } from './registry-check.mjs'
import { dropPendingNumber } from './registry-pending.mjs'
import { nextUnreservedId, reserveNumber, syncPendingNumbers } from './registry.mjs'

const USAGE = 'Usage : atelier reserve [--json] <TYPE> \'<titre>\' | [--json] --sync | --drop <ID> | [--json] --check <ID> \'<titre>\''

// Exit codes: a number given without being reserved, or a catch-up that could not be done; a pending number that
// stays to be renumbered (collision, or below the counter), which wins over the former. A check ends with 0 (the
// identifier can be taken back), REFUSED or NOT_RESERVED (not verified).
const REFUSED = 2
const NOT_RESERVED = 3
const TO_RENUMBER = 5

const SYNC = '--sync'
const DROP = '--drop'
const CHECK = '--check'
const CATCH_UP_OPTIONS = [SYNC, DROP, CHECK]

function usageError(message) {
  console.error(message)
  process.exit(1)
}

export function commandReserve(commandArguments) {
  const json = commandArguments.includes('--json')
  const [first, ...rest] = commandArguments.filter((argument) => argument !== '--json')
  if (first === DROP) return drop(rest)
  if (first === SYNC) return sync(rest, json)
  if (first === CHECK) return check(rest, json)
  // An option of the catch-up is never a title: a number would be consumed on a mistake of order.
  if (rest.some((argument) => CATCH_UP_OPTIONS.includes(argument))) usageError(USAGE)
  const [title, ...extra] = rest
  const type = first?.toUpperCase()
  const problem = !first || extra.length ? USAGE : numberRegistryArgumentsProblem(type, title)
  if (problem) usageError(problem === USAGE ? problem : `${problem}\n${USAGE}`)
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  report(reserveNumber(projectRoot, config, { type, title }), json)
}

function sync(extra, json) {
  if (extra.length) usageError(USAGE)
  const projectRoot = findProjectRoot()
  report(syncPendingNumbers(projectRoot, requireConfig(projectRoot)), json)
}

// An ADR is designated by `ADR NNNN`, in one or two arguments.
function drop(designation) {
  if (designation.length < 1 || designation.length > 2) usageError(USAGE)
  const id = designation.join(' ').toUpperCase()
  const projectRoot = findProjectRoot()
  const { problem } = dropPendingNumber(projectRoot, requireConfig(projectRoot), id)
  if (problem) usageError(problem)
  console.error(`${id} retiré des numéros en attente.`)
}

function check(checkArguments, json) {
  const [rawId, title, ...extra] = checkArguments
  const id = rawId?.toUpperCase()
  // As in commandReserve, an option of the catch-up is never a title.
  const problem = !rawId || title === undefined || extra.length || CATCH_UP_OPTIONS.includes(title) ? USAGE : numberRegistryCheckProblem(id, title)
  if (problem) usageError(problem === USAGE ? problem : `${problem}\n${USAGE}`)
  const projectRoot = findProjectRoot()
  reportCheck(checkWorkItemId(projectRoot, requireConfig(projectRoot), { id, title }), json)
}

// Prints the outcome of a check, and ends with its exit code.
function reportCheck({ id, status, reason, message, reservation, noted, pendingProblem, noteProblem }, json) {
  if (pendingProblem && pendingProblem !== noteProblem) console.error(`Avertissement : ${pendingProblem}.`)
  if (json) console.log(JSON.stringify({ id, status, reason, message, reservation }))
  if (status === NUMBER_REGISTRY_CHECK_STATUSES.reserved) {
    if (!json) console.log(`${id} est sans dossier et son numéro est réservé au registre : ${reservation.id} « ${reservation.title} » (${reservation.author}, ${reservation.date}).`)
    return
  }
  if (status === NUMBER_REGISTRY_CHECK_STATUSES.refused) {
    console.error(`${id} est refusé : ${message}. Réserve un identifiant par atelier reserve.`)
    process.exit(REFUSED)
  }
  console.error(`${id} n’est pas vérifié : ${message}.`)
  if (noted) console.error(`${id} est noté en attente pour le rattrapage.`)
  if (noteProblem) console.error(`${id} n’a pas pu être noté en attente : ${noteProblem}.`)
  process.exit(NOT_RESERVED)
}

// Prints the outcome of a reservation or of a catch-up, and ends with its exit code.
function report(outcome, json) {
  const { id, reserved, reason, message, caughtUp, collisions, belowCounter } = outcome
  if (json) {
    console.log(JSON.stringify({
      id, reserved, reason, message, caughtUp,
      collisions: collisions.map(({ id: pendingId, reservation }) => ({ id: pendingId, reservation })),
      belowCounter: belowCounter.map(({ id: pendingId }) => pendingId),
    }))
  } else if (id) {
    console.log(id)
  }
  const code = reportOnErrorOutput(outcome)
  if (code) process.exit(code)
}

// Prints on the error output what a reservation or a catch-up has to say. → its exit code.
export function reportOnErrorOutput({ id, reason, message, caughtUp, collisions, belowCounter, created, problem, noteProblem, removeProblem }) {
  if (problem && problem !== noteProblem) console.error(`Avertissement : ${problem}.`)
  if (created) console.error(`Branche ${FIXED_NAMES.numberRegistryBranch} créée sur le remote ${created}.`)
  if (caughtUp.length) console.error(`Numéros rattrapés : ${caughtUp.join(', ')}.`)
  if (removeProblem) console.error(`Les numéros rattrapés n’ont pas pu être retirés des numéros en attente : ${removeProblem}.`)
  for (const { id: pendingId, title, reservation } of collisions) {
    console.error(`Collision sur ${pendingId} : le numéro est pris au registre par ${reservation.id} « ${reservation.title} » (${reservation.author}, ${reservation.date}). Renumérote ${pendingId} « ${title} », puis retire-le par atelier reserve --drop ${pendingId}.`)
  }
  for (const { id: pendingId, title } of belowCounter) {
    console.error(`${pendingId} « ${title} » est sous le compteur sans réservation : rien n’est écrit. Renumérote-le ou abandonne-le, puis retire-le par atelier reserve --drop ${pendingId}.`)
  }
  const failed = Boolean(reason) && reason !== NUMBER_REGISTRY_REASONS.noRemote
  if (failed) console.error(id ? `${id} n’est pas réservé : ${message}.` : `Rattrapage impossible : ${message}.`)
  if (noteProblem) console.error(`${id} n’a pas pu être noté en attente : ${noteProblem}.`)
  if (collisions.length || belowCounter.length) return TO_RENUMBER
  return failed ? NOT_RESERVED : 0
}

export function commandNextId([rawType = '']) {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const type = rawType.toUpperCase()
  // Only work items: nextWorkItemId refuses any other type with its message.
  if (!WORK_ITEM_TYPES.includes(type)) nextWorkItemId(rawType, [])
  const { id, problem } = nextUnreservedId(projectRoot, config, type)
  if (problem) console.error(`Avertissement : ${problem}.`)
  console.log(id)
}
