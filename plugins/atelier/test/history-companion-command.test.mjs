import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { pathToFileURL } from 'node:url'
import { git, headOf, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { configDirectory, writeRegistry } from './helpers-companion.mjs'
import { attachedSubjects, beforeNow, commitAt, historyCallsOf, historyRepository, historyWith, unattachedSubjects } from './helpers-history.mjs'
import { reachHttpsLocally } from './helpers-companion.mjs'

// `atelier overview --json`, section `history`, in a project followed by a companion: the decisions come
// from the companion, the bypasses from the project, the commits from both.

const CLIENT_URL = 'https://github.com/client/app.git'
const SIGNED_AT = '2026-11-28'
const ACCEPTED_AT = '2026-12-12'
const acceptedReport = { 'report.md': `# Bilan : essai\n\n## 7. Suites\nAucune.\n\n## 8. Verdict de revue\n- Verdict : accepté\n- Date : ${ACCEPTED_AT}\n` }

// Writes the signed spec of `id`; `branch`: the branch of the project it names, if any.
const writeSigned = (directory, id, { status = 'signed', branch = '', files } = {}) =>
  writeWorkItem(directory, { id, status, relations: { signed_by: 'Ada Lovelace', signed_at: SIGNED_AT, branch }, files })

// Moves the default branch of the project on its remote to its current commit.
const publishMain = (project) => git(project, 'update-ref', 'refs/remotes/origin/main', 'HEAD')

// A client repository without atelier nor any commit, on `main`, with a remote.
function emptyProject() {
  const project = temporaryDirectory('atelier-history-client-')
  git(project, 'init', '-q', '-b', 'main')
  git(project, 'remote', 'add', 'origin', CLIENT_URL)
  return project
}

// A client repository with one commit, outside the window, on `main` and `origin/main`.
function clientProject() {
  const project = emptyProject()
  writeFileSync(join(project, 'README.md'), '# Client\n')
  commitAt(project, 'chore: init', { at: beforeNow(200) })
  publishMain(project)
  return project
}

// Registers `companion` for `project`: what `atelier overview` needs to be run there, without going to the network.
function linked(project, companion) {
  reachHttpsLocally(project)
  const configDir = configDirectory()
  writeRegistry(configDir, { 'github.com/client/app': companion })
  return { project, companion, env: { CLAUDE_CONFIG_DIR: configDir } }
}

// A client project and its companion on `main`, holding the draft FEAT-1 and the configuration `config`.
const companionWorld = (config) => linked(clientProject(), historyRepository(config))

const historyIn = ({ project, env }) => historyWith(project, env).history

const workItemOf = (history, id) => history.workItems.find((workItem) => workItem.id === id)

// The decisions of `id` as [kind, hash of the commit].
const kindsOf = (history, id) => (workItemOf(history, id)?.decisions ?? []).map(({ kind, commit }) => [kind, commit.hash])

// Commits everything `days` days before NOW with `subject` and a bypass line.
const bypassAt = (directory, subject, days) => commitAt(directory, `${subject}\n\nAtelier-Bypass: urgence`, { at: beforeNow(days) })

describe('history of a project followed by a companion', () => {
  it('signature, verdict et clôture lus dans le compagnon, jamais dans les documents du dépôt du projet ; clôture datée par son commit ; commits du projet sous le même chantier ; chaque commit porte le code de son dépôt [FEAT-90 AC-15]', () => {
    const world = companionWorld()
    const { project, companion } = world
    // Documents of the client at the path of those of the companion, older than them.
    writeSigned(project, 'FEAT-1', { status: 'done', files: acceptedReport })
    commitAt(project, 'anciens documents', { at: beforeNow(25) })
    const code = commitAt(project, 'feat(login): [FEAT-1] ajoute la page', { at: beforeNow(15) })
    publishMain(project)
    writeSigned(companion, 'FEAT-1')
    const signed = commitAt(companion, 'docs(work-items): [FEAT-1] sign spec', { at: beforeNow(20) })
    writeSigned(companion, 'FEAT-1', { status: 'done', files: acceptedReport })
    const closed = commitAt(companion, 'docs(work-items): [FEAT-1] close', { at: beforeNow(8) })

    const history = historyIn(world)
    const closing = { repository: 'companion', hash: closed, committedAt: beforeNow(8), author: 'Test', subject: 'docs(work-items): [FEAT-1] close' }
    assert.deepEqual(history.workItems, [{
      id: 'FEAT-1',
      decisions: [
        { kind: 'closure', date: beforeNow(8), dateFromCommit: false, commit: closing },
        { kind: 'verdict', date: ACCEPTED_AT, dateFromCommit: false, verdict: 'accepté', commit: closing },
        {
          kind: 'signature', date: SIGNED_AT, dateFromCommit: false, signedBy: 'Ada Lovelace',
          commit: { repository: 'companion', hash: signed, committedAt: beforeNow(20), author: 'Test', subject: 'docs(work-items): [FEAT-1] sign spec' },
        },
      ],
      bypasses: [],
      commits: [{ repository: 'project', hash: code, committedAt: beforeNow(15), author: 'Test', subject: 'feat(login): [FEAT-1] ajoute la page' }],
    }])
    assert.deepEqual(unattachedSubjects(history), ['anciens documents'], 'seul « anciens documents » n’est pas rattaché')
    assert.equal(history.mergesUnavailable, null)
    assert.equal(history.incomplete, false)
  })

  it('commitFormat personnalisé : il rattache les commits du projet, comme « [<ID>] » après leur préfixe, et le format par défaut ceux du compagnon ; commits des deux dépôts mêlés du plus récent au plus ancien, non rattachés des deux dépôts comptés [FEAT-90 AC-15]', () => {
    const world = companionWorld({ commitFormat: '<ID>: <description>' })
    const { project, companion } = world
    commitAt(companion, 'docs(work-items): [FEAT-1] plan', { at: beforeNow(12) })
    commitAt(project, 'FEAT-1: ajoute la page', { at: beforeNow(10) })
    commitAt(companion, 'docs(work-items): [FEAT-1] journal', { at: beforeNow(8) })
    commitAt(project, 'docs(login): [FEAT-1] autre format', { at: beforeNow(6) })
    commitAt(companion, 'sans identifiant', { at: beforeNow(4) })
    commitAt(project, 'FEAT-99: chantier inconnu', { at: beforeNow(2) })
    const history = historyIn(world)
    assert.deepEqual((workItemOf(history, 'FEAT-1')?.commits ?? []).map(({ repository, subject }) => [repository, subject]), [
      ['project', 'docs(login): [FEAT-1] autre format'],
      ['companion', 'docs(work-items): [FEAT-1] journal'],
      ['project', 'FEAT-1: ajoute la page'],
      ['companion', 'docs(work-items): [FEAT-1] plan'],
    ])
    assert.deepEqual(unattachedSubjects(history), ['FEAT-99: chantier inconnu', 'sans identifiant'])
  })

  it('commitFormat null : les commits du compagnon restent rattachés par leur sujet, ceux du projet par « [<ID>] » après leur préfixe [FEAT-90 AC-15]', () => {
    const world = companionWorld({ commitFormat: null })
    commitAt(world.companion, 'docs(work-items): [FEAT-1] plan', { at: beforeNow(12) })
    commitAt(world.project, 'feat(login): [FEAT-1] ajoute la page', { at: beforeNow(10) })
    const history = historyIn(world)
    assert.deepEqual(attachedSubjects(history), ['docs(work-items): [FEAT-1] plan', 'feat(login): [FEAT-1] ajoute la page'])
    assert.deepEqual(unattachedSubjects(history), [])
  })

  it('dépôt du projet sans commit : l’historique du compagnon est montré [FEAT-90 AC-15]', () => {
    const world = linked(emptyProject(), historyRepository())
    writeSigned(world.companion, 'FEAT-1')
    const signed = commitAt(world.companion, 'docs(work-items): [FEAT-1] sign spec', { at: beforeNow(10) })
    const history = historyIn(world)
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['signature', signed]])
    assert.equal(history.incomplete, false)
  })
})

describe('bypasses of a project followed by a companion', () => {
  // Makes FEAT-1 name the branch feature/login of the project, out of the window.
  function nameLoginBranch(companion) {
    writeWorkItem(companion, { id: 'FEAT-1', status: 'draft', relations: { branch: 'feature/login' } })
    commitAt(companion, 'docs(work-items): [FEAT-1] branche', { at: beforeNow(100) })
  }

  it('débrayages du dépôt du projet rattachés par ses propres branches ; sans chantier quand sa propre branche par défaut les contient, même si sa branche locale du même nom est en retard [FEAT-90 AC-15]', () => {
    const world = companionWorld()
    const { project, companion } = world
    nameLoginBranch(companion)
    // The local main of the project is left behind origin/main; the companion is on a branch of the same name.
    const before = headOf(project)
    bypassAt(project, 'sur la branche par défaut', 20)
    publishMain(project)
    git(project, 'switch', '-q', '-c', 'feature/login')
    git(project, 'branch', '-f', 'main', before)
    const hash = bypassAt(project, 'sur la branche du chantier', 10)
    const history = historyIn(world)
    assert.deepEqual(workItemOf(history, 'FEAT-1')?.bypasses, [{
      commit: { repository: 'project', hash, committedAt: beforeNow(10), author: 'Test', subject: 'sur la branche du chantier' },
      reasons: ['urgence'],
    }])
    assert.deepEqual(history.unattachedBypasses.map(({ commit }) => commit.subject), ['sur la branche par défaut'])
  })

  it('branche par défaut du projet désignée par origin/HEAD, origin/main en retard : un débrayage qu’elle contient reste sans chantier [FEAT-90 AC-15]', () => {
    const world = companionWorld()
    const { project, companion } = world
    nameLoginBranch(companion)
    // origin/main stays at the first commit of the project.
    git(project, 'switch', '-q', '-c', 'develop')
    bypassAt(project, 'sur develop', 20)
    git(project, 'update-ref', 'refs/remotes/origin/develop', 'HEAD')
    git(project, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/develop')
    git(project, 'switch', '-q', '-c', 'feature/login')
    bypassAt(project, 'sur la branche du chantier', 10)
    const history = historyIn(world)
    assert.deepEqual((workItemOf(history, 'FEAT-1')?.bypasses ?? []).map(({ commit }) => commit.subject), ['sur la branche du chantier'])
    assert.deepEqual(history.unattachedBypasses.map(({ commit }) => commit.subject), ['sur develop'])
  })

  it('branchBase déclarée : un débrayage que contient cette branche du projet reste sans chantier, même si la branche par défaut de git ne le contient pas [FEAT-152 AC-4]', () => {
    const world = companionWorld({ branchBase: 'dev' })
    const { project, companion } = world
    nameLoginBranch(companion)
    git(project, 'switch', '-q', '-c', 'dev')
    bypassAt(project, 'sur dev', 20)
    git(project, 'update-ref', 'refs/remotes/origin/dev', 'HEAD')
    git(project, 'switch', '-q', '-c', 'feature/login')
    // The local dev of the project is left behind origin/dev.
    git(project, 'branch', '-f', 'dev', 'main')
    bypassAt(project, 'sur la branche du chantier', 10)
    const history = historyIn(world)
    assert.deepEqual((workItemOf(history, 'FEAT-1')?.bypasses ?? []).map(({ commit }) => commit.subject), ['sur la branche du chantier'])
    assert.deepEqual(history.unattachedBypasses.map(({ commit }) => commit.subject), ['sur dev'])
  })

  it('branchBase introuvable : aucun débrayage rattaché par la branche, la branche par défaut de git ne la remplace pas [FEAT-152 AC-3, AC-4]', () => {
    const world = companionWorld({ branchBase: 'develop' })
    const { project, companion } = world
    nameLoginBranch(companion)
    git(project, 'switch', '-q', '-c', 'feature/login')
    bypassAt(project, 'sur la branche du chantier', 10)
    const history = historyIn(world)
    assert.equal(workItemOf(history, 'FEAT-1'), undefined)
    assert.deepEqual(history.unattachedBypasses.map(({ commit }) => commit.subject), ['sur la branche du chantier'])
  })

  it('branche par défaut du projet inconnue : aucun débrayage rattaché par la branche, les clôtures restent montrées [FEAT-90 AC-15]', () => {
    const world = companionWorld()
    const { project, companion } = world
    nameLoginBranch(companion)
    writeWorkItem(companion, { id: 'FEAT-2', status: 'done', relations: { branch: '' } })
    const closed = commitAt(companion, 'docs(work-items): [FEAT-2] close', { at: beforeNow(12) })
    // The remote has neither HEAD, main nor master: its default branch is not known here.
    git(project, 'update-ref', 'refs/remotes/origin/develop', 'main')
    git(project, 'update-ref', '-d', 'refs/remotes/origin/main')
    git(project, 'switch', '-q', '-c', 'feature/login')
    bypassAt(project, 'sur la branche du chantier', 10)
    const history = historyIn(world)
    assert.deepEqual(kindsOf(history, 'FEAT-2'), [['closure', closed]])
    assert.equal(history.mergesUnavailable, null)
    assert.equal(workItemOf(history, 'FEAT-1'), undefined)
    assert.deepEqual(history.unattachedBypasses.map(({ commit }) => commit.subject), ['sur la branche du chantier'])
  })
})

describe('shallow history of a project followed by a companion', () => {
  // A clone of `directory` limited to its last two commits.
  function shallowClone(directory) {
    const clone = join(temporaryDirectory('atelier-history-shallow-'), 'clone')
    git(directory, 'clone', '-q', '--depth', '2', pathToFileURL(directory).href, clone)
    assert.equal(git(clone, 'rev-parse', '--is-shallow-repository').trim(), 'true', 'la fixture doit être superficielle')
    return clone
  }

  // A project of three commits and a companion of three commits: FEAT-1 closed in the second one, FEAT-2
  // signed in the last one. Returns them with the hashes of the last two commits of the companion.
  function twoRepositories() {
    const project = clientProject()
    commitAt(project, 'feat(login): [FEAT-1] un', { at: beforeNow(14) })
    commitAt(project, 'feat(login): [FEAT-1] deux', { at: beforeNow(13) })
    publishMain(project)
    const companion = historyRepository()
    writeSigned(companion, 'FEAT-1', { status: 'done' })
    const closed = commitAt(companion, 'docs(work-items): [FEAT-1] close', { at: beforeNow(12) })
    writeSigned(companion, 'FEAT-2')
    const signed = commitAt(companion, 'docs(work-items): [FEAT-2] sign spec', { at: beforeNow(10) })
    return { project, companion, closed, signed }
  }

  it('dépôt du projet superficiel, compagnon complet : historique incomplet, toutes les décisions du compagnon montrées [FEAT-90 AC-15]', () => {
    const { project, companion, closed, signed } = twoRepositories()
    const clone = shallowClone(project)
    git(clone, 'remote', 'set-url', 'origin', CLIENT_URL)
    const history = historyIn(linked(clone, companion))
    assert.equal(history.incomplete, true)
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [['closure', closed], ['signature', closed]])
    assert.deepEqual(kindsOf(history, 'FEAT-2'), [['signature', signed]])
  })

  it('compagnon superficiel, dépôt du projet complet : historique incomplet, décisions déjà portées à la limite du compagnon non montrées [FEAT-90 AC-15]', () => {
    const { project, companion, signed } = twoRepositories()
    const history = historyIn(linked(project, shallowClone(companion)))
    assert.equal(history.incomplete, true)
    assert.deepEqual(kindsOf(history, 'FEAT-1'), [])
    assert.deepEqual(kindsOf(history, 'FEAT-2'), [['signature', signed]])
  })
})

describe('git calls of the history with a companion', () => {
  // `count` work items signed then closed in the companion, each with its branch in the project, which holds
  // a bypass.
  function deliveries(count) {
    const world = companionWorld()
    const { project, companion } = world
    for (let number = 1; number <= count; number += 1) {
      const [id, branch] = [`FEAT-${number}`, `feature/${number}`]
      writeSigned(companion, id, { branch })
      commitAt(companion, `docs(work-items): [${id}] sign spec`, { at: beforeNow(20) })
      git(project, 'switch', '-q', '-c', branch, 'main')
      bypassAt(project, `correctif ${number}`, 15)
      writeSigned(companion, id, { status: 'done', branch })
      commitAt(companion, `docs(work-items): [${id}] close`, { at: beforeNow(10) })
    }
    return world
  }

  it('deux fois plus de branches, de chantiers et de commits dans les deux dépôts : autant d’appels à git [FEAT-90 AC-15, AC-18]', () => {
    const [single, double] = [2, 4].map((count) => {
      const { project, env } = deliveries(count)
      const { history, calls } = historyCallsOf(project, env)
      assert.deepEqual(history.workItems.map(({ decisions, bypasses }) => [decisions.length, bypasses.length]), Array(count).fill([2, 1]), 'chaque chantier de la fixture doit avoir une clôture, une signature et un débrayage')
      return calls
    })
    assert.equal(double, single)
  })
})
