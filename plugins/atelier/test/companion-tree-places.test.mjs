import assert from 'node:assert/strict'
import { mkdirSync, readdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, it } from 'node:test'
import { commit, git, temporaryDirectory } from './helpers.mjs'
import {
  atelierWithEnv, clientRepository, companionInside, configDirectory, excludeInProject, readRegistry, register, registryText, writeRegistry,
} from './helpers-companion.mjs'

// Places of a companion found by the overfit check of FEAT-111 slice 2 (OB1, OD2, OD4 to OD6): links written
// outside the project root, a pathspec-like folder name, a linked worktree written relative, and `register` run
// from a linked worktree, judged against the main working copy.

const KEY = 'github.com/client/app'

// A client repository with one remote, and nothing ignored yet.
function project() {
  return clientRepository({ origin: 'https://github.com/client/app.git' })
}

// A linked worktree of `directory`, on a new branch, outside its tree.
function worktreeOf(directory, branch = 'second') {
  const worktree = join(temporaryDirectory('atelier-wt-'), 'app-2')
  git(directory, 'worktree', 'add', '-q', '-b', branch, worktree)
  return worktree
}

// Runs `register` and checks it is refused, the registry unchanged, the companion named in the message.
function assertRefused(run, configDir, before, companion, label) {
  assert.notEqual(run.status, 0, `${label} : ${run.output}`)
  assert.equal(registryText(configDir), before, label)
  assert.ok(run.stderr.includes(companion), `${label} : ${run.stderr}`)
}

describe('a companion reached through a link written outside the project root', () => {
  it('refuse un lien sous la racine quand la racine du projet est écrite à travers un lien [FEAT-111 AC-2]', () => {
    const directory = project()
    excludeInProject(directory, '.atelier/')
    excludeInProject(directory, '/alias')
    companionInside(directory, '.atelier/companion')
    symlinkSync(join(directory, '.atelier'), join(directory, 'alias'))
    const logical = join(temporaryDirectory('atelier-links-'), 'app')
    symlinkSync(directory, logical)
    const companion = join(logical, 'alias', 'companion')
    const ways = {
      'racine donnée par CLAUDE_PROJECT_DIR': (configDir) => atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDir, CLAUDE_PROJECT_DIR: logical }, 'companion', 'register', companion),
      'chemin absolu écrit à la main': (configDir) => register(directory, configDir, companion),
    }
    for (const [label, run] of Object.entries(ways)) {
      const configDir = configDirectory()
      assertRefused(run(configDir), configDir, null, companion, label)
    }
  })

  it('refuse un lien hors du projet qui mène dans son arbre, sans conseiller d’exclusion [FEAT-111 AC-2]', () => {
    const configDir = configDirectory()
    const directory = project()
    excludeInProject(directory, '.atelier/')
    companionInside(directory, '.atelier/companion')
    const shortcut = join(temporaryDirectory('atelier-shortcut-'), 'raccourci')
    symlinkSync(join(directory, '.atelier'), shortcut)
    const companion = join(shortcut, 'companion')
    const run = register(directory, configDir, companion)
    assertRefused(run, configDir, null, companion, 'raccourci')
    assert.ok(!run.stderr.includes('info/exclude'), run.stderr)
  })

  it('rend inutilisable un compagnon enregistré à travers un lien hors du projet [FEAT-111 AC-2, AC-3]', () => {
    const configDir = configDirectory()
    const directory = project()
    excludeInProject(directory, '.atelier/')
    companionInside(directory, '.atelier/companion')
    const shortcut = join(temporaryDirectory('atelier-shortcut-'), 'raccourci')
    symlinkSync(join(directory, '.atelier'), shortcut)
    writeRegistry(configDir, { [KEY]: join(shortcut, 'companion') })
    const run = atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDir }, 'status', '--json')
    assert.equal(run.status, 0, run.output)
    const problem = JSON.parse(run.stdout).companionProblem
    assert.equal(typeof problem, 'string')
    assert.ok(problem.includes(join(shortcut, 'companion')), problem)
  })
})

describe('a folder whose name git could read as a pattern', { skip: process.platform === 'win32' }, () => {
  it('refuse un dossier « :x » que git n’ignore pas, même si « x/ » est exclu [FEAT-111 AC-2]', () => {
    const configDir = configDirectory()
    const directory = project()
    excludeInProject(directory, '/x/')
    const companion = companionInside(directory, ':x')
    const run = register(directory, configDir, companion)
    assertRefused(run, configDir, null, companion, ':x')
    assert.match(run.stderr, /distinct/)
  })

  it('refuse un dossier « :t » qui contient des fichiers suivis, même ignoré [FEAT-111 AC-2]', () => {
    const configDir = configDirectory()
    const directory = project()
    mkdirSync(join(directory, ':t'))
    writeFileSync(join(directory, ':t', 'guide.md'), '# Guide\n')
    git(directory, 'add', '--', './:t/guide.md')
    commit(directory, 'docs: guide')
    excludeInProject(directory, '/:t/')
    const companion = companionInside(directory, ':t')
    const run = register(directory, configDir, companion)
    assertRefused(run, configDir, null, companion, ':t')
    assert.ok(!run.stderr.includes('info/exclude'), run.stderr)
  })
})

describe('linked worktrees', () => {
  it('refuse un worktree lié dont git a écrit le chemin en relatif [FEAT-111 AC-2]', () => {
    const configDir = configDirectory()
    const directory = project()
    excludeInProject(directory, '.atelier/')
    const worktree = worktreeOf(directory)
    const administrative = join(directory, '.git', 'worktrees')
    for (const entry of readdirSync(administrative)) {
      const pointer = join(administrative, entry, 'gitdir')
      writeFileSync(pointer, `${relative(join(administrative, entry), join(worktree, '.git'))}\n`)
    }
    const companion = companionInside(worktree, '.atelier/companion')
    assertRefused(register(directory, configDir, companion), configDir, null, companion, 'gitdir relatif')
  })

  it('refuse, depuis un worktree lié, la copie principale, son .atelier et un dossier de fichiers suivis [FEAT-111 AC-2]', () => {
    const directory = project()
    excludeInProject(directory, '.atelier/')
    mkdirSync(join(directory, 'src'))
    writeFileSync(join(directory, 'src', 'main.js'), 'export {}\n')
    git(directory, 'add', 'src')
    commit(directory, 'feat: src')
    const worktree = worktreeOf(directory)
    mkdirSync(join(directory, '.atelier'), { recursive: true })
    const cases = {
      'la copie principale': directory,
      '.atelier de la copie principale': join(directory, '.atelier'),
      'fichiers suivis de la copie principale': join(directory, 'src'),
    }
    for (const [label, companion] of Object.entries(cases)) {
      const configDir = configDirectory()
      writeRegistry(configDir, { 'gitlab.com/autre/projet': join(configDir, 'ailleurs') })
      const before = registryText(configDir)
      assertRefused(register(worktree, configDir, companion), configDir, before, companion, label)
    }
  })

  it('refuse, depuis un worktree lié, un dossier de la copie principale qu’elle n’ignore pas [FEAT-111 AC-2]', () => {
    const configDir = configDirectory()
    const directory = project()
    const worktree = worktreeOf(directory)
    const companion = companionInside(directory, 'notes/companion')
    assertRefused(register(worktree, configDir, companion), configDir, null, companion, 'notes/companion')
  })

  it('accepte, depuis un worktree lié, le .atelier/companion ignoré de la copie principale [FEAT-111 AC-2]', () => {
    const configDir = configDirectory()
    const directory = project()
    excludeInProject(directory, '.atelier/')
    const companion = companionInside(directory, '.atelier/companion')
    const worktree = worktreeOf(directory)
    const run = register(worktree, configDir, companion)
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(readRegistry(configDir), { [KEY]: companion })
  })
})

// ---------- Relaunch of the overfit check: OD9, OD10 ----------

describe('a link to the root inside the project tree', () => {
  it('refuse un compagnon atteint par un lien de l’arbre qui mène à la racine, suivi ou ignoré [FEAT-111 AC-2]', () => {
    const links = {
      'lien suivi': (directory) => {
        symlinkSync('.', join(directory, 'alias'))
        git(directory, 'add', 'alias')
        commit(directory, 'chore: alias')
      },
      'lien ignoré': (directory) => {
        excludeInProject(directory, '/alias')
        symlinkSync('.', join(directory, 'alias'))
      },
    }
    for (const [label, link] of Object.entries(links)) {
      const configDir = configDirectory()
      const directory = project()
      excludeInProject(directory, '/companion/')
      companionInside(directory, 'companion')
      link(directory)
      const companion = join(directory, 'alias', 'companion')
      const run = register(directory, configDir, companion)
      assertRefused(run, configDir, null, companion, label)
      assert.ok(!run.stderr.includes('info/exclude'), `${label} : ${run.stderr}`)
    }
  })
})

describe('a bare repository kept in .git, with worktrees', () => {
  // `<parent>/.git` a bare clone of a client repository, and `<parent>/main` its worktree on main.
  function bareInDotGit() {
    const parent = temporaryDirectory('atelier-bare-')
    git(parent, 'clone', '-q', '--bare', project(), join(parent, '.git'))
    git(join(parent, '.git'), 'remote', 'set-url', 'origin', 'https://github.com/client/app.git')
    git(join(parent, '.git'), 'worktree', 'add', '-q', join(parent, 'main'), 'main')
    return { parent, worktree: join(parent, 'main') }
  }

  it('accepte depuis le worktree un compagnon à côté des worktrees, sans y voir une copie principale [FEAT-111 AC-2]', () => {
    const configDir = configDirectory()
    const { parent, worktree } = bareInDotGit()
    const companion = companionInside(parent, 'notes/companion')
    const run = register(worktree, configDir, companion)
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(readRegistry(configDir), { [KEY]: companion })
  })

  it('ne propose pas de réenregistrer le .atelier/companion du dossier du dépôt nu [FEAT-111 AC-3]', () => {
    const configDir = configDirectory()
    const { parent, worktree } = bareInDotGit()
    companionInside(parent, '.atelier/companion')
    const missing = join(temporaryDirectory('atelier-gone-'), 'app-atelier')
    writeRegistry(configDir, { [KEY]: missing })
    const run = atelierWithEnv(worktree, { CLAUDE_CONFIG_DIR: configDir }, 'status', '--json')
    assert.equal(run.status, 0, run.output)
    const problem = JSON.parse(run.stdout).companionProblem
    assert.equal(typeof problem, 'string')
    assert.match(problem, /introuvable/)
    assert.ok(!problem.includes('atelier companion register'), problem)
  })
})
