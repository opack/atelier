// `atelier reserve <TYPE> '<titre>'`: validates the arguments before any access to the remote, then reserves.

import { numberRegistryArgumentsProblem } from '../registry.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { reserveNumber } from './registry.mjs'

const USAGE = 'Usage : atelier reserve <TYPE> \'<titre>\''

// Exit code of a number given without being reserved.
const NOT_RESERVED = 3

export function commandReserve([rawType, title, ...extra]) {
  const type = rawType?.toUpperCase()
  const problem = !rawType || extra.length ? USAGE : numberRegistryArgumentsProblem(type, title)
  if (problem) {
    console.error(problem === USAGE ? problem : `${problem}\n${USAGE}`)
    process.exit(1)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const { id, reserved, reason } = reserveNumber(projectRoot, config, { type, title })
  console.log(id)
  if (!reserved) {
    console.error(`${id} n’est pas réservé : ${reason}.`)
    process.exit(NOT_RESERVED)
  }
}
