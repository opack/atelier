// Shared by the tests of cloning a companion (FEAT-111): a prepared client project, the clone command run in the
// test's process, recorders that stand for ssh, and the checks of a refused clone.

import assert from 'node:assert/strict'
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { assertLine, temporaryDirectory } from './helpers.mjs'
import { atelierWithEnv, clientRepository, configDirectory, excludeInProject, registryText, writeRegistry } from './helpers-companion.mjs'

// `text` as a regular expression that matches it literally.
function literal(text) {
  return new RegExp(text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
}

// A client project whose `.atelier/companion` is prepared: the folder exists, empty, and git ignores it.
function preparedProject() {
  const project = clientRepository({ origin: 'https://github.com/client/app.git' })
  excludeInProject(project, '.atelier/')
  const place = join(project, '.atelier', 'companion')
  mkdirSync(place, { recursive: true })
  return { project, place }
}

// A registry that already names another project's companion, so that any change to it shows.
function filledRegistry() {
  const configDir = configDirectory()
  writeRegistry(configDir, { 'github.com/client/other': join(temporaryDirectory('atelier-other-'), 'other-atelier') })
  return configDir
}

// `atelier companion clone <address> <place>` run in `directory`, with the registry under `configDir`; `env` is added.
function clone(directory, configDir, address, place, env = {}) {
  return atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDir, ...env }, 'companion', 'clone', address, place)
}

// A program that records its arguments and fails, as a command line (git runs it through a shell): a stand-in for ssh.
function callRecorder() {
  const directory = temporaryDirectory('atelier-recorder-')
  const script = join(directory, 'record.mjs').replaceAll('\\', '/')
  const log = join(directory, 'calls.log').replaceAll('\\', '/')
  writeFileSync(script, "import { appendFileSync } from 'node:fs'\nappendFileSync(process.argv[2], process.argv.slice(3).join(' ') + '\\n')\nprocess.exit(1)\n")
  return { command: `"${process.execPath.replaceAll('\\', '/')}" "${script}" "${log}"`, calls: () => (existsSync(log) ? readFileSync(log, 'utf8') : '') }
}

// Checks that `message` gives, on one line, the `git clone` to run by hand: `address` (credentials masked) and `place`.
function assertManualClone(message, address, place, label = '') {
  assertLine(message, [/git clone /, literal(address), literal(place)], `${label} commande manuelle`)
}

// Checks a refused clone: a non-zero exit, a message that gives the `git clone` of `address` to run by hand, the place
// left empty and the registry as it was.
function assertRefused(run, address, place, configDir, registryBefore, label = '') {
  assert.notEqual(run.status, 0, `${label} ${run.output}`)
  assertManualClone(run.stderr, address, place, label)
  assert.deepEqual(readdirSync(place), [], label)
  assert.equal(registryText(configDir), registryBefore, label)
}

// An askpass program, as git runs it (an executable path, no shell): it records that it was called and answers nothing.
function askpassRecorder() {
  const directory = temporaryDirectory('atelier-askpass-')
  const script = join(directory, 'askpass.sh')
  const log = join(directory, 'calls.log')
  writeFileSync(script, `#!/bin/sh\necho "$*" >> "${log.replaceAll('\\', '/')}"\nexit 1\n`)
  chmodSync(script, 0o755)
  return { path: script, calls: () => (existsSync(log) ? readFileSync(log, 'utf8') : '') }
}

export { askpassRecorder, assertManualClone, assertRefused, callRecorder, clone, filledRegistry, literal, preparedProject }
