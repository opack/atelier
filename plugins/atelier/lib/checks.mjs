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
