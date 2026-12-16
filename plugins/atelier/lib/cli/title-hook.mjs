// hook-title: the `UserPromptSubmit` hook that writes the title of the active work item as the session title
// (in a Project, it injects the expected title as context instead) and warns once per episode of an invalid format.
// In a cloud session it also asks the agent, through the context, to carry the title over to the server side.
// It never blocks a prompt: any failure ends silently with code 0.

import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { formatError, isOff, renderTitle, rememberTitle, titleHookAnswer, titleSummary } from '../title.mjs'
import { findProjectRoot, readStandardInput, resolveConfig } from './common.mjs'
import { ensureAtelierDirectory } from './companion.mjs'
import { readPointer } from './pointer.mjs'
import { activeTitleFacts, resolveFormat } from './title.mjs'

const ENTRYPOINT_VARIABLE = 'CLAUDE_CODE_ENTRYPOINT'

const REMOTE_VARIABLE = 'CLAUDE_CODE_REMOTE'

const statePath = (projectRoot) => join(projectRoot, '.atelier', 'session-titles.json')

// The entry { title, warned } kept for each session (empty without a file); null when the file is unreadable.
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

// The JSON to print for this input, or null when the hook stays silent. Writes the state when it answers.
function hookOutput(input) {
  const sessionId = input.session_id
  if (typeof sessionId !== 'string' || sessionId === '') return null
  const format = resolveFormat([])
  if (isOff(format)) return null
  const problem = formatError(format)
  const projectRoot = findProjectRoot(typeof input.cwd === 'string' && input.cwd ? input.cwd : process.cwd())
  const resolved = resolveConfig(projectRoot)
  const { config, roots } = resolved
  if (roots.problem || !config) return null
  // A pointer with a problem is not trusted: the work item it designates is unknown.
  if (readPointer(projectRoot).warning) return null
  const facts = activeTitleFacts(projectRoot, resolved)
  if (!facts) return null
  const expected = problem ? null : renderTitle(format, titleSummary(facts)).title
  const known = readSessions(projectRoot)
  if (!known) {
    // Unreadable state: reset it so that the next prompt works, and stay silent for this one.
    writeSessions(projectRoot, config, {})
    return null
  }
  const entry = Object.hasOwn(known, sessionId) ? known[sessionId] : undefined
  const answer = titleHookAnswer({ entrypoint: process.env[ENTRYPOINT_VARIABLE], remote: process.env[REMOTE_VARIABLE], current: input.session_title, entry, expected, problem })
  // Read again just before writing: another session may have written in between.
  if (answer.entry) writeSessions(projectRoot, config, rememberTitle(readSessions(projectRoot) ?? {}, sessionId, answer.entry))
  return answer.output
}

export function hookTitle() {
  try {
    const output = hookOutput(readStandardInput())
    if (output) console.log(JSON.stringify(output))
  } catch {
    // Never block a prompt.
  }
}
