import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierBin, commit, git, temporaryDirectory } from './helpers.mjs'
import { GIT_ENV, clientRepository, companionRepository, configDirectory, excludeInProject, worktreeOf, writeRegistry } from './helpers-companion.mjs'
import { skeletonFolders } from '../lib/companion.mjs'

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

const DEFAULTS = { workItemsDir: 'docs/work-items', adrDir: 'docs/adr' }

const WRITTEN_THEN_FAILED = /Création du compagnon impossible/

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

  it('crée le compagnon hors du projet, et dans un dossier de l’arbre ignoré par le seul .gitignore versionné', () => {
    const outside = join(temporaryDirectory('atelier-outside-'), 'app-atelier')
    const first = clientRepository({ origin: 'https://github.com/client/app.git' })
    const run = create(first, outside)
    assert.equal(run.status, 0, `hors du projet : ${run.output}`)
    assertSkeleton(outside, CONFIG, ['docs/work-items', 'docs/adr'], 'hors du projet')

    const project = clientRepository({ origin: 'https://github.com/client/app.git' })
    writeFileSync(join(project, '.gitignore'), 'notes/\n')
    git(project, 'add', '.gitignore')
    commit(project, 'chore: ignore')
    const place = join(project, 'notes', 'companion')
    mkdirSync(place, { recursive: true })
    const inTree = create(project, place)
    assert.equal(inTree.status, 0, `ignoré par .gitignore : ${inTree.output}`)
    assertSkeleton(place, CONFIG, ['docs/work-items', 'docs/adr'], 'ignoré par .gitignore')
    assert.equal(git(project, 'status', '--porcelain', '--untracked-files=all').trim(), '')
  })
})

describe('refusing a place, without writing anything', () => {
  it('refuse un dossier non vide sans rien y écrire [FEAT-111 AC-12]', () => {
    const { project, place } = preparedProject()
    writeFileSync(join(place, 'notes.txt'), 'à garder\n')
    const run = create(project, place)
    assert.notEqual(run.status, 0, run.output)
    assert.notEqual(run.stderr.trim(), '')
    assert.deepEqual(readdirSync(place), ['notes.txt'])
    assert.equal(readFileSync(join(place, 'notes.txt'), 'utf8'), 'à garder\n')
  })

  it('refuse un dossier vide de l’arbre du projet que git n’ignore pas, sans rien y écrire', () => {
    const project = clientRepository({ origin: 'https://github.com/client/app.git' })
    const place = join(project, 'notes', 'companion')
    mkdirSync(place, { recursive: true })
    const run = create(project, place)
    assert.notEqual(run.status, 0, run.output)
    assert.notEqual(run.stderr.trim(), '')
    assert.deepEqual(readdirSync(place), [])
    assert.equal(git(project, 'status', '--porcelain', '--untracked-files=all').trim(), '')
  })

  it('refuse le dossier .atelier lui-même, même ignoré, sans rien y écrire [FEAT-111 AC-12]', () => {
    const project = clientRepository({ origin: 'https://github.com/client/app.git' })
    excludeInProject(project, '.atelier/')
    const place = join(project, '.atelier')
    mkdirSync(place, { recursive: true })
    const run = create(project, place)
    assert.notEqual(run.status, 0, run.output)
    assert.notEqual(run.stderr.trim(), '')
    assert.doesNotMatch(run.stderr, /^\s+at /m)
    assert.deepEqual(readdirSync(place), [])
  })

  it('refuse un emplacement dans l’arbre d’un worktree lié, lancé depuis la copie principale ou depuis ce worktree [FEAT-111 AC-12]', () => {
    for (const from of ['copie principale', 'worktree lié']) {
      const project = clientRepository({ origin: 'https://github.com/client/app.git' })
      excludeInProject(project, '.atelier/')
      const worktree = worktreeOf(project)
      const place = join(worktree, '.atelier', 'companion')
      mkdirSync(place, { recursive: true })
      const run = create(from === 'copie principale' ? project : worktree, place)
      assert.notEqual(run.status, 0, `${from} : ${run.output}`)
      assert.notEqual(run.stderr.trim(), '', from)
      assert.doesNotMatch(run.stderr, /^\s+at /m, from)
      assert.match(run.stderr, /worktree/i, from)
      assert.deepEqual(readdirSync(place), [], from)
    }
  })

  it('juge par rapport à la copie principale quand il est lancé depuis un worktree lié [FEAT-111 AC-12]', () => {
    const project = clientRepository({ origin: 'https://github.com/client/app.git' })
    const worktree = worktreeOf(project)
    const refused = join(project, 'notes', 'companion')
    mkdirSync(refused, { recursive: true })
    const run = create(worktree, refused)
    assert.notEqual(run.status, 0, `non ignoré dans la copie principale : ${run.output}`)
    assert.notEqual(run.stderr.trim(), '')
    assert.doesNotMatch(run.stderr, /^\s+at /m)
    assert.deepEqual(readdirSync(refused), [])

    excludeInProject(project, '.atelier/')
    const stateFolder = join(project, '.atelier')
    mkdirSync(stateFolder, { recursive: true })
    const own = create(worktree, stateFolder)
    assert.notEqual(own.status, 0, `.atelier de la copie principale : ${own.output}`)
    assert.doesNotMatch(own.stderr, /^\s+at /m)
    assert.deepEqual(readdirSync(stateFolder), [])

    const place = join(project, '.atelier', 'companion')
    mkdirSync(place, { recursive: true })
    const accepted = create(worktree, place)
    assert.equal(accepted.status, 0, `préparé dans la copie principale : ${accepted.output}`)
    assertSkeleton(place, CONFIG, ['docs/work-items', 'docs/adr'])
  })

  it('refuse un emplacement atteint par un lien, dans le projet ou hors du projet, sans rien écrire [FEAT-111 AC-12]', () => {
    for (const kind of ['lien dans le projet', 'lien hors du projet']) {
      const project = clientRepository({ origin: 'https://github.com/client/app.git' })
      excludeInProject(project, '.atelier/')
      excludeInProject(project, '/alias')
      const real = join(project, '.atelier', 'companion')
      mkdirSync(real, { recursive: true })
      const link = kind === 'lien dans le projet' ? join(project, 'alias') : join(temporaryDirectory('atelier-shortcut-'), 'raccourci')
      symlinkSync(join(project, '.atelier'), link)
      const run = create(project, join(link, 'companion'))
      assert.notEqual(run.status, 0, `${kind} : ${run.output}`)
      assert.notEqual(run.stderr.trim(), '', kind)
      assert.doesNotMatch(run.stderr, /^\s+at /m, kind)
      assert.deepEqual(readdirSync(real), [], kind)
    }
  })

  it('refuse avant toute écriture, et ne renvoie à prepare que pour un emplacement non ignoré [FEAT-111 AC-12]', () => {
    const project = clientRepository({ origin: 'https://github.com/client/app.git' })
    excludeInProject(project, '.atelier/')
    excludeInProject(project, '/alias')
    const worktree = worktreeOf(project)
    const other = clientRepository({ origin: 'https://github.com/client/app.git' })
    excludeInProject(other, '.atelier/')
    const stateFolder = join(other, '.atelier')
    mkdirSync(stateFolder, { recursive: true })
    const inWorktree = join(worktree, '.atelier', 'companion')
    const notIgnored = join(project, 'notes', 'companion')
    const real = join(project, '.atelier', 'companion')
    for (const folder of [inWorktree, notIgnored, real]) mkdirSync(folder, { recursive: true })
    symlinkSync(join(project, '.atelier'), join(project, 'alias'))
    const shortcut = join(temporaryDirectory('atelier-shortcut-'), 'raccourci')
    symlinkSync(join(project, '.atelier'), shortcut)
    const cases = {
      'dossier .atelier lui-même': { place: stateFolder, from: other, prepareHelps: false },
      'arbre d’un worktree lié': { place: inWorktree, from: project, prepareHelps: false },
      'lien dans le projet': { place: join(project, 'alias', 'companion'), from: project, prepareHelps: false },
      'lien hors du projet': { place: join(shortcut, 'companion'), from: project, prepareHelps: false },
      'non ignoré, depuis un worktree lié': { place: notIgnored, from: worktree, prepareHelps: true },
      'non ignoré, depuis la copie principale': { place: notIgnored, from: project, prepareHelps: true },
    }
    for (const [label, { place, from, prepareHelps }] of Object.entries(cases)) {
      const run = create(from, place)
      assert.notEqual(run.status, 0, `${label} : ${run.output}`)
      assert.doesNotMatch(run.stderr, WRITTEN_THEN_FAILED, label)
      if (prepareHelps) assert.match(run.stderr, /atelier companion prepare/, label)
      else assert.doesNotMatch(run.stderr, /companion prepare/, label)
    }
    assert.deepEqual(readdirSync(stateFolder), [])
    assert.deepEqual(readdirSync(real), [])
    assert.deepEqual(readdirSync(inWorktree), [])
    assert.deepEqual(readdirSync(notIgnored), [])
  })
})

describe('refusing a configuration, without writing anything', () => {
  it('refuse une configuration dont un dossier sortirait du compagnon, sans rien écrire [FEAT-111 AC-12]', () => {
    const { project, place } = preparedProject()
    const run = create(project, place, `${JSON.stringify({ workItemsDir: '../ailleurs' })}\n`)
    assert.notEqual(run.status, 0, run.output)
    assert.notEqual(run.stderr.trim(), '')
    assert.deepEqual(readdirSync(place), [])
    assert.ok(!existsSync(join(place, '..', 'ailleurs')))
  })
})

describe('failing once the writing has started', () => {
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

  it('dit que la création a échoué quand l’écriture a commencé puis échoue [FEAT-111 AC-12]', () => {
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
    assert.match(run.stderr, WRITTEN_THEN_FAILED)
    assert.deepEqual(readdirSync(place), [])
  })
})

describe('the folders of the skeleton of a new companion', () => {
  it('prend les dossiers de la configuration, sinon les valeurs par défaut, sans doublon [FEAT-111 AC-12]', () => {
    assert.deepEqual(skeletonFolders({}, DEFAULTS), { folders: ['docs/work-items', 'docs/adr'] })
    assert.deepEqual(skeletonFolders({ workItemsDir: 'atelier/items' }, DEFAULTS), { folders: ['atelier/items', 'docs/adr'] })
    assert.deepEqual(skeletonFolders({ workItemsDir: 'docs', adrDir: 'docs' }, DEFAULTS), { folders: ['docs'] })
  })

  it('refuse un dossier qui sortirait du compagnon ou viserait son dossier git', () => {
    const outside = {
      'remontée': '../ailleurs',
      'remontée au milieu': 'docs/../../ailleurs',
      'chemin absolu': join(temporaryDirectory('atelier-abs-'), 'items'),
      'dossier git': '.git/items',
      'chaîne vide': '',
      'valeur non textuelle': 42,
    }
    for (const [label, value] of Object.entries(outside)) {
      for (const key of ['workItemsDir', 'adrDir']) {
        const result = skeletonFolders({ [key]: value }, DEFAULTS)
        assert.equal(result.folders, undefined, `${label}, ${key}`)
        assert.match(result.problem, new RegExp(key), `${label}, ${key}`)
      }
    }
  })

  it('refuse un dossier à null, comme la lecture de la configuration le garde [FEAT-111 AC-12]', () => {
    for (const key of ['workItemsDir', 'adrDir']) {
      const result = skeletonFolders({ [key]: null }, DEFAULTS)
      assert.equal(result.folders, undefined, key)
      assert.match(result.problem, new RegExp(key), key)
    }
  })
})

describe('refusing a forbidden place that is not empty', () => {
  it('refuse un emplacement interdit qui n’est pas vide comme interdit, sans inviter à le vider [FEAT-111 AC-12]', () => {
    const { project } = preparedProject()
    mkdirSync(join(project, 'docs'))
    writeFileSync(join(project, 'docs', 'guide.md'), 'guide\n')
    git(project, 'add', '--', 'docs/guide.md')
    git(project, 'commit', '-q', '-m', 'docs: guide')
    const worktree = worktreeOf(project)
    const inWorktree = join(worktree, '.atelier', 'companion')
    mkdirSync(inWorktree, { recursive: true })
    writeFileSync(join(inWorktree, 'notes.txt'), 'à garder\n')
    const cases = { '.atelier lui-même': join(project, '.atelier'), 'dossier suivi': join(project, 'docs'), 'arbre d’un worktree lié': inWorktree }
    for (const [label, place] of Object.entries(cases)) {
      const content = readdirSync(place)
      const run = create(project, place)
      assert.notEqual(run.status, 0, `${label} : ${run.output}`)
      assert.notEqual(run.stderr.trim(), '', label)
      assert.doesNotMatch(run.stderr, /^\s+at /m, label)
      assert.doesNotMatch(run.stderr, /vide/, label)
      assert.doesNotMatch(run.stderr, WRITTEN_THEN_FAILED, label)
      assert.deepEqual(readdirSync(place), content, label)
    }
  })
})
