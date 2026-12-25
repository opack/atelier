import assert from 'node:assert/strict'
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { commit, git, makeRepository, temporaryDirectory } from './helpers.mjs'
import { atelierWithEnv, clientRepository, companionDirectory, companionRepository, configDirectory, writeRegistry } from './helpers-companion.mjs'

// `atelier repo-state --json` (TEC-96, slice 4): the state of the repositories that the skills read
// instead of asking git themselves (ADR 0026): work committed and last commit pushed (review §1),
// configuration of the companion to commit or not (init). Contract:
//   { project: { branch, uncommitted, pushed }, companion: { root, config: { state, tracked } } | null }
// `project.branch`: the current branch, null when HEAD is detached; `uncommitted`: the paths (relative
// to the root of the project, `/` as separator) that differ from HEAD, untracked ones included, ignored
// ones left out; `pushed`: whether HEAD is in the branch it tracks (`@{u}`), or else in
// `<R>/<current branch>`, R being the remote of the rule (ADR 0028); false without either, or when
// HEAD is detached.
// `companion`: null outside companion mode; otherwise `root`, the companion registered for the project
// (even when it is unusable, its configuration missing or unreadable), and the state of its
// `.claude/atelier.json`: `state` new (never committed), modified, unchanged or missing (not on disk),
// `tracked` whether git tracks it in the companion.

const KEY = 'github.com/client/app'

// A bare repository declared as the remote `name` of `directory`.
function addRemote(directory, name) {
  const bare = temporaryDirectory(`atelier-tec96-${name}-`)
  git(bare, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', name, bare)
}

// `atelier repo-state --json` in `directory`, with an empty registry unless `configDir` holds one: parsed, exit code 0 checked.
function stateOf(directory, configDir = configDirectory()) {
  const run = atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDir }, 'repo-state', '--json')
  assert.equal(run.status, 0, run.output)
  return JSON.parse(run.stdout)
}

describe('atelier repo-state: work committed', () => {
  it('les fichiers modifiés et non suivis, jamais les fichiers ignorés ; aucun une fois tout commité [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    mkdirSync(join(directory, 'src'))
    writeFileSync(join(directory, 'src', 'app.js'), 'export const a = 1\n')
    writeFileSync(join(directory, '.gitignore'), '*.log\n')
    git(directory, 'add', '-A')
    commit(directory, 'feat: app')
    assert.deepEqual(stateOf(directory).project.uncommitted, [])

    writeFileSync(join(directory, 'src', 'app.js'), 'export const a = 2\n')
    mkdirSync(join(directory, 'notes'))
    writeFileSync(join(directory, 'notes', 'todo.md'), '- rien\n')
    writeFileSync(join(directory, 'debug.log'), 'trace\n')
    const { project } = stateOf(directory)
    assert.equal(project.branch, 'main')
    assert.deepEqual([...project.uncommitted].sort(), ['notes/todo.md', 'src/app.js'])
  })
})

describe('atelier repo-state: last commit pushed', () => {
  it('branche qui suit une branche distante : poussé tant que HEAD y est, plus après un commit local [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    addRemote(directory, 'fork')
    git(directory, 'push', '-q', 'origin', 'main')
    git(directory, 'switch', '-q', '-c', 'claude/session-x')
    // Tracked under another name on fork: only @{u} tells where it is pushed.
    git(directory, 'push', '-q', 'fork', 'HEAD:session-distante')
    git(directory, 'fetch', '-q', 'fork')
    git(directory, 'branch', '-q', '--set-upstream-to=fork/session-distante')
    assert.equal(stateOf(directory).project.pushed, true)
    commit(directory, 'chore: local')
    assert.equal(stateOf(directory).project.pushed, false)
  })

  it('branche sans suivi : poussée si HEAD est dans <R>/<branche> ; non poussée sinon, ou absente du remote [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'upstream')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    assert.equal(stateOf(directory).project.pushed, false, 'absente du remote')
    git(directory, 'push', '-q', 'upstream', 'feat/FEAT-1-x')
    git(directory, 'fetch', '-q', 'upstream')
    assert.equal(stateOf(directory).project.pushed, true)
    commit(directory, 'chore: local')
    assert.equal(stateOf(directory).project.pushed, false)
  })

  it('aucun remote, ou HEAD détaché : non poussé, et sans branche en HEAD détaché [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    assert.equal(stateOf(directory).project.pushed, false)
    addRemote(directory, 'origin')
    git(directory, 'push', '-q', 'origin', 'main')
    git(directory, 'fetch', '-q', 'origin')
    git(directory, 'switch', '-q', '--detach', 'main')
    const { project } = stateOf(directory)
    assert.equal(project.branch, null)
    assert.equal(project.pushed, false)
  })
})

describe('atelier repo-state: configuration of the companion', () => {
  // A client repository on `feature/login` whose remote is registered with `companion`.
  function registered(companion) {
    const configDir = configDirectory()
    const project = clientRepository({ origin: `https://${KEY}.git` })
    writeRegistry(configDir, { [KEY]: companion })
    git(project, 'switch', '-q', '-c', 'feature/login')
    return { configDir, project }
  }
  const configOf = (companion) => join(companion, '.claude', 'atelier.json')

  it('hors mode compagnon : aucun compagnon [TEC-96 AC-3]', () => {
    assert.equal(stateOf(makeRepository('main')).companion, null)
  })

  it('commitée puis inchangée, modifiée, ou retirée du disque : unchanged, modified, missing, toujours suivie [TEC-96 AC-3]', () => {
    const companion = companionRepository(['FEAT-1'])
    const { configDir, project } = registered(companion)
    assert.deepEqual(stateOf(project, configDir).companion, { root: companion, config: { state: 'unchanged', tracked: true } })
    writeFileSync(configOf(companion), '{ illisible')
    assert.deepEqual(stateOf(project, configDir).companion.config, { state: 'modified', tracked: true })
    rmSync(configOf(companion))
    assert.deepEqual(stateOf(project, configDir).companion, { root: companion, config: { state: 'missing', tracked: true } })
  })

  it('jamais commitée : new, non suivie ; absente et jamais suivie : missing [TEC-96 AC-3]', () => {
    const companion = companionDirectory()
    git(companion, 'init', '-q', '-b', 'main')
    const { configDir, project } = registered(companion)
    assert.deepEqual(stateOf(project, configDir).companion, { root: companion, config: { state: 'missing', tracked: false } })
    mkdirSync(join(companion, '.claude'))
    writeFileSync(configOf(companion), JSON.stringify({ workItemsDir: 'docs/work-items' }))
    assert.deepEqual(stateOf(project, configDir).companion, { root: companion, config: { state: 'new', tracked: false } })
  })
})

// Slice 5 (reopening listed in decisions.md: OD23, configState `A `, OD21, several companions).
// `project.uncommittedCode` (OD23): the paths of `uncommitted` that are code, by the rule of
// `set-reviewed` (`reviewCodeFiles`): outside the free paths (`freePaths`), the folder of the work
// items and `.atelier/`, `.claude/` counting as code except the local settings of Claude Code in
// companion mode (RD33); null without the configuration of atelier.
describe('atelier repo-state: uncommitted code', () => {
  it('le code non commité, sans les documents du chantier, les freePaths ni .atelier [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'work', freePaths: ['notes/**'] }))
    git(directory, 'add', '-A')
    commit(directory, 'chore: config')
    assert.deepEqual(stateOf(directory).project.uncommittedCode, [])
    for (const folder of ['work/FEAT-1-x', 'notes', '.atelier', 'src']) mkdirSync(join(directory, folder), { recursive: true })
    writeFileSync(join(directory, 'work', 'FEAT-1-x', 'spec.md'), '---\nid: FEAT-1\n---\n')
    writeFileSync(join(directory, 'notes', 'todo.md'), '- rien\n')
    writeFileSync(join(directory, '.atelier', 'pointer.json'), '{}\n')
    writeFileSync(join(directory, 'src', 'app.js'), 'export const a = 1\n')
    writeFileSync(join(directory, 'README.md'), '# hors freePaths ici\n')
    const { project } = stateOf(directory)
    assert.deepEqual([...project.uncommittedCode].sort(), ['README.md', 'src/app.js'])
    assert.ok(project.uncommitted.includes('work/FEAT-1-x/spec.md'), 'uncommitted garde tout')
  })

  it('sans configuration d’atelier (init) : uncommittedCode vaut null, uncommitted est rendu [TEC-96 AC-3]', () => {
    const directory = temporaryDirectory('atelier-tec96-bare-project-')
    git(directory, 'init', '-q', '-b', 'main')
    commit(directory, 'chore: init')
    writeFileSync(join(directory, 'app.js'), 'export const a = 1\n')
    const { project } = stateOf(directory)
    assert.equal(project.uncommittedCode, null)
    assert.deepEqual(project.uncommitted, ['app.js'])
  })
})

describe('atelier repo-state: pushed under its own name while tracking another branch (OD21)', () => {
  it('branche qui suit origin/main, poussée sans -u sous son nom : poussée tant que HEAD est dans origin/<branche> [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    git(directory, 'push', '-q', 'origin', 'main')
    git(directory, 'fetch', '-q', 'origin')
    git(directory, 'switch', '-q', '--track', '-c', 'feat/FEAT-1-x', 'origin/main')
    commit(directory, 'feat: one')
    assert.equal(stateOf(directory).project.pushed, false, 'ni dans @{u} ni sur le remote')
    git(directory, 'push', '-q', 'origin', 'feat/FEAT-1-x')
    git(directory, 'fetch', '-q', 'origin')
    assert.equal(stateOf(directory).project.pushed, true)
    commit(directory, 'feat: two')
    assert.equal(stateOf(directory).project.pushed, false)
  })
})

describe('atelier repo-state: companion configuration only in the index, several companions', () => {
  it('configuration seulement ajoutée à l’index (git status « A ») : new, suivie [TEC-96 AC-3]', () => {
    const companion = companionDirectory()
    git(companion, 'init', '-q', '-b', 'main')
    commit(companion, 'chore: init')
    const configDir = configDirectory()
    const project = clientRepository({ origin: `https://${KEY}.git` })
    writeRegistry(configDir, { [KEY]: companion })
    git(project, 'switch', '-q', '-c', 'feature/login')
    mkdirSync(join(companion, '.claude'))
    writeFileSync(join(companion, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items' }))
    git(companion, 'add', '.claude/atelier.json')
    assert.deepEqual(stateOf(project, configDir).companion, { root: companion, config: { state: 'new', tracked: true } })
  })

  it('deux remotes du projet inscrits pour deux compagnons distincts : companion vaut null [TEC-96 AC-3]', () => {
    const configDir = configDirectory()
    const first = companionRepository(['FEAT-1'])
    const second = companionRepository(['FEAT-2'])
    const project = clientRepository({ origin: `https://${KEY}.git`, upstream: 'https://github.com/other/app.git' })
    writeRegistry(configDir, { [KEY]: first, 'github.com/other/app': second })
    git(project, 'switch', '-q', '-c', 'feature/login')
    assert.equal(stateOf(project, configDir).companion, null)
  })
})

// Slice 5, reopening (OD29): in companion mode, the folder of the work items is code in the project
// (the work items live in the companion), the local settings of Claude Code are not.
describe('atelier repo-state: uncommitted code in companion mode', () => {
  it('mode compagnon : docs/work-items du projet compte comme code, settings.local.json et .atelier non [TEC-96 AC-3]', () => {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1'])
    const project = clientRepository({ origin: `https://${KEY}.git` })
    writeRegistry(configDir, { [KEY]: companion })
    git(project, 'switch', '-q', '-c', 'feature/login')
    for (const folder of ['docs/work-items', '.claude', '.atelier', 'src']) mkdirSync(join(project, folder), { recursive: true })
    writeFileSync(join(project, 'docs', 'work-items', 'notes.txt'), 'du client\n')
    writeFileSync(join(project, '.claude', 'settings.local.json'), '{}\n')
    writeFileSync(join(project, '.atelier', 'pointer.json'), '{}\n')
    writeFileSync(join(project, 'src', 'app.js'), 'export const a = 1\n')
    assert.deepEqual([...stateOf(project, configDir).project.uncommittedCode].sort(), ['docs/work-items/notes.txt', 'src/app.js'])
  })
})

// Slice 5, review 1, RD33: `project.uncommittedCode` follows the rule of `set-reviewed` and `close-check`
// (`reviewCodeFiles`): `.claude/**` counts as code, even under free paths that cover it, so that
// review §1 stops where `set-reviewed` would refuse.
describe('atelier repo-state: uncommitted code as set-reviewed counts it (RD33)', () => {
  it('.claude/** non commité compte comme code, même sous des freePaths qui le couvrent (.claude/**, **/*.json) [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', freePaths: ['docs/**', '.claude/**', 'README.md', '**/*.json'] }))
    git(directory, 'add', '-A')
    commit(directory, 'chore: config')
    assert.deepEqual(stateOf(directory).project.uncommittedCode, [])
    mkdirSync(join(directory, 'docs'), { recursive: true })
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', freePaths: ['**/*.json', 'README.md', '.claude/**', 'docs/**'] }))
    writeFileSync(join(directory, '.claude', 'settings.json'), '{}\n')
    writeFileSync(join(directory, 'docs', 'notes.md'), '- rien\n')
    writeFileSync(join(directory, 'package.json'), '{}\n')
    assert.deepEqual([...stateOf(directory).project.uncommittedCode].sort(), ['.claude/atelier.json', '.claude/settings.json'])
  })
})
