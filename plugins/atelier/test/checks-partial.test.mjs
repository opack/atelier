import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { workingTreeId } from '../lib/cli/checks.mjs'
import { atelierRun, commitFiles, makeSlicedRepository, temporaryDirectory } from './helpers.mjs'
import { makeProbe } from './helpers-checks.mjs'
import { clientWithCompanionInside, configDirectory, hookIn } from './helpers-companion.mjs'

// Several checks run one by one by the agent (`atelier hook-checks`): each success is kept in the `partialGreen`
// key of `.atelier/gate.json` ({ tree, commands }), and the state is fully green once every configured command
// succeeded on it. The probe records the runs launched by atelier, never the agent's.

// The agent has run `command` with success from the root `directory`: runs the hook, which must end with code 0, and
// gives the message shown to the user, null when the hook printed nothing.
function agentRuns(directory, command, { configDir = configDirectory(), label = '' } = {}) {
  const { status, stdout, stderr } = hookIn(directory, configDir, 'hook-checks', {
    session_id: 's1',
    hook_event_name: 'PostToolUse',
    cwd: directory,
    tool_name: 'Bash',
    tool_input: { command },
    tool_response: { stdout: 'ok\n', stderr: '', interrupted: false, isImage: false, noOutputExpected: false },
  })
  assert.equal(status, 0, `${label} : ${stdout}${stderr}`)
  assert.equal(stderr, '', label)
  if (stdout === '') return null
  const output = JSON.parse(stdout)
  assert.deepEqual(Object.keys(output), ['systemMessage'], `${label} : un message, sans blocage`)
  return output.systemMessage
}

// The same, for a run about which the hook has nothing to say.
function agentRunsQuietly(directory, command, options = {}) {
  assert.equal(agentRuns(directory, command, options), null, `${options.label ?? ''} : le hook n’affiche rien`)
}

// A signed work item without TDD with one check per entry of `checks` (name of the check: name given to the probe),
// each with a reduced command when `reduced`, and a code file changed since the last commit. `commands` gives the
// full command of each check, by name.
function checksRepository(checks, { reduced = false } = {}) {
  const probe = makeProbe()
  const directory = makeSlicedRepository({ tdd: 'no' })
  const commands = Object.fromEntries(Object.entries(checks).map(([name, probed]) => [name, probe.command(probed, 'full')]))
  const configured = Object.entries(checks).map(([name, probed]) => ({
    name,
    command: commands[name],
    ...(reduced ? { reducedCommand: probe.command(probed, 'reduced') } : {}),
  }))
  commitFiles(directory, {
    '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', checks: configured }),
    'src/keep.mjs': 'export const keep = 1\n',
  }, 'feat: base')
  changeCode(directory, 2)
  return { directory, probe, commands }
}

const TWO_CHECKS = { lint: 'lint', tests: 'tests' }
const THREE_CHECKS = { lint: 'lint', types: 'types', tests: 'tests' }

function changeCode(directory, value) {
  writeFileSync(join(directory, 'src', 'keep.mjs'), `export const keep = ${value}\n`)
}

const gatePath = (directory) => join(directory, '.atelier', 'gate.json')
const gateOf = (directory) => (existsSync(gatePath(directory)) ? JSON.parse(readFileSync(gatePath(directory), 'utf8')) : {})
const writeGate = (directory, content) => writeFileSync(gatePath(directory), typeof content === 'string' ? content : JSON.stringify(content))

// The two greens recorded in gate.json, null for an absent one.
function greensOf(directory) {
  const { lastGreen = null, lastAnyGreen = null } = gateOf(directory)
  return { lastGreen, lastAnyGreen }
}

const NO_GREEN = { lastGreen: null, lastAnyGreen: null }

// The id of the current state of the code, computed with an index of its own.
const treeOf = (directory) => workingTreeId(directory, join(temporaryDirectory('atelier-feat99-index-'), 'index'))

// The current state is fully green, and no partial green is left.
function assertFullGreen(directory, label) {
  const tree = treeOf(directory)
  assert.deepEqual(greensOf(directory), { lastGreen: tree, lastAnyGreen: tree }, label)
  assert.equal('partialGreen' in gateOf(directory), false, `${label ?? ''} : la clé des verts partiels est retirée`)
}

function endOfTurn(directory) {
  const { status, stdout, stderr } = hookIn(directory, configDirectory(), 'hook-gate')
  assert.equal(status, 0, `${stdout}${stderr}`)
}

describe('checks run one by one by the agent: full green once all passed', () => {
  it('tous les contrôles verts sur le même état, dans n’importe quel ordre, valent vert complet, et pas avant le dernier [FEAT-99 AC-2]', () => {
    const { directory, commands } = checksRepository(THREE_CHECKS)
    const orders = [
      ['lint', 'types', 'tests'],
      ['tests', 'types', 'lint'],
      ['types', 'types', 'tests', 'lint'], // the same check twice does not stand for another one
    ]
    for (const [index, order] of orders.entries()) {
      changeCode(directory, 10 + index)
      const before = greensOf(directory)
      for (const name of order.slice(0, -1)) {
        agentRunsQuietly(directory, commands[name], { label: `${order}, ${name}` })
        assert.deepEqual(greensOf(directory), before, `${order} : après ${name}`)
      }
      agentRunsQuietly(directory, commands[order.at(-1)], { label: `${order}` })
      assertFullGreen(directory, `${order}`)
    }
  })

  const consumers = {
    'la fin de tour': { run: endOfTurn, level: 'full' },
    'la fin de tour aux commandes réduites': { run: endOfTurn, level: 'reduced' },
    'atelier checks': { run: (directory) => assert.equal(atelierRun(directory, 'checks').status, 0), level: 'full' },
  }
  for (const [label, { run, level }] of Object.entries(consumers)) {
    it(`${label} lance tous les contrôles tant qu’il en manque un, et aucun quand tous sont verts [FEAT-99 AC-2]`, () => {
      const { directory, probe, commands } = checksRepository(THREE_CHECKS, { reduced: level === 'reduced' })
      assert.equal(atelierRun(directory, 'checks').status, 0)
      // The checks launched by atelier when `run` follows the runs `names` of the agent on a new state.
      const launchedAfter = (names, value) => {
        changeCode(directory, value)
        for (const name of names) agentRunsQuietly(directory, commands[name])
        const before = probe.runs().length
        run(directory)
        return probe.runs().slice(before)
      }
      assert.deepEqual(launchedAfter(['lint', 'types'], 3), [`lint:${level}`, `types:${level}`, `tests:${level}`], 'il en manque un')
      assert.deepEqual(launchedAfter(['lint', 'types', 'tests'], 4), [], 'tous verts')
    })
  }

  it('un seul lancement couvre tous les contrôles de même commande [FEAT-99 AC-2]', () => {
    const { directory, commands } = checksRepository({ lint: 'lint', style: 'lint', tests: 'tests' })
    agentRunsQuietly(directory, commands.lint)
    assert.deepEqual(greensOf(directory), NO_GREEN, 'il manque les tests')
    agentRunsQuietly(directory, commands.tests)
    assertFullGreen(directory)
  })
})

describe('checks run one by one by the agent: a green goes stale', () => {
  it('un contrôle vert ne vaut plus après un changement de fichier : il doit repasser sur le nouvel état [FEAT-99 AC-3]', () => {
    const { directory, commands } = checksRepository(TWO_CHECKS)
    agentRunsQuietly(directory, commands.lint)
    changeCode(directory, 3)
    agentRunsQuietly(directory, commands.tests)
    assert.deepEqual(greensOf(directory), NO_GREEN, 'lint était vert sur l’ancien état')
    agentRunsQuietly(directory, commands.lint)
    assertFullGreen(directory, 'les deux sur le nouvel état')
  })

  it('le vert de l’ancienne commande d’un contrôle ne vaut pas pour la nouvelle, à état du code égal [FEAT-99 AC-3]', () => {
    // With a companion, the configuration lives outside the client's code: changing it keeps the state.
    const probe = makeProbe()
    const checksOf = (lint) => [{ name: 'lint', command: probe.command(lint, 'full') }, { name: 'tests', command: probe.command('tests', 'full') }]
    const { configDir, companion, project } = clientWithCompanionInside({ config: { checks: checksOf('lint') } })
    const tree = treeOf(project)
    agentRunsQuietly(project, probe.command('lint', 'full'), { configDir })
    writeFileSync(join(companion, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', checks: checksOf('strict-lint') }))
    assert.equal(treeOf(project), tree, 'l’état du code n’a pas changé')
    agentRunsQuietly(project, probe.command('tests', 'full'), { configDir })
    assert.deepEqual(greensOf(project), NO_GREEN, 'la nouvelle commande n’a pas été lancée')
    agentRunsQuietly(project, probe.command('strict-lint', 'full'), { configDir })
    assertFullGreen(project, 'la nouvelle commande a été lancée')
  })
})

describe('checks run one by one by the agent: the rest of gate.json', () => {
  // The other keys of the state, as the end of the turn leaves them, and one that atelier does not know.
  const others = { lastBlock: 'bloc', lastMessage: 'message', reportedStuck: 'stuck', reportedUnsigned: 'unsigned', reportedAdr: 'adr-1', autre: { a: 1 } }

  it('un vert partiel puis un vert complet conservent les autres clés, sans message quand la clé des verts partiels manque [FEAT-99 AC-9]', () => {
    const { directory, commands } = checksRepository(TWO_CHECKS)
    const old = { lastGreen: '1'.repeat(40), lastAnyGreen: '2'.repeat(40) }
    writeGate(directory, { ...others, ...old })
    agentRunsQuietly(directory, commands.lint, { label: 'vert partiel' })
    const { partialGreen, ...kept } = gateOf(directory)
    assert.deepEqual(kept, { ...others, ...old }, 'vert partiel')
    assert.deepEqual(partialGreen, { tree: treeOf(directory), commands: [commands.lint] })
    agentRunsQuietly(directory, commands.tests, { label: 'vert complet' })
    const tree = treeOf(directory)
    assert.deepEqual(gateOf(directory), { ...others, lastGreen: tree, lastAnyGreen: tree }, 'vert complet')
  })

  // The faulty contents of gate.json where lint would be green on `tree`, and what the message must name.
  function faultyContents(tree, lint) {
    const values = {
      null: null,
      'un texte': lint,
      'une liste': [lint],
      'un objet vide': {},
      'sans état': { commands: [lint] },
      'sans commandes': { tree },
      'état qui n’est pas un texte': { tree: 42, commands: [lint] },
      'commandes en texte': { tree, commands: lint },
      'une commande qui n’est pas un texte': { tree, commands: [lint, 42] },
    }
    return [
      ...Object.entries(values).map(([label, partialGreen]) => [`clé : ${label}`, { ...others, partialGreen }, ['gate.json', 'partialGreen'], others]),
      ...['{"partialGreen": ', '', 'null', '[]'].map((text) => [`fichier : ${JSON.stringify(text)}`, text, ['gate.json'], {}]),
    ]
  }

  function assertNames(message, names, label) {
    assert.equal(typeof message, 'string', `${label} : aucun message`)
    for (const name of names) assert.ok(message.includes(name), `${label} : ${name} absent de « ${message} »`)
  }

  it('une clé mal formée ou un fichier illisible est signalé, aucun vert n’en est tiré, et le nouveau vert partiel est enregistré [FEAT-99 AC-9]', () => {
    const { directory, commands } = checksRepository(TWO_CHECKS)
    const tree = treeOf(directory)
    // The well-formed content, which the faulty ones differ from: lint is already green.
    writeGate(directory, { ...others, partialGreen: { tree, commands: [commands.lint] } })
    agentRunsQuietly(directory, commands.tests, { label: 'clé bien formée' })
    assertFullGreen(directory, 'clé bien formée')

    for (const [label, content, names, kept] of faultyContents(tree, commands.lint)) {
      writeGate(directory, content)
      assertNames(agentRuns(directory, commands.tests, { label }), names, label)
      assert.deepEqual(greensOf(directory), NO_GREEN, label)
      agentRunsQuietly(directory, commands.lint, { label: `${label}, ensuite` })
      assertFullGreen(directory, label)
      assert.deepEqual(gateOf(directory), { ...kept, lastGreen: tree, lastAnyGreen: tree }, label)
    }
  })

  it('une clé mal formée ou un fichier illisible est signalé aussi quand le vert est complet, jamais pour une autre commande [FEAT-99 AC-9]', () => {
    const { directory, commands } = checksRepository({ tests: 'tests' })
    const tree = treeOf(directory)
    for (const [label, content, names, kept] of [
      ['clé', { ...others, partialGreen: 'texte' }, ['gate.json', 'partialGreen'], others],
      ['fichier', '{illisible', ['gate.json'], {}],
    ]) {
      writeGate(directory, content)
      agentRunsQuietly(directory, 'git status', { label })
      assertNames(agentRuns(directory, commands.tests, { label }), names, label)
      assert.deepEqual(gateOf(directory), { ...kept, lastGreen: tree, lastAnyGreen: tree }, label)
    }
  })
})
