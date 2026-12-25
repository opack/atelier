// Session title of the active work item: a format with placeholders and optional groups, rendered
// from a summary of the work item state. Pure functions: no access to the disk, git or the environment.
//
// Grammar: `{name}` is a placeholder (see PLACEHOLDERS), `{?...}` an optional group that may nest.
// Any other use of a brace is invalid.

import { STEP_COMMANDS } from './next-step.mjs'

// ---------- Step word ----------

// The short word of {step} for each step command; the words follow the next command computed by the CLI.
const STEP_WORDS = {
  [STEP_COMMANDS.new]: 'spec',
  [STEP_COMMANDS.sign]: 'spec',
  [STEP_COMMANDS.plan]: 'plan',
  [STEP_COMMANDS.writeTests]: 'tests',
  [STEP_COMMANDS.build]: 'build',
  [STEP_COMMANDS.review]: 'review',
  [STEP_COMMANDS.close]: 'bilan',
}

// The word of {step} for a closed work item, by status: the only place that carries these words, shared by
// stepWord (which produces them) and isClosed (which recognizes a closed work item by them).
const CLOSED_STEP_WORDS = { done: 'done', abandoned: 'abandoned' }

// state: { status, type, hasPlan, nextCommand } → the word of {step} ('' when there is none).
export function stepWord({ status, type, hasPlan, nextCommand }) {
  if (Object.hasOwn(CLOSED_STEP_WORDS, status)) return CLOSED_STEP_WORDS[status]
  const isPlannedEpic = String(type ?? '').toUpperCase() === 'EPIC' && status === 'signed' && Boolean(hasPlan)
  if (isPlannedEpic && nextCommand !== STEP_COMMANDS.review && nextCommand !== STEP_COMMANDS.close) return 'lots'
  const word = Object.hasOwn(STEP_WORDS, nextCommand) ? STEP_WORDS[nextCommand] : undefined
  if (word) return word
  return status === 'draft' ? 'spec' : ''
}

// ---------- Placeholders ----------

const present = (value) => (value === null || value === undefined ? '' : String(value))

// A closed work item is recognized by its step word: the summary's step must come from stepWord.
const isClosed = (summary) => Object.values(CLOSED_STEP_WORDS).includes(summary.step)

// A numbered slice only: the work item review ('work-item'), a single slice (the caller gives it a null slice
// and slice count) or no plan have none, nor does a closed work item (it shows its end state, whatever slice
// it was in). A numbered slice needs a positive integer slice count too.
const sliceNumber = (summary) => (!isClosed(summary) && Number.isInteger(summary.slice) && Number.isInteger(summary.sliceCount) && summary.sliceCount > 0 ? summary.slice : null)

const slicesOf = (summary) => (sliceNumber(summary) !== null ? present(summary.sliceCount) : '')

// The value of each placeholder, from the summary; an absent datum gives ''.
const PLACEHOLDERS = {
  id: (summary) => present(summary.id),
  title: (summary) => present(summary.title),
  type: (summary) => present(summary.type),
  epic: (summary) => present(summary.epicId).match(/(\d+)$/)?.[1] ?? '',
  epic_id: (summary) => present(summary.epicId),
  lot: (summary) => present(summary.lot),
  slice: (summary) => present(sliceNumber(summary)),
  slices: slicesOf,
  progress: (summary) => {
    // Without a numbered slice (including a closed work item), the step word.
    const slice = present(sliceNumber(summary))
    const slices = slicesOf(summary)
    return slice && slices ? `${slice}/${slices}` : present(summary.step)
  },
  step: (summary) => present(summary.step),
  branch: (summary) => present(summary.branch),
}

// ---------- Parsing ----------

class FormatError extends Error {}

// format → nodes, each { kind: 'text', text } | { kind: 'placeholder', name } | { kind: 'group', children }.
// Positions in messages are counted from 1, in characters (code points), on the faulty brace.
function parseFormat(source) {
  const format = Array.from(source)
  let index = 0

  const parseSequence = (insideGroup) => {
    const nodes = []
    let text = ''
    const flush = () => {
      if (text) nodes.push({ kind: 'text', text })
      text = ''
    }
    while (index < format.length) {
      const char = format[index]
      if (char === '}') {
        if (!insideGroup) throw new FormatError(`Accolade fermante « } » isolée à la position ${index + 1}.`)
        flush()
        index += 1
        return nodes
      }
      if (char !== '{') {
        text += char
        index += 1
        continue
      }
      flush()
      nodes.push(format[index + 1] === '?' ? parseGroup() : parsePlaceholder())
    }
    if (insideGroup) return null
    flush()
    return nodes
  }

  const parseGroup = () => {
    const start = index + 1
    index += 2
    const children = parseSequence(true)
    if (children === null) throw new FormatError(`Groupe « {? » non refermé à la position ${start}.`)
    if (children.length === 0) throw new FormatError(`Groupe vide « {?} » à la position ${start}.`)
    return { kind: 'group', children }
  }

  const parsePlaceholder = () => {
    const start = index + 1
    index += 1
    let name = ''
    while (index < format.length && format[index] !== '}') {
      if (format[index] === '{') throw new FormatError(`Accolade ouvrante « { » dans un nom de placeholder à la position ${index + 1}.`)
      name += format[index]
      index += 1
    }
    if (index >= format.length) throw new FormatError(`Placeholder « {${name} » non refermé à la position ${start}.`)
    index += 1
    if (name === '') throw new FormatError(`Placeholder vide « {} » à la position ${start}.`)
    if (!Object.hasOwn(PLACEHOLDERS, name)) {
      throw new FormatError(`Placeholder inconnu « {${name}} » à la position ${start} (connus : ${Object.keys(PLACEHOLDERS).join(', ')}).`)
    }
    return { kind: 'placeholder', name }
  }

  return parseSequence(false)
}

// ---------- Rendering ----------

const isBlank = (value) => value.trim() === ''

// A group disappears when one of its own placeholders (not those of its nested groups) is empty.
function renderNodes(nodes, summary) {
  return nodes.map((node) => {
    if (node.kind === 'text') return node.text
    if (node.kind === 'placeholder') return PLACEHOLDERS[node.name](summary)
    const ownEmpty = node.children.some((child) => child.kind === 'placeholder' && isBlank(PLACEHOLDERS[child.name](summary)))
    return ownEmpty ? '' : renderNodes(node.children, summary)
  }).join('')
}

// format → the French message of its first fault, null when the format is valid (same parsing as renderTitle).
export function formatError(format) {
  try {
    parseFormat(String(format ?? ''))
    return null
  } catch (error) {
    if (!(error instanceof FormatError)) throw error
    return error.message
  }
}

// format, summary → { title, error }: title null and a French message when the format is invalid.
// Contract: summary.step is the word stepWord gives for the work item; a closed one is recognized by it.
export function renderTitle(format, summary) {
  try {
    const nodes = parseFormat(String(format ?? ''))
    return { title: normalizeTitle(renderNodes(nodes, summary)), error: null }
  } catch (error) {
    if (!(error instanceof FormatError)) throw error
    return { title: null, error: error.message }
  }
}

// ---------- Summary ----------

// The EPIC a work item hangs from: its `rel_parent` when that parent is an EPIC, otherwise ''.
export const epicIdOf = (parents) => parents.find((parent) => /^EPIC-/i.test(parent)) ?? ''

// facts: { id, title, type, status, hasPlan, nextCommand, parents, lot, slice, sliceCount, branch } → the summary
// renderTitle reads. `step` comes from stepWord, as the contract of renderTitle requires. `lot` is the order
// of the lot of the parent EPIC plan citing the work item, read by the caller (empty when there is none).
export function titleSummary({ id, title, type, status, hasPlan, nextCommand, parents = [], lot = '', slice, sliceCount, branch }) {
  return {
    id,
    title,
    type,
    epicId: epicIdOf(parents),
    lot,
    slice,
    sliceCount,
    step: stepWord({ status, type, hasPlan, nextCommand }),
    branch,
  }
}

// ---------- Session state ----------

// The most recent sessions whose last written title is remembered.
export const REMEMBERED_SESSIONS = 50

const OFF = 'off'

// The title Claude Code gives a session renamed with `/rename auto`: atelier takes the title back.
const AUTO_TITLE = 'auto'

// Whether the format turns the title off (`off` or empty).
export const isOff = (format) => format.trim() === '' || format.trim().toLowerCase() === OFF

// A title compared without the differences of spacing (as renderTitle collapses them).
export const normalizeTitle = (title) => String(title ?? '').replace(/\s+/g, ' ').trim()

// Whether atelier writes the expected title into a session. `current` is the title the session shows
// (absent or empty when nobody named it), `last` the last title atelier wrote there (undefined when it
// never did). Atelier writes when it never wrote, when the session shows no title again, and when the
// title is still its own and the expected one changed, and when the title is the reserved word `auto`
// (`/rename auto`, whatever its case); it leaves a title given by hand alone.
export function shouldWriteTitle({ current, last, expected }) {
  if (last === undefined) return true
  const shown = normalizeTitle(current)
  if (shown === '') return true
  if (shown === normalizeTitle(last)) return normalizeTitle(expected) !== shown
  return shown.toLowerCase() === AUTO_TITLE
}

// sessions: { [sessionId]: entry kept for the session }, in order of writing → the same with `entry` kept for
// `sessionId` (now the most recent), only the most recent REMEMBERED_SESSIONS kept.
export function rememberTitle(sessions, sessionId, entry) {
  const { [sessionId]: _replaced, ...others } = sessions
  const kept = Object.entries({ ...others, [sessionId]: entry }).slice(-REMEMBERED_SESSIONS)
  return Object.fromEntries(kept)
}

// ---------- Hook answer ----------

// The session of a Project ignores `sessionTitle`: its title goes through the context of the prompt.
const PROJECT_ENTRYPOINT = 'remote_projects'

// `remote` is the value of CLAUDE_CODE_REMOTE: a cloud session only when it is exactly this.
const CLOUD_REMOTE = 'true'

const projectContext = (title) =>
  `Titre attendu de cette conversation selon atelier : ${title}. À appliquer si un outil permet de renommer la conversation et que l'utilisateur ne l'a pas nommée lui-même.`

// In a cloud session, Claude Code keeps a hook's `sessionTitle` local: the agent is also asked to carry the
// title over to the session on the server (the title is given as data, between quotation marks).
const cloudContext = (title) =>
  `Titre de cette session selon atelier : « ${title} ». Applique-le avec l'outil qui renomme la session, s'il y en a un, sans le mentionner dans ta réponse.`

const formatWarning = (problem) =>
  `Format du titre de session invalide, aucun titre n'est écrit : ${problem} Corrigez l'option session_title_format (/plugin configure atelier).`

const SILENT = Object.freeze({ output: null, entry: null })

// The decision of the title hook for one prompt: { output, entry }. `output` is the JSON the hook prints
// (null for silence); `entry` is what the session keeps from now on ({ title, warned }): a non-null entry is
// to be written, even with a null output (silence). `remote` is CLAUDE_CODE_REMOTE; `entry` in the input is
// the one kept before (undefined for a session never answered); `expected` is the title to give (null when
// the format is invalid, with its message in `problem`). A valid format clears the warning flag: one warning
// per episode of error.
export function titleHookAnswer({ entrypoint, remote, current, entry, expected, problem }) {
  if (problem) {
    if (entry?.warned) return SILENT
    // A warned session keeps the title atelier wrote, so a title given by hand stays protected.
    return { output: { systemMessage: formatWarning(problem) }, entry: { ...entry, warned: true } }
  }
  const answer = validFormatAnswer({ entrypoint, remote, current, entry, expected })
  if (answer.output === null && entry?.warned) return { output: null, entry: entry.title === undefined ? {} : { title: entry.title } }
  return answer
}

function validFormatAnswer({ entrypoint, remote, current, entry, expected }) {
  if (!expected) return SILENT
  if (entrypoint === PROJECT_ENTRYPOINT) {
    if (entry?.title !== undefined && normalizeTitle(entry.title) === normalizeTitle(expected)) return SILENT
    return { output: { hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: projectContext(expected) } }, entry: { title: expected } }
  }
  if (!shouldWriteTitle({ current, last: entry?.title, expected })) return SILENT
  const output = { hookEventName: 'UserPromptSubmit', sessionTitle: expected }
  if (remote === CLOUD_REMOTE) output.additionalContext = cloudContext(expected)
  return { output: { hookSpecificOutput: output }, entry: { title: expected } }
}
