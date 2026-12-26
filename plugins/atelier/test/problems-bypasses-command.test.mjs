import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { git, makeRepository, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { commitAll, run } from './helpers-overview.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'

// `atelier list --problems`, section `bypasses` (FEAT-89 slice 4), on real repositories: the
// `.atelier/bypass.json` of every worktree of the project repository (`git worktree list`), prunable
// worktrees ignored; in the JSON a worktree is its path relative to the root of the documents
// repository (`.` for the main worktree, `../…` in a companion), in the text its absolute path.

const typesPath = fileURLToPath(new URL('../types/overview.d.ts', import.meta.url))

const AT = '2026-12-01T09:30:00.000Z'

function writeBypass(worktree, bypass) {
  mkdirSync(join(worktree, '.atelier'), { recursive: true })
  writeFileSync(join(worktree, '.atelier', 'bypass.json'), typeof bypass === 'string' ? bypass : JSON.stringify(bypass, null, 2))
}

// A new worktree of `directory` in a fresh temporary directory, on `branch` (created from main when
// `create`), or detached at main when `branch` is null.
function addWorktree(directory, branch, { create = false } = {}) {
  const path = join(temporaryDirectory('atelier-feat89-worktree-'), 'arbre')
  if (branch === null) {
    git(directory, 'worktree', 'add', '-q', '--detach', path, 'main')
  } else if (create) {
    git(directory, 'worktree', 'add', '-q', '-b', branch, path, 'main')
  } else {
    git(directory, 'worktree', 'add', '-q', path, branch)
  }
  return path
}

// Path of `path` relative to `root`, with `/` separators, as the model writes it.
const relativePath = (root, path) => relative(realpathSync(root), realpathSync(path)).split(sep).join('/')

// An absolute path as the text may write it (`/` or `\`, any case on Windows): normalized for comparison.
const normalized = (text) => text.replaceAll('\\', '/').toLowerCase()
const mentions = (line, path) => normalized(line ?? '').includes(normalized(realpathSync(path)))

function problemsOf(directory) {
  const result = run(directory, 'list', '--problems', '--json')
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout)
}

const byWorktree = (bypasses) => Object.fromEntries(bypasses.map(({ worktree, ...rest }) => [worktree, rest]))

const lineWith = (text, fragment) => text.split(/\r?\n/).find((line) => line.includes(fragment))

// A repository on `main` with FEAT-1 signed (branch feat/FEAT-1-a) and FEAT-2 done (branch
// feat/FEAT-2-b), both branches existing; a second worktree on feat/FEAT-1-a.
function bypassWorld() {
  const directory = makeRepository('main')
  writeWorkItem(directory, { id: 'FEAT-1', relations: { branch: 'feat/FEAT-1-a' } })
  writeWorkItem(directory, { id: 'FEAT-2', status: 'done', relations: { branch: 'feat/FEAT-2-b' } })
  commitAll(directory)
  git(directory, 'branch', 'feat/FEAT-2-b')
  const other = addWorktree(directory, 'feat/FEAT-1-a', { create: true })
  return { directory, other }
}

describe('atelier list --problems: bypasses of the worktrees', () => {
  it('JSON depuis le second worktree : les deux débrayages, chemin relatif (. pour le principal), branche, raison, date, branche extraite, chantier ou aucun [FEAT-89 AC-14]', () => {
    const { directory, other } = bypassWorld()
    writeBypass(directory, { branch: 'main', reason: 'urgence en prod', at: AT })
    writeBypass(other, { branch: 'feat/FEAT-1-a', reason: 'correctif rapide', at: AT })
    const bypasses = byWorktree(problemsOf(other).bypasses)
    assert.deepEqual(bypasses, {
      '.': { branch: 'main', reason: 'urgence en prod', at: AT, checkedOut: 'main', workItems: [], forgotten: null },
      [relativePath(directory, other)]: { branch: 'feat/FEAT-1-a', reason: 'correctif rapide', at: AT, checkedOut: 'feat/FEAT-1-a', workItems: ['FEAT-1'], forgotten: null },
    })
    assert.ok(Object.keys(bypasses).every((path) => !/^([a-z]:)?[\\/]/i.test(path)), JSON.stringify(bypasses))
  })

  it('texte : chaque débrayage avec le chemin absolu de son worktree, sa branche, sa raison, sa date et son chantier ou « sans chantier » [FEAT-89 AC-14]', () => {
    const { directory, other } = bypassWorld()
    writeBypass(directory, { branch: 'main', reason: 'urgence en prod', at: AT })
    writeBypass(other, { branch: 'feat/FEAT-1-a', reason: 'correctif rapide', at: AT })
    const result = run(directory, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    assert.match(result.stdout, /débrayage/i, result.stdout)
    const main = lineWith(result.stdout, 'urgence en prod')
    assert.ok(mentions(main, directory), result.stdout)
    assert.match(main, /\bmain\b/, result.stdout)
    assert.match(main, /2026-12-01/, result.stdout)
    assert.match(main, /sans chantier/i, result.stdout)
    const second = lineWith(result.stdout, 'correctif rapide')
    assert.ok(mentions(second, other), result.stdout)
    assert.match(second, /feat\/FEAT-1-a/, result.stdout)
    assert.match(second, /\bFEAT-1\b/, result.stdout)
    assert.doesNotMatch(second, /sans chantier|oubli/i, result.stdout)
  })

  it('branche du débrayage autre que la branche extraite, ou HEAD détaché : signalé avec la branche extraite, « détachée » dans le texte [FEAT-89 AC-14]', () => {
    const { directory } = bypassWorld()
    const detached = addWorktree(directory, null)
    writeBypass(directory, { branch: 'feat/FEAT-1-a', reason: 'raison-quittee', at: AT })
    writeBypass(detached, { branch: 'feat/FEAT-1-a', reason: 'raison-detachee', at: AT })
    const bypasses = byWorktree(problemsOf(directory).bypasses)
    assert.equal(bypasses['.']?.checkedOut, 'main', JSON.stringify(bypasses))
    assert.equal(bypasses['.']?.branch, 'feat/FEAT-1-a')
    assert.equal(bypasses[relativePath(directory, detached)]?.checkedOut, null, JSON.stringify(bypasses))
    const result = run(directory, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    assert.match(lineWith(result.stdout, 'raison-quittee') ?? '', /\bmain\b/, result.stdout)
    assert.match(lineWith(result.stdout, 'raison-detachee') ?? '', /détachée/i, result.stdout)
  })

  it('worktree prunable (dossier disparu) : ignoré, sans erreur [FEAT-89 AC-14]', () => {
    const { directory, other } = bypassWorld()
    writeBypass(other, { branch: 'feat/FEAT-1-a', reason: 'disparu', at: AT })
    rmSync(other, { recursive: true, force: true })
    assert.match(git(directory, 'worktree', 'list', '--porcelain'), /prunable/)
    const result = run(directory, 'list', '--problems', '--json')
    assert.equal(result.status, 0, result.output)
    assert.deepEqual(JSON.parse(result.stdout).bypasses, [])
  })
})

describe('atelier list --problems: forgotten bypasses', () => {
  it('branche disparue : oublié (branch-not-found) ; chantier done : oublié (work-item-closed) ; chantier signé : actif [FEAT-89 AC-15]', () => {
    const { directory, other } = bypassWorld()
    const closed = addWorktree(directory, 'feat/FEAT-2-b')
    writeBypass(directory, { branch: 'feat/FEAT-9-supprimee', reason: 'raison-partie', at: AT })
    writeBypass(other, { branch: 'feat/FEAT-1-a', reason: 'raison-vivante', at: AT })
    writeBypass(closed, { branch: 'feat/FEAT-2-b', reason: 'raison-close', at: AT })
    const bypasses = byWorktree(problemsOf(directory).bypasses)
    assert.equal(bypasses['.']?.forgotten, 'branch-not-found', JSON.stringify(bypasses))
    assert.equal(bypasses[relativePath(directory, other)]?.forgotten, null, JSON.stringify(bypasses))
    assert.equal(bypasses[relativePath(directory, closed)]?.forgotten, 'work-item-closed', JSON.stringify(bypasses))
    assert.deepEqual(bypasses[relativePath(directory, closed)]?.workItems, ['FEAT-2'])
  })

  it('texte : « oublié » sur les débrayages oubliés seulement [FEAT-89 AC-15]', () => {
    const { directory, other } = bypassWorld()
    const closed = addWorktree(directory, 'feat/FEAT-2-b')
    writeBypass(directory, { branch: 'feat/FEAT-9-supprimee', reason: 'raison-partie', at: AT })
    writeBypass(other, { branch: 'feat/FEAT-1-a', reason: 'raison-vivante', at: AT })
    writeBypass(closed, { branch: 'feat/FEAT-2-b', reason: 'raison-close', at: AT })
    const result = run(directory, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    assert.match(lineWith(result.stdout, 'raison-partie') ?? '', /oubli/i, result.stdout)
    assert.match(lineWith(result.stdout, 'raison-close') ?? '', /oubli/i, result.stdout)
    assert.doesNotMatch(lineWith(result.stdout, 'raison-vivante') ?? '', /oubli/i, result.stdout)
  })
})

describe('atelier list --problems: unreadable bypass', () => {
  it('bypass.json invalide dans un worktree : illisible avec son worktree (JSON) et le chemin absolu du fichier (texte), le reste calculé, code 0 [FEAT-89 AC-16]', () => {
    const { directory, other } = bypassWorld()
    writeWorkItem(directory, { id: 'FEAT-3', relations: { branch: 'feat/FEAT-3-supprimee' } })
    commitAll(directory)
    writeBypass(directory, { branch: 'main', reason: 'raison-lisible', at: AT })
    writeBypass(other, '{ "branch": "feat/FEAT-1-a", ')
    const problems = problemsOf(directory)
    const bypasses = byWorktree(problems.bypasses)
    assert.deepEqual(bypasses[relativePath(directory, other)], { code: 'unreadable' }, JSON.stringify(bypasses))
    assert.equal(bypasses['.']?.reason, 'raison-lisible')
    assert.ok(problems.stale.some((problem) => problem.id === 'FEAT-3' && problem.code === 'branch-not-found'), JSON.stringify(problems.stale))
    const result = run(directory, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    const line = result.stdout.split(/\r?\n/).find((text) => mentions(text, join(other, '.atelier', 'bypass.json')))
    assert.match(line ?? '', /illisible/i, result.stdout)
    assert.ok(lineWith(result.stdout, 'raison-lisible'), result.stdout)
  })

  it('JSON auquel manque branch, reason ou at : illisible [FEAT-89 AC-16]', () => {
    const { directory } = bypassWorld()
    for (const bypass of [{ reason: 'r', at: AT }, { branch: 'main', at: AT }, { branch: 'main', reason: 'r' }]) {
      writeBypass(directory, bypass)
      assert.deepEqual(problemsOf(directory).bypasses, [{ worktree: '.', code: 'unreadable' }], JSON.stringify(bypass))
    }
  })
})

describe('atelier list --problems: bypass file that cannot be read', () => {
  it('bypass.json qui est un dossier : illisible avec son worktree, les autres débrayages signalés, code 0, overview aussi [FEAT-89 AC-16]', () => {
    const { directory, other } = bypassWorld()
    writeBypass(directory, { branch: 'main', reason: 'raison-lisible', at: AT })
    mkdirSync(join(other, '.atelier', 'bypass.json'), { recursive: true })
    const bypasses = byWorktree(problemsOf(directory).bypasses)
    assert.deepEqual(bypasses[relativePath(directory, other)], { code: 'unreadable' }, JSON.stringify(bypasses))
    assert.equal(bypasses['.']?.reason, 'raison-lisible')
    const result = run(directory, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    const line = result.stdout.split(/\r?\n/).find((text) => mentions(text, join(other, '.atelier', 'bypass.json')))
    assert.match(line ?? '', /illisible/i, result.stdout)
    const overview = run(directory, 'overview', '--json')
    assert.equal(overview.status, 0, overview.output)
    assert.deepEqual(byWorktree(JSON.parse(overview.stdout).problems.bypasses)[relativePath(directory, other)], { code: 'unreadable' })
  })
})

describe('the bypasses in types/overview.d.ts', () => {
  it('les entrées de bypasses sont déclarées dans BypassProblem [FEAT-89 AC-1]', () => {
    const text = readFileSync(typesPath, 'utf8')
    const declarationOf = (name) => {
      const start = text.search(new RegExp(`^(export\\s+)?(type|interface)\\s+${name}\\b`, 'm'))
      assert.ok(start >= 0, `type ${name} absent de types/overview.d.ts`)
      const rest = text.slice(start + 1)
      const next = rest.search(/^(export\s+)?(type|interface)\s+\w+/m)
      return next >= 0 ? rest.slice(0, next) : rest
    }
    const { directory, other } = bypassWorld()
    writeBypass(directory, { branch: 'main', reason: 'r', at: AT })
    writeBypass(other, 'pas du json')
    const { bypasses } = problemsOf(directory)
    assert.equal(bypasses.length, 2)
    assert.match(declarationOf('ProblemsSection'), /bypasses\s*:\s*BypassProblem\[\]/)
    for (const entry of bypasses) {
      for (const key of Object.keys(entry)) {
        assert.match(declarationOf('BypassProblem'), new RegExp(`(^|[\\s{;,|&(])${key}\\??\\s*:`, 'm'), `clé ${key} non déclarée dans le type BypassProblem`)
      }
    }
    assert.match(declarationOf('BypassProblem'), /'unreadable'/)
    assert.match(declarationOf('BypassProblem'), /'branch-not-found'/)
    assert.match(declarationOf('BypassProblem'), /'work-item-closed'/)
  })
})

describe('atelier list --problems: bypasses in a companion', () => {
  it('débrayages lus dans les worktrees du dépôt du projet, chemin relatif à la racine du compagnon, chantier du compagnon, aucun fichier suivi modifié [FEAT-89 AC-20]', () => {
    const configDir = configDirectory()
    const companion = companionRepository([], { branchFormat: null })
    writeWorkItem(companion, { id: 'FEAT-1', relations: { branch: 'feat/FEAT-1-x' } })
    commitAll(companion)
    const project = clientWithDecoys()
    const second = addWorktree(project, 'feat/FEAT-1-x', { create: true })
    writeRegistry(configDir, { 'github.com/client/app': companion })
    writeBypass(project, { branch: 'main', reason: 'principal du projet', at: AT })
    writeBypass(second, { branch: 'feat/FEAT-1-x', reason: 'second du projet', at: AT })
    writeBypass(companion, { branch: 'main', reason: 'leurre du compagnon', at: AT })
    const status = (directory) => git(directory, 'status', '--porcelain', '--untracked-files=all')
    const before = { companion: status(companion), project: status(project), second: status(second) }
    const result = inClient(second, configDir, 'list', '--problems', '--json')
    assert.equal(result.status, 0, result.output)
    const bypasses = byWorktree(JSON.parse(result.stdout).bypasses)
    assert.deepEqual(bypasses, {
      [relativePath(companion, project)]: { branch: 'main', reason: 'principal du projet', at: AT, checkedOut: 'main', workItems: [], forgotten: null },
      [relativePath(companion, second)]: { branch: 'feat/FEAT-1-x', reason: 'second du projet', at: AT, checkedOut: 'feat/FEAT-1-x', workItems: ['FEAT-1'], forgotten: null },
    })
    assert.ok(Object.keys(bypasses).every((path) => path.startsWith('../')), JSON.stringify(bypasses))
    assert.deepEqual({ companion: status(companion), project: status(project), second: status(second) }, before)
  })
})

describe('atelier list --problems: bypasses of a companion in the text', () => {
  it('texte en compagnon : chaque débrayage avec le chemin absolu de son worktree dans le dépôt du projet [FEAT-89 AC-14, AC-20]', () => {
    const configDir = configDirectory()
    const companion = companionRepository([], { branchFormat: null })
    writeWorkItem(companion, { id: 'FEAT-1', relations: { branch: 'feat/FEAT-1-x' } })
    commitAll(companion)
    const project = clientWithDecoys()
    const second = addWorktree(project, 'feat/FEAT-1-x', { create: true })
    writeRegistry(configDir, { 'github.com/client/app': companion })
    writeBypass(project, { branch: 'main', reason: 'principal du projet', at: AT })
    writeBypass(second, { branch: 'feat/FEAT-1-x', reason: 'second du projet', at: AT })
    const result = inClient(second, configDir, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    assert.ok(mentions(lineWith(result.stdout, 'principal du projet'), project), result.stdout)
    assert.ok(mentions(lineWith(result.stdout, 'second du projet'), second), result.stdout)
  })
})
