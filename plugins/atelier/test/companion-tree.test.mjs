import assert from 'node:assert/strict'
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { commit, git, writeWorkItem } from './helpers.mjs'
import {
  clientRepository, configDirectory, excludeFileOf, hookIn, inClient, readRegistry, register, registryText, statusOf, writeRegistry,
} from './helpers-companion.mjs'
import { renameSync, symlinkSync } from 'node:fs'
import { dirname } from 'node:path'
import { temporaryDirectory } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// A companion inside the project's tree (FEAT-111): registered and resolved only while git ignores it.

const KEY = 'github.com/client/app'

// A client repository with one remote, and nothing ignored yet.
function project() {
  return clientRepository({ origin: 'https://github.com/client/app.git' })
}

// A usable companion created at `<projectDirectory>/<relativePath>`: a git repository with
// `.claude/atelier.json` and the signed work item FEAT-1, committed.
function companionIn(projectDirectory, relativePath) {
  const directory = join(projectDirectory, ...relativePath.split('/'))
  mkdirSync(join(directory, '.claude'), { recursive: true })
  git(directory, 'init', '-q', '-b', 'main')
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items' }))
  writeWorkItem(directory, { id: 'FEAT-1', tdd: 'yes' })
  git(directory, 'add', '.')
  commit(directory, 'docs(work-items): [FEAT-1] spec')
  return directory
}

// Adds `line` to the shared exclude file of git (`info/exclude`) of the project.
function exclude(projectDirectory, line) {
  const file = excludeFileOf(projectDirectory)
  mkdirSync(join(file, '..'), { recursive: true })
  appendFileSync(file, `${line}\n`)
}

// Adds `line` to the project's `.gitignore`, committed.
function gitignore(projectDirectory, line) {
  appendFileSync(join(projectDirectory, '.gitignore'), `${line}\n`)
  git(projectDirectory, 'add', '.gitignore')
  commit(projectDirectory, 'chore: ignore')
}

// The ways git may ignore a companion of the tree: where it lives, and what makes git ignore it.
const IGNORED = {
  '.atelier/ dans info/exclude': ['.atelier/companion', (directory) => exclude(directory, '.atelier/')],
  'ligne qui vise .atelier/companion/': ['.atelier/companion', (directory) => exclude(directory, '/.atelier/companion/')],
  '.gitignore du projet': ['.atelier/companion', (directory) => gitignore(directory, '.atelier/')],
  'notes/companion/ dans info/exclude': ['notes/companion', (directory) => exclude(directory, '/notes/companion/')],
  'notes/ dans le .gitignore du projet': ['notes/companion', (directory) => gitignore(directory, 'notes/')],
}

describe('registering a companion inside the project', () => {
  it('enregistre un compagnon ignoré par git dans l’arbre du projet, puis le résout [FEAT-111 AC-1]', () => {
    for (const [label, [relativePath, ignore]] of Object.entries(IGNORED)) {
      const configDir = configDirectory()
      const directory = project()
      ignore(directory)
      const companion = companionIn(directory, relativePath)
      const run = register(directory, configDir, companion)
      assert.equal(run.status, 0, `${label} : ${run.output}`)
      assert.deepEqual(readRegistry(configDir), { [KEY]: companion }, label)
      const status = statusOf(directory, configDir)
      assert.equal(status.mode, 'companion', label)
      assert.equal(status.atelierRoot, companion, label)
      assert.equal(status.companionProblem, null, label)
    }
  })

  it('refuse un compagnon de l’arbre que git n’ignore pas, registre inchangé, en donnant l’exclusion à poser [FEAT-111 AC-2]', () => {
    for (const relativePath of ['.atelier/companion', 'notes/companion']) {
      const configDir = configDirectory()
      writeRegistry(configDir, { 'gitlab.com/autre/projet': join(configDir, 'ailleurs') })
      const before = registryText(configDir)
      const directory = project()
      const companion = companionIn(directory, relativePath)
      const run = register(directory, configDir, companion)
      assert.notEqual(run.status, 0, `${relativePath} : ${run.output}`)
      assert.ok(run.stderr.includes(`/${relativePath}/`), `${relativePath} : ${run.stderr}`)
      assert.equal(registryText(configDir), before, relativePath)
    }
  })
})

describe('a companion of the tree that git no longer ignores', () => {
  // A project whose companion `notes/companion` was registered while ignored, then `unignore` run.
  const cases = {
    'ligne retirée de info/exclude': {
      ignore: (directory) => exclude(directory, '/notes/companion/'),
      unignore: (directory) => writeFileSync(excludeFileOf(directory), ''),
    },
    'ligne retirée du .gitignore': {
      ignore: (directory) => gitignore(directory, 'notes/'),
      unignore: (directory) => writeFileSync(join(directory, '.gitignore'), readFileSync(join(directory, '.gitignore'), 'utf8').replace('notes/\n', '')),
    },
  }

  it('rend le compagnon inutilisable avec un motif qui dit « distinct » et l’exclusion à poser, pour toute commande [FEAT-111 AC-3]', () => {
    for (const [label, { ignore, unignore }] of Object.entries(cases)) {
      const configDir = configDirectory()
      const directory = project()
      ignore(directory)
      const companion = companionIn(directory, 'notes/companion')
      const run = register(directory, configDir, companion)
      assert.equal(run.status, 0, `${label} : ${run.output}`)
      assert.equal(statusOf(directory, configDir).companionProblem, null, label)
      unignore(directory)
      const status = statusOf(directory, configDir)
      assert.equal(status.mode, 'companion', label)
      assert.equal(typeof status.companionProblem, 'string', label)
      assert.ok(status.companionProblem.includes(companion), `${label} : ${status.companionProblem}`)
      assert.match(status.companionProblem, /distinct/, label)
      assert.ok(status.companionProblem.includes('/notes/companion/'), `${label} : ${status.companionProblem}`)
      const nextId = inClient(directory, configDir, 'next-id', 'FEAT')
      assert.equal(nextId.status, 1, `${label} : ${nextId.output}`)
      assert.ok(nextId.stderr.includes(status.companionProblem), `${label} : ${nextId.stderr}`)
    }
  })

  it('refuse l’écriture de code du projet avec ce motif [FEAT-111 AC-3]', () => {
    const configDir = configDirectory()
    const directory = project()
    exclude(directory, '/notes/companion/')
    const companion = companionIn(directory, 'notes/companion')
    writeRegistry(configDir, { [KEY]: companion })
    assert.equal(statusOf(directory, configDir).companionProblem, null)
    writeFileSync(excludeFileOf(directory), '')
    const problem = statusOf(directory, configDir).companionProblem
    assert.equal(typeof problem, 'string')
    const run = hookIn(directory, configDir, 'hook-guard', { cwd: directory, tool_name: 'Write', tool_input: { file_path: join(directory, 'src', 'app.js'), content: 'x' } })
    assert.equal(run.status, 0, run.stderr)
    const output = JSON.parse(run.stdout).hookSpecificOutput
    assert.equal(output.permissionDecision, 'deny')
    assert.ok(output.permissionDecisionReason.includes(problem), output.permissionDecisionReason)
  })
})

// ---------- Slice 2: forbidden places and a moved project ----------

// A linked worktree of `directory`, on a new branch, outside its tree.
function linkedWorktree(directory) {
  const worktree = join(temporaryDirectory('atelier-wt-'), 'app-2')
  git(directory, 'worktree', 'add', '-q', '-b', 'second', worktree)
  return worktree
}

describe('places refused even when git ignores them', () => {
  // Each case prepares the project and returns the companion path to register, and where to run `register`.
  const cases = {
    '.atelier lui-même': (directory) => {
      exclude(directory, '.atelier/')
      return { companion: companionIn(directory, '.atelier') }
    },
    'sous le dossier git du projet': (directory) => ({ companion: companionIn(directory, '.git/companion') }),
    'dossier qui contient des fichiers suivis': (directory) => {
      mkdirSync(join(directory, 'docs'))
      writeFileSync(join(directory, 'docs', 'guide.md'), '# Guide\n')
      git(directory, 'add', 'docs')
      commit(directory, 'docs: guide')
      exclude(directory, '/docs/')
      return { companion: companionIn(directory, 'docs') }
    },
    'lien du projet vers .atelier': (directory) => {
      exclude(directory, '.atelier/')
      exclude(directory, '/alias')
      companionIn(directory, '.atelier/companion')
      symlinkSync(join(directory, '.atelier'), join(directory, 'alias'))
      return { companion: join(directory, 'alias', 'companion') }
    },
    'lien du projet vers un dossier extérieur': (directory) => {
      const outside = temporaryDirectory('atelier-outside-')
      companionIn(outside, 'companion')
      exclude(directory, '/notes')
      symlinkSync(outside, join(directory, 'notes'))
      return { companion: join(directory, 'notes', 'companion') }
    },
    'worktree lié, depuis la copie principale': (directory) => {
      exclude(directory, '.atelier/')
      return { companion: companionIn(linkedWorktree(directory), '.atelier/companion') }
    },
    'worktree lié, depuis ce worktree': (directory) => {
      exclude(directory, '.atelier/')
      const worktree = linkedWorktree(directory)
      return { companion: companionIn(worktree, '.atelier/companion'), from: worktree }
    },
  }

  it('refuse l’enregistrement, registre inchangé, en nommant le compagnon sans conseiller d’exclusion [FEAT-111 AC-2]', () => {
    for (const [label, prepare] of Object.entries(cases)) {
      const configDir = configDirectory()
      writeRegistry(configDir, { 'gitlab.com/autre/projet': join(configDir, 'ailleurs') })
      const before = registryText(configDir)
      const directory = project()
      const { companion, from = directory } = prepare(directory)
      const run = register(from, configDir, companion)
      assert.notEqual(run.status, 0, `${label} : ${run.output}`)
      assert.equal(registryText(configDir), before, label)
      assert.ok(run.stderr.includes(companion), `${label} : ${run.stderr}`)
      assert.ok(!run.stderr.includes('info/exclude'), `${label} : ${run.stderr}`)
    }
  })

  it('refuse le projet lui-même et un dossier qui le contient avec le message actuel [FEAT-111 AC-2]', () => {
    const configDir = configDirectory()
    const directory = project()
    for (const companion of [directory, dirname(directory)]) {
      const run = register(directory, configDir, companion)
      assert.notEqual(run.status, 0, `${companion} : ${run.output}`)
      assert.match(run.stderr, /dépôt distinct du projet/, companion)
      assert.match(run.stderr, /un dossier qui le contient/, companion)
      assert.equal(registryText(configDir), null, companion)
    }
  })

  it('enregistre et résout le compagnon d’un projet situé sous un lien, au-dessus de sa racine [FEAT-111 AC-2]', () => {
    const configDir = configDirectory()
    const directory = project()
    exclude(directory, '.atelier/')
    companionIn(directory, '.atelier/companion')
    const logical = join(temporaryDirectory('atelier-links-'), 'app')
    symlinkSync(directory, logical)
    const env = { CLAUDE_CONFIG_DIR: configDir, CLAUDE_PROJECT_DIR: logical }
    const run = atelierWithEnv(directory, env, 'companion', 'register', '.atelier/companion')
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(readRegistry(configDir), { [KEY]: join(logical, '.atelier', 'companion') })
    const status = atelierWithEnv(directory, env, 'status', '--json')
    assert.equal(status.status, 0, status.output)
    assert.equal(JSON.parse(status.stdout).companionProblem, null)
  })

  it('juge un chemin d’une autre casse comme le chemin réel [FEAT-111 AC-2]', { skip: !['win32', 'darwin'].includes(process.platform) }, () => {
    const configDir = configDirectory()
    const directory = project()
    exclude(directory, '.atelier/')
    companionIn(directory, '.atelier/companion')
    const refused = register(directory, configDir, join(directory, '.Atelier'))
    assert.notEqual(refused.status, 0, refused.output)
    assert.equal(registryText(configDir), null)
    const accepted = register(directory, configDir, join(directory, '.Atelier', 'Companion'))
    assert.equal(accepted.status, 0, accepted.output)
  })
})

describe('a companion registered on a forbidden place, or not found', () => {
  it('rend inutilisable, même ignoré, un compagnon enregistré sur .atelier lui-même ou sous le dossier git [FEAT-111 AC-3]', () => {
    for (const relativePath of ['.atelier', '.git/companion']) {
      const configDir = configDirectory()
      const directory = project()
      exclude(directory, '.atelier/')
      const companion = companionIn(directory, relativePath)
      writeRegistry(configDir, { [KEY]: companion })
      const status = statusOf(directory, configDir)
      assert.equal(status.mode, 'companion', relativePath)
      assert.equal(typeof status.companionProblem, 'string', relativePath)
      assert.ok(status.companionProblem.includes(companion), `${relativePath} : ${status.companionProblem}`)
      assert.ok(!status.companionProblem.includes('info/exclude'), `${relativePath} : ${status.companionProblem}`)
      const nextId = inClient(directory, configDir, 'next-id', 'FEAT')
      assert.equal(nextId.status, 1, `${relativePath} : ${nextId.output}`)
    }
  })

  it('propose de réenregistrer .atelier/companion après le déplacement du projet [FEAT-111 AC-3]', () => {
    const configDir = configDirectory()
    const directory = project()
    exclude(directory, '.atelier/')
    const companion = companionIn(directory, '.atelier/companion')
    assert.equal(register(directory, configDir, companion).status, 0)
    const moved = join(temporaryDirectory('atelier-moved-'), 'app')
    renameSync(directory, moved)
    const problem = statusOf(moved, configDir).companionProblem
    assert.equal(typeof problem, 'string')
    assert.ok(problem.includes(companion), problem)
    assert.match(problem, /introuvable/)
    assert.ok(problem.includes('atelier companion register'), problem)
    assert.ok(problem.includes(join(moved, '.atelier', 'companion')), problem)
  })

  it('propose, depuis un worktree lié, le .atelier/companion de la copie principale pour tout compagnon introuvable [FEAT-111 AC-3]', () => {
    const configDir = configDirectory()
    const directory = project()
    exclude(directory, '.atelier/')
    companionIn(directory, '.atelier/companion')
    const worktree = linkedWorktree(directory)
    const missing = join(temporaryDirectory('atelier-gone-'), 'app-atelier')
    writeRegistry(configDir, { [KEY]: missing })
    const problem = statusOf(worktree, configDir).companionProblem
    assert.equal(typeof problem, 'string')
    assert.ok(problem.includes(missing), problem)
    assert.ok(problem.includes('atelier companion register'), problem)
    assert.ok(problem.includes(join(directory, '.atelier', 'companion')), problem)
    assert.ok(!problem.includes(join(worktree, '.atelier', 'companion')), problem)
  })

  it('ne propose rien quand .atelier/companion n’a pas la forme d’un compagnon [FEAT-111 AC-3]', () => {
    const shapes = {
      'absent': () => {},
      'dépôt sans .claude/atelier.json': (directory) => {
        mkdirSync(join(directory, '.atelier', 'companion'), { recursive: true })
        git(join(directory, '.atelier', 'companion'), 'init', '-q', '-b', 'main')
      },
    }
    for (const [label, shape] of Object.entries(shapes)) {
      const configDir = configDirectory()
      const directory = project()
      exclude(directory, '.atelier/')
      shape(directory)
      const missing = join(temporaryDirectory('atelier-gone-'), 'app-atelier')
      writeRegistry(configDir, { [KEY]: missing })
      const problem = statusOf(directory, configDir).companionProblem
      assert.equal(typeof problem, 'string', label)
      assert.match(problem, /introuvable/, label)
      assert.ok(!problem.includes('atelier companion register'), `${label} : ${problem}`)
    }
  })
})
