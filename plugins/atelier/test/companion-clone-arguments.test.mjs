import assert from 'node:assert/strict'
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, it } from 'node:test'
import { commitFiles, git } from './helpers.mjs'
import { companionRepository, configDirectory, registryText, worktreeOf } from './helpers-companion.mjs'
import { askpassRecorder, assertRefused, callRecorder, clone, filledRegistry, preparedProject } from './helpers-clone.mjs'

// The arguments of `atelier companion clone <address> <place>` (FEAT-111), read as the user typed them: a relative
// address from the folder the command runs in, an ssh command of the user kept but never prompting, and a forbidden
// place refused as such even when it is not empty.

const SSH_ADDRESS = 'ssh://forge-client.example/equipe/app-atelier.git'

describe('the address of a clone, as the user typed it', () => {
  it('lit une adresse relative depuis le dossier où la commande est lancée, sous-dossier du projet ou worktree lié [FEAT-111 AC-9]', () => {
    const companion = companionRepository(['FEAT-1'])
    const inSubfolder = preparedProject()
    const subfolder = join(inSubfolder.project, 'src')
    mkdirSync(subfolder)
    const inWorktree = preparedProject()
    const worktree = worktreeOf(inWorktree.project)
    const cases = {
      'sous-dossier du projet': { from: subfolder, env: { CLAUDE_PROJECT_DIR: inSubfolder.project }, place: inSubfolder.place },
      'worktree lié': { from: worktree, env: {}, place: inWorktree.place },
    }
    for (const [label, { from, env, place }] of Object.entries(cases)) {
      const run = clone(from, configDirectory(), relative(from, companion), place, env)
      assert.equal(run.status, 0, `${label} : ${run.output}`)
      assert.equal(git(place, 'rev-parse', 'HEAD').trim(), git(companion, 'rev-parse', 'HEAD').trim(), label)
    }
  })

  it('garde une adresse ssh courte hôte:chemin pour ssh, sans la lire comme un chemin [FEAT-111 AC-9]', () => {
    const recorder = callRecorder()
    const { project, place } = preparedProject()
    const configDir = filledRegistry()
    const before = registryText(configDir)
    const address = 'git@forge-client.example:equipe/app-atelier.git'
    const run = clone(project, configDir, address, place, { GIT_SSH_COMMAND: recorder.command, GIT_SSH: undefined })
    assert.match(recorder.calls(), /forge-client\.example/, `ssh n’a pas servi\n${run.output}`)
    assertRefused(run, address, place, configDir, before)
  })
})

describe('the ssh command of a clone', () => {
  it('ajoute le mode sans question à la commande ssh de GIT_SSH_COMMAND, qui passe avant core.sshCommand [FEAT-111 AC-9]', () => {
    const recorder = callRecorder()
    const other = callRecorder()
    const { project, place } = preparedProject()
    const configDir = filledRegistry()
    const before = registryText(configDir)
    const env = { GIT_SSH_COMMAND: recorder.command, GIT_SSH: undefined, GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.sshCommand', GIT_CONFIG_VALUE_0: other.command }
    const run = clone(project, configDir, SSH_ADDRESS, place, env)
    assert.match(recorder.calls(), /forge-client\.example/, `GIT_SSH_COMMAND n’a pas servi\n${run.output}`)
    assert.match(recorder.calls(), /BatchMode=yes/)
    assert.equal(other.calls(), '', 'core.sshCommand a servi à la place de GIT_SSH_COMMAND')
    assertRefused(run, SSH_ADDRESS, place, configDir, before)
  })

  it('laisse intact le programme ssh de GIT_SSH [FEAT-111 AC-9]', () => {
    const program = askpassRecorder()
    const { project, place } = preparedProject()
    const configDir = filledRegistry()
    const before = registryText(configDir)
    const run = clone(project, configDir, SSH_ADDRESS, place, { GIT_SSH: program.path, GIT_SSH_COMMAND: undefined })
    assert.match(program.calls(), /forge-client\.example/, `GIT_SSH n’a pas servi\n${run.output}`)
    assert.doesNotMatch(program.calls(), /BatchMode=yes/)
    assertRefused(run, SSH_ADDRESS, place, configDir, before)
  })

  it('borne la connexion ssh du clonage : ssh abandonne une connexion muette [FEAT-111 AC-9]', () => {
    const recorder = callRecorder()
    const { project, place } = preparedProject()
    const configDir = filledRegistry()
    const before = registryText(configDir)
    const run = clone(project, configDir, SSH_ADDRESS, place, { GIT_SSH_COMMAND: recorder.command, GIT_SSH: undefined })
    assert.match(recorder.calls(), /ConnectTimeout=30/, `borne absente\n${run.output}`)
    assert.match(recorder.calls(), /ServerAliveInterval=15/)
    assertRefused(run, SSH_ADDRESS, place, configDir, before)
  })
})

describe('the ssh command of the git configuration, with GIT_SSH defined', () => {
  it('ajoute le mode sans question à core.sshCommand, que git prend avant GIT_SSH [FEAT-111 AC-9]', () => {
    const program = askpassRecorder()
    const recorder = callRecorder()
    const { project, place } = preparedProject()
    const configDir = filledRegistry()
    const before = registryText(configDir)
    const env = { GIT_SSH: program.path, GIT_SSH_COMMAND: undefined, GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.sshCommand', GIT_CONFIG_VALUE_0: recorder.command }
    const run = clone(project, configDir, SSH_ADDRESS, place, env)
    assert.match(recorder.calls(), /forge-client\.example/, `core.sshCommand n’a pas servi\n${run.output}`)
    assert.match(recorder.calls(), /BatchMode=yes/)
    assert.equal(program.calls(), '', 'GIT_SSH a servi à la place de core.sshCommand')
    assertRefused(run, SSH_ADDRESS, place, configDir, before)
  })
})

describe('cloning at a forbidden place that is not empty', () => {
  it('refuse l’emplacement comme interdit, sans inviter à le vider ni à y cloner [FEAT-111 AC-9]', () => {
    const companion = companionRepository(['FEAT-1'])
    const { project } = preparedProject()
    commitFiles(project, { 'docs/guide.md': 'guide\n' }, 'docs: guide')
    const worktree = worktreeOf(project)
    const inWorktree = join(worktree, '.atelier', 'companion')
    mkdirSync(inWorktree, { recursive: true })
    writeFileSync(join(inWorktree, 'notes.txt'), 'à garder\n')
    const cases = { '.atelier lui-même': join(project, '.atelier'), 'dossier suivi': join(project, 'docs'), 'arbre d’un worktree lié': inWorktree }
    const configDir = configDirectory()
    for (const [label, place] of Object.entries(cases)) {
      const content = readdirSync(place)
      const run = clone(project, configDir, companion, place)
      assert.notEqual(run.status, 0, `${label} : ${run.output}`)
      assert.notEqual(run.stderr.trim(), '', label)
      assert.doesNotMatch(run.stderr, /^\s+at /m, label)
      assert.doesNotMatch(run.stderr, /vide/, label)
      assert.doesNotMatch(run.stderr, /git clone/, label)
      assert.deepEqual(readdirSync(place), content, label)
      assert.equal(registryText(configDir), null, label)
    }
  })
})
