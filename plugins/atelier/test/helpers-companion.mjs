import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierBin, commit, git, temporaryDirectory } from './helpers.mjs'

// Utilities of the companion tests (FEAT-52): a registry kept under a temporary
// `CLAUDE_CONFIG_DIR`, never the real one of the machine, and client repositories without atelier.

// A temporary Claude configuration directory, to pass as `CLAUDE_CONFIG_DIR`.
function configDirectory() {
  return temporaryDirectory('atelier-config-')
}

function registryPathOf(configDir) {
  return join(configDir, 'atelier', 'companions.json')
}

// The registry written under `configDir`, parsed; `null` when there is none.
function readRegistry(configDir) {
  const file = registryPathOf(configDir)
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null
}

function registryText(configDir) {
  const file = registryPathOf(configDir)
  return existsSync(file) ? readFileSync(file, 'utf8') : null
}

// Writes `content` (an object, or raw text) as the registry under `configDir`.
function writeRegistry(configDir, content) {
  mkdirSync(join(configDir, 'atelier'), { recursive: true })
  writeFileSync(registryPathOf(configDir), typeof content === 'string' ? content : JSON.stringify(content, null, 2))
}

// A client repository: no `.claude/atelier.json`, one commit, and the given remotes ({ name: url }).
function clientRepository(remotes = {}) {
  const directory = temporaryDirectory('atelier-client-')
  git(directory, 'init', '-q', '-b', 'main')
  writeFileSync(join(directory, 'README.md'), '# Client\n')
  git(directory, 'add', '.')
  commit(directory, 'chore: init')
  for (const [name, url] of Object.entries(remotes)) git(directory, 'remote', 'add', name, url)
  return directory
}

// An empty directory meant to become a companion.
function companionDirectory() {
  return temporaryDirectory('atelier-companion-')
}

// Runs the CLI in `directory` with `env` added to the environment (`CLAUDE_CONFIG_DIR` most often);
// a key set to `undefined` is removed from the environment.
function atelierWithEnv(directory, env, ...cliArguments) {
  const fullEnv = { ...process.env, CLAUDE_PROJECT_DIR: directory, ...env }
  for (const [key, value] of Object.entries(fullEnv)) if (value === undefined) delete fullEnv[key]
  const result = spawnSync(process.execPath, [atelierBin, ...cliArguments], { cwd: directory, encoding: 'utf8', env: fullEnv })
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '', output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

// `atelier companion register <companion>` in `directory`, with the registry under `configDir`.
function register(directory, configDir, companion) {
  return atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDir }, 'companion', 'register', companion)
}

export {
  configDirectory, registryPathOf, readRegistry, registryText, writeRegistry,
  clientRepository, companionDirectory, atelierWithEnv, register,
}
