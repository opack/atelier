// `atelier reserve <TYPE> '<titre>'`: validates the arguments before any access to the remote, then reserves.
// `atelier reserve --sync`: the catch-up of the pending numbers alone; `--drop <ID>`: forgets one of them.
// `atelier next-id <TYPE>`: the identifier that would come next, read without the network and without any write.

import { WORK_ITEM_TYPES } from '../common.mjs'
import { nextWorkItemId } from '../identifiers.mjs'
import { NUMBER_REGISTRY_REASONS, numberRegistryArgumentsProblem } from '../registry.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { dropPendingNumber, nextUnreservedId, reserveNumber, syncPendingNumbers } from './registry.mjs'

const USAGE = 'Usage : atelier reserve [--json] <TYPE> \'<titre>\' | [--json] --sync | --drop <ID>'

// Exit codes: a number given without being reserved, or a catch-up that could not be done; a pending number that
// stays to be renumbered (collision, or below the counter), which wins over the former.
const NOT_RESERVED = 3
const TO_RENUMBER = 5

const SYNC = '--sync'
const DROP = '--drop'
const CATCH_UP_OPTIONS = [SYNC, DROP]

function usageError(message) {
  console.error(message)
  process.exit(1)
}

export function commandReserve(commandArguments) {
  const json = commandArguments.includes('--json')
  const [first, ...rest] = commandArguments.filter((argument) => argument !== '--json')
  if (first === DROP) return drop(rest)
  if (first === SYNC) return sync(rest, json)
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

// Prints the outcome of a reservation or of a catch-up, and ends with its exit code.
function report(outcome, json) {
  const { id, reserved, reason, message, caughtUp, collisions, belowCounter, problem, noteProblem, removeProblem } = outcome
  if (problem && problem !== noteProblem) console.error(`Avertissement : ${problem}.`)
  if (json) {
    console.log(JSON.stringify({
      id, reserved, reason, message, caughtUp,
      collisions: collisions.map(({ id: pendingId, reservation }) => ({ id: pendingId, reservation })),
      belowCounter: belowCounter.map(({ id: pendingId }) => pendingId),
    }))
  } else if (id) {
    console.log(id)
  }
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
  if (collisions.length || belowCounter.length) process.exit(TO_RENUMBER)
  if (failed) process.exit(NOT_RESERVED)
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
