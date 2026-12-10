// hook-title: the `UserPromptSubmit` hook that writes the title of the active work item as the session title.
// It never blocks a prompt: any failure ends silently with code 0.

import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { formatError, renderTitle, rememberTitle, shouldWriteTitle, titleSummary } from '../title.mjs'
import { findProjectRoot, readStandardInput, resolveConfig } from './common.mjs'
import { ensureAtelierDirectory } from './companion.mjs'
import { readPointer } from './pointer.mjs'
import { activeTitleFacts, isOff, resolveFormat } from './title.mjs'

const ENTRYPOINT_VARIABLE = 'CLAUDE_CODE_ENTRYPOINT'
// The session of a Project ignores `sessionTitle`: its title goes through another channel.
const PROJECT_ENTRYPOINT = 'remote_projects'

const statePath = (projectRoot) => join(projectRoot, '.atelier', 'session-titles.json')

// The last written title of each session (empty without a file); null when the file is unreadable.
function readSessions(projectRoot) {
  const path = statePath(projectRoot)
  if (!existsSync(path)) return {}
  try {
    const sessions = JSON.parse(readFileSync(path, 'utf8'))
    if (typeof sessions !== 'object' || sessions === null || Array.isArray(sessions)) return null
    return sessions
  } catch {
    return null
  }
}

// Atomic write: a temporary file, then a rename over the state.
function writeSessions(projectRoot, config, sessions) {
  ensureAtelierDirectory(projectRoot, config)
  const path = statePath(projectRoot)
  const temporary = `${path}.${process.pid}.tmp`
  writeFileSync(temporary, JSON.stringify(sessions, null, 2))
  try {
    renameSync(temporary, path)
  } catch (error) {
    rmSync(temporary, { force: true })
    throw error
  }
}

// The title to write for this input, or null when the hook stays silent. Writes the state when it answers.
function titleToWrite(input) {
  const sessionId = input.session_id
  if (typeof sessionId !== 'string' || sessionId === '') return null
  // Project sessions: the title goes through the context of the prompt, not written here yet.
  if (process.env[ENTRYPOINT_VARIABLE] === PROJECT_ENTRYPOINT) return null
  const format = resolveFormat([])
  if (isOff(format) || formatError(format)) return null
  const projectRoot = findProjectRoot(typeof input.cwd === 'string' && input.cwd ? input.cwd : process.cwd())
  const resolved = resolveConfig(projectRoot)
  const { config, roots } = resolved
  if (roots.problem || !config) return null
  // A pointer with a problem is not trusted: the work item it designates is unknown.
  if (readPointer(projectRoot).warning) return null
  const facts = activeTitleFacts(projectRoot, resolved)
  if (!facts) return null
  const expected = renderTitle(format, titleSummary(facts)).title
  if (!expected) return null
  const known = readSessions(projectRoot)
  if (!known) {
    // Unreadable state: reset it so that the next prompt works, and stay silent for this one.
    writeSessions(projectRoot, config, {})
    return null
  }
  const last = Object.hasOwn(known, sessionId) ? known[sessionId] : undefined
  if (!shouldWriteTitle({ current: input.session_title, last, expected })) return null
  // Read again just before writing: another session may have written in between.
  writeSessions(projectRoot, config, rememberTitle(readSessions(projectRoot) ?? {}, sessionId, expected))
  return expected
}

export function hookTitle() {
  try {
    const title = titleToWrite(readStandardInput())
    if (title) console.log(JSON.stringify({ hookSpecificOutput: { hookEventName: 'UserPromptSubmit', sessionTitle: title } }))
  } catch {
    // Never block a prompt.
  }
}
