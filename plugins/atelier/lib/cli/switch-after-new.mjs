// Command of the branch switch of /atelier:new: switch-after-new.

import { resolveSwitchAfterNew } from '../switch-after-new.mjs'

const PARAMETERS = { '--switch': 'toStay', '--no-switch': 'toReturn' }

function usage(message) {
  console.error(`${message}\nUsage : atelier switch-after-new [--user <valeur de l'option>] [--switch] [--no-switch]`)
  process.exit(1)
}

export function commandSwitchAfterNew(args) {
  const values = {}
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]
    if (Object.hasOwn(PARAMETERS, argument)) {
      values[PARAMETERS[argument]] = true
    } else if (argument === '--user') {
      index += 1
      if (index >= args.length) usage(`Valeur manquante pour ${argument}.`)
      values.userOption = args[index]
    } else {
      usage(`Option inconnue : ${argument}.`)
    }
  }
  const { mode, warnings, refusal } = resolveSwitchAfterNew(values)
  if (refusal) {
    console.error(`atelier : ${refusal}`)
    process.exit(2)
  }
  console.log(JSON.stringify({ mode, warnings }, null, 2))
}
