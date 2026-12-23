import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierBin, atelierRun, commitFiles, makeSlicedRepository, temporaryDirectory } from './helpers.mjs'
import { makeProbe } from './helpers-checks.mjs'
import { clientRepository, configDirectory, hookIn, worktreeOf } from './helpers-companion.mjs'
import { clientWithCompanionInside, inClient } from './helpers-companion.mjs'

// `atelier hook-checks`, the `PostToolUse` hook of the Bash tool (FEAT-99): a check that the agent ran itself,
// identical to its configured command, counts as run by atelier. The tests only give the hook its input: the
// probe records the runs launched by atelier, never the agent's.

// The response of Claude Code for a Bash command that ended with success in the foreground.
const finished = { stdout: 'ok\n', stderr: '', interrupted: false, isImage: false, noOutputExpected: false }

// The input of the hook after `command` ran from the root `directory`; `changes` replaces fields (undefined removes one).
function bashInput(directory, command, { background, ...changes } = {}) {
  return {
    session_id: 's1',
    hook_event_name: 'PostToolUse',
    cwd: directory,
    tool_name: 'Bash',
    tool_input: { command, ...(background === undefined ? {} : { run_in_background: background }) },
    tool_response: finished,
    ...changes,
  }
}

// Runs the hook of the project `directory` with `input` (an object, or raw text), from the folder `cwd`, and checks that
// it ends with code 0 and prints nothing.
function runHook(directory, input, { label = '', env = {}, cwd = directory } = {}) {
  const result = spawnSync(process.execPath, [atelierBin, 'hook-checks'], {
    cwd,
    encoding: 'utf8',
    input: typeof input === 'string' ? input : JSON.stringify(input),
    env: { ...process.env, CLAUDE_PROJECT_DIR: directory, CLAUDE_CONFIG_DIR: configDirectory(), ...env },
  })
  assert.equal(result.status, 0, `${label} : ${result.stdout}${result.stderr}`)
  assert.equal(`${result.stdout}${result.stderr}`, '', `${label} : le hook n’affiche rien`)
}

// A signed work item without TDD whose checks are `names`, each with a reduced command when `reduced`, and a code
// file changed since the last commit, so that the end of the turn has checks to run.
function checksRepository(names = ['tests'], { reduced = false } = {}) {
  const probe = makeProbe()
  const directory = makeSlicedRepository({ tdd: 'no' })
  const checks = names.map((name) => ({
    name,
    command: probe.command(name, 'full'),
    ...(reduced ? { reducedCommand: probe.command(name, 'reduced') } : {}),
  }))
  commitFiles(directory, {
    '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', checks }),
    'src/keep.mjs': 'export const keep = 1\n',
  }, 'feat: base')
  changeCode(directory, 2)
  return { directory, probe, command: checks[0].command }
}

function changeCode(directory, value) {
  writeFileSync(join(directory, 'src', 'keep.mjs'), `export const keep = ${value}\n`)
}

// The two greens recorded in gate.json, null for an absent one.
function greensOf(directory) {
  const path = join(directory, '.atelier', 'gate.json')
  const { lastGreen = null, lastAnyGreen = null } = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}
  return { lastGreen, lastAnyGreen }
}

const NO_GREEN = { lastGreen: null, lastAnyGreen: null }

function assertFullGreen(directory, label) {
  const { lastGreen, lastAnyGreen } = greensOf(directory)
  assert.match(String(lastGreen), /^[0-9a-f]{40,64}$/, label)
  assert.equal(lastAnyGreen, lastGreen, label)
}

function endOfTurn(directory) {
  const { status, stdout, stderr } = hookIn(directory, configDirectory(), 'hook-gate')
  assert.equal(status, 0, `${stdout}${stderr}`)
}

describe('check run by the agent: full green', () => {
  it('la commande complète du seul contrôle, réussie depuis la racine, vaut vert complet et la fin de tour ne la relance pas [FEAT-99 AC-1]', () => {
    const { directory, probe, command } = checksRepository()
    runHook(directory, bashInput(directory, command))
    assertFullGreen(directory)
    endOfTurn(directory)
    assert.deepEqual(probe.runs(), [])
  })

  it('la racine est reconnue quand la commande la nomme par un lien [FEAT-99 AC-1]', () => {
    const { directory, command } = checksRepository()
    const link = join(temporaryDirectory('atelier-feat99-link-'), 'projet')
    symlinkSync(directory, link, 'junction')
    runHook(directory, bashInput(link, command))
    assertFullGreen(directory)
  })

  it('un contrôle lancé sur deux ne change aucun vert, et la fin de tour lance les deux [FEAT-99 AC-2]', () => {
    const { directory, probe, command } = checksRepository(['lint', 'tests'])
    assert.equal(atelierRun(directory, 'checks').status, 0)
    const before = greensOf(directory)
    assertFullGreen(directory)
    changeCode(directory, 3)
    runHook(directory, bashInput(directory, command))
    assert.deepEqual(greensOf(directory), before)
    endOfTurn(directory)
    assert.deepEqual(probe.runs(), ['lint:full', 'tests:full', 'lint:full', 'tests:full'])
  })

  it('en mode compagnon, la commande du contrôle vaut vert complet depuis le dépôt client, jamais depuis le compagnon [FEAT-99 AC-1, AC-4]', () => {
    const probe = makeProbe()
    const command = probe.command('tests', 'full')
    const { configDir, companion, project } = clientWithCompanionInside({ config: { checks: [{ name: 'tests', command }] } })
    const env = { CLAUDE_CONFIG_DIR: configDir }
    runHook(project, bashInput(companion, command), { label: 'depuis le compagnon', env, cwd: companion })
    assert.deepEqual(greensOf(project), NO_GREEN, 'depuis le compagnon')
    runHook(project, bashInput(project, command), { label: 'depuis le client', env })
    assertFullGreen(project, 'depuis le client')
    assert.deepEqual(greensOf(companion), NO_GREEN, 'le vert vit dans le dépôt client')
    // The recorded state is the client's: `atelier checks` finds it green there and runs nothing.
    const checks = inClient(project, configDir, 'checks')
    assert.equal(checks.status, 0, checks.output)
    assert.deepEqual(probe.runs(), [], 'le vert vaut pour l’état du dépôt client')
  })
})

describe('check run by the agent: no green in doubt', () => {
  // Each input leaves the project without a green; the same project then accepts the valid input, so that
  // only the difference between the two is judged. `cwd` is the folder the hook runs from, the root by default.
  function assertNoneRecorded({ directory, command }, inputs) {
    for (const [label, input, cwd] of inputs) {
      runHook(directory, input, { label, cwd })
      assert.deepEqual(greensOf(directory), NO_GREEN, label)
    }
    runHook(directory, bashInput(directory, command))
    assertFullGreen(directory, 'entrée valide')
  }

  it('une commande qui n’est pas strictement celle du contrôle n’enregistre aucun vert [FEAT-99 AC-4]', () => {
    const repository = checksRepository(['tests'], { reduced: true })
    const { directory, probe, command } = repository
    const others = {
      tube: `${command} | tail -5`,
      redirection: `${command} > sortie.txt`,
      'arguments ajoutés': `${command} --watch`,
      'cd vers la racine': `cd "${directory}" && ${command}`,
      'espace avant': ` ${command}`,
      'espace après': `${command} `,
      'retour à la ligne après': `${command}\n`,
      'espace doublé': command.replace(' ', '  '),
      'commande réduite': probe.command('tests', 'reduced'),
      'autre commande': 'git status',
    }
    assertNoneRecorded(repository, Object.entries(others).map(([label, other]) => [label, bashInput(directory, other)]))
  })

  it('une commande en arrière-plan, en échec, interrompue ou au résultat inconnu n’enregistre aucun vert [FEAT-99 AC-4]', () => {
    const repository = checksRepository()
    const { directory, command } = repository
    const task = { backgroundTaskId: 'b1x2y3', backgroundOutputPath: '/tmp/tasks/b1x2y3.output' }
    assertNoneRecorded(repository, [
      ['lancée en arrière-plan', bashInput(directory, command, { background: true, tool_response: { ...finished, ...task } })],
      ['passée en arrière-plan', bashInput(directory, command, { tool_response: { ...finished, ...task, timedOutAfterMs: 2000 } })],
      ['échec', bashInput(directory, command, { hook_event_name: 'PostToolUseFailure', tool_response: undefined, error: 'Exit code 1', is_interrupt: false })],
      ['interrompue', bashInput(directory, command, { tool_response: { ...finished, interrupted: true } })],
      ['code non nul interprété', bashInput(directory, command, { tool_response: { ...finished, returnCodeInterpretation: 'Files differ', exitMeaning: 'files_differ' } })],
    ])
  })

  it('une commande lancée hors de la racine, ou d’un dossier inconnu, n’enregistre aucun vert [FEAT-99 AC-4]', () => {
    const repository = checksRepository()
    const { directory, command } = repository
    // The hook runs from the announced folder, as in a session: only the project root tells that it is elsewhere.
    const elsewhere = {
      'sous-dossier': join(directory, 'src'),
      'dossier parent': join(directory, '..'),
      'worktree d’un sous-agent': worktreeOf(directory),
    }
    assertNoneRecorded(repository, [
      ...Object.entries(elsewhere).map(([label, folder]) => [label, bashInput(folder, command), folder]),
      ...[undefined, null, '', 42].map((cwd) => [`cwd ${JSON.stringify(cwd) ?? 'absent'}`, bashInput(directory, command, { cwd })]),
    ])
  })
})

describe('check run by the agent: silent when nothing can be recorded', () => {
  const commandOfAgent = 'npm test'

  // A repository whose `.claude/atelier.json` holds `text`.
  function configuredRepository(text) {
    const directory = clientRepository()
    mkdirSync(join(directory, '.claude'))
    writeFileSync(join(directory, '.claude', 'atelier.json'), text)
    return directory
  }

  const projects = {
    'sans configuration atelier': () => clientRepository(),
    'sans contrôle configuré': () => configuredRepository(JSON.stringify({ workItemsDir: 'docs/work-items', checks: [] })),
    'à la configuration illisible': () => configuredRepository('{illisible'),
  }
  for (const [label, makeProject] of Object.entries(projects)) {
    it(`dans un projet ${label}, sort avec le code 0 sans rien afficher ni écrire [FEAT-99 AC-5]`, () => {
      const directory = makeProject()
      runHook(directory, bashInput(directory, commandOfAgent))
      assert.equal(existsSync(join(directory, '.atelier')), false)
    })
  }

  it('une entrée illisible ou qui n’est pas un objet n’affiche rien et n’enregistre aucun vert [FEAT-99 AC-5]', () => {
    const { directory } = checksRepository()
    for (const input of ['', '{illisible', 'null', '[]', '"npm test"', '{}']) {
      runHook(directory, input, { label: JSON.stringify(input) })
      assert.deepEqual(greensOf(directory), NO_GREEN, JSON.stringify(input))
    }
  })

  it('quand l’état du code est impossible à calculer, n’affiche rien et n’enregistre aucun vert [FEAT-99 AC-5]', () => {
    const { directory, command } = checksRepository()
    rmSync(join(directory, '.atelier'), { recursive: true, force: true })
    writeFileSync(join(directory, '.atelier'), 'un fichier à la place du dossier\n')
    runHook(directory, bashInput(directory, command), { label: '.atelier est un fichier' })
    assert.equal(readFileSync(join(directory, '.atelier'), 'utf8'), 'un fichier à la place du dossier\n')

    const outsideGit = temporaryDirectory('atelier-feat99-nogit-')
    mkdirSync(join(outsideGit, '.claude'))
    writeFileSync(join(outsideGit, '.claude', 'atelier.json'), JSON.stringify({ checks: [{ name: 'tests', command: commandOfAgent }] }))
    runHook(outsideGit, bashInput(outsideGit, commandOfAgent), { label: 'hors de git' })
    assert.deepEqual(greensOf(outsideGit), NO_GREEN)
  })
})

describe('check run by the agent: reused by the commands', () => {
  for (const cliArguments of [['checks'], ['close-check'], ['set-status', 'done']]) {
    it(`${cliArguments.join(' ')} ne relance pas les contrôles sur l’état vert enregistré par le hook, et les relance après un changement [FEAT-99 AC-6]`, () => {
      const { directory, probe, command } = checksRepository()
      runHook(directory, bashInput(directory, command))
      atelierRun(directory, ...cliArguments)
      assert.deepEqual(probe.runs(), [], 'même état')
      changeCode(directory, 3)
      atelierRun(directory, ...cliArguments)
      assert.deepEqual(probe.runs(), ['tests:full'], 'état changé')
    })
  }

  it('checks --force relance les contrôles sur l’état vert enregistré par le hook, et retrouve le même état [FEAT-99 AC-6]', () => {
    const { directory, probe, command } = checksRepository()
    runHook(directory, bashInput(directory, command))
    const recorded = greensOf(directory)
    assert.equal(atelierRun(directory, 'checks', '--force').status, 0)
    assert.deepEqual(probe.runs(), ['tests:full'])
    assert.deepEqual(greensOf(directory), recorded)
  })
})

describe('command that is not a check: nothing computed, nothing written', () => {
  // The files of `.atelier/`, with their content and modification time.
  function atelierFiles(directory) {
    const folder = join(directory, '.atelier')
    return readdirSync(folder).sort().map((name) => [name, statSync(join(folder, name)).mtimeMs, readFileSync(join(folder, name), 'base64')])
  }

  // Runs the hook and gives the number of node processes (counted by a preload) and whether git was run (GIT_TRACE).
  function processesOf(directory, input) {
    const folder = temporaryDirectory('atelier-feat99-count-')
    const nodes = join(folder, 'nodes')
    const trace = join(folder, 'git.log')
    mkdirSync(nodes)
    const counter = new URL('../../../scripts/measure-tests-node-counter.mjs', import.meta.url).href
    runHook(directory, input, { env: { NODE_OPTIONS: `--import=${counter}`, ATELIER_MEASURE_NODE_DIR: nodes, GIT_TRACE: trace } })
    return { nodes: readdirSync(nodes).length, git: existsSync(trace) && readFileSync(trace, 'utf8') !== '' }
  }

  it('ne lance qu’un node et aucun git, et laisse gate.json et gate-index intacts, avec ou sans vert enregistré [FEAT-99 AC-7]', () => {
    const { directory, command } = checksRepository()
    const other = bashInput(directory, 'git status')

    const untouched = atelierFiles(directory)
    assert.deepEqual(processesOf(directory, other), { nodes: 1, git: false }, 'sans vert enregistré')
    assert.deepEqual(atelierFiles(directory), untouched)

    // The check itself runs git: the trace does see the git processes of the hook.
    assert.deepEqual(processesOf(directory, bashInput(directory, command)), { nodes: 1, git: true }, 'contrôle')
    assert.ok(existsSync(join(directory, '.atelier', 'gate-index')))
    changeCode(directory, 3)
    const recorded = atelierFiles(directory)
    assert.deepEqual(processesOf(directory, other), { nodes: 1, git: false }, 'avec un vert enregistré')
    assert.deepEqual(atelierFiles(directory), recorded)
  })
})
