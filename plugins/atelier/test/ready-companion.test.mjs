import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { causesOf, commit, draftsWithCauses, draftsWithoutCause, git, planNotAccepted, writeWorkItem } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'

// `atelier list --ready` in a project followed by a companion: work items and configuration read in
// the companion, dependencies judged in the committed tree of HEAD of the companion's current
// branch, never on a branch chosen by the default branch of the project or of the companion.

const PLAN = { 'plan.md': '# Plan\n' }

function commitAll(directory, subject = 'docs(work-items): chantiers') {
  git(directory, 'add', '-A')
  commit(directory, subject)
}

// Companion with `main` (FIX-10 draft) and the checked out branch `trunk` (FIX-10 done, committed;
// FIX-11 done on disk only), `wipLimit: 2` in its configuration; client project with decoys.
function world() {
  const configDir = configDirectory()
  const companion = companionRepository([], { branchFormat: null, wipLimit: 2 })
  writeWorkItem(companion, { id: 'FIX-10', status: 'draft' })
  writeWorkItem(companion, { id: 'FIX-11', status: 'signed', files: PLAN })
  writeWorkItem(companion, { id: 'FEAT-3', status: 'draft', relations: { rel_depends_on: 'FIX-10' } })
  writeWorkItem(companion, { id: 'FEAT-4', status: 'draft', relations: { rel_depends_on: 'FIX-11' } })
  writeWorkItem(companion, { id: 'TEC-5', status: 'signed', files: PLAN })
  commitAll(companion)
  git(companion, 'switch', '-q', '-c', 'trunk')
  writeWorkItem(companion, { id: 'FIX-10', status: 'done', relations: { branch: '' } })
  commitAll(companion)
  writeWorkItem(companion, { id: 'FIX-11', status: 'done', relations: { branch: '' }, files: PLAN })
  const project = clientWithDecoys()
  writeRegistry(configDir, { 'github.com/client/app': companion })
  return { companion, project, configDir }
}

describe('atelier list --ready in a companion', () => {
  it('chantiers et configuration du compagnon, dépendances jugées dans l’arbre commité de HEAD de sa branche courante, rien d’écrit [FEAT-86 AC-16]', () => {
    const { companion, project, configDir } = world()
    const status = (directory) => git(directory, 'status', '--porcelain', '--untracked-files=all')
    const before = { companion: status(companion), project: status(project) }

    const run = inClient(project, configDir, 'list', '--ready', '--json')
    assert.equal(run.status, 0, run.output)
    const result = JSON.parse(run.stdout)
    assert.deepEqual(draftsWithoutCause(result).map((item) => item.id), ['FEAT-3'])
    assert.deepEqual(draftsWithCauses(result).map((item) => item.id), ['FEAT-4'])
    assert.deepEqual(causesOf(result, 'FEAT-4'), [{ cause: 'not-in-base', dependency: 'FIX-11', status: 'done', branches: [], uncommitted: true }])
    assert.deepEqual(result.wip, { limit: 2, count: 1, reached: false })
    assert.ok(![...result.ready, ...result.blocked].some((item) => item.id === 'FEAT-9'), 'le leurre du client n’est pas un chantier')

    assert.deepEqual({ companion: status(companion), project: status(project) }, before)
  })

  it('une dépendance done mais pas livrée chez le client est levée [FEAT-146 AC-10]', () => {
    const configDir = configDirectory()
    const companion = companionRepository([], { branchFormat: null })
    writeWorkItem(companion, { id: 'FIX-10', status: 'done', relations: { reviewed_commit: 'a'.repeat(40) } })
    writeWorkItem(companion, { id: 'FEAT-3', relations: { ...planNotAccepted, rel_depends_on: 'FIX-10' } })
    commitAll(companion)
    writeRegistry(configDir, { 'github.com/client/app': companion })

    const run = inClient(clientWithDecoys(), configDir, 'list', '--ready', '--json')
    assert.equal(run.status, 0, run.output)
    const { ready, blocked } = JSON.parse(run.stdout)
    assert.deepEqual(ready.map((item) => item.id), ['FEAT-3'])
    assert.deepEqual(blocked, [])
  })
})
