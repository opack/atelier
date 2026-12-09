import assert from 'node:assert/strict'
import { mkdirSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { decide, git, makeRepository, temporaryDirectory } from './helpers.mjs'
import {
  clientRepository, companionDirectory, companionRepository, configDirectory, hookIn, registryPathOf, writeRegistry,
} from './helpers-companion.mjs'

// The registry of the companions is atelier state wherever the write guard runs (ADR 0020): an
// atelier project, a repository where atelier is silent, a session outside any git repository, and
// a companion, usable or not. Its reason is its own: it names the registry, sends to /atelier:init or
// to a change by the user, and never offers the bypass.

const KEY = 'github.com/client/app'
const IGNORES_CASE = ['win32', 'darwin'].includes(process.platform)

// The decision of the write guard hook run in `directory` for `toolName` on `filePath`.
function guard(directory, configDir, filePath, toolName = 'Write', toolInput = { content: '{}' }) {
  const run = hookIn(directory, configDir, 'hook-guard', { cwd: directory, tool_name: toolName, tool_input: { file_path: filePath, ...toolInput } })
  assert.equal(run.status, 0, run.stderr)
  const output = run.stdout.trim() === '' ? null : JSON.parse(run.stdout).hookSpecificOutput
  return { allowed: output?.permissionDecision !== 'deny', reason: output?.permissionDecisionReason ?? '' }
}

// The reason of a refused write to the registry: names it, sends to /atelier:init or to the user, no bypass.
function assertRegistryReason(decision, label) {
  assert.equal(decision.allowed, false, label)
  assert.match(decision.reason, /registre des compagnons/, `${label} : nomme le registre`)
  assert.match(decision.reason, /\/atelier:init/, `${label} : renvoie à /atelier:init`)
  assert.match(decision.reason, /utilisateur/, `${label} : renvoie à l’utilisateur`)
  assert.doesNotMatch(decision.reason, /atelier:off|débrayage/, `${label} : ne propose pas le débrayage`)
}

// The registry and the file as the CLI passes them to the pure guard: as written and canonical (here the same).
function registryContext(registry, file) {
  return { stateFiles: [registry, registry], writtenPaths: [file, file] }
}

describe('the registry of the companions in the pure write guard', () => {
  const registry = '/home/ana/.claude/atelier/companions.json'

  it('refuse le registre dans un projet atelier, avant les chemins hors du projet et le débrayage [TEC-64 AC-1]', () => {
    assertRegistryReason(decide({ relativePath: null, ...registryContext(registry, registry) }), 'hors du projet')
    assertRegistryReason(decide({ relativePath: null, bypass: { reason: 'prod' }, ...registryContext(registry, registry) }), 'débrayage actif')
    assertRegistryReason(decide({ relativePath: null, workItem: null, ...registryContext(registry, registry) }), 'sans chantier actif')
  })

  it('refuse le registre écrit avec une autre casse quand le système l’ignore, pas sinon [TEC-64 AC-1]', () => {
    const upper = '/home/ana/.claude/Atelier/Companions.JSON'
    const ignoring = { ...DEFAULT_CONFIG, ignoreCase: true }
    assertRegistryReason(decide({ relativePath: null, config: ignoring, ...registryContext(registry, upper) }), 'casse ignorée')
    const sensitive = { ...DEFAULT_CONFIG, ignoreCase: false }
    assert.equal(decide({ relativePath: null, config: sensitive, ...registryContext(registry, upper) }).allowed, true, 'casse distinguée : un autre fichier')
  })

  it('laisse libre un autre fichier hors du projet [TEC-64 AC-1]', () => {
    assert.equal(decide({ relativePath: null, ...registryContext(registry, '/home/ana/.claude/atelier/notes.json') }).allowed, true)
  })
})

describe('the registry of the companions in an atelier project', () => {
  it('refuse la création, l’écriture et la modification du registre [TEC-64 AC-1]', () => {
    const project = makeRepository()
    const configDir = configDirectory()
    const registry = registryPathOf(configDir)
    assertRegistryReason(guard(project, configDir, registry), 'création')
    writeRegistry(configDir, { [KEY]: companionDirectory() })
    assertRegistryReason(guard(project, configDir, registry), 'écriture')
    assertRegistryReason(guard(project, configDir, registry, 'Edit', { old_string: KEY, new_string: 'x' }), 'modification')
  })

  it('refuse le registre atteint par un chemin écrit autrement ou par un lien [TEC-64 AC-1]', () => {
    const project = makeRepository()
    const configDir = configDirectory()
    writeRegistry(configDir, {})
    assertRegistryReason(guard(project, configDir, join(configDir, 'atelier', '..', 'atelier', 'companions.json')), 'chemin détourné')
    const link = join(temporaryDirectory('atelier-link-'), 'config')
    symlinkSync(configDir, link)
    assertRegistryReason(guard(project, configDir, join(link, 'atelier', 'companions.json')), 'par un lien')
  })

  it('refuse le registre même pendant un débrayage [TEC-64 AC-1]', () => {
    const project = makeRepository()
    const configDir = configDirectory()
    mkdirSync(join(project, '.atelier'))
    writeFileSync(join(project, '.atelier', 'bypass.json'), JSON.stringify({ branch: 'main', reason: 'prod', at: '2026-12-09T00:00:00Z' }))
    assertRegistryReason(guard(project, configDir, registryPathOf(configDir)), 'débrayage actif')
  })

  it('refuse le registre écrit avec une autre casse là où le système l’ignore [TEC-64 AC-1]', { skip: !IGNORES_CASE && 'casse distinguée ici' }, () => {
    const project = makeRepository()
    const configDir = configDirectory()
    writeRegistry(configDir, {})
    assertRegistryReason(guard(project, configDir, join(configDir, 'ATELIER', 'Companions.json')), 'autre casse')
  })
})

describe('the registry of the companions where atelier is silent', () => {
  // A git repository without atelier configuration and without a registered companion.
  const silentRepository = () => clientRepository({ origin: 'https://github.com/other/app.git' })

  it('refuse la création et l’écriture du registre dans un dépôt où atelier est muet [TEC-64 AC-2]', () => {
    const project = silentRepository()
    const configDir = configDirectory()
    const registry = registryPathOf(configDir)
    assertRegistryReason(guard(project, configDir, registry), 'création')
    writeRegistry(configDir, { [KEY]: companionDirectory() })
    assertRegistryReason(guard(project, configDir, registry), 'écriture')
    assertRegistryReason(guard(project, configDir, registry, 'Edit', { old_string: KEY, new_string: 'x' }), 'modification')
    assertRegistryReason(guard(project, configDir, join(configDir, 'atelier', '..', 'atelier', 'companions.json')), 'chemin détourné')
  })

  it('refuse la création et l’écriture du registre dans une session hors de tout dépôt git [TEC-64 AC-2]', () => {
    const directory = temporaryDirectory('atelier-nogit-')
    const configDir = configDirectory()
    const registry = registryPathOf(configDir)
    assertRegistryReason(guard(directory, configDir, registry), 'création')
    writeRegistry(configDir, {})
    assertRegistryReason(guard(directory, configDir, registry), 'écriture')
    const link = join(temporaryDirectory('atelier-link-'), 'config')
    symlinkSync(configDir, link)
    assertRegistryReason(guard(directory, configDir, join(link, 'atelier', 'companions.json')), 'par un lien')
  })

  it('donne le même motif que dans un projet atelier [TEC-64 AC-2]', () => {
    const configDir = configDirectory()
    const registry = registryPathOf(configDir)
    const atelierProject = guard(makeRepository(), configDir, registry)
    assertRegistryReason(atelierProject, 'projet atelier')
    const reference = atelierProject.reason
    assert.equal(guard(silentRepository(), configDir, registry).reason, reference, 'dépôt muet')
    assert.equal(guard(temporaryDirectory('atelier-nogit-'), configDir, registry).reason, reference, 'hors dépôt git')
  })

  it('laisse libre toute autre écriture [TEC-64 AC-2]', () => {
    const configDir = configDirectory()
    writeRegistry(configDir, {})
    const project = silentRepository()
    assert.equal(guard(project, configDir, join(project, 'src', 'app.js')).allowed, true, 'code du dépôt muet')
    assert.equal(guard(project, configDir, join(configDir, 'atelier', 'notes.json')).allowed, true, 'voisin du registre')
    assert.equal(guard(project, configDir, join(configDir, 'settings.json')).allowed, true, 'réglages de Claude')
    const directory = temporaryDirectory('atelier-nogit-')
    assert.equal(guard(directory, configDir, join(directory, 'notes.md')).allowed, true, 'hors dépôt git')
    assert.equal(guard(directory, configDir, join(configDir, 'atelier', 'notes.json')).allowed, true, 'voisin du registre, hors dépôt git')
  })

  it('refuse le registre écrit avec une autre casse là où le système l’ignore [TEC-64 AC-2]', { skip: !IGNORES_CASE && 'casse distinguée ici' }, () => {
    const configDir = configDirectory()
    writeRegistry(configDir, {})
    const upper = join(configDir, 'ATELIER', 'Companions.json')
    assertRegistryReason(guard(silentRepository(), configDir, upper), 'dépôt muet')
    assertRegistryReason(guard(temporaryDirectory('atelier-nogit-'), configDir, upper), 'hors dépôt git')
  })
})

describe('the registry of the companions with a companion', () => {
  it('donne le motif du registre avec un compagnon utilisable ou inutilisable [TEC-64 AC-1, AC-2]', () => {
    const configDir = configDirectory()
    const registry = registryPathOf(configDir)
    const project = clientRepository({ origin: `https://${KEY}.git` })
    writeRegistry(configDir, { [KEY]: companionRepository() })
    const usable = guard(project, configDir, registry)
    assertRegistryReason(usable, 'compagnon utilisable')
    const broken = companionDirectory()
    git(broken, 'init', '-q', '-b', 'main')
    writeRegistry(configDir, { [KEY]: broken })
    const unusable = guard(project, configDir, registry)
    assertRegistryReason(unusable, 'compagnon inutilisable')
    assert.equal(unusable.reason, usable.reason, 'même motif')
  })
})
