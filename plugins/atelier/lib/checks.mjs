// Checks of the project (tests, lint…) run once per state of the working tree: the cached result.
// Pure functions: no access to the disk, git or the environment.

// ---------- Checks state ----------

// Whether the checks already passed on this working tree (`tree` from the gate's index, null
// when it could not be computed). Shared by the Stop hook and the commands that run the checks.
export function checksGreenOn(state, tree) {
  return tree !== null && state?.lastGreen === tree
}

// Whether a pass was recorded on this tree at any level, reduced or full.
export function anyGreenOn(state, tree) {
  return tree !== null && state?.lastAnyGreen === tree
}

// The gate state once the checks passed on `tree` at `level` ('full' or 'reduced'): a full pass
// moves both greens, a reduced one only the green at any level; unchanged when the tree is unknown.
export function withGreen(state, tree, level = 'full') {
  if (tree === null) {
    return state
  }
  return level === 'full' ? { ...state, lastGreen: tree, lastAnyGreen: tree } : { ...state, lastAnyGreen: tree }
}

// ---------- Command run by the agent ----------

// The keys Claude Code gives to the response of a Bash command that ended with success in the foreground.
// An allow list, as they are not documented: any other key (background task, interpreted exit code,
// new signal) means "not known", since a false green would last until the closing.
const FINISHED_RESPONSE_KEYS = new Set([
  'stdout', 'stderr', 'interrupted', 'isImage', 'noOutputExpected',
  'persistedOutputPath', 'persistedOutputSize', 'stdoutHoldsOutputEnd',
])

// The parameters of the Bash tool that leave the run where and as the hook reads it. An allow list too:
// `_host` runs the command on another machine, whose success says nothing about the local tree.
const KNOWN_INPUT_KEYS = new Set([
  'command', 'description', 'timeout', 'run_in_background', 'dangerouslyDisableSandbox',
])

const isPlainObject = (value) => typeof value === 'object' && value !== null && !Array.isArray(value)

// The command of a `PostToolUse` input when it says that a Bash command ran in the foreground and ended
// with success, exactly as it was run; otherwise null.
export function finishedCommandOf(input) {
  if (!isPlainObject(input) || input.tool_name !== 'Bash') return null
  const { tool_input: toolInput, tool_response: response } = input
  if (!isPlainObject(toolInput) || typeof toolInput.command !== 'string') return null
  if (!Object.keys(toolInput).every((key) => KNOWN_INPUT_KEYS.has(key))) return null
  if (toolInput.run_in_background !== undefined && toolInput.run_in_background !== false) return null
  if (!isPlainObject(response) || response.interrupted !== false) return null
  if (typeof response.stdout !== 'string' || typeof response.stderr !== 'string') return null
  if (!Object.keys(response).every((key) => FINISHED_RESPONSE_KEYS.has(key))) return null
  return toolInput.command
}

// Whether `command` is strictly the full command of a configured check.
export function isCheckCommand(config, command) {
  return config.checks.some((check) => check.command === command)
}

// ---------- Partial greens ----------

// The `partialGreen` key of the gate state: the full commands that succeeded on one state of the code,
// while some check is still missing for a full green. Commands rather than check names, since the command
// of a check may change without the state of the code changing.
const isPartialGreen = (value) => isPlainObject(value)
  && Object.keys(value).length === 2
  && typeof value.tree === 'string'
  && Array.isArray(value.commands)
  && value.commands.every((command) => typeof command === 'string')

// The gate state taken from the parsed content of `gate.json` (`undefined` when it could not be read or
// parsed), and the message to show when something in it is faulty and ignored (null otherwise). Strict
// reading: nothing is drawn from an unexpected shape.
export function readableGateState(content) {
  if (!isPlainObject(content)) {
    return { state: {}, problem: 'atelier : .atelier/gate.json est illisible, son contenu est ignoré.' }
  }
  const { partialGreen, ...others } = content
  if (partialGreen === undefined || isPartialGreen(partialGreen)) {
    return { state: content, problem: null }
  }
  return { state: others, problem: 'atelier : la clé « partialGreen » de .atelier/gate.json a une forme inattendue, elle est ignorée.' }
}

// The gate state once `command` succeeded on `tree`: fully green when every configured command has now
// succeeded on it (the partial greens are then dropped), otherwise the command joins the partial greens of
// this tree. Those of another tree are replaced. `state` comes from readableGateState.
export function withPassedCommand(state, tree, config, command) {
  const { partialGreen, ...others } = state
  const passed = new Set(partialGreen?.tree === tree ? partialGreen.commands : [])
  passed.add(command)
  if (config.checks.every((check) => passed.has(check.command))) {
    return withGreen(others, tree, 'full')
  }
  return { ...others, partialGreen: { tree, commands: [...passed] } }
}

// ---------- Reduced commands ----------

// The reduced command of a check: a non-empty text (trimmed), otherwise null (full command used).
export function validReducedCommand(check) {
  const command = check?.reducedCommand
  return typeof command === 'string' && command.trim() !== '' ? command.trim() : null
}

// Whether at least one check of the configuration has a valid reduced command.
export function hasReducedCommands(config) {
  return config.checks.some((check) => validReducedCommand(check) !== null)
}

// The command to run for each check, in the order of the configuration: the reduced one when the
// check has a valid one and the list of changed code files is known (`changed` not null), else the full one.
export function checksPlan(config, changed) {
  return config.checks.map((check) => {
    const reduced = changed === null ? null : validReducedCommand(check)
    return reduced === null
      ? { check, command: check.command, level: 'full' }
      : { check, command: reduced, level: 'reduced' }
  })
}

// One problem per check whose `reducedCommand` is present but not a non-empty text (null included);
// such a check simply runs its full command.
export function reducedCommandProblems(config) {
  return config.checks
    .filter((check) => check?.reducedCommand !== undefined && validReducedCommand(check) === null)
    .map((check) => `Contrôle « ${check.name} » : reducedCommand doit être un texte non vide ; sa commande complète est lancée à la place.`)
}
