import assert from 'node:assert/strict'
import { realpathSync } from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { git, temporaryDirectory } from './helpers.mjs'

describe('shared test utilities', () => {
  it('a temporary directory is already resolved and equals the top level git reports [TEC-72 AC-3]', () => {
    const directory = temporaryDirectory('atelier-tec72-')
    assert.equal(directory, realpathSync.native(directory))
    git(directory, 'init', '-q')
    assert.equal(path.resolve(git(directory, 'rev-parse', '--show-toplevel').trim()), directory)
  })
})
