import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { atelierBin, commit, pointTo, runCli, git, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { copyOfTemplate } from './helpers-templates.mjs'
import { appendFileSync } from 'node:fs'
import { commitFiles, workItemDirectoryOf } from './helpers.mjs'

// Utilities of the companion tests (FEAT-52): a registry kept under a temporary
// `CLAUDE_CONFIG_DIR`, never the real one of the machine, and client repositories without atelier.

// Git identity and configuration for the commands that commit, without the machine's own.
export const GIT_ENV = {
  GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com',
  GIT_CONFIG_COUNT: '3',
  GIT_CONFIG_KEY_0: 'commit.gpgsign', GIT_CONFIG_VALUE_0: 'false',
  GIT_CONFIG_KEY_1: 'user.name', GIT_CONFIG_VALUE_1: 'Test',
  GIT_CONFIG_KEY_2: 'user.email', GIT_CONFIG_VALUE_2: 'test@example.com',
}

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
  copyOfTemplate('client', (templateDirectory) => {
    git(templateDirectory, 'init', '-q', '-b', 'main')
    writeFileSync(join(templateDirectory, 'README.md'), '# Client\n')
    git(templateDirectory, 'add', '.')
    commit(templateDirectory, 'chore: init')
  }, directory)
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
  return runCli(directory, cliArguments, env)
}

// `atelier companion register <companion>` in `directory`, with the registry under `configDir`.
function register(directory, configDir, companion) {
  return atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDir }, 'companion', 'register', companion)
}

export {
  configDirectory, registryPathOf, readRegistry, registryText, writeRegistry,
  clientRepository, companionDirectory, atelierWithEnv, register,
}

// ---------- Slice 2: two roots ----------

// A usable companion: a git repository with `.claude/atelier.json` (`config` added to
// { workItemsDir: 'docs/work-items' }) and the signed work items `ids`, committed on main.
export function companionRepository(ids = ['FEAT-1', 'FEAT-2'], config = {}) {
  const directory = companionDirectory()
  git(directory, 'init', '-q', '-b', 'main')
  mkdirSync(join(directory, '.claude'))
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...config }))
  for (const id of ids) writeWorkItem(directory, { id, tdd: 'yes' })
  git(directory, 'add', '.')
  commit(directory, `docs(work-items): [${ids[0] ?? 'FEAT-1'}] spec`)
  return directory
}

// The folder that stands for the https addresses in this test process: an empty bare repository at the address of the
// client project, nothing at any other.
let localRemotes = null
function localRemotesDirectory() {
  if (!localRemotes) {
    localRemotes = temporaryDirectory('atelier-remotes-').replaceAll('\\', '/')
    git(localRemotes, 'init', '-q', '--bare', '-b', 'main', 'github.com/client/app.git')
  }
  return localRemotes
}

// Makes git reach every https address of `directory` in a local folder (`url.<folder>/.insteadOf`): a fetch never goes to
// the network and, for the client project, succeeds without changing any ref; atelier still reads the address as written.
// A test that redirects a whole address wins (git takes the longest match).
export function reachHttpsLocally(directory) {
  git(directory, 'config', `url.${localRemotesDirectory()}/.insteadOf`, 'https://')
}

// A client repository holding decoys that must never count as work items: a `docs/work-items/FEAT-9-x`
// folder, a `[FEAT-9]` commit and a `feat/FEAT-12-x` branch. Its https remotes are reached locally (reachHttpsLocally).
export function clientWithDecoys(remotes = { origin: 'https://github.com/client/app.git' }) {
  const directory = clientRepository(remotes)
  reachHttpsLocally(directory)
  writeWorkItem(directory, { id: 'FEAT-9' })
  git(directory, 'add', '.')
  commit(directory, 'fix: [FEAT-9] leurre du client')
  for (const name of Object.keys(remotes)) git(directory, 'update-ref', `refs/remotes/${name}/main`, 'main')
  git(directory, 'branch', 'feat/FEAT-12-x')
  return directory
}

// `atelier <cliArguments>` in `directory` with the registry under `configDir`.
export function inClient(directory, configDir, ...cliArguments) {
  return atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDir }, ...cliArguments)
}

// `atelier status --json` in `directory` with the registry under `configDir`, parsed (exit code checked).
export function statusOf(directory, configDir) {
  const run = inClient(directory, configDir, 'status', '--json')
  if (run.status !== 0) throw new Error(`status --json : code ${run.status}\n${run.output}`)
  return JSON.parse(run.stdout)
}

// A hook of the CLI (`hook-guard`, `hook-gate`, `hook-session-start`) run in `directory` with the
// registry under `configDir` and `input` as its standard input.
export function hookIn(directory, configDir, hook, input = { cwd: directory }) {
  const env = { ...process.env, CLAUDE_PROJECT_DIR: directory, CLAUDE_CONFIG_DIR: configDir }
  const result = spawnSync(process.execPath, [atelierBin, hook], { cwd: directory, encoding: 'utf8', env, input: JSON.stringify(input) })
  return { status: result.status, stdout: result.stdout ?? '', stderr: result.stderr ?? '' }
}

// ---------- Slice 4: the working copy ----------

// The exclude file of git shared by the working copies of `directory` (`git rev-parse --git-path info/exclude`).
export function excludeFileOf(directory) {
  return resolve(directory, git(directory, 'rev-parse', '--git-path', 'info/exclude').trim())
}

// ---------- FEAT-111: a companion inside the project's tree ----------

// A usable companion created at `<projectDirectory>/<relativePath>`: a git repository with `.claude/atelier.json`
// and the signed work item FEAT-1, committed.
export function companionInside(projectDirectory, relativePath) {
  const directory = join(projectDirectory, ...relativePath.split('/'))
  mkdirSync(join(directory, '.claude'), { recursive: true })
  git(directory, 'init', '-q', '-b', 'main')
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items' }))
  writeWorkItem(directory, { id: 'FEAT-1', tdd: 'yes' })
  git(directory, 'add', '.')
  commit(directory, 'docs(work-items): [FEAT-1] spec')
  return directory
}

// Adds `line` to the shared exclude file of git (`info/exclude`) of the project `projectDirectory`.
export function excludeInProject(projectDirectory, line) {
  const file = excludeFileOf(projectDirectory)
  mkdirSync(join(file, '..'), { recursive: true })
  writeFileSync(file, `${existsSync(file) ? readFileSync(file, 'utf8') : ''}${line}\n`)
}

// A linked worktree of `directory`, on the new branch `branch`, outside its tree.
export function worktreeOf(directory, branch = 'second') {
  const worktree = join(temporaryDirectory('atelier-wt-'), 'app-2')
  git(directory, 'worktree', 'add', '-q', '-b', branch, worktree)
  return worktree
}

// A client project with decoys and its usable companion registered at `<project>/<relativePath>`, ignored by
// git through `info/exclude` (`.atelier/` for a companion under it, else an anchored line). The companion
// holds FEAT-1 and the work items `items`, committed, with `config` added to its configuration; `point` is
// the active work item of the project, if any.
export function clientWithCompanionInside({ relativePath = '.atelier/companion', config = {}, items = [], point = null } = {}) {
  const configDir = configDirectory()
  const project = clientWithDecoys()
  excludeInProject(project, relativePath.startsWith('.atelier/') ? '.atelier/' : `/${relativePath}/`)
  const companion = companionInside(project, relativePath)
  writeFileSync(join(companion, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...config }))
  for (const item of items) writeWorkItem(companion, item)
  git(companion, 'add', '-A')
  if (git(companion, 'status', '--porcelain').trim()) commit(companion, 'docs(work-items): [FEAT-1] work items')
  writeRegistry(configDir, { 'github.com/client/app': companion })
  if (point) pointTo(project, point)
  return { configDir, companion, project }
}

// What counts as code with a companion inside the project's tree (FEAT-111): its files belong to the atelier
// root, never to the code, and the commands that tell the companion mode treat it as a companion next to the
// project. `notes/companion` is not hidden by the `.atelier/**` of the paths that are not code.

const PLACES = ['.atelier/companion', 'notes/companion']

// Writes the work item `item` in the companion and commits it there.
function seed(companion, item) {
  writeWorkItem(companion, item)
  git(companion, 'add', '-A')
  commit(companion, `docs(work-items): [${item.id}] seed`)
}

// The project on the branch `feature/login` with one commit of code, active on FEAT-1 of its companion.
function onBranch(place, config = {}) {
  const setup = clientWithCompanionInside({ relativePath: place, config })
  git(setup.project, 'switch', '-q', '-c', 'feature/login')
  commitFiles(setup.project, { 'src/one.js': 'export const one = 1\n' }, 'feat: one')
  pointTo(setup.project, 'FEAT-1')
  return setup
}

// Changes the decisions of FEAT-1 in the companion and commits them there.
function commitInCompanion(companion, text = '- 2026-12-11 : décision\n') {
  appendFileSync(join(workItemDirectoryOf(companion, 'FEAT-1'), 'decisions.md'), text)
  git(companion, 'add', '-A')
  commit(companion, 'docs(work-items): [FEAT-1] decisions')
}

export { PLACES, seed, onBranch, commitInCompanion }

// A client project whose `.atelier/companion` is prepared: the folder exists, empty, and git ignores it.
export function preparedProject() {
  const project = clientRepository({ origin: 'https://github.com/client/app.git' })
  excludeInProject(project, '.atelier/')
  const place = join(project, '.atelier', 'companion')
  mkdirSync(place, { recursive: true })
  return { project, place }
}

// A client project whose companion, in `language`, holds the French FEAT-1, active when `active`: `atelier` runs
// the CLI in the project, `run` its `template` command.
function clientOf(language, { active = false } = {}) {
  const configDir = configDirectory()
  const companion = companionRepository(['FEAT-1'], { language })
  const project = clientWithDecoys()
  writeRegistry(configDir, { 'github.com/client/app': companion })
  if (active) pointTo(project, 'FEAT-1')
  const atelier = (...cliArguments) => inClient(project, configDir, ...cliArguments)
  return { companion, atelier, run: (...cliArguments) => atelier('template', ...cliArguments) }
}

// The configuration of a companion, by its absolute path with `/` separators.
const configurationOf = (companion) => `${companion.replaceAll('\\', '/')}/.claude/atelier.json`

export { clientOf, configurationOf }
