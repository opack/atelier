import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { decideStop } from '../lib/stop-hook.mjs'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { signedWorkItem, draftWorkItem, implementingWorkItem, signedTec, git } from './helpers.mjs'
import { join } from 'node:path'
import { writeFileSync } from 'node:fs'
import { workItemDirectoryOf } from './helpers.mjs'
import { clientWithCompanionInside, commitInCompanion, hookIn, PLACES } from './helpers-companion.mjs'

describe('stop hook', () => {
  const checksConfig = { ...DEFAULT_CONFIG, checks: [{ name: 'tests', command: 'npm test' }] }
  const failure = { check: checksConfig.checks[0], output: '1 failing' }

  function stop(overrides) {
    let checksRun = 0
    const { runChecksResult = null, ...rest } = overrides
    const decision = decideStop({
      config: checksConfig,
      workItem: signedTec,
      bypass: null,
      changedFiles: ['src/app.ts'],
      changedTests: [],
      tree: 'tree-1',
      state: {},
      runChecks: () => { checksRun += 1; return runChecksResult },
      ...rest,
    })
    return { ...decision, checksRun }
  }

  it('runs nothing while writing tests', () => {
    const decision = stop({ workItem: signedWorkItem, runChecksResult: failure })
    assert.equal(decision.block, false)
    assert.equal(decision.checksRun, 0)
  })

  it('blocks when frozen tests were modified', () => {
    const decision = stop({ workItem: implementingWorkItem, changedTests: ['src/budget.test.ts'] })
    assert.equal(decision.block, true)
    assert.match(decision.message, /git checkout abc1234/)
  })

  it('for a change brought by a merge of the default branch, advises reopening the tests rather than restoring them [FIX-32 AC-7]', () => {
    const decision = stop({ workItem: implementingWorkItem, changedTests: ['src/budget.test.ts'] })
    assert.equal(decision.block, true)
    assert.match(decision.message, /fusion[^.]*\/atelier:write-tests/)
  })

  it('reports code changed without a signed chantier once per working tree', () => {
    const first = stop({ workItem: draftWorkItem })
    assert.equal(first.block, true)
    assert.match(first.message, /sans chantier signé/)
    assert.equal(stop({ workItem: draftWorkItem, state: first.state }).block, false)
    assert.equal(stop({ workItem: draftWorkItem, state: first.state, tree: 'tree-2' }).block, true)
    assert.equal(stop({ workItem: draftWorkItem, bypass: { reason: 'x' } }).block, false)
  })

  it('ignores free paths, chantier documents and atelier state', () => {
    const decision = stop({ changedFiles: ['README.md', 'docs/decisions/0001.md', '.atelier/gate.json'], runChecksResult: failure })
    assert.equal(decision.block, false)
    assert.equal(decision.checksRun, 0)
  })

  it('ignores the documents of a chantier folder declared out of docs/ (OD1) [TEC-39 AC-1]', () => {
    const config = { ...checksConfig, workItemsDir: 'suivi/items' }
    const decision = stop({ config, changedFiles: ['suivi/items/TEC-5-x/spec.md'], runChecksResult: failure })
    assert.equal(decision.block, false)
    assert.equal(decision.checksRun, 0)
  })

  it('keeps the agent working while a check fails, and skips a tree already green', () => {
    assert.equal(stop({ runChecksResult: failure }).block, true)
    const green = stop({})
    assert.equal(green.block, false)
    assert.equal(green.state.lastGreen, 'tree-1')
    assert.equal(stop({ state: green.state, runChecksResult: failure }).checksRun, 0)
  })

  it('lets a stuck agent stop and tells the user, but keeps a progressing agent working', () => {
    const first = stop({ runChecksResult: failure })
    const stuck = stop({ state: first.state, runChecksResult: failure })
    assert.equal(stuck.block, false)
    assert.match(stuck.message, /sans parvenir/)
    assert.match(stuck.message, /1 failing/)
    assert.equal(stuck.checksRun, 0, 'a tree known to fail is not checked again')
    const later = stop({ state: stuck.state, runChecksResult: failure })
    assert.equal(later.block, false)
    assert.equal(later.message, undefined, 'the user is told once')
    assert.equal(later.checksRun, 0)
    assert.equal(stop({ state: first.state, tree: 'tree-2', runChecksResult: failure }).block, true)
  })
})

describe('the files of a companion inside the project are not code', () => {
  it('le hook d’arrêt ne signale pas un fichier du compagnon modifié puis commité, mais signale le code [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const { configDir, companion, project } = clientWithCompanionInside({ relativePath: place })
      commitInCompanion(companion)
      writeFileSync(join(workItemDirectoryOf(companion, 'FEAT-1'), 'plan.md'), '# Plan\n')
      const quiet = hookIn(project, configDir, 'hook-gate')
      assert.equal(quiet.status, 0, `${place} : ${quiet.stderr}`)
      assert.equal(quiet.stdout.trim(), '', place)
      writeFileSync(join(project, 'app.js'), 'x\n')
      const code = hookIn(project, configDir, 'hook-gate')
      assert.equal(code.status, 2, `${place} : ${code.stdout}`)
      assert.match(code.stderr, /app\.js/, place)
      assert.ok(!code.stderr.includes('companion'), `${place} : ${code.stderr}`)
    }
  })

})
