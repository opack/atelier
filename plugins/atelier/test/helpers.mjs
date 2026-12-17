import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path, { join } from 'node:path'
import { after } from 'node:test'
import { fileURLToPath } from 'node:url'
import { DEFAULT_CONFIG, parseFrontMatter, setFrontMatterValues } from '../lib/common.mjs'
import { workItemIdFromText } from '../lib/identifiers.mjs'
import { decideWrite } from '../lib/write-guard.mjs'
import { main as cliMain } from '../lib/cli.mjs'
import { atelierBinaryRun, refusedCommands, runInProcess } from './helpers-cli.mjs'
import { readSource, WORD } from './helpers-source.mjs'
import { copyOfTemplate } from './helpers-templates.mjs'

const templatesDirectory = fileURLToPath(new URL('../templates/', import.meta.url))

function template(name) {
  return readFileSync(join(templatesDirectory, `${name}.md`), 'utf8')
    .replaceAll('{{ID}}', 'FEAT-12')
    .replaceAll('{{TITLE}}', 'Titre')
    .replaceAll('{{DATE}}', '2026-11-09')
}

const signedWorkItem = { id: 'FEAT-12', directory: '/p/docs/work-items/FEAT-12-x', spec: { data: { status: 'signed', type: 'FEAT', tdd: 'yes' } }, files: ['spec.md'] }
const draftWorkItem = { ...signedWorkItem, spec: { data: { status: 'draft', type: 'FEAT', tdd: 'yes' } } }
const implementingWorkItem = { ...signedWorkItem, spec: { data: { status: 'signed', type: 'FEAT', tdd: 'yes', tests_commit: 'abc1234' } } }
const signedTec = { ...signedWorkItem, id: 'TEC-3', spec: { data: { status: 'signed', type: 'TEC', tdd: 'no' } } }

function decide(overrides) {
  return decideWrite({ relativePath: 'src/app.ts', toolName: 'Edit', config: DEFAULT_CONFIG, workItem: signedWorkItem, bypass: null, existingSpec: null, ...overrides })
}

const atelierBin = fileURLToPath(new URL('../bin/atelier', import.meta.url))
const gitIdentity = ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false']

const temporaryDirectories = []
after(() => temporaryDirectories.forEach((directory) => rmSync(directory, { recursive: true, force: true })))

function temporaryDirectory(prefix) {
  // Resolved (long names, symlinks) so that it compares equal to what git reports.
  const directory = realpathSync.native(mkdtempSync(join(tmpdir(), prefix)))
  temporaryDirectories.push(directory)
  return directory
}

function git(directory, ...gitArguments) {
  return execFileSync('git', [...gitIdentity, ...gitArguments], { cwd: directory, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
}

function commit(directory, subject) {
  git(directory, 'commit', '--allow-empty', '-q', '-m', subject)
}

// A repository with atelier installed and a first commit on `defaultBranch`.
function makeRepository(defaultBranch = 'main') {
  const directory = temporaryDirectory('atelier-tec6-')
  copyOfTemplate(`repository:${defaultBranch}`, (templateDirectory) => {
    git(templateDirectory, 'init', '-q', '-b', defaultBranch)
    mkdirSync(join(templateDirectory, '.claude'))
    writeFileSync(join(templateDirectory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items' }))
    git(templateDirectory, 'add', '.')
    commit(templateDirectory, 'chore: init')
  }, directory)
  return directory
}

// The one place that chooses how a command runs: in the test process, or by the binary for the commands
// the process cannot carry (refusedCommands). `env` adds variables, `undefined` removes one.
function runCli(directory, cliArguments, env = {}) {
  return refusedCommands.includes(cliArguments[0])
    ? atelierBinaryRun(directory, cliArguments, { env })
    : runInProcess(cliMain, directory, cliArguments, { env })
}

// A complete environment `env` as the changes runCli applies to the one of this process: `undefined` for a
// variable `env` lacks (CLAUDE_PROJECT_DIR included, which runCli would otherwise set), the value of any other.
function environmentChanges(env) {
  const changes = Object.fromEntries(Object.keys(process.env).filter((name) => !(name in env)).map((name) => [name, undefined]))
  for (const [name, value] of Object.entries(env)) if (process.env[name] !== value) changes[name] = value
  if (!('CLAUDE_PROJECT_DIR' in env)) changes.CLAUDE_PROJECT_DIR = undefined
  return changes
}

// The standard output of the command; a non-zero exit throws an error carrying status, stdout and stderr.
function atelier(directory, ...cliArguments) {
  const result = runCli(directory, cliArguments)
  if (result.status !== 0) {
    const error = new Error(`Command failed: atelier ${cliArguments.join(' ')}\n${result.stderr}`)
    Object.assign(error, { status: result.status, stdout: result.stdout, stderr: result.stderr })
    throw error
  }
  return result.stdout
}

// Bodies that satisfy the required sections, so that only relation problems remain.
const completeBodies = {
  TEC: '## 1. Quoi\nFaire X.\n\n## 2. Pourquoi\nParce que.\n\n## 3. Vérification\n- AC-1 : les tests passent.\n',
  EPIC: "## 1. Vision\nUn module de gestion client.\n\n## 2. Pourquoi\nLes clients sont gérés à la main.\n\n## 3. Critères d'acceptation globaux\n- AC-1 : un client se crée et se contacte.\n\n## 4. Cadre\nAPI REST commune.\n\n## 5. Hors périmètre\nFacturation.\n",
}

function specText({ id, type = id.split('-')[0], status = 'signed', tdd = 'no', relations = {}, body = completeBodies[type] ?? '' }) {
  const header = { id, type, title: `Essai ${id}`, status, tdd, ...relations }
  return `---\n${Object.entries(header).map(([key, value]) => `${key}: ${value}`).join('\n')}\n---\n\n# ${id}\n\n${body}`
}

function workItemDirectoryOf(directory, id) {
  return join(directory, 'docs', 'work-items', `${id}-x`)
}

// A report that passes the close check (FEAT-45).
const defaultReport = '# Bilan : essai\n\n## 7. Suites\nAucune.\n'

// Writes `docs/work-items/<id>-x/spec.md` (and the extra `files`), returns the spec path. Also writes
// `defaultReport` as `report.md` unless `files` brings one: a test that needs a work item without a
// report removes it.
// Off main in git, the spec declares the current branch (`branch:`) unless it sets `branch` (empty: none).
function writeWorkItem(directory, { files = {}, ...spec }) {
  const current = spawnSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: directory, encoding: 'utf8' }).stdout?.trim()
  if (current && !['main', 'HEAD'].includes(current) && !('branch' in (spec.relations ?? {}))) {
    spec = { ...spec, relations: { ...spec.relations, branch: current } }
  }
  const workItemDirectory = workItemDirectoryOf(directory, spec.id)
  mkdirSync(workItemDirectory, { recursive: true })
  writeFileSync(join(workItemDirectory, 'spec.md'), specText(spec))
  if (!('report.md' in files)) {
    writeFileSync(join(workItemDirectory, 'report.md'), defaultReport)
  }
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(workItemDirectory, name), content)
  }
  return join(workItemDirectory, 'spec.md')
}

// `main` holds the merged work items; each entry of `branches` is a branch created from main with
// its own work items committed; `checkout` is the branch left checked out.
function makeWorkItemsRepository({ main = [], branches = {}, checkout = 'main' }) {
  const directory = makeRepository('main')
  main.forEach((spec) => writeWorkItem(directory, spec))
  git(directory, 'add', '.')
  commit(directory, 'chore: chantiers')
  for (const [branch, specs] of Object.entries(branches)) {
    git(directory, 'switch', '-q', '-c', branch, 'main')
    specs.forEach((spec) => writeWorkItem(directory, spec))
    git(directory, 'add', '.')
    commit(directory, `docs(work-items): [${workItemIdFromText(branch)}] spec`)
  }
  git(directory, 'switch', '-q', checkout)
  if (workItemIdFromText(checkout)) pointTo(directory, workItemIdFromText(checkout)) // as /atelier:use would
  return directory
}

function atelierRun(directory, ...cliArguments) {
  return runCli(directory, cliArguments)
}

function specData(directory, id) {
  return parseFrontMatter(readFileSync(join(workItemDirectoryOf(directory, id), 'spec.md'), 'utf8')).data
}

// Asserts that one line of `output` matches every pattern.
function assertLine(output, patterns, label = patterns.join(' + ')) {
  const line = output.split(/\r?\n/).find((candidate) => patterns.every((pattern) => pattern.test(candidate)))
  assert.ok(line, `${label} : aucune ligne ne correspond dans\n${output}`)
}

const epicPlan = { 'plan.md': '# Plan : EPIC-5\n\n## Lots\n- FEAT-6, FEAT-7\n' }

// A plan whose « Tranches » section has first-level entries numbered `numbers` (sub-lists and
// comments around, and a numbered list in another section, which must be ignored).
function planOf(numbers) {
  const entries = numbers.map((number) => `${number}. Tranche ${number} — AC couverts : AC-${number}\n   1. sous-étape`).join('\n')
  return `# Plan : FEAT-20\n\n## Approche\nTexte.\n\n## Tranches\n<!-- 1. <tranche> — AC couverts : AC-1\n2. exemple -->\n${entries}\n\n## Risques et points d'attention\n1. pas une tranche\n2. toujours pas\n3. non\n4. non\n5. non\n`
}
const threeSlices = planOf([1, 2, 3])

// Pure work item object, as readWorkItem returns it (plan text in `plan`).
function slicedWorkItem(data = {}, { plan = threeSlices, type = 'FEAT', tdd = 'yes' } = {}) {
  return {
    id: `${type}-20`,
    directory: `/p/docs/work-items/${type}-20-x`,
    spec: { data: { status: 'signed', type, tdd, ...data }, body: '# x\n' },
    files: plan === null ? ['spec.md'] : ['spec.md', 'plan.md'],
    plan,
  }
}

// A repository on branch `<type>/<id>-x` with the signed work item (and its plan) committed.
function makeSlicedRepository({ id = 'FEAT-20', tdd = 'yes', plan = threeSlices, header = {} } = {}) {
  const directory = makeRepository('main')
  git(directory, 'switch', '-q', '-c', `${id.split('-')[0].toLowerCase()}/${id}-x`)
  writeWorkItem(directory, { id, tdd, relations: header, files: plan === null ? {} : { 'plan.md': plan } })
  git(directory, 'add', '-A')
  commit(directory, `docs(work-items): [${id}] spec`)
  pointTo(directory, id) // as /atelier:new would
  return directory
}

// Writes (or deletes, when the content is null) files, then commits everything.
function commitFiles(directory, files, subject = 'chore: files') {
  for (const [relativePath, content] of Object.entries(files)) {
    const filePath = join(directory, relativePath)
    if (content === null) {
      rmSync(filePath)
    } else {
      mkdirSync(path.dirname(filePath), { recursive: true })
      writeFileSync(filePath, content)
    }
  }
  git(directory, 'add', '-A')
  commit(directory, subject)
}

function headOf(directory) {
  return git(directory, 'rev-parse', 'HEAD').trim()
}

function commitSpec(directory) {
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): spec')
}

// Sets spec header fields by hand (as the user would) and commits the spec.
function setHeader(directory, id, values) {
  const specPath = join(workItemDirectoryOf(directory, id), 'spec.md')
  writeFileSync(specPath, setFrontMatterValues(readFileSync(specPath, 'utf8'), values))
  commitSpec(directory)
}

function specFileText(directory, id) {
  return readFileSync(join(workItemDirectoryOf(directory, id), 'spec.md'), 'utf8')
}

function atelierOk(directory, ...cliArguments) {
  const result = atelierRun(directory, ...cliArguments)
  assert.equal(result.status, 0, result.output)
  return result.output
}

// Slice 1 done (a test and its code committed), the work item now in slice 2 « tests d'abord »,
// slice_base at the end of slice 1.
function atSliceTwo(options = {}) {
  const directory = makeSlicedRepository(options)
  commitFiles(directory, { 'test/one.test.mjs': 'ligne a\nligne b\nligne c\n' }, 'test: one')
  commitFiles(directory, { 'src/one.mjs': 'export const one = 1\n' }, 'feat: one')
  const base = headOf(directory)
  setHeader(directory, 'FEAT-20', { slice: '2', slice_base: base })
  return { directory, base }
}

// Slice `slice` (a number or `'chantier'`) in implementation: tests frozen (TDD), code committed.
function implementedSlice({ slice, plan = threeSlices, tdd = 'yes', extra = {} }) {
  const directory = makeSlicedRepository({ plan, tdd })
  commitFiles(directory, { 'src/before.mjs': 'export const before = 1\n' }, 'feat: before')
  const base = headOf(directory)
  let testsCommit = ''
  if (tdd === 'yes') {
    commitFiles(directory, { 'test/now.test.mjs': 'test\n' }, 'test: now')
    testsCommit = git(directory, 'rev-parse', '--short', 'HEAD').trim()
  }
  commitFiles(directory, { 'src/now.mjs': 'export const now = 1\n' }, 'feat: now')
  setHeader(directory, 'FEAT-20', { slice: String(slice), slice_base: base, ...(testsCommit ? { tests_commit: testsCommit } : {}), ...extra })
  return { directory, base, testsCommit }
}

// A review.md with the given sections: { title, commit, blocking: [[point, file, treatment]], discuss: [...] }.
function reviewTextOf(sections) {
  const table = (rows) => ['| Point | Fichier | Traitement |', '|---|---|---|', ...rows.map((cells) => `| ${cells.join(' | ')} |`)].join('\n')
  const body = sections.map(({ title, commit = 'abc1234', blocking = [], discuss = [] }) =>
    `## ${title}\n- Commit revu : ${commit}\n\n### Bloquant\n${table(blocking)}\n\n### À discuter\n${table(discuss)}\n\n- Bilan de la revue : ok\n`)
  return `# Revue : TEC-30 Essai\n\n<!-- consigne -->\n\n${body.join('\n')}`
}

// `implementedSlice` as after /atelier:build in a TDD slice: the traces of the test review and of the
// overfit check are recorded.
function tracedSlice(options) {
  const traces = options.tdd === 'no' ? {} : { tests_reviewed_at: '2026-12-10', overfit_checked_at: '2026-12-10' }
  return implementedSlice({ ...options, extra: { ...traces, ...options.extra } })
}

// Writes (uncommitted) a review.md with one section per scope of `scopes` (`tranche 1`, `chantier`...),
// as /atelier:review does; each section reviews the current HEAD unless `commits` gives its commit.
function writeReview(directory, id, scopes, commits = []) {
  const head = headOf(directory)
  const sections = scopes.map((scope, index) => ({ title: `Revue ${scopes.slice(0, index).filter((earlier) => earlier === scope).length + 1} : ${scope} : 2026-12-10`, commit: commits[index] ?? head }))
  writeFileSync(join(workItemDirectoryOf(directory, id), 'review.md'), reviewTextOf(sections))
}

export {
  writeReview, tracedSlice,
  template,
  signedWorkItem, draftWorkItem, implementingWorkItem, signedTec, decide,
  atelierBin, runCli, environmentChanges, temporaryDirectory, git, commit, makeRepository, atelier,
  completeBodies, specText, workItemDirectoryOf, writeWorkItem, makeWorkItemsRepository, atelierRun, specData, assertLine, epicPlan,
  planOf, threeSlices, slicedWorkItem, makeSlicedRepository, commitFiles, headOf, commitSpec, setHeader, specFileText, atelierOk, atSliceTwo, implementedSlice,
  reviewTextOf,
}

// `atelier list --json <arguments>`: the listed work items, and their identifiers in order.
function listed(directory, ...cliArguments) {
  return JSON.parse(atelierOk(directory, 'list', '--json', ...cliArguments))
}

function listedIds(directory, ...cliArguments) {
  return listed(directory, ...cliArguments).map((workItem) => workItem.id)
}

export { listed, listedIds }

// Commits everything with a fixed date (day of January 2026), so that « the most recent commit »
// does not depend on the speed of the test.
function commitOnDay(directory, day, subject = `chore: ${day}`) {
  git(directory, 'add', '-A')
  const date = `2026-01-${String(day).padStart(2, '0')}T10:00:00Z`
  execFileSync('git', [...gitIdentity, 'commit', '--allow-empty', '-q', '-m', subject], {
    cwd: directory,
    env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

export { commitOnDay }


export { readSource, WORD }

// Every .mjs file under `directory`, recursively (architecture tests).
function mjsFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return mjsFiles(path)
    return entry.name.endsWith('.mjs') ? [path] : []
  })
}

export { mjsFiles, pointTo }

// Points the current branch (or `branch`) at work item `id` in `.atelier/pointer.json`, kept out of git.
function pointTo(directory, id, branch = git(directory, 'rev-parse', '--abbrev-ref', 'HEAD').trim()) {
  const exclude = join(path.resolve(directory, git(directory, 'rev-parse', '--git-common-dir').trim()), 'info', 'exclude')
  writeFileSync(exclude, '.atelier/\n', { flag: 'a' })
  const pointerPath = join(directory, '.atelier', 'pointer.json')
  mkdirSync(path.dirname(pointerPath), { recursive: true })
  const entries = existsSync(pointerPath) ? JSON.parse(readFileSync(pointerPath, 'utf8')) : {}
  writeFileSync(pointerPath, JSON.stringify({ ...entries, [branch]: id }))
}

// ---------- `atelier use` (FEAT-119) ----------

// The pointer file of the working copy, null when absent.
const pointerOf = (directory) => {
  const path = join(directory, '.atelier', 'pointer.json')
  return existsSync(path) ? readFileSync(path, 'utf8') : null
}
const specPathOf = (directory, id) => join(workItemDirectoryOf(directory, id), 'spec.md')
const specOf = (directory, id) => (existsSync(specPathOf(directory, id)) ? readFileSync(specPathOf(directory, id), 'utf8') : null)

// A repository on `main` whose remote `origin` is itself, `origin/main` known.
function repositoryWithOrigin() {
  const directory = makeRepository('main')
  git(directory, 'remote', 'add', 'origin', directory)
  git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
  return directory
}

// Creates `branch` from `from` with the `specs` committed on it (declaring `branch` unless they set it),
// and leaves it checked out.
function branchWith(directory, branch, specs, from = 'main') {
  git(directory, 'switch', '-q', '-c', branch, from)
  specs.forEach((spec) => writeWorkItem(directory, spec))
  git(directory, 'add', '-A')
  commit(directory, `docs(work-items): specs on ${branch}`)
}

// Commits a change of the folder of work item `id` (a note file) on the current branch.
function touchWorkItem(directory, id, text = 'note\n') {
  writeFileSync(join(workItemDirectoryOf(directory, id), 'notes.md'), text)
  git(directory, 'add', '-A')
  commit(directory, `docs(work-items): [${id}] notes`)
}

// A `use` (or `move`) expected to be refused: non-zero exit, a message of atelier, no actions given, pointer
// and spec unchanged.
function assertRefused(directory, id, run, { pointer = null, spec = null } = {}) {
  assert.notEqual(run.status, 0, run.output)
  assert.match(run.output, /atelier : /)
  assert.doesNotMatch(run.stdout, /actions/)
  assert.doesNotMatch(run.output, /TypeError|Cannot read|undefined/)
  assert.equal(pointerOf(directory), pointer, 'pointeur intact')
  assert.equal(specOf(directory, id), spec, 'spec intacte')
}

export { pointerOf, specPathOf, specOf, repositoryWithOrigin, branchWith, touchWorkItem, assertRefused }

// ---------- `atelier move` (FEAT-119) ----------

// The decisions.md of work item `id`, its path and its text (null when absent).
const decisionsPathOf = (directory, id) => join(workItemDirectoryOf(directory, id), 'decisions.md')
const decisionsOf = (directory, id) => (existsSync(decisionsPathOf(directory, id)) ? readFileSync(decisionsPathOf(directory, id), 'utf8') : null)

export { decisionsPathOf, decisionsOf }
