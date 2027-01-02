import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { preparedProject, registryText } from './helpers-companion.mjs'
import { askpassRecorder, assertRefused, callRecorder, clone, filledRegistry } from './helpers-clone.mjs'

// The ssh command of `atelier companion clone <address> <place>` (FEAT-111): the one git would take (GIT_SSH_COMMAND,
// then core.sshCommand, then GIT_SSH), kept, never prompting and bounded, a GIT_SSH program alone left intact.

const SSH_ADDRESS = 'ssh://forge-client.example/equipe/app-atelier.git'

describe('the ssh command of a clone', () => {
  it('passe ssh en mode sans question, la commande ssh de la configuration git gardée [FEAT-111 AC-9]', () => {
    const recorder = callRecorder()
    const { project, place } = preparedProject()
    const configDir = filledRegistry()
    const before = registryText(configDir)
    const sshConfig = { GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'core.sshCommand', GIT_CONFIG_VALUE_0: recorder.command, GIT_SSH_COMMAND: undefined, GIT_SSH: undefined }
    const address = 'ssh://forge-client.example/equipe/app-atelier.git'
    const run = clone(project, configDir, address, place, sshConfig)
    assert.match(recorder.calls(), /forge-client\.example/, `la commande ssh configurée n’a pas servi\n${run.output}`)
    assert.match(recorder.calls(), /BatchMode=yes/)
    assertRefused(run, address, place, configDir, before)
  })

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
