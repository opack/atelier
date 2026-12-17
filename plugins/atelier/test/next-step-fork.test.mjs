import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { epicPlan, git, makeRepository, pointTo, runCli, writeWorkItem, commit } from './helpers.mjs'
import { branchWith, repositoryWithOrigin } from './helpers-pointer.mjs'
import { clientWithDecoys, companionRepository, configDirectory, writeRegistry } from './helpers-companion.mjs'

// A fork shown by `atelier status` (text, `--json`, `--band`): the work item is active by the pointer and the
// `branch:` of the current tree is not the current branch. Only the pointer and the current tree are read.

// `atelier status <option>` (null: text) in `directory` with `env` added, exit code checked: stdout (stdout and
// stderr for the text).
function statusRun(directory, option, env = {}) {
  const result = runCli(directory, ['status', ...(option ? [option] : [])], env)
  assert.equal(result.status, 0, result.output)
  return option ? result.stdout : result.output
}
const statusJson = (directory, env) => JSON.parse(statusRun(directory, '--json', env))
const statusText = (directory, env) => statusRun(directory, null, env)
const bandOf = (stdout) => JSON.parse(stdout).lines[0].map((segment) => segment.text)
const bandTexts = (directory, env) => bandOf(statusRun(directory, '--band', env))
const forkSegments = (texts) => texts.filter((text) => /fork/i.test(text))
const forkLines = (text) => text.split(/\r?\n/).filter((line) => /fork/i.test(line))

// Whether the output of `atelier status <option>` (null: text) shows the fork of FEAT-1 naming `branch`.
function showsFork(option, stdout, branch = 'feat/x') {
  if (option === '--json') return JSON.parse(stdout).workItem.fork?.branch === branch
  const shown = option === '--band' ? forkSegments(bandOf(stdout)) : forkLines(stdout)
  return shown.some((text) => text.includes(branch))
}

// FEAT-1 (with `status`) committed on `feat/x` (declaring it), then the branch `claude/session` made from it, FEAT-1
// active there by the pointer; with `withOrigin`, the repository has a remote `origin` (itself, `origin/main` known).
function forkRepository({ withOrigin = false, status = 'signed' } = {}) {
  const directory = withOrigin ? repositoryWithOrigin() : makeRepository('main')
  branchWith(directory, 'feat/x', [{ id: 'FEAT-1', status }])
  git(directory, 'switch', '-q', '-c', 'claude/session')
  pointTo(directory, 'FEAT-1')
  return directory
}

// Asserts that no output of status shows a fork.
function assertNoFork(directory, label, env = {}) {
  const { workItem } = statusJson(directory, env)
  assert.ok('fork' in workItem, `${label} : clé fork présente dans --json`)
  assert.equal(workItem.fork, null, `${label} : --json`)
  assert.deepEqual(forkLines(statusText(directory, env)), [], `${label} : texte`)
  assert.deepEqual(forkSegments(bandTexts(directory, env)), [], `${label} : bandeau`)
}

// The fork repository with `count` other branches `other-<i>` carrying their own version of FEAT-1, each declaring
// itself; with `withOrigin`, `feat/x` and every `other-<i>` are also known as `origin/<branch>`.
function forkWithOtherBranches(count, { withOrigin = false } = {}) {
  const directory = forkRepository({ withOrigin })
  const others = Array.from({ length: count }, (_, index) => `other-${index}`)
  for (const other of others) {
    git(directory, 'switch', '-q', '-c', other, 'feat/x')
    writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: other } })
    git(directory, 'add', '-A')
    commit(directory, `docs(work-items): [FEAT-1] on ${other}`)
  }
  git(directory, 'switch', '-q', 'claude/session')
  if (withOrigin) {
    for (const branch of ['feat/x', ...others]) git(directory, 'update-ref', `refs/remotes/origin/${branch}`, branch)
  }
  return directory
}

// The git commands run by `atelier status <option>` (null: text) in `directory`, once checked that it shows the fork.
function gitCommandsOfStatus(directory, option) {
  const trace = join(directory, '.git', 'trace.log')
  const result = runCli(directory, ['status', ...(option ? [option] : [])], { GIT_TRACE: trace })
  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`)
  assert.ok(showsFork(option, result.stdout), `${option ?? 'texte'} : le fork est dit\n${result.stdout}`)
  return readFileSync(trace, 'utf8').split('\n').filter((line) => /trace: built-in: git /.test(line)).map((line) => line.replace(/^.*trace: built-in: /, ''))
}

// A git command that reads every branch (or every ref) at once.
const READS_ALL_BRANCHES = /\bfor-each-ref\b|\bshow-ref\b|\s--all\b|--branches\b|--remotes\b|--glob\b|\bls-remote\b|\bname-rev\b|^git branch\b(?!\s+--show-current\b)/
// A git command that names a branch carrying FEAT-1 other than the current one.
const NAMES_OTHER_BRANCH = /feat\/x|other-/

describe('fork shown by atelier status', () => {
  it('X actif par le pointeur sur une branche qui n’est pas son branch: : texte, --json et --band disent le fork et nomment ce branch: [FEAT-119 AC-19]', () => {
    const directory = forkRepository()

    const summary = statusJson(directory)
    assert.equal(summary.branch, 'claude/session')
    assert.equal(summary.workItem.id, 'FEAT-1')
    assert.deepEqual(summary.workItem.fork, { branch: 'feat/x' })

    const text = statusText(directory)
    const lines = forkLines(text)
    assert.equal(lines.length, 1, text)
    assert.ok(lines[0].includes('feat/x'), lines[0])

    const band = bandTexts(directory)
    const segments = forkSegments(band)
    assert.equal(segments.length, 1, band.join(' · '))
    assert.ok(segments[0].includes('feat/x'), segments[0])
    assert.ok(band.includes('claude/session'), `la branche courante reste affichée : ${band.join(' · ')}`)

    // ADR 0050: status and the band name the `branch:` of the current tree, never as the official branch.
    assert.doesNotMatch(text, /officiel/i)
    assert.doesNotMatch(band.join(' · '), /officiel/i)
  })

  it('nomme le branch: de l’arbre courant, même quand une autre branche porte une version de X qui en déclare une autre et que la branche nommée n’existe plus [FEAT-119 AC-19]', () => {
    const directory = forkRepository()
    // FEAT-1 moved from feat/x to feat/z on another branch, feat/x deleted: the current tree still says feat/x.
    git(directory, 'switch', '-q', '-c', 'feat/z', 'feat/x')
    writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: 'feat/z' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] move to feat/z')
    git(directory, 'switch', '-q', 'claude/session')
    git(directory, 'branch', '-q', '-D', 'feat/x')

    assert.deepEqual(statusJson(directory).workItem.fork, { branch: 'feat/x' })
    const lines = forkLines(statusText(directory))
    assert.equal(lines.length, 1)
    assert.ok(lines[0].includes('feat/x') && !lines[0].includes('feat/z'), lines[0])
    const segments = forkSegments(bandTexts(directory))
    assert.equal(segments.length, 1)
    assert.ok(segments[0].includes('feat/x') && !segments[0].includes('feat/z'), segments[0])
  })

  it('ne lit que la branche courante : aucune commande git ne nomme une branche qui porte X ni ne lit toutes les branches, et leur nombre ne dépend pas du nombre de ces branches (ADR 0041) [FEAT-119 AC-19]', () => {
    for (const option of [null, '--json', '--band']) {
      const label = option ?? 'texte'
      const commands = gitCommandsOfStatus(forkWithOtherBranches(4), option)
      assert.deepEqual(commands.filter((command) => NAMES_OTHER_BRANCH.test(command) || READS_ALL_BRANCHES.test(command) || /refs\/remotes/.test(command)), [], label)
      assert.equal(commands.length, gitCommandsOfStatus(forkWithOtherBranches(1), option).length, label)
    }
  })

  it('avec un remote où les branches qui portent X existent aussi : aucune commande git ne les nomme ni ne lit toutes les branches, et leur nombre ne dépend pas du nombre de ces branches (ADR 0041) [FEAT-119 AC-19]', () => {
    for (const option of [null, '--json', '--band']) {
      const label = option ?? 'texte'
      const commands = gitCommandsOfStatus(forkWithOtherBranches(4, { withOrigin: true }), option)
      assert.deepEqual(commands.filter((command) => NAMES_OTHER_BRANCH.test(command) || READS_ALL_BRANCHES.test(command)), [], label)
      assert.equal(commands.length, gitCommandsOfStatus(forkWithOtherBranches(1, { withOrigin: true }), option).length, label)
    }
  })

  it('dit le fork d’un chantier en brouillon (draft) actif par le pointeur sur une branche qui n’est pas son branch: [FEAT-119 AC-19]', () => {
    const directory = forkRepository({ status: 'draft' })
    assert.deepEqual(statusJson(directory).workItem.fork, { branch: 'feat/x' })
    assert.ok(showsFork(null, statusRun(directory, null)), 'texte')
    assert.ok(showsFork('--band', statusRun(directory, '--band')), 'bandeau')
  })

  it('n’affiche aucun fork quand le branch: de l’arbre courant est la branche courante [FEAT-119 AC-19]', () => {
    const directory = forkRepository()
    git(directory, 'switch', '-q', 'feat/x')
    pointTo(directory, 'FEAT-1')
    assertNoFork(directory, 'branch: = branche courante')
  })

  it('n’affiche aucun fork quand le branch: de l’arbre courant est vide [FEAT-119 AC-19]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'claude/session', [{ id: 'FEAT-1', relations: { branch: '' } }])
    pointTo(directory, 'FEAT-1')
    assert.equal(statusJson(directory).workItem.id, 'FEAT-1')
    assertNoFork(directory, 'branch: vide')
  })

  it('n’affiche jamais un chantier clos (done, abandoned) désigné par le pointeur comme un fork [FEAT-119 AC-19]', () => {
    for (const status of ['done', 'abandoned']) {
      const directory = makeRepository('main')
      branchWith(directory, 'feat/x', [{ id: 'FEAT-1', status }])
      git(directory, 'switch', '-q', '-c', 'claude/session')
      pointTo(directory, 'FEAT-1')
      assert.equal(statusJson(directory).workItem.id, 'FEAT-1', status)
      assertNoFork(directory, `chantier ${status}`)
    }
  })

  it('n’affiche jamais un EPIC sans branche d’intégration comme un fork, et affiche celui d’un EPIC à branche d’intégration [FEAT-119 AC-19]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'epic/EPIC-5-x', [
      { id: 'EPIC-5', files: epicPlan },
      { id: 'EPIC-6', files: epicPlan, relations: { integration_branch: 'yes' } },
    ])
    git(directory, 'switch', '-q', '-c', 'feat/other')

    pointTo(directory, 'EPIC-5')
    assertNoFork(directory, 'EPIC sans branche d’intégration')

    pointTo(directory, 'EPIC-6')
    const summary = statusJson(directory)
    assert.equal(summary.workItem.id, 'EPIC-6')
    assert.deepEqual(summary.workItem.fork, { branch: 'epic/EPIC-5-x' })
    assert.ok(forkLines(statusText(directory)).some((line) => line.includes('epic/EPIC-5-x')), 'texte')
    assert.ok(forkSegments(bandTexts(directory)).some((text) => text.includes('epic/EPIC-5-x')), 'bandeau')
  })

  it('en compagnon : X actif par le pointeur sur une branche du projet qui n’est pas le branch: lu dans le compagnon, le fork est dit et nomme ce branch: ; rien quand il est la branche courante du projet [FEAT-119 AC-19]', () => {
    const configDir = configDirectory()
    const env = { CLAUDE_CONFIG_DIR: configDir }
    const companion = companionRepository(['FEAT-1'])
    writeWorkItem(companion, { id: 'FEAT-1', tdd: 'yes', relations: { branch: 'feat/x' } })
    git(companion, 'add', '-A')
    commit(companion, 'docs(work-items): [FEAT-1] branch')
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    git(project, 'switch', '-q', '-c', 'claude/session')
    pointTo(project, 'FEAT-1')

    const summary = statusJson(project, env)
    assert.equal(summary.mode, 'companion')
    assert.equal(summary.branch, 'claude/session')
    assert.equal(summary.workItem.id, 'FEAT-1')
    assert.deepEqual(summary.workItem.fork, { branch: 'feat/x' })
    assert.ok(showsFork(null, statusText(project, env)), 'texte')
    assert.ok(showsFork('--band', statusRun(project, '--band', env)), 'bandeau')

    git(project, 'switch', '-q', '-c', 'feat/x')
    pointTo(project, 'FEAT-1')
    assertNoFork(project, 'compagnon, branch: = branche courante du projet', env)
  })
})
