import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, describe, it } from 'node:test'
import { runCli } from './helpers.mjs'
import {
  pendingNumbersPath, refsOf, REGISTRY_COUNTERS, registryWorld, setRegistry, traceFile, tracedCommands, writePendingNumbers,
} from './helpers-registry.mjs'

// The usage of `atelier reserve`: an option of the catch-up (`--sync`, `--drop`) is never read as the title of a
// reservation. A usage error consumes no number (spec, « Réserver », step 1). Type and title: registry-reserve.test.mjs.

describe('reserve with an option after the type', () => {
  let bare, clone
  before(() => {
    ({ bare, clone } = registryWorld())
    setRegistry(bare, REGISTRY_COUNTERS)
  })

  for (const reserveArguments of [['FEAT', '--sync'], ['FEAT', '--drop'], ['FEAT', 'Titre', '--sync']]) {
    it(`reserve ${reserveArguments.join(' ')} : erreur d’usage, code 1, sans accès au remote, sans commit, numéros en attente inchangés [FEAT-125 AC-26]`, () => {
      const text = 'FEAT-140\tNoté\n'
      writePendingNumbers(clone, text)
      const refs = { bare: refsOf(bare), clone: refsOf(clone) }
      const trace = traceFile()

      const run = runCli(clone, ['reserve', ...reserveArguments], { GIT_TRACE: trace })

      assert.equal(run.status, 1, run.output)
      assert.equal(run.stdout, '', 'aucun identifiant rendu')
      assert.notEqual(run.stderr.trim(), '', 'le message d’usage est dit')
      assert.deepEqual(['fetch', 'push', 'ls-remote'].flatMap((command) => tracedCommands(trace, command)), [], 'aucun accès au remote')
      assert.deepEqual({ bare: refsOf(bare), clone: refsOf(clone) }, refs, 'aucun commit')
      assert.equal(readFileSync(pendingNumbersPath(clone), 'utf8'), text, 'aucune ligne notée ni retirée')
    })
  }
})
