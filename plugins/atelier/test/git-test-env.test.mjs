import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import path, { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { git, temporaryDirectory } from './helpers.mjs'

const scriptsDirectory = path.resolve(fileURLToPath(new URL('../../../scripts/', import.meta.url)))
const preloadUrl = new URL('../../../scripts/git-test-env.mjs', import.meta.url).href

// Variables the preload sets: removed from the inherited environment, so that each trap starts from the machine as it is.
const preloadVariables = ['GIT_CONFIG_NOSYSTEM', 'GIT_CONFIG_GLOBAL', 'XDG_CONFIG_HOME']

function baseEnvironment() {
  return Object.fromEntries(Object.entries(process.env).filter(([name]) => !preloadVariables.includes(name.toUpperCase())))
}

// Run in a child node: what git reads from the configuration, as JSON.
const observer = `
const { spawnSync } = require('node:child_process')
const { writeFileSync } = require('node:fs')
const { join } = require('node:path')
const [repository, commitDirectory] = JSON.parse(process.argv.at(-1))
const run = (cwd, ...args) => spawnSync('git', args, { cwd, encoding: 'utf8' })
const withOrigin = (key) => {
  const [origin, value] = run(repository, 'config', '--show-origin', '-z', '--get', key).stdout.split('\\0')
  return { origin, value }
}
const result = {
  configGlobal: process.env.GIT_CONFIG_GLOBAL ?? null,
  markdownIgnored: run(repository, 'check-ignore', '-q', 'note.md').status === 0,
  claudeIgnored: run(repository, 'check-ignore', '-q', '.claude/settings.json').status === 0,
  autocrlf: withOrigin('core.autocrlf'),
  defaultBranch: withOrigin('init.defaultBranch'),
  gpgsign: withOrigin('commit.gpgsign'),
  parametersKeySeen: run(repository, 'config', '--get', 'atelier.parameterstrap').status === 0,
  systemKeySeen: run(repository, 'config', '--get', 'atelier.systemtrap').status === 0,
  gitDirectory: run(repository, 'rev-parse', '--git-dir').stdout.trim(),
}
if (commitDirectory) {
  const init = run(commitDirectory, 'init', '-q')
  writeFileSync(join(commitDirectory, 'file.txt'), 'content\\n')
  const add = run(commitDirectory, 'add', '.')
  const commit = run(commitDirectory, 'commit', '-q', '-m', 'first')
  const object = run(commitDirectory, 'cat-file', 'commit', 'HEAD').stdout
  result.commit = { statuses: [init.status, add.status, commit.status], stderr: commit.stderr, signed: object.includes('gpgsig') }
}
process.stdout.write(JSON.stringify(result))
`

function observe(environment, { preload, repository, commitDirectory = null }) {
  const nodeArguments = [...(preload ? ['--import', preloadUrl] : []), '-e', observer, JSON.stringify([repository, commitDirectory])]
  const child = spawnSync(process.execPath, nodeArguments, { env: environment, encoding: 'utf8' })
  assert.equal(child.status, 0, child.stderr)
  return JSON.parse(child.stdout)
}

function originPath(origin) {
  return path.resolve(origin.replace(/^file:/, ''))
}

function assertFromTestsFile(result) {
  assert.ok(result.configGlobal, 'GIT_CONFIG_GLOBAL is set by the preload')
  const testsFile = path.resolve(result.configGlobal)
  assert.equal(path.dirname(testsFile), scriptsDirectory, 'the tests configuration lives next to the module')
  assert.deepEqual(
    [result.autocrlf, result.defaultBranch, result.gpgsign].map(({ origin, value }) => [originPath(origin), value]),
    [[testsFile, 'false'], [testsFile, 'main'], [testsFile, 'false']],
  )
}

function makeRepository() {
  const repository = temporaryDirectory('atelier-tec72-repository-')
  git(repository, 'init', '-q')
  return repository
}

// Machine A: a trapped home (excludes, autocrlf, signing, default branch), a trapped system file, inherited GIT_CONFIG_PARAMETERS and GIT_DIR.
function machineA() {
  const home = temporaryDirectory('atelier-tec72-home-')
  mkdirSync(join(home, '.config', 'git'), { recursive: true })
  writeFileSync(join(home, '.config', 'git', 'ignore'), '*.md\n')
  writeFileSync(join(home, '.gitconfig'), [
    '[core]', '\tautocrlf = true',
    '[commit]', '\tgpgsign = true',
    '[gpg]', `\tprogram = ${join(home, 'no-such-gpg').replaceAll('\\', '/')}`,
    '[init]', '\tdefaultBranch = trunk',
    '',
  ].join('\n'))
  const systemFile = join(temporaryDirectory('atelier-tec72-system-'), 'gitconfig')
  writeFileSync(systemFile, '[atelier]\n\tsystemtrap = yes\n')
  const decoy = makeRepository()
  return {
    decoyGitDirectory: join(decoy, '.git'),
    environment: {
      ...baseEnvironment(),
      HOME: home,
      USERPROFILE: home,
      GIT_CONFIG_SYSTEM: systemFile,
      GIT_CONFIG_PARAMETERS: "'atelier.parameterstrap=yes'",
      GIT_DIR: join(decoy, '.git'),
    },
  }
}

// Machine B: an XDG configuration that ignores .claude/, an empty home and an empty system file.
function machineB() {
  const xdg = temporaryDirectory('atelier-tec72-xdg-')
  mkdirSync(join(xdg, 'git'))
  writeFileSync(join(xdg, 'git', 'ignore'), '.claude/\n')
  const home = temporaryDirectory('atelier-tec72-empty-home-')
  const systemFile = join(temporaryDirectory('atelier-tec72-system-'), 'gitconfig')
  writeFileSync(systemFile, '')
  return { environment: { ...baseEnvironment(), HOME: home, USERPROFILE: home, XDG_CONFIG_HOME: xdg, GIT_CONFIG_SYSTEM: systemFile } }
}

describe('git configuration isolation of the test suite', () => {
  it('machine A: the preload ignores the home, system, parameters and GIT_DIR traps [TEC-72 AC-1]', () => {
    const { environment, decoyGitDirectory } = machineA()
    const repository = makeRepository()

    const witness = observe(environment, { preload: false, repository })
    assert.deepEqual(
      {
        markdownIgnored: witness.markdownIgnored,
        values: [witness.autocrlf.value, witness.defaultBranch.value, witness.gpgsign.value],
        parametersKeySeen: witness.parametersKeySeen,
        systemKeySeen: witness.systemKeySeen,
        gitDirectory: path.resolve(repository, witness.gitDirectory),
      },
      { markdownIgnored: true, values: ['true', 'trunk', 'true'], parametersKeySeen: true, systemKeySeen: true, gitDirectory: path.resolve(decoyGitDirectory) },
      'the witness, without the preload, sees every trap',
    )

    const commitDirectory = temporaryDirectory('atelier-tec72-commit-')
    const isolated = observe(environment, { preload: true, repository, commitDirectory })
    assert.equal(isolated.markdownIgnored, false)
    assertFromTestsFile(isolated)
    assert.equal(isolated.parametersKeySeen, false)
    assert.equal(isolated.systemKeySeen, false)
    assert.equal(path.resolve(repository, isolated.gitDirectory), join(repository, '.git'))
    assert.deepEqual(isolated.commit.statuses, [0, 0, 0], isolated.commit.stderr)
    assert.equal(isolated.commit.signed, false)
  })

  it('machine B: the preload ignores the XDG excludes [TEC-72 AC-1]', () => {
    const { environment } = machineB()
    const repository = makeRepository()

    const witness = observe(environment, { preload: false, repository })
    assert.equal(witness.claudeIgnored, true, 'the witness, without the preload, sees the XDG excludes')

    const isolated = observe(environment, { preload: true, repository })
    assert.equal(isolated.claudeIgnored, false)
    assertFromTestsFile(isolated)
    assert.equal(path.resolve(repository, isolated.gitDirectory), join(repository, '.git'))
  })

  it('the preload removes the inherited GIT_* variables of the spec and keeps GIT_TRACE* and GIT_EXEC_PATH [TEC-72 AC-1]', () => {
    const removed = [
      'GIT_ALTERNATE_OBJECT_DIRECTORIES', 'GIT_CONFIG', 'GIT_CONFIG_PARAMETERS', 'GIT_CONFIG_COUNT', 'GIT_OBJECT_DIRECTORY',
      'GIT_DIR', 'GIT_WORK_TREE', 'GIT_IMPLICIT_WORK_TREE', 'GIT_GRAFT_FILE', 'GIT_INDEX_FILE', 'GIT_NO_REPLACE_OBJECTS',
      'GIT_REPLACE_REF_BASE', 'GIT_PREFIX', 'GIT_SHALLOW_FILE', 'GIT_COMMON_DIR',
      'GIT_CONFIG_KEY_0', 'GIT_CONFIG_VALUE_0', 'GIT_CONFIG_KEY_12', 'GIT_CONFIG_VALUE_12',
      'GIT_CONFIG_SYSTEM', 'GIT_TEMPLATE_DIR', 'GIT_NAMESPACE', 'GIT_SSH', 'GIT_SSH_COMMAND',
    ]
    const kept = ['GIT_TRACE', 'GIT_TRACE_PERFORMANCE', 'GIT_EXEC_PATH']
    // Windows environment names are case-insensitive: an inherited Git_Dir is the same variable as GIT_DIR.
    const inherited = (name) => (process.platform === 'win32' ? name[0] + name.slice(1).toLowerCase() : name)
    const environment = { ...baseEnvironment() }
    for (const name of [...removed, ...kept]) {
      for (const existing of Object.keys(environment)) if (existing.toUpperCase() === name) delete environment[existing]
      environment[inherited(name)] = 'trap'
    }
    const printer = 'process.stdout.write(JSON.stringify(Object.keys(process.env).map((name) => name.toUpperCase())))'
    const child = spawnSync(process.execPath, ['--import', preloadUrl, '-e', printer], { env: environment, encoding: 'utf8' })
    assert.equal(child.status, 0, child.stderr)
    const present = new Set(JSON.parse(child.stdout))
    assert.deepEqual(removed.filter((name) => present.has(name)), [], 'removed by the preload')
    assert.deepEqual(kept.filter((name) => !present.has(name)), [], 'kept by the preload')
  })

  it('git run by a test file launched by npm test reads the tests configuration [TEC-72 AC-2]', () => {
    const directory = temporaryDirectory('atelier-tec72-own-')
    assert.ok(process.env.GIT_CONFIG_GLOBAL, 'GIT_CONFIG_GLOBAL is unset: the file was launched without the preload')
    const testsFile = path.resolve(process.env.GIT_CONFIG_GLOBAL)
    assert.equal(path.dirname(testsFile), scriptsDirectory)
    const [origin, value] = execFileSync('git', ['config', '--show-origin', '-z', '--get', 'init.defaultBranch'], { cwd: directory, encoding: 'utf8' }).split('\0')
    assert.deepEqual([originPath(origin), value], [testsFile, 'main'])
  })
})
