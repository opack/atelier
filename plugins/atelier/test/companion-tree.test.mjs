import assert from 'node:assert/strict'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { commit, git } from './helpers.mjs'
import {
  clientRepository, companionInside, configDirectory, excludeFileOf, excludeInProject, hookIn, inClient, readRegistry, register, registryText,
  statusOf, writeRegistry,
} from './helpers-companion.mjs'

// A companion inside the project's tree (FEAT-111): registered and resolved only while git ignores it.

const KEY = 'github.com/client/app'

// A client repository with one remote, and nothing ignored yet.
function project() {
  return clientRepository({ origin: 'https://github.com/client/app.git' })
}

// Adds `line` to the project's `.gitignore`, committed.
function gitignore(projectDirectory, line) {
  appendFileSync(join(projectDirectory, '.gitignore'), `${line}\n`)
  git(projectDirectory, 'add', '.gitignore')
  commit(projectDirectory, 'chore: ignore')
}

// The ways git may ignore a companion of the tree: where it lives, and what makes git ignore it.
const IGNORED = {
  '.atelier/ dans info/exclude': ['.atelier/companion', (directory) => excludeInProject(directory, '.atelier/')],
  'ligne qui vise .atelier/companion/': ['.atelier/companion', (directory) => excludeInProject(directory, '/.atelier/companion/')],
  '.gitignore du projet': ['.atelier/companion', (directory) => gitignore(directory, '.atelier/')],
  'notes/companion/ dans info/exclude': ['notes/companion', (directory) => excludeInProject(directory, '/notes/companion/')],
  'notes/ dans le .gitignore du projet': ['notes/companion', (directory) => gitignore(directory, 'notes/')],
}

describe('registering a companion inside the project', () => {
  it('enregistre un compagnon ignoré par git dans l’arbre du projet, puis le résout [FEAT-111 AC-1]', () => {
    for (const [label, [relativePath, ignore]] of Object.entries(IGNORED)) {
      const configDir = configDirectory()
      const directory = project()
      ignore(directory)
      const companion = companionInside(directory, relativePath)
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
      const companion = companionInside(directory, relativePath)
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
      ignore: (directory) => excludeInProject(directory, '/notes/companion/'),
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
      const companion = companionInside(directory, 'notes/companion')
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
    excludeInProject(directory, '/notes/companion/')
    const companion = companionInside(directory, 'notes/companion')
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
