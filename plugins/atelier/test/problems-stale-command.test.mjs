import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { git, makeRepository, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { commitAll, run } from './helpers-overview.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'

// `atelier list --problems`, section `stale` (FEAT-89 slice 3), on real repositories: the dates of
// the last commits read from the refs (local and remote, current branch included), judged at the
// time of the command against `staleDays` (14 by default), and, in a companion, the refs of the
// project repository.

const DAY = 24 * 60 * 60 * 1000

const typesPath = fileURLToPath(new URL('../types/overview.d.ts', import.meta.url))

// A date `days` days ago, to the second (git keeps seconds), as ISO 8601.
const isoDaysAgo = (days) => new Date(Math.floor((Date.now() - days * DAY) / 1000) * 1000).toISOString()

// Commits everything (empty allowed) with author and committer date `date` (ISO 8601).
function commitAt(directory, date, subject = 'chore: travail') {
  git(directory, 'add', '-A')
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.com', '-c', 'commit.gpgsign=false', 'commit', '--allow-empty', '-q', '-m', subject], {
    cwd: directory,
    env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

// Creates `branch` from `main` in `directory` with one commit at `date`, then comes back to `main`.
function branchAt(directory, branch, date) {
  git(directory, 'switch', '-q', '-c', branch, 'main')
  commitAt(directory, date)
  git(directory, 'switch', '-q', 'main')
}

// A repository on `main` whose work items are committed today:
// - FEAT-1 signed, its branch's last commit 15 days ago; FEAT-2 signed, 13 days ago;
// - FEAT-3 signed, its branch absent (neither local nor remote); FEAT-4 draft, its branch absent;
// - EPIC-5 signed, its branch absent, parent of FEAT-6 signed whose branch's last commit is 16 days ago.
// `dates` gives the dates of the last commits of the branches of FEAT-1, FEAT-2 and FEAT-6.
function staleWorld() {
  const directory = makeRepository('main')
  writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: 'feat/FEAT-1-a' } })
  writeWorkItem(directory, { id: 'FEAT-2', relations: { branch: 'feat/FEAT-2-b' } })
  writeWorkItem(directory, { id: 'FEAT-3', relations: { branch: 'feat/FEAT-3-supprimee' } })
  writeWorkItem(directory, { id: 'FEAT-4', status: 'draft', relations: { branch: 'feat/FEAT-4-supprimee' } })
  writeWorkItem(directory, { id: 'EPIC-5', relations: { branch: 'epic/EPIC-5-supprimee' } })
  writeWorkItem(directory, { id: 'FEAT-6', relations: { branch: 'feat/FEAT-6-c', rel_parent: 'EPIC-5' } })
  commitAll(directory)
  const dates = { 'feat/FEAT-1-a': isoDaysAgo(15), 'feat/FEAT-2-b': isoDaysAgo(13), 'feat/FEAT-6-c': isoDaysAgo(16) }
  for (const [branch, date] of Object.entries(dates)) {
    branchAt(directory, branch, date)
  }
  return { directory, dates }
}

function problemsOf(directory) {
  const result = run(directory, 'list', '--problems', '--json')
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout)
}

const byId = (stale) => Object.fromEntries(stale.map(({ id, ...rest }) => [id, rest]))

describe('atelier list --problems: stale work items', () => {
  it('JSON : chaque chantier commencé jugé, dernier commit et booléen au seuil de 14 jours, EPIC jugé sur son enfant [FEAT-89 AC-8, AC-10, AC-11]', () => {
    const { directory, dates } = staleWorld()
    const problems = problemsOf(directory)
    assert.equal(problems.staleDays, 14)
    assert.deepEqual(byId(problems.stale), {
      'FEAT-1': { lastCommitAt: dates['feat/FEAT-1-a'], stale: true },
      'FEAT-2': { lastCommitAt: dates['feat/FEAT-2-b'], stale: false },
      'FEAT-3': { code: 'branch-not-found' },
      'EPIC-5': { lastCommitAt: dates['feat/FEAT-6-c'], stale: true },
      'FEAT-6': { lastCommitAt: dates['feat/FEAT-6-c'], stale: true },
    })
  })

  it('texte : les chantiers à l’arrêt avec la date de leur dernier commit et ceux dont la branche est introuvable, pas les autres [FEAT-89 AC-8, AC-10]', () => {
    const { directory, dates } = staleWorld()
    const result = run(directory, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    assert.match(result.stdout, /arrêt/i)
    const lineOf = (id) => result.stdout.split(/\r?\n/).find((line) => new RegExp(`\\b${id}\\b`).test(line))
    assert.ok(lineOf('FEAT-1')?.includes(dates['feat/FEAT-1-a'].slice(0, 10)), result.stdout)
    assert.match(lineOf('FEAT-3') ?? '', /branche introuvable/i, result.stdout)
    assert.equal(lineOf('FEAT-2'), undefined, result.stdout)
    assert.equal(lineOf('FEAT-4'), undefined, result.stdout)
  })

  it('staleDays: 20 : aucun chantier à l’arrêt, seuil 20 dans le JSON [FEAT-89 AC-8]', () => {
    const { directory } = staleWorld()
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', staleDays: 20 }))
    const problems = problemsOf(directory)
    assert.equal(problems.staleDays, 20)
    assert.ok(problems.stale.every((problem) => problem.stale !== true), JSON.stringify(problems.stale))
  })

  it('la branche du chantier à l’arrêt est la branche courante : même résultat [FEAT-89 AC-8]', () => {
    const { directory } = staleWorld()
    const fromMain = problemsOf(directory)
    assert.equal(byId(fromMain.stale)['FEAT-1']?.stale, true, JSON.stringify(fromMain.stale))
    git(directory, 'switch', '-q', 'feat/FEAT-1-a')
    assert.deepEqual(byId(problemsOf(directory).stale), byId(fromMain.stale))
  })

  it('ref locale ancienne et distante récente, ou l’inverse : la plus récente des deux est retenue [FEAT-89 AC-9]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: 'feat/FEAT-1-a' } })
    writeWorkItem(directory, { id: 'FEAT-2', relations: { branch: 'feat/FEAT-2-b' } })
    commitAll(directory)
    const origin = temporaryDirectory('atelier-feat89-origin-')
    git(origin, 'init', '-q', '--bare', '-b', 'main')
    git(directory, 'remote', 'add', 'origin', origin)
    const old = isoDaysAgo(20)
    const recent = isoDaysAgo(2)
    // FEAT-1: the remote has the recent commit, the local branch is moved back to the old one.
    branchAt(directory, 'feat/FEAT-1-a', old)
    git(directory, 'switch', '-q', 'feat/FEAT-1-a')
    commitAt(directory, recent)
    git(directory, 'push', '-q', 'origin', 'feat/FEAT-1-a')
    git(directory, 'switch', '-q', 'main')
    git(directory, 'branch', '-q', '-f', 'feat/FEAT-1-a', 'feat/FEAT-1-a~1')
    // FEAT-2: the remote has the old commit, the local branch a recent one, not pushed.
    branchAt(directory, 'feat/FEAT-2-b', old)
    git(directory, 'push', '-q', 'origin', 'feat/FEAT-2-b')
    git(directory, 'switch', '-q', 'feat/FEAT-2-b')
    commitAt(directory, recent)
    git(directory, 'switch', '-q', 'main')
    const stale = byId(problemsOf(directory).stale)
    assert.deepEqual(stale['FEAT-1'], { lastCommitAt: recent, stale: false })
    assert.deepEqual(stale['FEAT-2'], { lastCommitAt: recent, stale: false })
  })
})

describe('atelier list --problems: invalid staleDays', () => {
  it('0, -3, 1.5 ou "14" : seuil de 14 jours et avertissement invalid-stale-days qui porte la valeur, code 0 [FEAT-89 AC-12]', () => {
    const { directory, dates } = staleWorld()
    for (const value of [0, -3, 1.5, '14']) {
      writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', staleDays: value }))
      const problems = problemsOf(directory)
      assert.equal(problems.staleDays, 14, JSON.stringify(value))
      assert.deepEqual(problems.warnings, [{ code: 'invalid-stale-days', value }], JSON.stringify(value))
      assert.deepEqual(byId(problems.stale)['FEAT-1'], { lastCommitAt: dates['feat/FEAT-1-a'], stale: true }, JSON.stringify(value))
    }
  })

  it('texte : l’avertissement nomme staleDays et sa valeur, code 0 [FEAT-89 AC-12]', () => {
    const { directory } = staleWorld()
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', staleDays: 1.5 }))
    const result = run(directory, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    const line = result.output.split(/\r?\n/).find((text) => text.includes('staleDays'))
    assert.ok(line?.includes('1.5'), result.output)
  })
})

describe('the stale work items and the warnings in types/overview.d.ts', () => {
  it('les entrées de stale et de warnings sont déclarées dans StaleProblem et ProblemsWarning [FEAT-89 AC-1]', () => {
    const text = readFileSync(typesPath, 'utf8')
    const declarationOf = (name) => {
      const start = text.search(new RegExp(`^(export\\s+)?(type|interface)\\s+${name}\\b`, 'm'))
      assert.ok(start >= 0, `type ${name} absent de types/overview.d.ts`)
      const rest = text.slice(start + 1)
      const next = rest.search(/^(export\s+)?(type|interface)\s+\w+/m)
      return next >= 0 ? rest.slice(0, next) : rest
    }
    const assertDeclared = (name, object) => {
      for (const key of Object.keys(object)) {
        assert.match(declarationOf(name), new RegExp(`(^|[\\s{;,|&(])${key}\\??\\s*:`, 'm'), `clé ${key} non déclarée dans le type ${name}`)
      }
    }
    const { directory } = staleWorld()
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', staleDays: 0 }))
    const problems = problemsOf(directory)
    assert.match(declarationOf('ProblemsSection'), /stale\s*:\s*StaleProblem\[\]/)
    assert.match(declarationOf('ProblemsSection'), /warnings\s*:\s*ProblemsWarning\[\]/)
    for (const entry of problems.stale) {
      assertDeclared('StaleProblem', entry)
    }
    assert.ok(problems.warnings.length > 0)
    for (const warning of problems.warnings) {
      assertDeclared('ProblemsWarning', warning)
    }
    assert.match(declarationOf('ProblemsWarning'), /'invalid-stale-days'/)
    assert.match(declarationOf('StaleProblem'), /'branch-not-found'/)
  })
})

describe('atelier list --problems: stale work items in a companion', () => {
  // Companion on `main` with FEAT-1 (branch feat/FEAT-1-x, 20 days ago in the project only) and
  // FEAT-2 (branch feat/FEAT-2-y, in the companion only); client project with decoys.
  function world() {
    const configDir = configDirectory()
    const companion = companionRepository([], { branchFormat: null })
    writeWorkItem(companion, { id: 'FEAT-1', relations: { branch: 'feat/FEAT-1-x' } })
    writeWorkItem(companion, { id: 'FEAT-2', relations: { branch: 'feat/FEAT-2-y' } })
    commitAll(companion)
    git(companion, 'branch', 'feat/FEAT-2-y')
    const project = clientWithDecoys()
    const date = isoDaysAgo(20)
    branchAt(project, 'feat/FEAT-1-x', date)
    writeRegistry(configDir, { 'github.com/client/app': companion })
    return { companion, project, configDir, date }
  }

  it('arrêt et « branche introuvable » jugés sur les refs du dépôt du projet, aucun fichier suivi modifié [FEAT-89 AC-20]', () => {
    const { companion, project, configDir, date } = world()
    const status = (directory) => git(directory, 'status', '--porcelain', '--untracked-files=all')
    const before = { companion: status(companion), project: status(project) }
    const result = inClient(project, configDir, 'list', '--problems', '--json')
    assert.equal(result.status, 0, result.output)
    const stale = byId(JSON.parse(result.stdout).stale)
    assert.deepEqual(stale['FEAT-1'], { lastCommitAt: date, stale: true })
    assert.deepEqual(stale['FEAT-2'], { code: 'branch-not-found' })
    assert.deepEqual({ companion: status(companion), project: status(project) }, before)
  })
})

describe('atelier list --problems: a warning alone is not an inconsistency', () => {
  it('staleDays invalide sans incohérence : « Aucune incohérence trouvée. » sur la sortie standard, l’avertissement sur la sortie d’erreur, code 0 [FEAT-89 AC-2, AC-12]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-1', status: 'draft' })
    commitAll(directory)
    writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', staleDays: 0 }))
    const result = run(directory, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    assert.match(result.stdout, /Aucune incohérence trouvée\./, result.output)
    assert.doesNotMatch(result.stdout, /staleDays/, result.output)
    assert.match(result.stderr, /staleDays/, result.output)
  })

  it('texte : une branche introuvable n’est pas rangée sous le titre des chantiers à l’arrêt [FEAT-89 AC-10]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-3', relations: { branch: 'feat/FEAT-3-supprimee' } })
    commitAll(directory)
    const result = run(directory, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    assert.match(result.stdout, /branche introuvable/i, result.output)
    assert.doesNotMatch(result.stdout, /arrêt/i, result.output)
  })
})
