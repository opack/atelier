// Whether /atelier:new stays on the branch it created: resolved from its parameters, then the
// user's plugin option, then the default. Pure logic, no I/O.

import { isUnsetOption } from './common.mjs'

// Values of the `switch_after_new` option → mode.
export const SWITCH_MODES = { rester: 'stay', revenir: 'return', demander: 'ask' }

function userMode(value, warnings) {
  if (isUnsetOption(value)) return null
  const normalized = String(value).trim().toLowerCase()
  if (Object.hasOwn(SWITCH_MODES, normalized)) return SWITCH_MODES[normalized]
  warnings.push(`Option switch_after_new : valeur « ${String(value).trim()} » inconnue, ignorée (valeurs possibles : ${Object.keys(SWITCH_MODES).join(', ')}).`)
  return null
}

export function resolveSwitchAfterNew({ userOption, toStay, toReturn } = {}) {
  if (toStay && toReturn) {
    return { mode: null, warnings: [], refusal: '--switch et --no-switch se contredisent. Indique un seul des deux.' }
  }
  const warnings = []
  const configured = userMode(userOption, warnings)
  const requested = toStay ? 'stay' : toReturn ? 'return' : null
  return { mode: requested ?? configured ?? 'stay', warnings, refusal: null }
}
