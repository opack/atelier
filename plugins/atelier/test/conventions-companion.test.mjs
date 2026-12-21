import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { commit, commitFiles, git, pointTo } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { commitInCompanion, onBranch, PLACES } from './helpers-companion.mjs'

// The conventions in a companion (FEAT-52): the commits of the work item checked by `check-commits`
// in the repository of the project (slice 6), and `reserves-id` (slice 2, moved here by RD12).

const KEY = 'github.com/client/app'

// A client repository with decoys (a non-conforming `[FEAT-9]` commit on main) and its companion
// holding FEAT-1, whose configuration declares `commitFormat`; the branch `feature/login` of the
// project starts from main and points at FEAT-1.
function clientOnBranch(commitFormat) {
  const configDir = configDirectory()
  const companion = companionRepository(['FEAT-1'], { commitFormat })
  const project = clientWithDecoys()
  writeRegistry(configDir, { [KEY]: companion })
  git(project, 'switch', '-q', '-c', 'feature/login')
  pointTo(project, 'FEAT-1')
  return { configDir, companion, project }
}

describe('check-commits in a companion', () => {
  it('ne liste que le commit non conforme de la branche, depuis le merge-base avec la base, et sort avec le code 2 [FEAT-52 AC-16]', () => {
    const { configDir, project } = clientOnBranch('<ID>: <description>')
    commitFiles(project, { 'src/b.js': 'b\n' }, 'wip')
    commitFiles(project, { 'src/a.js': 'a\n' }, 'FEAT-1: add a')
    // A decoy: the spec of FEAT-1 lives in the companion, so a file of the project at its relative
    // path does not start the range of the work item.
    commitFiles(project, { 'src/c.js': 'c\n', 'docs/work-items/FEAT-1-x/spec.md': '# Leurre\n' }, 'FEAT-1: add c')
    // The base moves on after the branch left it: its commits are not those of the work item.
    git(project, 'switch', '-q', 'main')
    commit(project, 'chore: suite de main')
    git(project, 'switch', '-q', 'feature/login')
    const run = inClient(project, configDir, 'check-commits')
    assert.equal(run.status, 2, run.output)
    assert.match(run.stderr, /wip/)
    assert.doesNotMatch(run.stderr, /add a|add c|FEAT-9|suite de main|chore: init/)
  })

  it('sort avec le code 0 quand tous les commits de la branche sont conformes [FEAT-52 AC-16]', () => {
    const { configDir, project } = clientOnBranch('<ID>: <description>')
    commitFiles(project, { 'src/a.js': 'a\n' }, 'FEAT-1: add a')
    commitFiles(project, { 'src/c.js': 'c\n' }, 'FEAT-1: add c')
    const run = inClient(project, configDir, 'check-commits')
    assert.equal(run.status, 0, run.output)
  })

  it('sort avec le code 0 quand commitFormat est null [FEAT-52 AC-16]', () => {
    const { configDir, project } = clientOnBranch(null)
    commitFiles(project, { 'src/a.js': 'a\n' }, 'FEAT-1: add a')
    commitFiles(project, { 'src/b.js': 'b\n' }, 'wip')
    const run = inClient(project, configDir, 'check-commits')
    assert.equal(run.status, 0, run.output)
  })
})

describe('reserves-id in a companion', () => {
  it('reserves-id répond oui quels que soient branchFormat et commitFormat [FEAT-52 AC-13]', () => {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1', 'FEAT-2'], { branchFormat: null, commitFormat: null })
    const project = clientWithDecoys()
    writeRegistry(configDir, { [KEY]: companion })
    git(project, 'switch', '-q', '-c', 'feature/login')
    const run = inClient(project, configDir, 'conventions', 'reserves-id', 'FEAT-3')
    assert.equal(run.status, 0, run.output)
    assert.match(run.stdout, /^oui/)
  })
})

describe('the companion mode with a companion inside the project', () => {
  it('check-commits ne juge que les commits du projet depuis la base, jamais ceux du compagnon [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const { configDir, companion, project } = onBranch(place, { commitFormat: '<ID>: <description>' })
      commitFiles(project, { 'src/b.js': 'b\n' }, 'wip')
      commitFiles(project, { 'src/a.js': 'a\n' }, 'FEAT-1: add a')
      commitInCompanion(companion)
      const run = inClient(project, configDir, 'check-commits')
      assert.equal(run.status, 2, `${place} : ${run.output}`)
      assert.match(run.stderr, /wip/, place)
      assert.match(run.stderr, /feat: one/, place)
      assert.doesNotMatch(run.stderr, /add a|decisions|FEAT-9|chore: init/, place)
    }
  })

})
