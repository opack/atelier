import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { createServer as createHttpServer } from 'node:http'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { assertLine, atelierBin, git, temporaryDirectory } from './helpers.mjs'
import {
  atelierWithEnv, clientRepository, companionRepository, configDirectory, excludeInProject, readRegistry, register, registryText, worktreeOf,
  writeRegistry,
} from './helpers-companion.mjs'
import * as companionCreate from '../lib/cli/companion-create.mjs'
import * as companionPlace from '../lib/companion-place.mjs'

// Cloning an existing companion (FEAT-111): `atelier companion clone <address> <place>` clones it at a prepared place,
// without ever asking for anything and within 60 s; a failure leaves the place empty, the registry untouched and a
// message that gives the `git clone` to run by hand, the credentials of the address masked everywhere.

const KEY = 'github.com/client/app'

// Credentials no ordinary message would hold, so that finding them proves a leak.
const USER = 'jdupont-x7'
const SECRET = 's3cr3t-Q9'
const LEAK = new RegExp(`${USER}|${SECRET}`)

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

// The same command run by the binary, so that a server of this process can answer git; its standard input stays
// open (a prompt would wait on it), and the run is stopped after `limit` milliseconds.
function cloneAsync(directory, configDir, address, place, env = {}, limit = 20000) {
  const childEnv = { ...process.env, CLAUDE_PROJECT_DIR: directory, CLAUDE_CONFIG_DIR: configDir, ...env }
  // The variables that keep git from prompting must come from the CLI, not from the test run.
  for (const key of ['GIT_TERMINAL_PROMPT', 'GCM_INTERACTIVE', 'GIT_SSH_COMMAND', 'SSH_ASKPASS']) delete childEnv[key]
  return new Promise((resolve) => {
    const started = Date.now()
    const child = spawn(process.execPath, [atelierBin, 'companion', 'clone', address, place], { cwd: directory, env: childEnv, stdio: ['pipe', 'pipe', 'pipe'] })
    let stdout = ''
    let stderr = ''
    child.stdout.on('data', (chunk) => { stdout += chunk })
    child.stderr.on('data', (chunk) => { stderr += chunk })
    const timer = setTimeout(() => child.kill(), limit)
    child.on('close', (status) => {
      clearTimeout(timer)
      child.stdin.destroy()
      resolve({ status, stdout, stderr, output: `${stdout}${stderr}`, elapsed: Date.now() - started })
    })
  })
}

// A local HTTP server that answers every request with 401 and a Basic challenge, as a forge asking for credentials does.
async function credentialsServer() {
  const server = createHttpServer((request, response) => {
    response.writeHead(401, { 'WWW-Authenticate': 'Basic realm="client"' })
    response.end()
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, url: `http://127.0.0.1:${server.address().port}/client/app-atelier.git` }
}

// A local port nothing listens on: a connection to it is refused at once.
async function closedPort() {
  const server = createServer()
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address()
  await new Promise((resolve) => server.close(resolve))
  return port
}

// A program that records its arguments and fails, as a command line (git runs it through a shell): a stand-in for ssh.
function callRecorder() {
  const directory = temporaryDirectory('atelier-recorder-')
  const script = join(directory, 'record.mjs').replaceAll('\\', '/')
  const log = join(directory, 'calls.log').replaceAll('\\', '/')
  writeFileSync(script, "import { appendFileSync } from 'node:fs'\nappendFileSync(process.argv[2], process.argv.slice(3).join(' ') + '\\n')\nprocess.exit(1)\n")
  return { command: `"${process.execPath.replaceAll('\\', '/')}" "${script}" "${log}"`, calls: () => (existsSync(log) ? readFileSync(log, 'utf8') : '') }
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

// A credential helper, as git runs it (through a shell): it records the GIT_TERMINAL_PROMPT it sees and gives nothing.
function credentialHelperRecorder() {
  const directory = temporaryDirectory('atelier-credential-')
  const script = join(directory, 'helper.mjs').replaceAll('\\', '/')
  const log = join(directory, 'calls.log').replaceAll('\\', '/')
  writeFileSync(script, "import { appendFileSync } from 'node:fs'\nappendFileSync(process.argv[2], `GIT_TERMINAL_PROMPT=${process.env.GIT_TERMINAL_PROMPT ?? ''}\\n`)\n")
  return {
    config: { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'credential.helper', GIT_CONFIG_VALUE_0: `!"${process.execPath.replaceAll('\\', '/')}" "${script}" "${log}"` },
    calls: () => (existsSync(log) ? readFileSync(log, 'utf8') : ''),
  }
}

// `git clone <url>` run directly, without the CLI, with `env` added: what git does when nothing switches its prompts off.
function plainCloneAsync(url, env) {
  const target = join(temporaryDirectory('atelier-plain-clone-'), 'clone')
  return new Promise((resolve) => {
    const child = spawn('git', ['clone', '-q', url, target], { env: { ...process.env, ...env }, stdio: ['ignore', 'ignore', 'ignore'] })
    const timer = setTimeout(() => child.kill(), 15000)
    child.on('close', () => {
      clearTimeout(timer)
      resolve()
    })
  })
}

// A local TCP server that accepts connections and never answers, as a forge that hangs does.
async function silentServer() {
  const sockets = []
  const server = createServer((socket) => sockets.push(socket))
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const close = () => {
    for (const socket of sockets) socket.destroy()
    server.close()
  }
  return { port: server.address().port, close }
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

describe('cloning an existing companion', () => {
  it('clone le compagnon dans l’emplacement préparé, qui peut ensuite être enregistré, sans que l’adresse aille au registre [FEAT-111 AC-9]', () => {
    const companion = companionRepository(['FEAT-1'])
    const { project, place } = preparedProject()
    const configDir = configDirectory()
    const run = clone(project, configDir, companion, place)
    assert.equal(run.status, 0, run.output)
    assert.equal(realpathSync.native(git(place, 'rev-parse', '--show-toplevel').trim()), realpathSync.native(place))
    assert.equal(git(place, 'rev-parse', 'HEAD').trim(), git(companion, 'rev-parse', 'HEAD').trim())
    assert.ok(existsSync(join(place, '.claude', 'atelier.json')))
    assert.equal(registryText(configDir), null, 'le clonage n’enregistre rien')
    assert.equal(git(project, 'status', '--porcelain', '--untracked-files=all').trim(), '')

    const registered = register(project, configDir, place)
    assert.equal(registered.status, 0, registered.output)
    assert.deepEqual(readRegistry(configDir), { [KEY]: place })
    assert.ok(!registryText(configDir).includes(companion), 'l’adresse est dans le registre')
  })
})

describe('a clone that fails', () => {
  it('sort en erreur sur une adresse invalide, sans clone ni changement du registre [FEAT-111 AC-9]', () => {
    const { project, place } = preparedProject()
    const configDir = filledRegistry()
    const before = registryText(configDir)
    const address = join(temporaryDirectory('atelier-gone-'), 'absent.git')
    const run = clone(project, configDir, address, place)
    assertRefused(run, address, place, configDir, before)
  })

  it('refuse un dossier cible non vide sans y toucher [FEAT-111 AC-9]', () => {
    const companion = companionRepository(['FEAT-1'])
    const { project, place } = preparedProject()
    writeFileSync(join(place, 'notes.txt'), 'à garder\n')
    const configDir = filledRegistry()
    const before = registryText(configDir)
    const run = clone(project, configDir, companion, place)
    assert.notEqual(run.status, 0, run.output)
    assertManualClone(run.stderr, companion, place)
    assert.deepEqual(readdirSync(place), ['notes.txt'])
    assert.equal(readFileSync(join(place, 'notes.txt'), 'utf8'), 'à garder\n')
    assert.equal(registryText(configDir), before)
  })

  it('retire un clone qui n’a pas de .claude/atelier.json, comme le projet collé par erreur [FEAT-111 AC-9]', () => {
    const notACompanion = clientRepository()
    const { project, place } = preparedProject()
    const configDir = filledRegistry()
    const before = registryText(configDir)
    const run = clone(project, configDir, notACompanion, place)
    assertRefused(run, notACompanion, place, configDir, before)
    assert.match(run.stderr, /atelier\.json/)
  })

  it('sort en erreur sans rien demander quand le serveur exige des identifiants [FEAT-111 AC-9]', async () => {
    const { server, url } = await credentialsServer()
    try {
      const askpass = askpassRecorder()
      await plainCloneAsync(url, { GIT_ASKPASS: askpass.path, GIT_TERMINAL_PROMPT: '0' })
      assert.notEqual(askpass.calls(), '', 'témoin : git n’appelle pas le programme de saisie, le test ne prouverait rien')
      const witnessCalls = askpass.calls()

      const helper = credentialHelperRecorder()
      const { project, place } = preparedProject()
      const configDir = filledRegistry()
      const before = registryText(configDir)
      const run = await cloneAsync(project, configDir, url, place, { GIT_ASKPASS: askpass.path, ...helper.config })
      assert.ok(run.elapsed < 15000, `${run.elapsed} ms`)
      assertRefused(run, url, place, configDir, before)
      assert.equal(askpass.calls(), witnessCalls, 'le programme de saisie des identifiants a été appelé')
      assert.match(helper.calls(), /GIT_TERMINAL_PROMPT=0/, `l’invite de git n’est pas coupée\n${helper.calls()}`)
    } finally {
      server.close()
    }
  })

  it('passe ssh en mode sans question, la commande ssh de la configuration git gardée [FEAT-111 AC-9]', () => {
    const recorder = callRecorder()
    const { project, place } = preparedProject()
    const configDir = filledRegistry()
    const before = registryText(configDir)
    const sshConfig = { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.sshCommand', GIT_CONFIG_VALUE_0: recorder.command, GIT_SSH_COMMAND: undefined, GIT_SSH: undefined }
    const address = 'ssh://forge-client.example/equipe/app-atelier.git'
    const run = clone(project, configDir, address, place, sshConfig)
    assert.match(recorder.calls(), /forge-client\.example/, `la commande ssh configurée n’a pas servi\n${run.output}`)
    assert.match(recorder.calls(), /BatchMode=yes/)
    assertRefused(run, address, place, configDir, before)
  })

  it('ne laisse aucun clone partiel quand le délai est dépassé, avec la commande manuelle sans les identifiants [FEAT-111 AC-9]', () => {
    const { place } = preparedProject()
    return silentServer().then(({ port, close }) => {
      try {
        const started = Date.now()
        const message = companionCreate.cloneCompanion(`http://${USER}:${SECRET}@127.0.0.1:${port}/client/app-atelier.git`, place, { limitMs: 1000 })
        assert.ok(Date.now() - started < 7000, `${Date.now() - started} ms`)
        assert.equal(typeof message, 'string')
        assert.doesNotMatch(message, LEAK)
        assertManualClone(message, `127.0.0.1:${port}/client/app-atelier.git`, place)
        assert.deepEqual(readdirSync(place), [])
      } finally {
        close()
      }
    })
  })

  it('borne le clonage à 60 s [FEAT-111 AC-9]', () => {
    assert.equal(companionCreate.CLONE_LIMIT_MS, 60000)
  })
})

describe('the credentials of a clone address', () => {
  it('ne montre jamais les identifiants de l’adresse dans les messages [FEAT-111 AC-9]', async () => {
    const port = await closedPort()
    const { project, place } = preparedProject()
    const configDir = filledRegistry()
    const before = registryText(configDir)
    const run = clone(project, configDir, `http://${USER}:${SECRET}@127.0.0.1:${port}/client/app-atelier.git`, place)
    assertRefused(run, `127.0.0.1:${port}/client/app-atelier.git`, place, configDir, before)
    assert.doesNotMatch(run.output, LEAK)
  })

  it('ne montre pas les identifiants quand le dossier cible n’est pas vide [FEAT-111 AC-9]', () => {
    const { project, place } = preparedProject()
    writeFileSync(join(place, 'notes.txt'), 'à garder\n')
    const run = clone(project, configDirectory(), `https://${USER}:${SECRET}@forge.example/equipe/app-atelier.git`, place)
    assert.notEqual(run.status, 0, run.output)
    assert.doesNotMatch(run.output, LEAK)
    assertManualClone(run.stderr, 'forge.example/equipe/app-atelier.git', place)
  })

  it('masque l’utilisateur et le secret, ou le seul jeton, d’une adresse, et laisse les autres adresses telles quelles [FEAT-111 AC-9]', () => {
    for (const address of [`https://${USER}:${SECRET}@forge.example/equipe/app-atelier.git`, `https://${SECRET}@github.com/client/app-atelier.git`]) {
      const masked = companionPlace.maskedAddress(address)
      assert.doesNotMatch(masked, LEAK, address)
      assert.ok(masked.startsWith('https://'), masked)
      assert.ok(masked.endsWith(address.slice(address.indexOf('@') + 1)), masked)
    }
    assert.equal(companionPlace.maskedAddress('https://github.com/client/app-atelier.git'), 'https://github.com/client/app-atelier.git')
    assert.equal(companionPlace.maskedAddress('git@github.com:client/app-atelier.git'), 'git@github.com:client/app-atelier.git')
    assert.equal(companionPlace.maskedAddress('/srv/git/app-atelier.git'), '/srv/git/app-atelier.git')
  })
})

describe('cloning at a place that preparing would refuse', () => {
  it('refuse sans rien écrire, et ne renvoie à prepare que pour un emplacement non ignoré [FEAT-111 AC-9]', () => {
    const companion = companionRepository(['FEAT-1'])
    const project = clientRepository({ origin: 'https://github.com/client/app.git' })
    excludeInProject(project, '.atelier/')
    excludeInProject(project, '/alias')
    const worktree = worktreeOf(project)
    const other = clientRepository({ origin: 'https://github.com/client/app.git' })
    excludeInProject(other, '.atelier/')
    const stateFolder = join(other, '.atelier')
    const inWorktree = join(worktree, '.atelier', 'companion')
    const notIgnored = join(project, 'notes', 'companion')
    const real = join(project, '.atelier', 'companion')
    for (const folder of [stateFolder, inWorktree, notIgnored, real]) mkdirSync(folder, { recursive: true })
    symlinkSync(join(project, '.atelier'), join(project, 'alias'))
    const shortcut = join(temporaryDirectory('atelier-shortcut-'), 'raccourci')
    symlinkSync(join(project, '.atelier'), shortcut)
    const cases = {
      'dossier .atelier lui-même': { place: stateFolder, from: other, prepareHelps: false },
      'arbre d’un worktree lié, depuis la copie principale': { place: inWorktree, from: project, prepareHelps: false },
      'arbre d’un worktree lié, depuis ce worktree': { place: inWorktree, from: worktree, prepareHelps: false },
      'lien dans le projet': { place: join(project, 'alias', 'companion'), from: project, prepareHelps: false },
      'lien hors du projet': { place: join(shortcut, 'companion'), from: project, prepareHelps: false },
      'non ignoré, depuis la copie principale': { place: notIgnored, from: project, prepareHelps: true },
      'non ignoré, depuis un worktree lié': { place: notIgnored, from: worktree, prepareHelps: true },
    }
    const configDir = filledRegistry()
    const before = registryText(configDir)
    for (const [label, { place, from, prepareHelps }] of Object.entries(cases)) {
      const run = clone(from, configDir, companion, place)
      assert.notEqual(run.status, 0, `${label} : ${run.output}`)
      assert.notEqual(run.stderr.trim(), '', label)
      assert.doesNotMatch(run.stderr, /^\s+at /m, label)
      if (prepareHelps) assert.match(run.stderr, /atelier companion prepare/, label)
      else assert.doesNotMatch(run.stderr, /companion prepare/, label)
      assert.equal(registryText(configDir), before, label)
    }
    for (const folder of [stateFolder, inWorktree, notIgnored, real]) assert.deepEqual(readdirSync(folder), [], folder)
  })

  it('clone depuis un worktree lié dans le .atelier/companion préparé de la copie principale [FEAT-111 AC-9]', () => {
    const companion = companionRepository(['FEAT-1'])
    const { project, place } = preparedProject()
    const worktree = worktreeOf(project)
    const run = clone(worktree, configDirectory(), companion, place)
    assert.equal(run.status, 0, run.output)
    assert.equal(git(place, 'rev-parse', 'HEAD').trim(), git(companion, 'rev-parse', 'HEAD').trim())
    assert.ok(!existsSync(join(worktree, '.atelier', 'companion')))
  })
})
