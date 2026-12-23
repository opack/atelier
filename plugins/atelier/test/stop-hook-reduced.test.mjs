import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { checksGreenOn, withGreen } from '../lib/checks.mjs'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { decideStop } from '../lib/stop-hook.mjs'
import { signedTec } from './helpers.mjs'

// End of turn with reduced commands: decideStop chooses, check by check, the command to run
// (reduced or full) and the list of code files given to the reduced ones; the runner it receives
// gets that plan, in the order of the configuration, and returns the first failure or null.
describe('stop hook with reduced commands', () => {
  const tests = { name: 'tests', command: 'npm test', reducedCommand: 'node affected.mjs' }
  const lint = { name: 'lint', command: 'npm run lint' }
  const fullTests = { name: 'tests', command: 'npm test' }
  const configOf = (...checks) => ({ ...DEFAULT_CONFIG, checks })

  // Runs decideStop with a fake runner and a fake git diff that record their calls.
  function stop(overrides) {
    const runs = []
    const diffs = []
    const { runChecksResult = null, codeFilesSinceResult = ['src/app.mjs'], ...rest } = overrides
    const decision = decideStop({
      config: configOf(tests, lint),
      workItem: signedTec,
      bypass: null,
      changedFiles: ['src/app.mjs'],
      changedTests: [],
      tree: 'tree-2',
      state: {},
      codeFilesSince: (base) => { diffs.push(base); return codeFilesSinceResult },
      runChecks: (plan, changed) => { runs.push({ plan, changed }); return runChecksResult },
      ...rest,
    })
    return { ...decision, runs, diffs }
  }
  const levels = (run) => run.plan.map((entry) => [entry.check.name, entry.level, entry.command])

  it('runs the full command of a check without a reduced command, and records a full pass, without any diff [FEAT-98 AC-2]', () => {
    const decision = stop({ config: configOf(fullTests, lint), state: { lastGreen: 'tree-0', lastAnyGreen: 'tree-1' } })
    assert.equal(decision.block, false)
    assert.equal(decision.runs.length, 1)
    assert.deepEqual(levels(decision.runs[0]), [['tests', 'full', 'npm test'], ['lint', 'full', 'npm run lint']])
    assert.deepEqual(decision.diffs, [], 'no git diff without a reduced command')
    assert.equal(decision.state.lastGreen, 'tree-2')
    assert.equal(decision.state.lastAnyGreen, 'tree-2')
  })

  it('runs each check at its own level, in the order of the configuration, with the code files changed since the last green [FEAT-98 AC-3]', () => {
    const decision = stop({ config: configOf(lint, tests), state: { lastGreen: 'tree-0', lastAnyGreen: 'tree-1' } })
    assert.deepEqual(decision.diffs, ['tree-1'])
    assert.equal(decision.runs.length, 1)
    assert.deepEqual(levels(decision.runs[0]), [['lint', 'full', 'npm run lint'], ['tests', 'reduced', 'node affected.mjs']])
    assert.deepEqual(decision.runs[0].changed, ['src/app.mjs'])
  })

  it('records a pass with at least one reduced command as green at any level only [FEAT-98 AC-3]', () => {
    const decision = stop({ state: { lastGreen: 'tree-0', lastAnyGreen: 'tree-1' } })
    assert.equal(decision.block, false)
    assert.equal(decision.state.lastAnyGreen, 'tree-2')
    assert.equal(decision.state.lastGreen, 'tree-0')
  })

  it('blocks on the first failure returned by the runner, naming that check [FEAT-98 AC-3]', () => {
    const failure = { check: lint, command: 'npm run lint', output: 'lint failed' }
    const decision = stop({ state: { lastAnyGreen: 'tree-1' }, runChecksResult: failure })
    assert.equal(decision.block, true)
    assert.match(decision.message, /« lint »/)
    assert.match(decision.message, /lint failed/)
    assert.equal(decision.state.lastAnyGreen, 'tree-1', 'a failure records no green')
  })

  it('runs no check when no code file differs from the last green, and records it as green at any level only [FEAT-98 AC-5]', () => {
    for (const changedSinceGreen of [[], ['README.md', 'docs/work-items/FEAT-1-x/spec.md', '.atelier/gate.json']]) {
      const decision = stop({ state: { lastGreen: 'tree-0', lastAnyGreen: 'tree-1' }, codeFilesSinceResult: changedSinceGreen })
      assert.equal(decision.block, false)
      assert.deepEqual(decision.runs, [], `no check run for ${JSON.stringify(changedSinceGreen)}`)
      assert.equal(decision.state.lastAnyGreen, 'tree-2')
      assert.equal(decision.state.lastGreen, 'tree-0')
    }
  })

  it('without a reduced command, runs the full commands even when no code file differs from the last green [FEAT-98 AC-5]', () => {
    const state = { lastGreen: 'tree-0', lastAnyGreen: 'tree-1' }
    const decision = stop({ config: configOf(fullTests, lint), state, codeFilesSinceResult: [] })
    assert.equal(decision.runs.length, 1)
    assert.deepEqual(levels(decision.runs[0]), [['tests', 'full', 'npm test'], ['lint', 'full', 'npm run lint']])
    const sameTree = stop({ config: configOf(fullTests, lint), state: { lastGreen: 'tree-0', lastAnyGreen: 'tree-2' } })
    assert.equal(sameTree.runs.length, 1, 'a green at any level is not enough without a reduced command')
  })

  it('runs no check again on a tree green at the reduced level [FEAT-98 AC-6]', () => {
    const decision = stop({ state: { lastGreen: 'tree-0', lastAnyGreen: 'tree-2' } })
    assert.equal(decision.block, false)
    assert.deepEqual(decision.runs, [])
    assert.deepEqual(decision.diffs, [])
  })

  it('does not count a green at the reduced level for the commands that run the full checks [FEAT-98 AC-6]', () => {
    const reduced = withGreen({ lastGreen: 'tree-0', lastAnyGreen: 'tree-1' }, 'tree-2', 'reduced')
    assert.equal(checksGreenOn(reduced, 'tree-2'), false)
    const full = withGreen(reduced, 'tree-2', 'full')
    assert.equal(checksGreenOn(full, 'tree-2'), true)
    assert.equal(full.lastAnyGreen, 'tree-2')
  })

  it('runs neither the reduced nor the full commands on a tree green at the full level [FEAT-98 AC-7]', () => {
    for (const state of [{ lastGreen: 'tree-2', lastAnyGreen: 'tree-2' }, { lastGreen: 'tree-2' }]) {
      const decision = stop({ state })
      assert.equal(decision.block, false)
      assert.deepEqual(decision.runs, [], `no check run for ${JSON.stringify(state)}`)
    }
  })

  it('moves only the green at any level on a reduced pass, which becomes the base of the next list [FEAT-98 AC-7]', () => {
    const first = stop({ state: { lastGreen: 'tree-1', lastAnyGreen: 'tree-1', lastBlock: null, reportedAdr: 'adr-1' } })
    assert.equal(first.state.lastAnyGreen, 'tree-2')
    assert.equal(first.state.lastGreen, 'tree-1')
    assert.equal(first.state.reportedAdr, 'adr-1')
    const next = stop({ state: first.state, tree: 'tree-3' })
    assert.deepEqual(next.diffs, ['tree-2'])
    const kept = withGreen({ lastGreen: 'tree-1', lastAnyGreen: 'tree-1', reportedAdr: 'adr-1' }, 'tree-2', 'reduced')
    assert.deepEqual(kept, { lastGreen: 'tree-1', lastAnyGreen: 'tree-2', reportedAdr: 'adr-1' })
  })

  it('blocks on a failing reduced command with the check, the command really run and its output, then lets a stuck agent stop [FEAT-98 AC-9]', () => {
    const failure = { check: tests, command: 'node affected.mjs', output: 'end of the output' }
    const first = stop({ state: { lastAnyGreen: 'tree-1' }, runChecksResult: failure })
    assert.equal(first.block, true)
    assert.match(first.message, /« tests » échoue \(node affected\.mjs\)/)
    assert.doesNotMatch(first.message, /npm test/)
    assert.match(first.message, /end of the output/)
    const stuck = stop({ state: first.state, runChecksResult: failure })
    assert.equal(stuck.block, false)
    assert.match(stuck.message, /sans parvenir/)
    assert.match(stuck.message, /node affected\.mjs/)
    assert.deepEqual(stuck.runs, [], 'a tree known to fail is not checked again')
  })

  it('runs the full command of a check whose reduced command is not a non-empty text [FEAT-98 AC-10]', () => {
    for (const reducedCommand of ['', '   ', 42, null, true, {}, ['node a.mjs']]) {
      const invalid = { name: 'tests', command: 'npm test', reducedCommand }
      const decision = stop({ config: configOf(invalid, { ...lint, reducedCommand: 'eslint-changed' }), state: { lastAnyGreen: 'tree-1' } })
      assert.equal(decision.runs.length, 1)
      assert.deepEqual(levels(decision.runs[0]), [['tests', 'full', 'npm test'], ['lint', 'reduced', 'eslint-changed']], `reducedCommand ${JSON.stringify(reducedCommand)}`)
    }
  })

  it('treats a configuration whose only reduced commands are invalid as one without reduced command [FEAT-98 AC-10]', () => {
    const config = configOf({ name: 'tests', command: 'npm test', reducedCommand: ' ' }, lint)
    const decision = stop({ config, state: { lastGreen: 'tree-0', lastAnyGreen: 'tree-2' } })
    assert.equal(decision.runs.length, 1)
    assert.deepEqual(levels(decision.runs[0]), [['tests', 'full', 'npm test'], ['lint', 'full', 'npm run lint']])
    assert.deepEqual(decision.diffs, [])
    assert.equal(decision.state.lastGreen, 'tree-2')
  })

  it('runs every check at the full level without a readable last green, and records a full pass [FEAT-98 AC-4]', () => {
    for (const [state, codeFilesSinceResult] of [[{ lastGreen: 'tree-0' }, ['src/app.mjs']], [{ lastAnyGreen: 'unknown-tree' }, null]]) {
      const decision = stop({ state, codeFilesSinceResult })
      assert.equal(decision.runs.length, 1)
      assert.deepEqual(levels(decision.runs[0]), [['tests', 'full', 'npm test'], ['lint', 'full', 'npm run lint']], JSON.stringify(state))
      assert.equal(decision.state.lastGreen, 'tree-2')
      assert.equal(decision.state.lastAnyGreen, 'tree-2')
    }
  })

  it('gives the reduced commands only the code files among those changed since the last green [FEAT-98 AC-1]', () => {
    const decision = stop({ state: { lastAnyGreen: 'tree-1' }, codeFilesSinceResult: ['src/app.mjs', 'README.md', 'docs/work-items/FEAT-1-x/spec.md', 'src/old name.mjs'] })
    assert.deepEqual(decision.runs[0].changed, ['src/app.mjs', 'src/old name.mjs'])
  })
})
