// The name of the person who decides, read from the user's Claude settings and the environment.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { chooseUserName, MISSING_USER_NAME, USER_NAME_VARIABLE } from '../user.mjs'
import { claudeDirectory } from './companion-roots.mjs'

// The settings are read at each call: a name set during a session applies at once.
function settingsText() {
  try {
    return readFileSync(join(claudeDirectory(), 'settings.json'), 'utf8')
  } catch {
    return null
  }
}

// The name, or null: an absent or unreadable settings file never fails the command.
export function userName() {
  return chooseUserName(settingsText(), process.env[USER_NAME_VARIABLE])
}

// The name of a command that records a decision, or the end of the command: to call before any write.
export function requireUserName() {
  const name = userName()
  if (name === null) {
    console.error(MISSING_USER_NAME)
    process.exit(2)
  }
  return name
}
