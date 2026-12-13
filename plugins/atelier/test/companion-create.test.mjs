import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierBin, git, temporaryDirectory } from './helpers.mjs'
import { GIT_ENV, clientRepository, companionRepository, configDirectory, excludeInProject, writeRegistry } from './helpers-companion.mjs'

// Creating a new companion (FEAT-111): `atelier companion create <place>` reads the configuration on its standard
// input and writes the whole skeleton (git repository, configuration, folders of the work items and the ADR, initial
// commit), never through the agent's writing tool.

const KEY = 'github.com/client/app'

// A configuration as the skill passes it, with a check whose command holds quotes.
const CONFIG = `${JSON.stringify({
  workItemsDir: 'docs/work-items',
  adrDir: 'docs/adr',
  checks: [{ name: 'lint', command: 'eslint "src/**/*.js" --ignore-pattern \'.atelier/\'' }],
}, null, 2)}\n`

// A client project whose `.atelier/companion` is prepared: the folder exists, empty, and git ignores it.
function preparedProject() {
  const project = clientRepository({ origin: 'https://github.com/client/app.git' })
  excludeInProject(project, '.atelier/')
  const place = join(project, '.atelier', 'companion')
  mkdirSync(place, { recursive: true })
  return { project, place }
}

// `atelier companion create <place>` run by the binary in `directory` (it reads its standard input), with `config`
// as that input and `env` added to the environment (a key set to `undefined` is removed).
function create(directory, place, config = CONFIG, env = {}) {
  const childEnv = { ...process.env, CLAUDE_PROJECT_DIR: directory, CLAUDE_CONFIG_DIR: configDirectory(), ...GIT_ENV, ...env }
  for (const [name, value] of Object.entries(childEnv)) if (value === undefined) delete childEnv[name]
  const run = spawnSync(process.execPath, [atelierBin, 'companion', 'create', place], { cwd: directory, env: childEnv, input: config, encoding: 'utf8' })
  return { status: run.status, stdout: run.stdout ?? '', stderr: run.stderr ?? '', output: `${run.stdout ?? ''}${run.stderr ?? ''}` }
}

// Checks that `place` holds a companion created with `config`: its own repository, one initial commit that holds
// only the configuration and the `.gitkeep` of `folders`, and nothing left uncommitted.
function assertSkeleton(place, config, folders, label = '') {
  assert.equal(realpathSync.native(git(place, 'rev-parse', '--show-toplevel').trim()), realpathSync.native(place), label)
  assert.equal(readFileSync(join(place, '.claude', 'atelier.json'), 'utf8'), config, label)
  assert.equal(git(place, 'rev-list', '--count', 'HEAD').trim(), '1', label)
  const files = git(place, 'ls-tree', '-r', '--name-only', 'HEAD').trim().split('\n').sort()
  assert.deepEqual(files, ['.claude/atelier.json', ...folders.map((folder) => `${folder}/.gitkeep`)].sort(), label)
  assert.equal(git(place, 'status', '--porcelain', '--untracked-files=all').trim(), '', label)
}

describe('creating a new companion', () => {
  it('crée dans l’emplacement préparé un dépôt avec la configuration reçue, les dossiers et un commit initial de ces seuls fichiers [FEAT-111 AC-12]', () => {
    const { project, place } = preparedProject()
    const run = create(project, place)
    assert.equal(run.status, 0, run.output)
    assertSkeleton(place, CONFIG, ['docs/work-items', 'docs/adr'])
    assert.equal(git(project, 'status', '--porcelain', '--untracked-files=all').trim(), '')
  })

  it('crée les dossiers des chantiers et des ADR que nomme la configuration [FEAT-111 AC-12]', () => {
    const { project, place } = preparedProject()
    const config = `${JSON.stringify({ workItemsDir: 'atelier/items', adrDir: 'atelier/decisions' })}\n`
    const run = create(project, place, config)
    assert.equal(run.status, 0, run.output)
    assertSkeleton(place, config, ['atelier/items', 'atelier/decisions'])
  })

  it('crée le compagnon même quand le registre désigne un compagnon inutilisable ou un autre compagnon [FEAT-111 AC-12]', () => {
    const registries = {
      'compagnon introuvable': () => ({ [KEY]: join(temporaryDirectory('atelier-gone-'), 'app-atelier') }),
      'autre compagnon': () => ({ [KEY]: companionRepository() }),
    }
    for (const [label, registry] of Object.entries(registries)) {
      const configDir = configDirectory()
      writeRegistry(configDir, registry())
      const { project, place } = preparedProject()
      const run = create(project, place, CONFIG, { CLAUDE_CONFIG_DIR: configDir })
      assert.equal(run.status, 0, `${label} : ${run.output}`)
      assertSkeleton(place, CONFIG, ['docs/work-items', 'docs/adr'], label)
    }
  })

  it('refuse un dossier non vide sans rien y écrire [FEAT-111 AC-12]', () => {
    const { project, place } = preparedProject()
    writeFileSync(join(place, 'notes.txt'), 'à garder\n')
    const run = create(project, place)
    assert.notEqual(run.status, 0, run.output)
    assert.notEqual(run.stderr.trim(), '')
    assert.deepEqual(readdirSync(place), ['notes.txt'])
    assert.equal(readFileSync(join(place, 'notes.txt'), 'utf8'), 'à garder\n')
  })

  it('sort en erreur avec un message et laisse le dossier vide quand le commit initial est impossible [FEAT-111 AC-12]', () => {
    const { project, place } = preparedProject()
    const noIdentity = {
      GIT_AUTHOR_NAME: undefined, GIT_AUTHOR_EMAIL: undefined, GIT_COMMITTER_NAME: undefined, GIT_COMMITTER_EMAIL: undefined,
      GIT_CONFIG_COUNT: '3',
      GIT_CONFIG_KEY_0: 'user.name', GIT_CONFIG_VALUE_0: '',
      GIT_CONFIG_KEY_1: 'user.email', GIT_CONFIG_VALUE_1: '',
      GIT_CONFIG_KEY_2: 'user.useConfigOnly', GIT_CONFIG_VALUE_2: 'true',
    }
    const run = create(project, place, CONFIG, noIdentity)
    assert.notEqual(run.status, 0, run.output)
    assert.notEqual(run.stderr.trim(), '')
    assert.deepEqual(readdirSync(place), [])
  })
})
