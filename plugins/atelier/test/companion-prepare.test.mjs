import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { appendFileSync, existsSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { commit, git, temporaryDirectory } from './helpers.mjs'
import { atelierWithEnv, clientRepository, configDirectory, excludeFileOf, excludeInProject, worktreeOf } from './helpers-companion.mjs'
import { mkdirSync } from 'node:fs'

// Preparing the place of a companion (FEAT-111): `atelier companion prepare [<place>]` creates the folder, makes git
// ignore it through the shared exclude file of git when nothing else that does not depend on the branch does, and
// prints the prepared path.

// A client repository with one remote, and nothing ignored yet.
function project() {
  return clientRepository({ origin: 'https://github.com/client/app.git' })
}

// `atelier companion prepare [place]` run in `directory`, with an empty registry.
function prepare(directory, ...place) {
  return atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDirectory() }, 'companion', 'prepare', ...place)
}

// The path the command printed: the last line of its standard output.
function printedPath(run) {
  return run.stdout.trim().split('\n').at(-1).trim()
}

function samePath(actual, expected, message) {
  assert.equal(realpathSync.native(actual), realpathSync.native(expected), message)
}

function exclusions(directory) {
  const file = excludeFileOf(directory)
  return existsSync(file) ? readFileSync(file, 'utf8') : ''
}

// The lines added to the shared exclude file of `directory` since its content was `before`.
function addedLines(directory, before) {
  const after = exclusions(directory)
  assert.ok(after.startsWith(before), `info/exclude réécrit :\n${after}`)
  return after.slice(before.length).split('\n').filter((line) => line.trim() !== '')
}

function ignored(directory, relativePath) {
  return spawnSync('git', ['check-ignore', '-q', relativePath], { cwd: directory }).status === 0
}

// No versioned file of the project changed, and nothing new shows up in it.
function projectUntouched(directory) {
  assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=all').trim(), '')
}

describe('preparing the default place of a companion', () => {
  it('prépare .atelier/companion de la copie principale, ignoré par une seule ligne ancrée, même après deux appels [FEAT-111 AC-4]', () => {
    const directory = project()
    const before = exclusions(directory)
    for (const call of ['premier appel', 'second appel']) {
      const run = prepare(directory)
      assert.equal(run.status, 0, `${call} : ${run.output}`)
      const expected = join(directory, '.atelier', 'companion')
      assert.ok(statSync(expected).isDirectory(), call)
      samePath(printedPath(run), expected, call)
      assert.ok(ignored(directory, '.atelier/companion'), call)
      assert.deepEqual(addedLines(directory, before), ['/.atelier/companion/'], call)
    }
    projectUntouched(directory)
  })

  it('n’ajoute aucune ligne quand info/exclude ou l’exclusion globale ignorent déjà le dossier [FEAT-111 AC-4]', () => {
    const sources = {
      '.atelier/ dans info/exclude': (directory) => excludeInProject(directory, '.atelier/'),
      'exclusion globale (core.excludesFile)': (directory) => {
        const file = join(temporaryDirectory('atelier-global-'), 'ignore')
        writeFileSync(file, '.atelier/\n')
        git(directory, 'config', 'core.excludesFile', file)
      },
    }
    for (const [label, ignore] of Object.entries(sources)) {
      const directory = project()
      ignore(directory)
      const before = exclusions(directory)
      for (const call of ['premier appel', 'second appel']) {
        const run = prepare(directory)
        assert.equal(run.status, 0, `${label}, ${call} : ${run.output}`)
        samePath(printedPath(run), join(directory, '.atelier', 'companion'), `${label}, ${call}`)
        assert.equal(exclusions(directory), before, `${label}, ${call}`)
        assert.ok(ignored(directory, '.atelier/companion'), `${label}, ${call}`)
      }
      projectUntouched(directory)
    }
  })

  it('ajoute une ligne quand seul le .gitignore du projet ignore le dossier, sans toucher au .gitignore [FEAT-111 AC-4]', () => {
    const directory = project()
    appendFileSync(join(directory, '.gitignore'), '.atelier/\n')
    git(directory, 'add', '.gitignore')
    commit(directory, 'chore: ignore')
    const before = exclusions(directory)
    const gitignore = readFileSync(join(directory, '.gitignore'), 'utf8')
    for (const call of ['premier appel', 'second appel']) {
      const run = prepare(directory)
      assert.equal(run.status, 0, `${call} : ${run.output}`)
      samePath(printedPath(run), join(directory, '.atelier', 'companion'), call)
      assert.deepEqual(addedLines(directory, before), ['/.atelier/companion/'], call)
      assert.equal(readFileSync(join(directory, '.gitignore'), 'utf8'), gitignore, call)
    }
    projectUntouched(directory)
  })

  it('prépare depuis un worktree lié le .atelier/companion de la copie principale [FEAT-111 AC-4]', () => {
    const directory = project()
    const worktree = worktreeOf(directory)
    const before = exclusions(directory)
    const run = prepare(worktree)
    assert.equal(run.status, 0, run.output)
    const expected = join(directory, '.atelier', 'companion')
    assert.ok(statSync(expected).isDirectory())
    samePath(printedPath(run), expected)
    assert.ok(!existsSync(join(worktree, '.atelier', 'companion')))
    assert.deepEqual(addedLines(directory, before), ['/.atelier/companion/'])
    assert.ok(ignored(directory, '.atelier/companion'))
    projectUntouched(directory)
    projectUntouched(worktree)
  })

  it('refuse l’emplacement par défaut sans copie principale (dépôt nu avec un worktree), avec un message [FEAT-111 AC-4]', () => {
    const parent = temporaryDirectory('atelier-bare-')
    git(parent, 'clone', '-q', '--bare', project(), join(parent, 'app.git'))
    git(join(parent, 'app.git'), 'worktree', 'add', '-q', join(parent, 'main'), 'main')
    const worktree = join(parent, 'main')
    const before = exclusions(worktree)
    const run = prepare(worktree)
    assert.notEqual(run.status, 0, run.output)
    assert.match(run.stderr, /emplacement/)
    assert.ok(!existsSync(join(worktree, '.atelier')))
    assert.ok(!existsSync(join(parent, '.atelier')))
    assert.equal(exclusions(worktree), before)
  })
})

describe('preparing a given place', () => {
  it('refuse un emplacement dans l’arbre d’un worktree lié [FEAT-111 AC-4]', () => {
    const directory = project()
    const worktree = worktreeOf(directory)
    const before = exclusions(directory)
    for (const from of [directory, worktree]) {
      const run = prepare(from, join(worktree, '.atelier', 'companion'))
      assert.notEqual(run.status, 0, run.output)
      assert.match(run.stderr, /worktree lié/)
      assert.ok(!existsSync(join(worktree, '.atelier', 'companion')))
      assert.equal(exclusions(directory), before)
    }
  })

  it('sort en erreur pour un chemin dont un caractère de motif échappe à la ligne posée [FEAT-111 AC-4]', () => {
    const directory = project()
    const place = join(directory, 'notes', '[x]')
    const run = prepare(directory, place)
    assert.notEqual(run.status, 0, run.output)
    assert.notEqual(run.stderr.trim(), '')
    assert.ok(!run.stdout.includes(place), run.stdout)
  })

  it('prépare un dossier donné dans le projet, ignoré par sa propre ligne ancrée [FEAT-111 AC-4]', () => {
    const directory = project()
    const before = exclusions(directory)
    const place = join(directory, 'notes', 'companion')
    const run = prepare(directory, place)
    assert.equal(run.status, 0, run.output)
    assert.ok(statSync(place).isDirectory())
    samePath(printedPath(run), place)
    assert.deepEqual(addedLines(directory, before), ['/notes/companion/'])
    assert.ok(ignored(directory, 'notes/companion'))
    projectUntouched(directory)
  })

  it('refuse les emplacements que la préparation interdit, sans rien poser', () => {
    const directory = project()
    const before = exclusions(directory)
    const places = {
      'le dossier .atelier lui-même': join(directory, '.atelier'),
      'un chemin sous le dossier git': join(directory, '.git', 'companion'),
      'le projet lui-même': directory,
      'un dossier qui contient le projet': join(directory, '..'),
    }
    for (const [label, place] of Object.entries(places)) {
      const run = prepare(directory, place)
      assert.notEqual(run.status, 0, `${label} : ${run.output}`)
      assert.notEqual(run.stderr.trim(), '', label)
      assert.equal(exclusions(directory), before, label)
      projectUntouched(directory)
    }
  })

  it('prépare un emplacement hors du projet sans exclusion [FEAT-111 AC-4]', () => {
    const directory = project()
    const before = exclusions(directory)
    const place = join(temporaryDirectory('atelier-outside-'), 'app-atelier')
    const run = prepare(directory, place)
    assert.equal(run.status, 0, run.output)
    assert.ok(statSync(place).isDirectory())
    samePath(printedPath(run), place)
    assert.equal(exclusions(directory), before)
    projectUntouched(directory)
  })
})

describe('preparing a place, beyond the first pass (OD15 to OD17 of slice 5)', () => {
  it('n’ajoute aucune ligne quand l’exclusion globale est un fichier nommé .gitignore [FEAT-111 AC-4]', () => {
    const directory = project()
    const file = join(temporaryDirectory('atelier-global-'), '.gitignore')
    writeFileSync(file, '.atelier/\n')
    git(directory, 'config', 'core.excludesFile', file)
    const before = exclusions(directory)
    const run = prepare(directory)
    assert.equal(run.status, 0, run.output)
    samePath(printedPath(run), join(directory, '.atelier', 'companion'))
    assert.equal(exclusions(directory), before)
    assert.ok(ignored(directory, '.atelier/companion'))
    projectUntouched(directory)
  })

  it('laisse info/exclude intact et ne crée pas le dossier quand un caractère de motif échappe à la ligne [FEAT-111 AC-4]', () => {
    const directory = project()
    const before = exclusions(directory)
    const run = prepare(directory, join(directory, 'notes', '[x]'))
    assert.notEqual(run.status, 0, run.output)
    assert.equal(exclusions(directory), before)
    assert.ok(!existsSync(join(directory, 'notes', '[x]')))
    projectUntouched(directory)
  })

  it('refuse un emplacement qui est un fichier, sans trace de pile ni ligne posée', () => {
    const directory = project()
    writeFileSync(join(directory, 'app.txt'), 'suivi\n')
    git(directory, 'add', 'app.txt')
    commit(directory, 'chore: app')
    const outside = join(temporaryDirectory('atelier-outside-'), 'app-atelier')
    writeFileSync(outside, 'un fichier\n')
    const before = exclusions(directory)
    for (const [label, place] of Object.entries({ 'fichier suivi du projet': join(directory, 'app.txt'), 'fichier hors du projet': outside })) {
      const run = prepare(directory, place)
      assert.notEqual(run.status, 0, `${label} : ${run.output}`)
      assert.notEqual(run.stderr.trim(), '', label)
      assert.doesNotMatch(run.stderr, /\n\s+at /, label)
      assert.equal(exclusions(directory), before, label)
      assert.ok(statSync(place).isFile(), label)
    }
    projectUntouched(directory)
  })
})

describe('preparing a place whose path holds a character of pattern (OD19 of slice 5)', () => {
  it('refuse un chemin avec * ou ? qui rendrait la ligne d’exclusion trop large, sans rien poser', () => {
    for (const name of ['comp*', 'comp?nion']) {
      const directory = project()
      const before = exclusions(directory)
      const place = join(directory, 'notes', name)
      const run = prepare(directory, place)
      assert.notEqual(run.status, 0, `${name} : ${run.output}`)
      assert.notEqual(run.stderr.trim(), '', name)
      assert.equal(exclusions(directory), before, name)
      assert.ok(!existsSync(place), name)
      projectUntouched(directory)
    }
  })
})

describe('preparing a place, after the review of the reopened tests (slice 5)', () => {
  it('refuse un fichier non suivi ou ignoré du projet, sans trace de pile ni ligne posée', () => {
    const directory = project()
    writeFileSync(join(directory, '.gitignore'), 'build.log\n')
    git(directory, 'add', '.gitignore')
    commit(directory, 'chore: ignore')
    writeFileSync(join(directory, 'notes.txt'), 'non suivi\n')
    writeFileSync(join(directory, 'build.log'), 'ignoré\n')
    const status = git(directory, 'status', '--porcelain', '--untracked-files=all')
    const before = exclusions(directory)
    for (const [label, name] of Object.entries({ 'fichier non suivi': 'notes.txt', 'fichier ignoré par le .gitignore': 'build.log' })) {
      const run = prepare(directory, join(directory, name))
      assert.notEqual(run.status, 0, `${label} : ${run.output}`)
      assert.notEqual(run.stderr.trim(), '', label)
      assert.doesNotMatch(run.stderr, /\n\s+at /, label)
      assert.equal(exclusions(directory), before, label)
      assert.ok(statSync(join(directory, name)).isFile(), label)
      assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=all'), status, label)
    }
  })

  it('ajoute une ligne quand seul un .gitignore imbriqué du projet ignore le dossier, sans le toucher [FEAT-111 AC-4]', () => {
    const directory = project()
    git(directory, 'config', 'core.excludesFile', join(temporaryDirectory('atelier-global-'), 'none'))
    const nested = join(directory, 'notes', '.gitignore')
    mkdirSync(join(directory, 'notes'))
    writeFileSync(nested, 'companion/\n')
    git(directory, 'add', 'notes/.gitignore')
    commit(directory, 'chore: nested ignore')
    const before = exclusions(directory)
    const run = prepare(directory, join(directory, 'notes', 'companion'))
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(addedLines(directory, before), ['/notes/companion/'])
    assert.equal(readFileSync(nested, 'utf8'), 'companion/\n')
    projectUntouched(directory)
  })

  it('ne laisse aucune ligne quand le nom du dossier contient un saut de ligne', { skip: process.platform === 'win32' }, () => {
    const directory = project()
    const before = exclusions(directory)
    const place = join(directory, 'notes', 'a\nb')
    const run = prepare(directory, place)
    assert.notEqual(run.status, 0, run.output)
    assert.equal(exclusions(directory), before)
    assert.ok(!existsSync(place))
    projectUntouched(directory)
  })
})
