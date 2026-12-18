import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { commit, git, headOf, writeWorkItem } from './helpers.mjs'
import { bareRepository, decisionsOf, pointerOf, specOf } from './helpers-pointer.mjs'
import { clientRepository, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { currentOf } from './helpers-move.mjs'

// Shared by the tests of `atelier use` and `atelier move` in companion mode: a companion holding FEAT-1
// registered for a project, branches of the project, and commands expected to give actions only or to be refused.

const KEY = 'github.com/client/app'
const ORIGIN = { origin: `https://${KEY}.git` }

// A companion holding FEAT-1 that declares `declared` (committed on its main), registered for a project on main with
// the given `remotes` (`origin/main` known when origin is one of them). The https address of the registry key is reached,
// whatever remote carries it, through a local bare repository holding only main (`url.<bare>.insteadOf`): a fetch never
// goes to the network, and atelier still reads the address of the key. → { configDir, companion, project, run }.
function companionWorld({ declared = 'feat/x', remotes = ORIGIN } = {}) {
  const configDir = configDirectory()
  const companion = companionRepository([])
  writeWorkItem(companion, { id: 'FEAT-1', tdd: 'yes', relations: { branch: declared } })
  git(companion, 'add', '-A')
  commit(companion, 'docs(work-items): [FEAT-1] spec')
  const project = clientRepository(remotes)
  if (Object.values(remotes).includes(ORIGIN.origin)) {
    const bare = bareRepository()
    git(project, 'push', '-q', bare, 'main')
    git(project, 'config', `url.${bare}.insteadOf`, ORIGIN.origin)
  }
  if ('origin' in remotes) git(project, 'update-ref', 'refs/remotes/origin/main', 'main')
  writeRegistry(configDir, { [KEY]: companion })
  return { configDir, companion, project, run: (...args) => inClient(project, configDir, ...args) }
}

// Creates `branch` in the project from `from` with one code commit on it, and leaves it checked out.
function projectBranch(project, branch, from = 'main') {
  git(project, 'switch', '-q', '-c', branch, from)
  writeFileSync(join(project, `${branch.replaceAll('/', '-')}.js`), `// ${branch}\n`)
  git(project, 'add', '-A')
  commit(project, `feat: ${branch}`)
}

// What a refused command or a command that only gives actions must leave untouched: the pointer and HEAD of the
// project, its current branch, the spec and decisions.md of FEAT-1 in the companion.
function stateOf({ companion, project }) {
  return { pointer: pointerOf(project), head: headOf(project), branch: currentOf(project), spec: specOf(companion, 'FEAT-1'), decisions: decisionsOf(companion, 'FEAT-1') }
}

// `atelier <args> --json` expected to give git actions only: exit 0, nothing written nor switched; → parsed output.
function actionsOf(world, ...args) {
  const before = stateOf(world)
  const run = world.run(...args, '--json')
  assert.equal(run.status, 0, run.output)
  assert.deepEqual(stateOf(world), before, 'rien n’est écrit, aucune action lancée par la CLI')
  return { result: JSON.parse(run.stdout), stderr: run.stderr }
}

// `atelier <args> --json` expected to be refused: non-zero exit, a message of atelier, no git action given, nothing
// written nor switched; → the run.
function refused(world, ...args) {
  const before = stateOf(world)
  const run = world.run(...args, '--json')
  assert.notEqual(run.status, 0, run.output)
  assert.match(run.output, /atelier : /)
  assert.doesNotMatch(run.stdout, /actions|switch|--ff-only/)
  assert.doesNotMatch(run.output, /TypeError|Cannot read|undefined/)
  assert.deepEqual(stateOf(world), before, 'rien n’est écrit ni basculé')
  return run
}

// Runs the git actions given by the command in the project, in order.
function runActions(project, actions) {
  actions.forEach((action) => git(project, ...action))
}

export { actionsOf, companionWorld, KEY, ORIGIN, projectBranch, refused, runActions }
