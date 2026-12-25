import assert from 'node:assert/strict'
import { mkdirSync, symlinkSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, it } from 'node:test'
import { remoteKey } from '../lib/companion.mjs'
import { commit, git, temporaryDirectory } from './helpers.mjs'
import {
  atelierWithEnv, clientRepository, companionDirectory, configDirectory, readRegistry, register, registryText, writeRegistry,
} from './helpers-companion.mjs'

// The key of a remote and the registry of companions (FEAT-52, slice 1).

describe('the key of a remote', () => {
  it('normalise https, ssh scp et ssh://, sans identifiants, port, .git, / final ni casse [FEAT-52 AC-1]', () => {
    for (const url of [
      'https://github.com/Client/App.git',
      'git@github.com:client/app.git',
      'ssh://git@github.com:22/client/app/',
      'https://user:secret@github.com/client/app',
    ]) assert.equal(remoteKey(url), 'github.com/client/app', url)
  })

  it('distingue un autre hôte et un autre dépôt [FEAT-52 AC-1]', () => {
    assert.equal(remoteKey('https://gitlab.com/client/app'), 'gitlab.com/client/app')
    assert.equal(remoteKey('https://github.com/client/app2'), 'github.com/client/app2')
  })

  it('ne donne aucune clé à un remote qui est un chemin local [FEAT-52 AC-1]', () => {
    for (const url of ['/srv/git/app.git', 'C:\\repos\\app', 'file:///srv/git/app.git']) assert.equal(remoteKey(url), null, url)
  })
})

describe('atelier companion register', () => {
  it('garde l’entrée d’un autre dépôt, remplace la sienne et ne stocke aucune URL brute [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    const other = companionDirectory()
    writeRegistry(configDir, { 'gitlab.com/autre/projet': other })
    const project = clientRepository({ origin: 'https://user:secret@github.com/Client/App.git' })
    const first = companionDirectory()
    const second = companionDirectory()

    const firstRun = register(project, configDir, first)
    assert.equal(firstRun.status, 0, firstRun.output)
    assert.deepEqual(readRegistry(configDir), { 'gitlab.com/autre/projet': other, 'github.com/client/app': first })

    const secondRun = register(project, configDir, second)
    assert.equal(secondRun.status, 0, secondRun.output)
    assert.deepEqual(readRegistry(configDir), { 'gitlab.com/autre/projet': other, 'github.com/client/app': second })

    const text = registryText(configDir)
    for (const raw of ['secret', 'user:', 'https://', 'App.git']) assert.ok(!text.includes(raw), `${raw} dans\n${text}`)
  })

  it('écrit le registre sous CLAUDE_CONFIG_DIR, sinon sous ~/.claude [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    const project = clientRepository({ origin: 'https://github.com/client/app.git' })
    const companion = companionDirectory()
    assert.equal(register(project, configDir, companion).status, 0)
    assert.deepEqual(readRegistry(configDir), { 'github.com/client/app': companion })

    const home = temporaryDirectory('atelier-home-')
    const run = atelierWithEnv(project, { CLAUDE_CONFIG_DIR: undefined, HOME: home, USERPROFILE: home }, 'companion', 'register', companion)
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(readRegistry(join(home, '.claude')), { 'github.com/client/app': companion })
  })

  it('inscrit la clé de chaque remote du dépôt, sauf les chemins locaux [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    const project = clientRepository({
      origin: 'git@github.com:moi/app.git',
      upstream: 'https://github.com/client/app.git',
      local: '/srv/git/app.git',
    })
    const companion = companionDirectory()
    const run = register(project, configDir, companion)
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(readRegistry(configDir), { 'github.com/moi/app': companion, 'github.com/client/app': companion })
  })

  it('enregistre un chemin relatif comme chemin absolu [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    const parent = temporaryDirectory('atelier-parent-')
    const project = join(parent, 'app')
    mkdirSync(project)
    git(project, 'init', '-q', '-b', 'main')
    commit(project, 'chore: init')
    git(project, 'remote', 'add', 'origin', 'https://github.com/client/app.git')
    const run = register(project, configDir, '../app-atelier')
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(readRegistry(configDir), { 'github.com/client/app': resolve(parent, 'app-atelier') })
  })

  it('refuse un dépôt sans remote ou aux seuls remotes locaux, sans écrire le registre [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    for (const remotes of [{}, { origin: '/srv/git/app.git', backup: 'file:///mnt/backup/app.git' }]) {
      const run = register(clientRepository(remotes), configDir, companionDirectory())
      assert.notEqual(run.status, 0, JSON.stringify(remotes))
      assert.match(run.stderr, /remote/i)
      assert.equal(registryText(configDir), null)
    }
  })

  it('refuse un compagnon égal au projet, dans son arbre ou qui le contient, sans toucher au registre [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    writeRegistry(configDir, { 'gitlab.com/autre/projet': companionDirectory() })
    const before = registryText(configDir)
    const parent = temporaryDirectory('atelier-parent-')
    const project = join(parent, 'app')
    mkdirSync(project)
    git(project, 'init', '-q', '-b', 'main')
    commit(project, 'chore: init')
    git(project, 'remote', 'add', 'origin', 'https://github.com/client/app.git')
    for (const companion of [project, join(project, 'docs', 'atelier'), parent, '.']) {
      const run = register(project, configDir, companion)
      assert.notEqual(run.status, 0, companion)
      assert.ok(run.stderr.trim().length > 0, companion)
      assert.equal(registryText(configDir), before, companion)
    }
  })

  it('refuse un registre illisible sans l’écraser [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    writeRegistry(configDir, '{ pas du JSON')
    const project = clientRepository({ origin: 'https://github.com/client/app.git' })
    const run = register(project, configDir, companionDirectory())
    assert.notEqual(run.status, 0)
    assert.ok(run.stderr.trim().length > 0)
    assert.equal(registryText(configDir), '{ pas du JSON')
  })

  it('refuse un registre qui n’associe pas des clés à des chemins, sans l’écraser [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    writeRegistry(configDir, '["github.com/client/app"]')
    const project = clientRepository({ origin: 'https://github.com/client/app.git' })
    const run = register(project, configDir, companionDirectory())
    assert.notEqual(run.status, 0)
    assert.equal(registryText(configDir), '["github.com/client/app"]')
  })
})

describe('safeguards of the key and the registry (review 1 of slice 1)', () => {
  it('ne donne aucune clé quand un secret resterait dans l’hôte ou le chemin [FEAT-52 AC-1]', () => {
    for (const url of [
      'https://user:pa/ss@github.com/client/app',
      'https://tok/en@github.com/client/app',
      'codecommit::https://user:secret@host.com/x',
    ]) assert.equal(remoteKey(url), null, url)
  })

  // A client repository at <parent>/app, with one remote.
  function nestedProject() {
    const parent = temporaryDirectory('atelier-parent-')
    const project = join(parent, 'app')
    mkdirSync(project)
    git(project, 'init', '-q', '-b', 'main')
    commit(project, 'chore: init')
    git(project, 'remote', 'add', 'origin', 'https://github.com/client/app.git')
    return { parent, project }
  }

  it('refuse un compagnon dans le projet atteint par un lien symbolique ou nommé ..x [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    const { project } = nestedProject()
    const outside = temporaryDirectory('atelier-links-')
    symlinkSync(project, join(outside, 'lien-vers-app'))
    for (const companion of [join(outside, 'lien-vers-app', 'atelier'), join(project, '..atelier')]) {
      const run = register(project, configDir, companion)
      assert.notEqual(run.status, 0, companion)
      assert.equal(registryText(configDir), null, companion)
    }
  })

  it('refuse un compagnon dans le dépôt quand Claude est lancé dans un sous-dossier [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    const { project } = nestedProject()
    const subdirectory = join(project, 'front')
    mkdirSync(subdirectory)
    const run = register(subdirectory, configDir, '../atelier-comp')
    assert.notEqual(run.status, 0, run.output)
    assert.equal(registryText(configDir), null)
  })

  it('enregistre le chemin du compagnon tel que donné, rendu absolu, même à travers un lien [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    const { project } = nestedProject()
    const real = temporaryDirectory('atelier-real-')
    const links = temporaryDirectory('atelier-links-')
    symlinkSync(real, join(links, 'lien'))
    const companion = join(links, 'lien', 'app-atelier')
    const run = register(project, configDir, companion)
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(readRegistry(configDir), { 'github.com/client/app': companion })
  })

  it('résout un chemin relatif depuis la racine logique d’un projet atteint par un lien [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    const { project } = nestedProject()
    const links = temporaryDirectory('atelier-links-')
    const logicalProject = join(links, 'app')
    symlinkSync(project, logicalProject)
    // Claude names the project by the link, while the process runs in the physical folder.
    const run = atelierWithEnv(project, { CLAUDE_CONFIG_DIR: configDir, CLAUDE_PROJECT_DIR: logicalProject }, 'companion', 'register', '../app-atelier')
    assert.equal(run.status, 0, run.output)
    assert.deepEqual(readRegistry(configDir), { 'github.com/client/app': join(links, 'app-atelier') })
  })

  it('refuse un chemin de compagnon irrésoluble avec un message lisible, sans écrire le registre [FEAT-52 AC-6]', () => {
    const configDir = configDirectory()
    const { project } = nestedProject()
    const links = temporaryDirectory('atelier-links-')
    const loop = join(links, 'boucle')
    symlinkSync(loop, loop)
    const run = register(project, configDir, join(loop, 'atelier'))
    assert.notEqual(run.status, 0, run.output)
    assert.match(run.stderr, /Impossible de résoudre le chemin/)
    assert.match(run.stderr, /boucle/)
    assert.equal(registryText(configDir), null)
  })
})
