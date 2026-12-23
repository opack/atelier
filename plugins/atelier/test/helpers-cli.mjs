// Test harness for the atelier CLI: the same command run in the test process (fast) or by the binary (end to end).
// Both return { status, output, stdout, stderr }, `output` being stdout then stderr. See TEC-83 and ADR 0033.
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { format } from 'node:util'

const atelierBin = fileURLToPath(new URL('../bin/atelier', import.meta.url))

// Commands that cannot run in the process: they read the standard input, or their `main` returns a promise.
// A test recoups this list with the `commands` table of lib/cli.mjs.
const stdinCommands = ['hook-guard', 'hook-gate', 'hook-title', 'hook-checks', 'close-follow-up']
export const refusedCommands = [...stdinCommands, 'open', 'overview']

// Thrown by the fake process.exit to unwind the stack, as the real one would stop the process.
class SimulatedExit extends Error {
  constructor(code) {
    super(`process.exit(${code})`)
    this.code = code
  }
}

// A failure of the harness itself, never an outcome of the command under test.
class HarnessError extends Error {}

let running = false

function chunkToText(chunk, encoding) {
  return typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString(typeof encoding === 'string' ? encoding : 'utf8')
}

// The only exit codes a process gives back unchanged.
function isExitCode(code) {
  return Number.isInteger(code) && code >= 0 && code <= 255
}

// Runs main(args) in this process, as the binary would run it, and gives back what it wrote and its exit code.
export function runInProcess(main, directory, args, { env = {} } = {}) {
  // Refused before anything is touched, and before `main` could run.
  if (refusedCommands.includes(args[0])) {
    const instead =
      args[0] === 'close-follow-up'
        ? 'qui lit un texte sur l’entrée standard : lancer le binaire par spawnSync avec input'
        : stdinCommands.includes(args[0])
          ? 'qui lit l’entrée standard : utiliser hookIn (helpers-companion.mjs), qui la transmet au binaire'
          : 'dont main rend une promesse : utiliser atelierBinaryRun'
    throw new HarnessError(`runInProcess : la commande ${args[0]} ne peut pas tourner dans le processus, ${instead}`)
  }
  if (running) throw new HarnessError('runInProcess : appel réentrant, le processus ne porte qu’un appel à la fois')

  // Everything that is changed below is saved here and put back by the one `finally`. Saved before taking the
  // lock: process.cwd() throws when the working directory is gone, and the lock must not stay taken.
  const original = {
    cwd: process.cwd(),
    exit: process.exit,
    stdoutWrite: process.stdout.write,
    stderrWrite: process.stderr.write,
    // Only the variables we touch, present or absent (process.env is case-insensitive on Windows).
    variables: new Map(),
  }
  const remember = (name) => {
    if (!original.variables.has(name)) original.variables.set(name, name in process.env ? process.env[name] : undefined)
  }

  running = true

  const captured = { stdout: '', stderr: '' }
  let frozen = false // once the simulated exit happened, nothing more is kept, as the real process would be gone
  let exit = null // { code } of the FIRST simulated exit
  let invalidCode = null // a code the binary would not give back as is: the harness fails rather than guess

  const capture = (stream) => (chunk, encoding, callback) => {
    if (!frozen) captured[stream] += chunkToText(chunk, encoding)
    const done = typeof encoding === 'function' ? encoding : callback
    if (typeof done === 'function') done()
    return true
  }

  try {
    process.chdir(directory)
    for (const [name, value] of Object.entries({ CLAUDE_PROJECT_DIR: directory, ...env })) {
      remember(name)
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
    // A code left by an earlier run must not become this one's status.
    process.exitCode = undefined
    process.stdout.write = capture('stdout')
    process.stderr.write = capture('stderr')
    process.exit = (code) => {
      // The first exit wins: a `catch` that fails again must not change the code (the real process is already gone).
      if (!exit) {
        exit = { code: code ?? process.exitCode ?? 0 }
        frozen = true
        if (!isExitCode(exit.code)) invalidCode ??= exit.code
      }
      throw new SimulatedExit(exit.code)
    }

    let returned
    try {
      returned = main(args)
    } catch (error) {
      if (error instanceof SimulatedExit && exit) return result(checkedCode(exit.code))
      if (exit) {
        throw new HarnessError(`runInProcess : main a levé « ${format(error?.message ?? error)} » après une sortie simulée (code ${exit.code}) : le binaire se serait arrêté avant`)
      }
      // Same as bin/atelier (console.error formats the value): the message on the error output, code 1.
      captured.stderr += `${format(error?.message ?? error)}\n`
      return result(1)
    }
    if (typeof returned?.then === 'function') {
      returned.then(undefined, () => {}) // no unhandled rejection from a run we refuse
      throw new HarnessError('runInProcess : main a rendu une promesse : commande asynchrone, utiliser atelierBinaryRun')
    }
    if (exit) {
      throw new HarnessError(`runInProcess : main a rendu la main après une sortie simulée (code ${exit.code}) : le binaire se serait arrêté`)
    }
    return result(checkedCode(process.exitCode ?? 0))
  } finally {
    // The lock first: nothing below may leave it taken.
    running = false
    process.exit = original.exit
    process.stdout.write = original.stdoutWrite
    process.stderr.write = original.stderrWrite
    for (const [name, value] of original.variables) {
      if (value === undefined) delete process.env[name]
      else process.env[name] = value
    }
    process.exitCode = undefined
    process.chdir(original.cwd)
  }

  // An exit code the binary would give back as is, or the failure of the harness.
  function checkedCode(code) {
    const wrong = invalidCode ?? (isExitCode(code) ? null : code)
    if (wrong !== null) {
      throw new HarnessError(`runInProcess : code de sortie ${JSON.stringify(wrong)} : un entier de 0 à 255 est attendu, le binaire ne le rendrait pas tel quel`)
    }
    return code
  }

  function result(status) {
    return { status, output: `${captured.stdout}${captured.stderr}`, stdout: captured.stdout, stderr: captured.stderr }
  }
}

// Runs the real binary in `directory`. `env` adds variables, `undefined` removes one.
export function atelierBinaryRun(directory, args, { env = {} } = {}) {
  const childEnv = { ...process.env, CLAUDE_PROJECT_DIR: directory }
  for (const [name, value] of Object.entries(env)) {
    // Names are case-insensitive on Windows: drop any spelling before setting or removing.
    if (process.platform === 'win32') {
      for (const existing of Object.keys(childEnv)) if (existing.toLowerCase() === name.toLowerCase()) delete childEnv[existing]
    }
    if (value === undefined) delete childEnv[name]
    else childEnv[name] = value
  }
  const run = spawnSync(process.execPath, [atelierBin, ...args], { cwd: directory, env: childEnv, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8' })
  if (run.error) throw run.error
  return { status: run.status, output: `${run.stdout}${run.stderr}`, stdout: run.stdout, stderr: run.stderr }
}
