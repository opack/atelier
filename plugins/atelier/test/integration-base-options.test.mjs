import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { makeRepository } from './helpers.mjs'
import { atelierWithEnv } from './helpers-companion.mjs'

// `atelier base` (TEC-96): its options. Only `--json`, with `--parent <ID>` or `--no-parent`, exists
// (the contract of the JSON: integration-base.test.mjs); anything else is refused with the usage, code 1.

describe('atelier base --json: options', () => {
  it('sans chantier actif, ni --parent ni --no-parent : refusé, l’usage nomme les deux options [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    const run = atelierWithEnv(directory, {}, 'base', '--json')
    assert.notEqual(run.status, 0)
    assert.match(run.output, /--parent/)
    assert.match(run.output, /--no-parent/)
  })

  it('option inconnue ou argument en trop : refusé, code 1, avec l’usage [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    for (const options of [['--json', '--no-parent', '--bogus'], ['--json', '--no-parent', 'extra'], ['--json', '--parent', 'EPIC-1', 'extra']]) {
      const run = atelierWithEnv(directory, {}, 'base', ...options)
      assert.equal(run.status, 1, `${options.join(' ')}\n${run.output}`)
      assert.match(run.output, /Usage : atelier base --json/, options.join(' '))
    }
  })

  it('sans --json : refusé, code 1, l’usage nomme --json (la forme qui ne rendait que le nom de la branche n’existe plus) [TEC-96 AC-3]', () => {
    const directory = makeRepository('main')
    for (const options of [['--parent', 'EPIC-1'], []]) {
      const run = atelierWithEnv(directory, {}, 'base', ...options)
      assert.equal(run.status, 1, `${options.join(' ')}\n${run.output}`)
      assert.match(run.output, /atelier base --json/, options.join(' '))
      assert.equal(run.stdout, '', options.join(' '))
    }
  })
})
