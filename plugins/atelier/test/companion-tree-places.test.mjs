import assert from 'node:assert/strict'
import { mkdirSync, readdirSync, renameSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { describe, it } from 'node:test'
import { commit, git, temporaryDirectory } from './helpers.mjs'
import {
  atelierWithEnv, clientRepository, companionInside, configDirectory, excludeInProject, inClient, readRegistry, register, registryText,
  statusOf, worktreeOf, writeRegistry,
} from './helpers-companion.mjs'

// Places of a companion refused even when git ignores them (the project itself, .atelier, the git directory,
// tracked files, links between the root and the companion, linked worktrees, names git reads as patterns),
// and a companion registered on such a place or no longer found.

const KEY = 'github.com/client/app'

// A client repository with one remote, and nothing ignored yet.
function project() {
  return clientRepository({ origin: 'https://github.com/client/app.git' })
}

// Runs `register` and checks it is refused, the registry unchanged, the companion named in the message.
function assertRefused(run, configDir, before, companion, label) {
  assert.notEqual(run.status, 0, `${label} : ${run.output}`)
  assert.equal(registryText(configDir), before, label)
  assert.ok(run.stderr.includes(companion), `${label} : ${run.stderr}`)
}

describe('places refused even when git ignores them', () => {
  // Each case prepares the project and returns the companion path to register, and where to run `register`.
  const cases = {
    '.atelier lui-même': (directory) => {
      excludeInProject(directory, '.atelier/')
      return { companion: companionInside(directory, '.atelier') }
    },
    'sous le dossier git du projet': (directory) => ({ companion: companionInside(directory, '.git/companion') }),
    'dossier qui contient des fichiers suivis': (directory) => {
      mkdirSync(join(directory, 'docs'))
      writeFileSync(join(directory, 'docs', 'guide.md'), '# Guide\n')
      git(directory, 'add', 'docs')
      commit(directory, 'docs: guide')
      excludeInProject(directory, '/docs/')
      return { companion: companionInside(directory, 'docs') }
    },
    'lien du projet vers .atelier': (directory) => {
      excludeInProject(directory, '.atelier/')
      excludeInProject(directory, '/alias')
      companionInside(directory, '.atelier/companion')
      symlinkSync(join(directory, '.atelier'), join(directory, 'alias'))
      return { companion: join(directory, 'alias', 'companion') }
    },
    'lien du projet vers un dossier extérieur': (directory) => {
      const outside = temporaryDirectory('atelier-outside-')
      companionInside(outside, 'companion')
      excludeInProject(directory, '/notes')
      symlinkSync(outside, join(directory, 'notes'))
      return { companion: join(directory, 'notes', 'companion') }
    },
    'worktree lié, depuis la copie principale': (directory) => {
      excludeInProject(directory, '.atelier/')
      return { companion: companionInside(worktreeOf(directory), '.atelier/companion') }
    },
    'worktree lié, depuis ce worktree': (directory) => {
      excludeInProject(directory, '.atelier/')
      const worktree = worktreeOf(directory)
      return { companion: companionInside(worktree, '.atelier/companion'), from: worktree }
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

  it('refuse le projet lui-même et un dossier qui le contient avec un message qui ne dit plus que le compagnon ne peut pas être dans l’arbre du projet [FEAT-111 AC-2]', () => {
    const configDir = configDirectory()
    const directory = project()
    for (const companion of [directory, dirname(directory)]) {
      const run = register(directory, configDir, companion)
      assert.notEqual(run.status, 0, `${companion} : ${run.output}`)
      assert.match(run.stderr, /dépôt distinct du projet/, companion)
      assert.match(run.stderr, /un dossier qui le contient/, companion)
      assert.doesNotMatch(run.stderr, /arbre/, companion)
      assert.equal(registryText(configDir), null, companion)
    }
  })

  it('enregistre et résout le compagnon d’un projet situé sous un lien, au-dessus de sa racine [FEAT-111 AC-2]', () => {
    const configDir = configDirectory()
    const directory = project()
    excludeInProject(directory, '.atelier/')
    companionInside(directory, '.atelier/companion')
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
    excludeInProject(directory, '.atelier/')
    companionInside(directory, '.atelier/companion')
    const refused = register(directory, configDir, join(directory, '.Atelier'))
    assert.notEqual(refused.status, 0, refused.output)
    assert.equal(registryText(configDir), null)
    const accepted = register(directory, configDir, join(directory, '.Atelier', 'Companion'))
    assert.equal(accepted.status, 0, accepted.output)
  })
})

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

describe('a companion registered on a forbidden place, or not found', () => {
  it('rend inutilisable, même ignoré, un compagnon enregistré sur .atelier lui-même ou sous le dossier git [FEAT-111 AC-3]', () => {
    for (const relativePath of ['.atelier', '.git/companion']) {
      const configDir = configDirectory()
      const directory = project()
      excludeInProject(directory, '.atelier/')
      const companion = companionInside(directory, relativePath)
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
    excludeInProject(directory, '.atelier/')
    const companion = companionInside(directory, '.atelier/companion')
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
    excludeInProject(directory, '.atelier/')
    companionInside(directory, '.atelier/companion')
    const worktree = worktreeOf(directory)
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
      excludeInProject(directory, '.atelier/')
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
