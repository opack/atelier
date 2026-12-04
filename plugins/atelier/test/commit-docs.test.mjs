import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { appendFileSync, chmodSync, mkdirSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { basename, join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierBin, commit, git, headOf, makeRepository, pointTo, temporaryDirectory, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, writeRegistry } from './helpers-companion.mjs'

// `atelier commit-docs <ID> '<description>' <file of the work item>…` (FEAT-52, slice 7): commits the
// named documents of a work item where they live, with the subject of the mode, and in a companion
// pushes its current branch without ever waiting for credentials.

const KEY = 'github.com/client/app'

// The CLI runs `git commit` itself: an identity and no signing, given through the environment.
const GIT_ENV = {
  GIT_AUTHOR_NAME: 'Test', GIT_AUTHOR_EMAIL: 'test@example.com',
  GIT_COMMITTER_NAME: 'Test', GIT_COMMITTER_EMAIL: 'test@example.com',
  GIT_CONFIG_COUNT: '1', GIT_CONFIG_KEY_0: 'commit.gpgsign', GIT_CONFIG_VALUE_0: 'false',
}

// A client repository with decoys, on the branch `feature/login` pointing at FEAT-1, and its
// companion holding FEAT-1 and FEAT-2 (configuration with `commitFormat`); `remotes` ({ name: url })
// are added to the companion.
function companionClient({ commitFormat = null, remotes = {} } = {}) {
  const configDir = configDirectory()
  const companion = companionRepository(['FEAT-1', 'FEAT-2'], { commitFormat })
  for (const [name, url] of Object.entries(remotes)) git(companion, 'remote', 'add', name, url)
  const project = clientWithDecoys()
  writeRegistry(configDir, { [KEY]: companion })
  git(project, 'switch', '-q', '-c', 'feature/login')
  pointTo(project, 'FEAT-1')
  return { configDir, companion, project }
}

function specPathOf(directory, id) {
  return join(workItemDirectoryOf(directory, id), 'spec.md')
}

// Modifies the spec of `id` in `directory` without staging it, as an agent's edit does.
function editSpec(directory, id) {
  appendFileSync(specPathOf(directory, id), '\n- 2026-12-04 : entrée ajoutée\n')
}

// `atelier commit-docs …` run in `directory` with the registry under `configDir`.
function commitDocs(directory, configDir, ...cliArguments) {
  return atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDir, ...GIT_ENV }, 'commit-docs', ...cliArguments)
}

function subjectOf(directory) {
  return git(directory, 'log', '-1', '--format=%s').trim()
}

// Paths (relative to the repository) changed by the last commit, sorted.
function filesOfHead(directory) {
  return git(directory, 'show', '--name-only', '--format=', 'HEAD').trim().split('\n').filter(Boolean).sort()
}

function stagedFiles(directory) {
  return git(directory, 'diff', '--cached', '--name-only').trim().split('\n').filter(Boolean)
}

function relativeTo(root, absolutePath) {
  return absolutePath.slice(root.length + 1).replaceAll('\\', '/')
}

// An empty bare repository, to serve as a remote.
function bareRemote() {
  const directory = temporaryDirectory('atelier-remote-')
  git(directory, 'init', '-q', '--bare')
  return directory
}

// The commit of `branch` in the bare repository `remote`, or null when it does not have it.
function remoteHead(remote, branch = 'main') {
  const refs = git(remote, 'for-each-ref', '--format=%(objectname)', `refs/heads/${branch}`).trim()
  return refs === '' ? null : refs
}

// The companion holds the ADR proposed by FEAT-2, modified and added to the index.
function stageOtherAdr(companion) {
  const adr = join(workItemDirectoryOf(companion, 'FEAT-2'), 'adr', '0020-autre-decision.md')
  mkdirSync(join(adr, '..'), { recursive: true })
  writeFileSync(adr, '# 0020 Autre décision\n')
  git(companion, 'add', adr)
  git(companion, 'commit', '-q', '-m', 'docs(work-items): [FEAT-2] adr')
  writeFileSync(adr, '# 0020 Autre décision, modifiée\n')
  git(companion, 'add', adr)
  return relativeTo(companion, adr)
}

describe('commit-docs in a companion', () => {
  for (const commitFormat of [null, '<ID>: <description>']) {
    it(`ne commite que les fichiers nommés du chantier, sujet docs(work-items) avec commitFormat ${commitFormat}, l’autre ADR reste dans l’index [FEAT-52 AC-17]`, () => {
      const { configDir, companion, project } = companionClient({ commitFormat })
      const otherAdr = stageOtherAdr(companion)
      editSpec(companion, 'FEAT-1')
      // A proposed ADR of the work item, new and untracked: it lives in the folder of the work item.
      const ownAdr = join(workItemDirectoryOf(companion, 'FEAT-1'), 'adr', '0021-deux-racines.md')
      mkdirSync(join(ownAdr, '..'), { recursive: true })
      writeFileSync(ownAdr, '# 0021 Deux racines\n')
      const projectHead = headOf(project)

      const run = commitDocs(project, configDir, 'FEAT-1', 'amend spec', specPathOf(companion, 'FEAT-1'), ownAdr)
      assert.equal(run.status, 0, run.output)
      assert.equal(subjectOf(companion), 'docs(work-items): [FEAT-1] amend spec')
      assert.deepEqual(filesOfHead(companion), [relativeTo(companion, ownAdr), relativeTo(companion, specPathOf(companion, 'FEAT-1'))].sort())
      assert.deepEqual(stagedFiles(companion), [otherAdr])
      assert.equal(headOf(project), projectHead, 'aucun commit dans le dépôt du projet')
    })
  }

  it('refuse tout chemin hors du dossier du chantier, sans rien commiter [FEAT-52 AC-17]', () => {
    const { configDir, companion, project } = companionClient()
    const otherAdr = stageOtherAdr(companion)
    editSpec(companion, 'FEAT-1')
    // A sibling folder whose name starts with that of the work item is outside it.
    const sibling = `${workItemDirectoryOf(companion, 'FEAT-1')}y`
    mkdirSync(sibling)
    writeFileSync(join(sibling, 'notes.md'), 'notes\n')
    const outside = [
      join(companion, otherAdr),
      `${workItemDirectoryOf(companion, 'FEAT-1')}/../FEAT-2-x/spec.md`,
      join(sibling, 'notes.md'),
      join(companion, '.claude', 'atelier.json'),
      join(project, 'README.md'),
    ]
    const companionHead = headOf(companion)
    for (const path of outside) {
      const run = commitDocs(project, configDir, 'FEAT-1', 'amend spec', specPathOf(companion, 'FEAT-1'), path)
      assert.notEqual(run.status, 0, `${path} accepté\n${run.output}`)
      assert.ok(run.output.includes(basename(path)), `refus qui ne cite pas le fichier\n${run.output}`)
      assert.equal(headOf(companion), companionHead, `${path} : commit fait`)
      assert.deepEqual(stagedFiles(companion), [otherAdr])
    }
  })

  it('signale un commit bloqué par l’index.lock du compagnon [FEAT-52 AC-17]', () => {
    const { configDir, companion, project } = companionClient()
    editSpec(companion, 'FEAT-1')
    writeFileSync(join(companion, '.git', 'index.lock'), '')
    const companionHead = headOf(companion)
    const run = commitDocs(project, configDir, 'FEAT-1', 'amend spec', specPathOf(companion, 'FEAT-1'))
    assert.notEqual(run.status, 0, run.output)
    assert.match(run.output, /index\.lock/)
    assert.equal(headOf(companion), companionHead)
  })
})

describe('commit-docs in an atelier project', () => {
  for (const [commitFormat, subject] of [[undefined, 'docs(work-items): [FEAT-3] sign spec'], ['<ID>: <description>', 'FEAT-3: sign spec']]) {
    it(`suit commitFormat (${commitFormat ?? 'par défaut'}) et ne pousse rien [FEAT-52 AC-17]`, () => {
      const project = makeRepository()
      if (commitFormat) writeFileSync(join(project, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', commitFormat }))
      git(project, 'switch', '-q', '-c', 'feat/FEAT-3-x')
      writeWorkItem(project, { id: 'FEAT-3', tdd: 'no' })
      git(project, 'add', '-A')
      commit(project, 'docs(work-items): [FEAT-3] spec')
      const remote = bareRemote()
      git(project, 'remote', 'add', 'origin', remote)
      editSpec(project, 'FEAT-3')
      writeFileSync(join(project, 'src.js'), 'export const a = 1\n')
      git(project, 'add', 'src.js')

      const run = commitDocs(project, configDirectory(), 'FEAT-3', 'sign spec', specPathOf(project, 'FEAT-3'))
      assert.equal(run.status, 0, run.output)
      assert.equal(subjectOf(project), subject)
      assert.deepEqual(filesOfHead(project), [relativeTo(project, specPathOf(project, 'FEAT-3'))])
      assert.deepEqual(stagedFiles(project), ['src.js'])
      assert.equal(git(remote, 'for-each-ref').trim(), '', 'rien poussé')
    })
  }
})

// ---------- AC-18: the push of the companion ----------

// `atelier commit-docs …` run asynchronously, so that a server of this process can answer git; its
// standard input stays open, and the run is stopped after `limit` milliseconds.
function commitDocsAsync(directory, configDir, cliArguments, limit = 12000) {
  // The variables that keep git from prompting must come from the CLI, not from the test run.
  const env = { ...process.env, CLAUDE_PROJECT_DIR: directory, CLAUDE_CONFIG_DIR: configDir, ...GIT_ENV }
  for (const key of ['GIT_TERMINAL_PROMPT', 'GCM_INTERACTIVE', 'GIT_SSH_COMMAND', 'GIT_ASKPASS', 'SSH_ASKPASS']) delete env[key]
  return new Promise((resolve) => {
    const started = Date.now()
    const child = spawn(process.execPath, [atelierBin, 'commit-docs', ...cliArguments], { cwd: directory, env, stdio: ['pipe', 'pipe', 'pipe'] })
    let output = ''
    child.stdout.on('data', (chunk) => { output += chunk })
    child.stderr.on('data', (chunk) => { output += chunk })
    const timer = setTimeout(() => child.kill(), limit)
    child.on('close', (status) => {
      clearTimeout(timer)
      child.stdin.destroy()
      resolve({ status, output, elapsed: Date.now() - started })
    })
  })
}

// A local HTTP server that answers every request with 401 and a Basic challenge, as a forge asking
// for credentials does.
async function credentialsServer() {
  const server = createServer((request, response) => {
    response.writeHead(401, { 'WWW-Authenticate': 'Basic realm="client"' })
    response.end()
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return { server, url: `http://127.0.0.1:${server.address().port}/client/companion.git` }
}

describe('commit-docs pushes the companion', () => {
  it('pousse la branche courante du compagnon vers origin [FEAT-52 AC-18]', () => {
    const remote = bareRemote()
    const { configDir, companion, project } = companionClient({ remotes: { origin: remote } })
    editSpec(companion, 'FEAT-1')
    const run = commitDocs(project, configDir, 'FEAT-1', 'amend spec', specPathOf(companion, 'FEAT-1'))
    assert.equal(run.status, 0, run.output)
    assert.equal(remoteHead(remote), headOf(companion))
  })

  it('pousse vers le remote suivi plutôt que vers origin, sinon vers l’unique remote [FEAT-52 AC-18]', () => {
    const origin = bareRemote()
    const tracked = bareRemote()
    const first = companionClient({ remotes: { origin, perso: tracked } })
    git(first.companion, 'config', 'branch.main.remote', 'perso')
    git(first.companion, 'config', 'branch.main.merge', 'refs/heads/main')
    editSpec(first.companion, 'FEAT-1')
    const run = commitDocs(first.project, first.configDir, 'FEAT-1', 'amend spec', specPathOf(first.companion, 'FEAT-1'))
    assert.equal(run.status, 0, run.output)
    assert.equal(remoteHead(tracked), headOf(first.companion))
    assert.equal(remoteHead(origin), null)

    const single = bareRemote()
    const second = companionClient({ remotes: { sauvegarde: single } })
    editSpec(second.companion, 'FEAT-1')
    const other = commitDocs(second.project, second.configDir, 'FEAT-1', 'amend spec', specPathOf(second.companion, 'FEAT-1'))
    assert.equal(other.status, 0, other.output)
    assert.equal(remoteHead(single), headOf(second.companion))
  })

  it('sans remote, commite sans rien pousser et sort avec le code 0 [FEAT-52 AC-18]', () => {
    const { configDir, companion, project } = companionClient()
    editSpec(companion, 'FEAT-1')
    const run = commitDocs(project, configDir, 'FEAT-1', 'amend spec', specPathOf(companion, 'FEAT-1'))
    assert.equal(run.status, 0, run.output)
    assert.equal(subjectOf(companion), 'docs(work-items): [FEAT-1] amend spec')
  })

  it('un push refusé donne un avertissement, le commit reste et le code est 0 [FEAT-52 AC-18]', () => {
    const remote = bareRemote()
    const hook = join(remote, 'hooks', 'pre-receive')
    writeFileSync(hook, '#!/bin/sh\necho "refusé par le serveur" >&2\nexit 1\n')
    chmodSync(hook, 0o755)
    const { configDir, companion, project } = companionClient({ remotes: { origin: remote } })
    editSpec(companion, 'FEAT-1')
    const run = commitDocs(project, configDir, 'FEAT-1', 'amend spec', specPathOf(companion, 'FEAT-1'))
    assert.equal(run.status, 0, run.output)
    assert.match(run.output, /push|pouss/i)
    assert.equal(subjectOf(companion), 'docs(work-items): [FEAT-1] amend spec')
    assert.equal(remoteHead(remote), null)
  })

  it('un push qui demanderait des identifiants avertit sans attendre, le commit reste et le code est 0 [FEAT-52 AC-18]', async () => {
    const { server, url } = await credentialsServer()
    try {
      const { configDir, companion, project } = companionClient({ remotes: { origin: url } })
      editSpec(companion, 'FEAT-1')
      const run = await commitDocsAsync(project, configDir, ['FEAT-1', 'amend spec', specPathOf(companion, 'FEAT-1')])
      assert.equal(run.status, 0, `code ${run.status} après ${run.elapsed} ms\n${run.output}`)
      assert.ok(run.elapsed < 10000, `${run.elapsed} ms`)
      assert.match(run.output, /push|pouss/i)
      assert.equal(subjectOf(companion), 'docs(work-items): [FEAT-1] amend spec')
    } finally {
      server.close()
    }
  })
})
