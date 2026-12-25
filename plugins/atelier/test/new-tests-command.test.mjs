import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { refreezeTestsEntry, reopenTestsEntry } from '../lib/tdd.mjs'
import { commit, commitFiles, epicPlan, git, headOf, makeRepository, planOf, pointTo, runCli, writeWorkItem } from './helpers.mjs'

// `atelier new-tests --json`: { testsStart: { commit, origin }, tests, wholeFiles } on stdout, code 0;
// when the starting point cannot be established: { error: { reason, message } } on stdout, code not 0.

function newTestsCommand(directory) {
  const result = runCli(directory, ['new-tests', '--json'])
  let json = null
  try {
    json = JSON.parse(result.stdout)
  } catch {
    // Not JSON: the assertions below show the raw output.
  }
  return { status: result.status, json, stderr: `${result.stdout}${result.stderr}` }
}

function started(directory) {
  const result = newTestsCommand(directory)
  assert.equal(result.status, 0, JSON.stringify(result.json) + result.stderr)
  return result.json
}

function refused(directory, reason) {
  const result = newTestsCommand(directory)
  assert.notEqual(result.status, 0, JSON.stringify(result.json) + result.stderr)
  assert.equal(result.json?.error?.reason, reason, JSON.stringify(result.json) + result.stderr)
  assert.ok(result.json.error.message.length > 0)
}

const amendments = (...entries) => `## Amendements\n${entries.map((entry) => `- ${entry}`).join('\n')}\n`

// FEAT-20 (TDD, two slices) on feat/FEAT-20-x started from `from`, with `header` and `body`, committed and pointed to.
function workItemBranch(directory, { from = 'main', header = {}, body = '', branch = 'feat/FEAT-20-x' } = {}) {
  git(directory, 'switch', '-q', '-c', branch, from)
  writeWorkItem(directory, { id: 'FEAT-20', tdd: 'yes', relations: header, body, files: { 'plan.md': planOf([1, 2]) } })
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): [FEAT-20] spec')
  pointTo(directory, 'FEAT-20')
}

// A repository on main with one test file, then FEAT-20's branch with one slice of tests and code.
function withSliceOne() {
  const directory = makeRepository('main')
  commitFiles(directory, { 'test/old.test.mjs': "import { it } from 'node:test'\nit('ancien', () => {})\n" }, 'test: old')
  const mainHead = headOf(directory)
  workItemBranch(directory)
  commitFiles(directory, { 'test/one.test.mjs': "import { it } from 'node:test'\nit('un', () => {})\n" }, 'test(one): [FEAT-20] add failing tests for AC-1')
  const testsCommit = headOf(directory)
  commitFiles(directory, { 'src/one.mjs': 'export const one = 1\n' }, 'feat(one): [FEAT-20] one')
  return { directory, mainHead, testsCommit, sliceEnd: headOf(directory) }
}

// Rewrites FEAT-20's spec with `header` and `body`, and commits it.
function rewriteSpec(directory, { header = {}, body = '' }) {
  writeWorkItem(directory, { id: 'FEAT-20', tdd: 'yes', relations: header, body, files: { 'plan.md': planOf([1, 2]) } })
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): [FEAT-20] spec')
}

describe('point de départ rendu par atelier new-tests', () => {
  it('sans slice_base ni réouverture : le merge-base de HEAD avec la branche par défaut [TEC-95 AC-1]', () => {
    const { directory, mainHead } = withSliceOne()
    assert.deepEqual(started(directory).testsStart, { commit: mainHead, origin: 'merge-base' })
  })

  it('avec slice_base : slice_base [TEC-95 AC-1]', () => {
    const { directory, sliceEnd } = withSliceOne()
    rewriteSpec(directory, { header: { slice: 2, slice_base: sliceEnd } })
    assert.deepEqual(started(directory).testsStart, { commit: sliceEnd, origin: 'slice_base' })
  })

  it('avec une réouverture en cours : le hash « gel quitté », en entier, plutôt que slice_base [TEC-95 AC-1]', () => {
    const { directory, testsCommit, sliceEnd } = withSliceOne()
    const short = git(directory, 'rev-parse', '--short', testsCommit).trim()
    rewriteSpec(directory, { header: { slice: 2, slice_base: sliceEnd }, body: amendments(reopenTestsEntry('2026-12-08', short, 'cas oublié')) })
    assert.deepEqual(started(directory).testsStart, { commit: testsCommit, origin: 'reopening' })
  })

  it('une réouverture suivie d’un regel ne compte plus [TEC-95 AC-1]', () => {
    const { directory, testsCommit, sliceEnd } = withSliceOne()
    const body = amendments(reopenTestsEntry('2026-12-08', testsCommit, 'cas oublié'), refreezeTestsEntry('2026-12-08', sliceEnd))
    rewriteSpec(directory, { header: { slice: 2, slice_base: sliceEnd }, body })
    assert.deepEqual(started(directory).testsStart, { commit: sliceEnd, origin: 'slice_base' })
  })

  it('le merge-base suit une fusion de la branche par défaut dans la branche du chantier [TEC-95 AC-1]', () => {
    const { directory } = withSliceOne()
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, { 'src/later.mjs': 'export const later = 1\n' }, 'feat: later')
    const later = headOf(directory)
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    git(directory, 'merge', '-q', '--no-edit', 'main')
    assert.deepEqual(started(directory).testsStart, { commit: later, origin: 'merge-base' })
  })
})

describe('point de départ impossible à établir', () => {
  it('branche par défaut introuvable : erreur default-branch-unknown, même avec slice_base [TEC-95 AC-1]', () => {
    const directory = makeRepository('trunk')
    workItemBranch(directory, { from: 'trunk' })
    refused(directory, 'default-branch-unknown')
    rewriteSpec(directory, { header: { slice: 2, slice_base: headOf(directory) } })
    refused(directory, 'default-branch-unknown')
  })

  it('slice_base qui n’est plus un ancêtre de HEAD : erreur start-not-ancestor [TEC-95 AC-1]', () => {
    const { directory } = withSliceOne()
    git(directory, 'switch', '-q', '-c', 'ailleurs', 'main')
    commitFiles(directory, { 'src/elsewhere.mjs': 'export const elsewhere = 1\n' }, 'feat: elsewhere')
    const elsewhere = headOf(directory)
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    rewriteSpec(directory, { header: { slice: 2, slice_base: elsewhere } })
    refused(directory, 'start-not-ancestor')
  })

  it('point de départ introuvable (slice_base ou hash « gel quitté » inconnu) : erreur start-missing [TEC-95 AC-1]', () => {
    const { directory, sliceEnd } = withSliceOne()
    rewriteSpec(directory, { header: { slice: 2, slice_base: 'f'.repeat(40) } })
    refused(directory, 'start-missing')
    rewriteSpec(directory, { header: { slice: 2, slice_base: sliceEnd }, body: amendments(reopenTestsEntry('2026-12-08', 'fffffff', 'x')) })
    refused(directory, 'start-missing')
  })

  it('réouverture en cours sans hash « gel quitté » lisible : erreur start-missing, jamais de repli sur slice_base [TEC-95 AC-1]', () => {
    const { directory, sliceEnd } = withSliceOne()
    rewriteSpec(directory, { header: { slice: 2, slice_base: sliceEnd }, body: amendments('2026-12-08 : tests rouverts : raison sans hash') })
    refused(directory, 'start-missing')
    rewriteSpec(directory, { header: { slice: 2, slice_base: sliceEnd }, body: amendments('2026-12-08 : tests rouverts (gel quitté : ) : hash vide') })
    refused(directory, 'start-missing')
  })

  it('hash « gel quitté » qui n’est plus un ancêtre de HEAD : erreur start-not-ancestor [TEC-95 AC-1]', () => {
    const { directory, sliceEnd } = withSliceOne()
    git(directory, 'switch', '-q', '-c', 'ailleurs', 'main')
    commitFiles(directory, { 'src/elsewhere.mjs': 'export const elsewhere = 1\n' }, 'feat: elsewhere')
    const elsewhere = headOf(directory)
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    rewriteSpec(directory, { header: { slice: 2, slice_base: sliceEnd }, body: amendments(reopenTestsEntry('2026-12-08', elsewhere, 'x')) })
    refused(directory, 'start-not-ancestor')
  })

  it('réouverture en tranche 1, sans slice_base : le hash « gel quitté » [TEC-95 AC-1]', () => {
    const { directory, testsCommit } = withSliceOne()
    rewriteSpec(directory, { body: amendments(reopenTestsEntry('2026-12-08', testsCommit, 'cas oublié')) })
    const result = newTestsCommand(directory)
    assert.equal(result.status, 0, result.stderr)
    assert.deepEqual(result.json.testsStart, { commit: testsCommit, origin: 'reopening' })
  })

  it('HEAD sans ancêtre commun avec la branche par défaut : erreur merge-base-missing qui nomme la base [TEC-95 AC-1]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '--orphan', 'feat/FEAT-20-x')
    commitFiles(directory, { '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items' }) }, 'chore: orphan init')
    writeWorkItem(directory, { id: 'FEAT-20', tdd: 'yes', files: { 'plan.md': planOf([1, 2]) } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-20] spec')
    pointTo(directory, 'FEAT-20')
    refused(directory, 'merge-base-missing')
    assert.match(newTestsCommand(directory).json.error.message, /main/)
  })

  it('parent EPIC introuvable : la base retombe sur la branche par défaut, avec un avertissement dans la sortie [TEC-95 AC-1]', () => {
    const { directory, mainHead } = withSliceOne()
    rewriteSpec(directory, { header: { rel_parent: 'EPIC-9' } })
    const output = started(directory)
    assert.deepEqual(output.testsStart, { commit: mainHead, origin: 'merge-base' })
    assert.match(output.warning ?? '', /EPIC-9/)
    assert.equal(started(withSliceOne().directory).warning ?? null, null)
  })
})

describe('point de départ d’un enfant d’EPIC à branche d’intégration', () => {
  const EPIC_BRANCH = 'epic/EPIC-1-x'

  // main, then EPIC-1's integration branch, then FEAT-20 (child of EPIC-1) started from it.
  function childOfIntegration() {
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'origin', directory)
    git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' }, files: epicPlan })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [EPIC-1] spec')
    const epicHead = headOf(directory)
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-20-x', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'FEAT-20', tdd: 'yes', relations: { rel_parent: 'EPIC-1' }, files: { 'plan.md': planOf([1, 2]) } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-20] spec')
    pointTo(directory, 'FEAT-20')
    return { directory, epicHead }
  }

  it('sans slice_base : le merge-base avec la branche d’intégration [TEC-95 AC-1]', () => {
    const { directory, epicHead } = childOfIntegration()
    assert.deepEqual(started(directory).testsStart, { commit: epicHead, origin: 'merge-base' })
  })

  it('branche d’intégration absente : erreur integration-missing [TEC-95 AC-1]', () => {
    const { directory } = childOfIntegration()
    git(directory, 'branch', '-q', '-D', EPIC_BRANCH)
    refused(directory, 'integration-missing')
  })

  it('branche d’intégration divergée de son remote : erreur integration-diverged [TEC-95 AC-1]', () => {
    const { directory, epicHead } = childOfIntegration()
    git(directory, 'switch', '-q', EPIC_BRANCH)
    commitFiles(directory, { 'src/local.mjs': 'export const local = 1\n' }, 'feat: local')
    git(directory, 'switch', '-q', '-c', 'remote-side', epicHead)
    commitFiles(directory, { 'src/remote.mjs': 'export const remote = 1\n' }, 'feat: remote')
    git(directory, 'update-ref', `refs/remotes/origin/${EPIC_BRANCH}`, 'remote-side')
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    refused(directory, 'integration-diverged')
  })
})

describe('point de départ sans ancêtre commun avec la branche par défaut distante (RD27)', () => {
  it('merge-base-missing nomme la base par son nom court (origin/HEAD), jamais par refs/ [TEC-96 AC-2]', () => {
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'origin', directory)
    git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
    git(directory, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main')
    git(directory, 'switch', '-q', '--orphan', 'feat/FEAT-20-x')
    commitFiles(directory, { '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items' }) }, 'chore: init')
    writeWorkItem(directory, { id: 'FEAT-20', tdd: 'yes', files: { 'plan.md': planOf([1, 2]) } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-20] spec')
    pointTo(directory, 'FEAT-20')
    refused(directory, 'merge-base-missing')
    const { message } = newTestsCommand(directory).json.error
    assert.match(message, /origin\/(HEAD|main)/)
    assert.doesNotMatch(message, /refs\//)
  })
})

describe('point de départ d’un chantier anglais', () => {
  it('avec une réouverture en cours écrite en anglais, avec ou sans espace avant les deux-points : son hash plutôt que slice_base [FEAT-62 AC-5]', () => {
    const { directory, testsCommit, sliceEnd } = withSliceOne()
    for (const colon of [' :', ':']) {
      const body = `## Amendments\n- 2026-12-08${colon} tests reopened (previous freeze${colon} ${testsCommit})${colon} missing case\n`
      rewriteSpec(directory, { header: { language: 'en', slice: 2, slice_base: sliceEnd }, body })
      assert.deepEqual(started(directory).testsStart, { commit: testsCommit, origin: 'reopening' }, body)
    }
  })

  it('un hash de réouverture illisible ou inconnu est signalé avec le mot-clé de la langue de la spec, en anglais comme en français [FEAT-62 AC-5]', () => {
    const { directory, sliceEnd } = withSliceOne()
    const languages = [
      [{ language: 'en' }, '## Amendments\n- 2026-12-08 : tests reopened', 'previous freeze'],
      [{}, '## Amendements\n- 2026-12-08 : tests rouverts', 'gel quitté'],
    ]
    for (const [header, reopened, keyword] of languages) {
      for (const hash of ['', 'fffffff']) {
        const body = `${reopened} (${keyword} : ${hash}) : x\n`
        rewriteSpec(directory, { header: { ...header, slice: 2, slice_base: sliceEnd }, body })
        const { json, stderr } = newTestsCommand(directory)
        assert.equal(json?.error?.reason, 'start-missing', body + stderr)
        assert.ok(json.error.message.includes(`« ${keyword} »`), json.error.message)
      }
    }
  })
})
