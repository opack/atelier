import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { commit, git, makeRepository, temporaryDirectory } from './helpers.mjs'
import { atelierWithEnv, clientRepository, clientWithDecoys, companionRepository, configDirectory, writeRegistry } from './helpers-companion.mjs'

// `atelier remote --json` (TEC-96, slice 2): what the skills read instead of asking git themselves
// (ADR 0026), for the project and, in companion mode, for the companion. For each repository: its
// remotes, the remote of the rule (ADR 0028) for the current branch, whether one remote is usable to
// register a companion (neither none nor only local paths), the current branch and the push to run.
// Contract of a repository:
//   { remotes, remote, usable, branch, push: { args, reason, message } }
// and, for the project only, `protected` (see remote-protected.test.mjs).
// `push.args` is the argument list of git (`['push', …]`), or null with `push.reason`:
//   no-remote, detached, remote-unchosen, default-branch-unknown, protected-branch;
// `push.message` explains remote-unchosen and default-branch-unknown, null otherwise.

const KEY = 'github.com/client/app'

// A bare repository declared as the remote `name` of `directory`, whose default branch is `head`.
function addRemote(directory, name, head = 'main') {
  const bare = temporaryDirectory(`atelier-tec96-${name}-`)
  git(bare, 'init', '-q', '--bare', '-b', head)
  git(directory, 'remote', 'add', name, bare)
  return bare
}

// Pushes `refspecs` to `name`, then fetches it.
function push(directory, name, ...refspecs) {
  git(directory, 'push', '-q', name, ...refspecs)
  git(directory, 'fetch', '-q', name)
}

// `atelier remote --json` in `directory`, with an empty registry unless `configDir` holds one: parsed, exit code 0 checked.
function remoteOf(directory, configDir = configDirectory()) {
  const run = atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDir }, 'remote', '--json')
  assert.equal(run.status, 0, run.output)
  return JSON.parse(run.stdout)
}

describe('atelier remote: the remote of the rule for the current branch', () => {
  it('branche qui suit un autre remote qu’origin : ce remote, et le push vers son nom distant [TEC-96 AC-2, AC-5]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    addRemote(directory, 'fork')
    push(directory, 'origin', 'main')
    git(directory, 'switch', '-q', '-c', 'claude/session-x')
    git(directory, 'config', 'branch.claude/session-x.remote', 'fork')
    git(directory, 'config', 'branch.claude/session-x.merge', 'refs/heads/session-distante')
    const { project, companion } = remoteOf(directory)
    assert.deepEqual(project.remotes.sort(), ['fork', 'origin'])
    assert.equal(project.remote, 'fork')
    assert.equal(project.branch, 'claude/session-x')
    assert.deepEqual(project.push, { args: ['push', 'fork', 'HEAD:session-distante'], reason: null, message: null })
    assert.equal(companion, null)
  })

  it('sans origin, l’unique remote ; branche sans suivi : push -u vers ce remote [TEC-96 AC-2, AC-5]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    const { project } = remoteOf(directory)
    assert.deepEqual(project.remotes, ['upstream'])
    assert.equal(project.remote, 'upstream')
    assert.deepEqual(project.push, { args: ['push', '-u', 'upstream', 'feat/FEAT-1-x'], reason: null, message: null })
  })

  it('branche qui suit la branche par défaut distante : push -u sous son propre nom, jamais vers la branche par défaut [TEC-96 AC-5]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'upstream')
    push(directory, 'upstream', 'main')
    git(directory, 'switch', '-q', '--track', '-c', 'feat/FEAT-1-x', 'upstream/main')
    const { project } = remoteOf(directory)
    assert.deepEqual(project.push, { args: ['push', '-u', 'upstream', 'feat/FEAT-1-x'], reason: null, message: null })
  })

  it('plusieurs remotes sans origin ni suivi : aucun remote, la liste rendue, pas de push et un message qui nomme les remotes et les commandes de suivi [TEC-96 AC-2, AC-5]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'alpha')
    addRemote(directory, 'beta')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    const { project } = remoteOf(directory)
    assert.deepEqual(project.remotes.sort(), ['alpha', 'beta'])
    assert.equal(project.remote, null)
    assert.equal(project.push.args, null)
    assert.equal(project.push.reason, 'remote-unchosen')
    assert.match(project.push.message, /alpha, beta/)
    assert.ok(project.push.message.includes('git branch --set-upstream-to=<remote>/feat/FEAT-1-x feat/FEAT-1-x'), project.push.message)
  })

  it('aucun remote : liste vide, aucun remote, rien à pousser [TEC-96 AC-5]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    const { project } = remoteOf(directory)
    assert.deepEqual(project.remotes, [])
    assert.equal(project.remote, null)
    assert.equal(project.usable, false)
    assert.deepEqual(project.push, { args: null, reason: 'no-remote', message: null })
  })

  it('HEAD détaché : pas de branche, rien à pousser [TEC-96 AC-5]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    push(directory, 'origin', 'main')
    git(directory, 'switch', '-q', '--detach', 'main')
    const { project } = remoteOf(directory)
    assert.equal(project.branch, null)
    assert.deepEqual(project.push, { args: null, reason: 'detached', message: null })
  })
})

describe('atelier remote: the push skips the default branch of the rule', () => {
  it('branche courante = branche par défaut désignée par <R>/HEAD (trunk) : pas de push ; main, qui ne l’est pas, se pousse [TEC-96 AC-2, AC-5]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'upstream', 'trunk')
    git(directory, 'branch', 'trunk')
    push(directory, 'upstream', 'trunk', 'main')
    git(directory, 'remote', 'set-head', 'upstream', 'trunk')
    git(directory, 'switch', '-q', 'trunk')
    assert.deepEqual(remoteOf(directory).project.push, { args: null, reason: 'protected-branch', message: null })
    git(directory, 'switch', '-q', 'main')
    assert.deepEqual(remoteOf(directory).project.push, { args: ['push', '-u', 'upstream', 'main'], reason: null, message: null })
  })

  it('branche par défaut inconnue (remote sans HEAD, main ni master) : pas de push, le message nomme les candidats sur ce remote [TEC-96 AC-2, AC-5]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'upstream')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    const { project } = remoteOf(directory)
    assert.equal(project.remote, 'upstream')
    assert.equal(project.push.args, null)
    assert.equal(project.push.reason, 'default-branch-unknown')
    assert.match(project.push.message, /upstream\/HEAD/)
  })
})

describe('atelier remote: a remote usable to register a companion (atelier init)', () => {
  it('dépôt sans atelier : un remote https est exploitable, aucun compagnon [TEC-96 AC-5]', () => {
    const { project, companion } = remoteOf(clientRepository({ origin: 'https://github.com/client/app.git' }))
    assert.equal(project.usable, true)
    assert.deepEqual(project.remotes, ['origin'])
    assert.equal(companion, null)
  })

  it('dépôt sans atelier dont les remotes sont tous des chemins locaux : non exploitable [TEC-96 AC-5]', () => {
    const local = temporaryDirectory('atelier-tec96-local-')
    git(local, 'init', '-q', '--bare')
    const { project } = remoteOf(clientRepository({ origin: local }))
    assert.equal(project.usable, false)
    assert.deepEqual(project.remotes, ['origin'])
  })
})

describe('atelier remote: companion mode', () => {
  // A client repository on `feature/login` (remote origin, https) and its companion, registered.
  function companionClient(remotes) {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1'])
    const project = clientWithDecoys()
    writeRegistry(configDir, { [KEY]: companion })
    git(project, 'switch', '-q', '-c', 'feature/login')
    for (const name of remotes) addRemote(companion, name)
    return { configDir, companion, project }
  }

  it('le compagnon a ses propres remotes : celui que suit sa branche, et le push de commit-docs sur sa branche, même la branche par défaut [TEC-96 AC-2, AC-5]', () => {
    const { configDir, companion, project } = companionClient(['origin', 'perso'])
    push(companion, 'perso', 'main')
    git(companion, 'config', 'branch.main.remote', 'perso')
    git(companion, 'config', 'branch.main.merge', 'refs/heads/main')
    const result = remoteOf(project, configDir)
    assert.deepEqual(result.project.remotes, ['origin'])
    assert.equal(result.project.remote, 'origin')
    assert.equal(result.project.usable, true)
    assert.equal(result.project.branch, 'feature/login')
    assert.deepEqual(result.companion.remotes.sort(), ['origin', 'perso'])
    assert.equal(result.companion.remote, 'perso')
    assert.equal(result.companion.branch, 'main')
    assert.deepEqual(result.companion.push, { args: ['push', 'perso', 'main'], reason: null, message: null })
  })

  it('compagnon sans remote : liste vide, rien à pousser [TEC-96 AC-5]', () => {
    const { configDir, project } = companionClient([])
    const { companion } = remoteOf(project, configDir)
    assert.deepEqual(companion.remotes, [])
    assert.equal(companion.remote, null)
    assert.deepEqual(companion.push, { args: null, reason: 'no-remote', message: null })
  })

  it('compagnon à plusieurs remotes sans origin ni suivi : rien à pousser, le message nomme ses remotes [TEC-96 AC-2, AC-5]', () => {
    const { configDir, project } = companionClient(['alpha', 'beta'])
    const { companion } = remoteOf(project, configDir)
    assert.equal(companion.remote, null)
    assert.equal(companion.push.reason, 'remote-unchosen')
    assert.match(companion.push.message, /alpha, beta/)
  })
})

describe('atelier remote: no remote chosen, a followed remote that is gone, a usable companion remote', () => {
  it('branche par défaut inconnue faute de remote choisi pour elle (plusieurs remotes sans origin, la branche courante en suit un) : le message ne conseille que le renommage, ni fetch ni set-head [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'alpha')
    addRemote(directory, 'beta')
    push(directory, 'alpha', 'main')
    push(directory, 'beta', 'main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    git(directory, 'config', 'branch.feat/FEAT-1-x.remote', 'alpha')
    const { project } = remoteOf(directory)
    assert.equal(project.remote, 'alpha')
    assert.equal(project.push.args, null)
    assert.equal(project.push.reason, 'default-branch-unknown')
    assert.match(project.push.message, /alpha, beta/)
    assert.match(project.push.message, /git remote rename/)
    assert.doesNotMatch(project.push.message, /set-head/)
    assert.doesNotMatch(project.push.message, /git fetch/)
  })

  it('HEAD détaché avec plusieurs remotes sans origin : pas de push, le message nomme les remotes et le renommage [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'alpha')
    addRemote(directory, 'beta')
    push(directory, 'alpha', 'main')
    git(directory, 'switch', '-q', '--detach', 'main')
    const { project } = remoteOf(directory)
    assert.equal(project.remote, null)
    assert.equal(project.branch, null)
    assert.equal(project.push.args, null)
    assert.equal(project.push.reason, 'detached')
    assert.match(project.push.message, /alpha, beta/)
    assert.match(project.push.message, /git remote rename/)
  })

  it('branche qui suit un remote supprimé : le remote de la règle, et push -u sous son propre nom, jamais vers la branche distante de l’ancien suivi [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    push(directory, 'origin', 'main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    git(directory, 'config', 'branch.feat/FEAT-1-x.remote', 'disparu')
    git(directory, 'config', 'branch.feat/FEAT-1-x.merge', 'refs/heads/ailleurs')
    const { project } = remoteOf(directory)
    assert.equal(project.remote, 'origin')
    assert.deepEqual(project.push, { args: ['push', '-u', 'origin', 'feat/FEAT-1-x'], reason: null, message: null })
  })

  it('compagnon : exploitable avec un remote https, non exploitable avec un chemin local seulement [TEC-96 AC-3]', () => {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1'])
    const project = clientWithDecoys()
    writeRegistry(configDir, { [KEY]: companion })
    addRemote(companion, 'local')
    assert.equal(remoteOf(project, configDir).companion.usable, false)
    git(companion, 'remote', 'add', 'origin', 'https://github.com/client/app-atelier.git')
    assert.equal(remoteOf(project, configDir).companion.usable, true)
  })
})

describe('atelier remote: unknown default branch on the remote chosen for it', () => {
  it('la branche courante suit un autre remote : le conseil nomme le remote de la branche par défaut (origin), pas celui de la branche courante [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    addRemote(directory, 'origin')
    addRemote(directory, 'fork')
    push(directory, 'fork', 'main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x')
    git(directory, 'config', 'branch.feat/FEAT-1-x.remote', 'fork')
    git(directory, 'config', 'branch.feat/FEAT-1-x.merge', 'refs/heads/feat/FEAT-1-x')
    const { project } = remoteOf(directory)
    assert.equal(project.remote, 'fork')
    assert.equal(project.push.reason, 'default-branch-unknown')
    assert.ok(project.push.message.includes('git fetch origin'), project.push.message)
    assert.ok(project.push.message.includes('git remote set-head origin --auto'), project.push.message)
    assert.doesNotMatch(project.push.message, /git fetch fork|set-head fork/)
  })
})

describe('atelier remote: push of the project in companion mode (RD32)', () => {
  it('le projet d’un compagnon : branche d’intégration poussée avec -u vers son remote ; branche par défaut jamais poussée [TEC-96 AC-2, AC-5]', () => {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1'])
    const project = clientWithDecoys()
    writeRegistry(configDir, { [KEY]: companion })
    git(project, 'switch', '-q', '-c', 'epic/EPIC-1-x')
    assert.deepEqual(remoteOf(project, configDir).project.push, { args: ['push', '-u', 'origin', 'epic/EPIC-1-x'], reason: null, message: null })
    git(project, 'switch', '-q', 'main')
    assert.deepEqual(remoteOf(project, configDir).project.push, { args: null, reason: 'protected-branch', message: null })
  })
})
