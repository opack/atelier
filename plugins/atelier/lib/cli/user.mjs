// The name of the person who decides, read from the user's Claude settings and the environment, and written
// in these settings by `set-user`.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chooseUserName, invalidSettingsMessage, MISSING_USER_NAME, nameToSet, settingsWithUserName, USER_NAME_VARIABLE, userNameSetMessage } from '../user.mjs'
import { claudeDirectory } from './companion-roots.mjs'

function settingsPath() {
  return join(claudeDirectory(), 'settings.json')
}

// The settings are read at each call: a name set during a session applies at once.
function settingsText() {
  try {
    return readFileSync(settingsPath(), 'utf8')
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

// ---------- set-user ----------

function refuse(message) {
  console.error(message)
  process.exit(2)
}

export function commandSetUser(argumentList) {
  const { name, refusal } = nameToSet(argumentList)
  if (refusal) refuse(refusal)
  const path = settingsPath()
  // Unlike userName, only a missing file is replaced: one that cannot be read fails the command.
  let current = null
  try {
    current = readFileSync(path, 'utf8')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  const updated = settingsWithUserName(current, name)
  if (updated === null) refuse(invalidSettingsMessage(path))
  mkdirSync(claudeDirectory(), { recursive: true })
  // Written in place: a rename would replace settings that are a symbolic link.
  writeFileSync(path, updated)
  console.log(userNameSetMessage(name, path, { cloud: process.env.CLAUDE_CODE_REMOTE === 'true' }))
}
