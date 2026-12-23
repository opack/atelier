// Status band mod: refreshes the band state from the atelier CLI and draws it above the prompt.
// With the `status_footer` option, it also appends the footer stored in the state to final answers.
// Plain JavaScript, no import: the engine provides h and the hook context.

const REFRESH_TOOLS = ['Bash', 'PowerShell', 'Edit', 'Write', 'MultiEdit', 'NotebookEdit']
const STATE_REF = { plugin: 'atelier', key: 'band' }
const LAUNCH_REF = { plugin: 'atelier', key: 'launch' }
const TIMEOUT_MS = 5000

// One module serves several sessions: the counter only makes launch tokens unique,
// the last launch of each session lives in its own state.
let launches = 0

// Only the latest launch of a session may write its band.
async function refresh($) {
  const token = ++launches
  try {
    await $.state.set(LAUNCH_REF, token)
    const cwd = await $.session.root()
    // The engine gives hook variables to hooks only: name the project the hooks read.
    const env = { CLAUDE_PROJECT_DIR: cwd }
    const result = await $.process.run(['node', `${$.plugin.root}/bin/atelier`, 'status', '--band'], { cwd, env, timeoutMs: TIMEOUT_MS })
    if (result.exitCode !== 0) return
    const { lines, footer } = JSON.parse(result.stdout)
    if (!Array.isArray(lines) || typeof footer !== 'string') return
    const last = await $.state.get(LAUNCH_REF)
    if (last.value !== token) return
    await $.state.set(STATE_REF, { lines, footer })
  } catch {
    // A failed refresh keeps the last valid state.
  }
}

function styleOf(segment) {
  if (segment.tone === 'strong') return { bold: true }
  if (segment.tone === 'dim') return { dimColor: true }
  if (segment.tone === 'warning') return { color: 'warning' }
  return {}
}

// One Text per line, holding one nested Text per segment and separator.
function drawLine(Text, line) {
  if (line.length === 1) return h(Text, styleOf(line[0]), line[0].text)
  return h(
    Text,
    {},
    ...line.flatMap((segment, index) => [
      ...(index > 0 ? [h(Text, { dimColor: true }, ' · ')] : []),
      h(Text, styleOf(segment), segment.text),
    ]),
  )
}

// Runs the refresh after the event went through, without waiting for it.
async function hook($, e, next) {
  const result = await next(e)
  refresh($)
  return result
}

// Reads the footer the CLI stored; null when absent, invalid or unreadable.
async function readFooter($) {
  try {
    const { value } = await $.state.get(STATE_REF)
    return value && typeof value.footer === 'string' && value.footer !== '' ? value.footer : null
  } catch {
    return null
  }
}

// Adds the stored footer to the last text block of a final answer, just before its stop chunk.
// Engine chunks following a text block are held back so the footer lands right after that text.
async function* footerStep($, e, next) {
  const stream = next(e)
  if (e.agentId) {
    return yield* stream
  }
  let held = []
  let textIndex = null
  let holding = false
  let result
  try {
    for (;;) {
      let step
      try {
        step = await stream.next()
      } catch (error) {
        yield* held
        throw error
      }
      if (step.done) {
        result = step.value
        break
      }
      const chunk = step.value
      if (chunk.kind === 'engine' && holding) {
        held.push(chunk)
        continue
      }
      if (chunk.kind === 'stop' && chunk.stopReason === 'end_turn' && textIndex !== null) {
        const footer = await readFooter($)
        if (footer !== null) yield { kind: 'text', index: textIndex, text: footer }
      }
      const release = held
      held = []
      yield* release
      yield chunk
      holding = chunk.kind === 'text'
      if (holding) textIndex = chunk.index
    }
    yield* held
    return result
  } finally {
    await stream.return?.()
  }
}

export const register = (on, options = {}) => {
  on('session.start', hook)
  on('classic.SessionStart', hook)
  on('turn.complete', hook)
  on('classic.PostToolUse', { tool_name: REFRESH_TOOLS }, hook)
  on('classic.PostToolUseFailure', { tool_name: REFRESH_TOOLS }, hook)

  if (options.status_footer === true) on('turn.step', footerStep)

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    try {
      if (e.props && e.props.hasSurvey) return next(e)
      const { value } = await $.state.get(STATE_REF)
      if (!value || !Array.isArray(value.lines) || value.lines.length === 0) return next(e)
      const { Box, Text } = $.ui.resolve(e)
      return h(Box, { flexDirection: 'column' }, ...value.lines.map((line) => drawLine(Text, line)))
    } catch {
      return next(e)
    }
  })
}
