import assert from 'node:assert/strict'
import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { git, headOf, makeRepository, temporaryDirectory } from './helpers.mjs'

describe('shared test utilities', () => {
  it('a temporary directory is already resolved and equals the top level git reports [TEC-72 AC-3]', () => {
    const directory = temporaryDirectory('atelier-tec72-')
    assert.equal(directory, realpathSync.native(directory))
    git(directory, 'init', '-q')
    assert.equal(path.resolve(git(directory, 'rev-parse', '--show-toplevel').trim()), directory)
  })

  it('copies of a template repository start clean on the same HEAD and stay independent [TEC-75 AC-4]', () => {
    const first = makeRepository('trunk')
    const second = makeRepository('trunk')
    for (const directory of [first, second]) assert.equal(git(directory, 'status', '--porcelain'), '')
    assert.equal(headOf(first), headOf(second))

    const state = (directory) => ({
      head: headOf(directory),
      branches: git(directory, 'branch', '--list'),
      index: git(directory, 'ls-files', '--stage'),
      config: git(directory, 'config', '--local', '--list'),
      exclude: readFileSync(path.join(directory, '.git', 'info', 'exclude'), 'utf8'),
    })
    const before = state(second)

    writeFileSync(path.join(first, 'a.txt'), 'a\n')
    git(first, 'add', 'a.txt')
    git(first, 'commit', '-q', '-m', 'feat: a')
    git(first, 'switch', '-q', '-c', 'other')
    writeFileSync(path.join(first, 'b.txt'), 'b\n')
    git(first, 'add', 'b.txt')
    git(first, 'config', 'local.marker', 'x')
    writeFileSync(path.join(first, '.git', 'info', 'exclude'), '*.tmp\n', { flag: 'a' })

    assert.deepEqual(state(second), before)
    assert.equal(git(second, 'status', '--porcelain'), '')
    assert.notEqual(headOf(first), headOf(second))
    assert.equal(headOf(makeRepository('trunk')), headOf(second))
  })
})
