// `atelier reserve <TYPE> '<titre>'`: validates the arguments before any access to the remote, then reserves.
// `atelier next-id <TYPE>`: the identifier that would come next, read without the network and without any write.

import { WORK_ITEM_TYPES } from '../common.mjs'
import { nextWorkItemId } from '../identifiers.mjs'
import { NUMBER_REGISTRY_NO_REMOTE, numberRegistryArgumentsProblem } from '../registry.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { nextUnreservedId, reserveNumber } from './registry.mjs'

const USAGE = 'Usage : atelier reserve [--json] <TYPE> \'<titre>\''

// Exit code of a number given without being reserved.
const NOT_RESERVED = 3

export function commandReserve(commandArguments) {
  const json = commandArguments.includes('--json')
  const [rawType, title, ...extra] = commandArguments.filter((argument) => argument !== '--json')
  const type = rawType?.toUpperCase()
  const problem = !rawType || extra.length ? USAGE : numberRegistryArgumentsProblem(type, title)
  if (problem) {
    console.error(problem === USAGE ? problem : `${problem}\n${USAGE}`)
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const { id, reserved, reason = null, problem: pendingProblem, noteProblem } = reserveNumber(projectRoot, config, { type, title })
  if (pendingProblem) console.error(`Avertissement : ${pendingProblem}.`)
  console.log(json ? JSON.stringify({ id, reserved, reason }) : id)
  if (reserved || reason === NUMBER_REGISTRY_NO_REMOTE) return
  console.error(`${id} n’est pas réservé : ${reason}.`)
  if (noteProblem) console.error(`${id} n’a pas pu être noté en attente : ${noteProblem}.`)
  process.exit(NOT_RESERVED)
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
