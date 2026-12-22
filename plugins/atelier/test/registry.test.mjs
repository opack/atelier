import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { classifyNumberRegistryPush, classifyPendingNumber, readNumberRegistryTip } from '../lib/registry.mjs'

// The registry of the numbers (ADR 0055), not the registry of the companions (ADR 0020): the pure rules of the
// branch `atelier`. Its reads and pushes through git: registry-reserve.test.mjs.

const valid = { 'last-work-item-id': '130\n', 'last-adr-id': '55\n' }

describe('strict reading of the tip of the number registry', () => {
  it('lit une pointe qui ne contient que les deux compteurs, zéro compris [FEAT-125 AC-15]', () => {
    assert.deepEqual(readNumberRegistryTip(valid), { counters: { workItem: 130, adr: 55 }, problem: null })
    assert.deepEqual(readNumberRegistryTip({ 'last-work-item-id': '7\n', 'last-adr-id': '0\n' }).counters, { workItem: 7, adr: 0 })
  })

  it('refuse une pointe dont un fichier manque ou est en trop, en le nommant [FEAT-125 AC-15]', () => {
    const cases = [
      [{ 'last-work-item-id': '130\n' }, 'last-adr-id'],
      [{ 'last-adr-id': '55\n' }, 'last-work-item-id'],
      [{ ...valid, 'notes.txt': 'x\n' }, 'notes.txt'],
    ]
    const problems = cases.map(([files, element]) => {
      const result = readNumberRegistryTip(files)
      assert.equal(result.counters, null, JSON.stringify(files))
      assert.ok(result.problem?.includes(element), `${JSON.stringify(files)} : ${result.problem}`)
      return result.problem
    })
    assert.notEqual(problems[0], problems[1], 'un compteur ou l’autre manquant : deux problèmes différents')
  })

  it('refuse un compteur qui n’est pas un entier décimal sans zéro en tête suivi d’un saut de ligne, en nommant le fichier [FEAT-125 AC-15]', () => {
    const values = ['abc\n', '0130\n', '00\n', '130', '130\n\n', ' 130\n', '130 \n', '+130\n', '-1\n', '1e3\n', '130\r\n', '\n', '']
    for (const value of values) {
      const problems = ['last-work-item-id', 'last-adr-id'].map((name) => {
        const result = readNumberRegistryTip({ ...valid, [name]: value })
        assert.equal(result.counters, null, `${name} = ${JSON.stringify(value)}`)
        assert.ok(result.problem?.includes(name), `${name} = ${JSON.stringify(value)} : ${result.problem}`)
        return result.problem
      })
      assert.notEqual(problems[0], problems[1], `${JSON.stringify(value)} sur un compteur ou sur l’autre : deux problèmes différents`)
    }
  })
})

// The output of `git push --porcelain` (standard output) for the ref of the registry, as git writes it.
function porcelain(flag, summary) {
  return `To /depot/nu.git\n${flag}\t3f2a9c1d0e4b5a6978c1d2e3f4a5b6c7d8e9f0a1:refs/heads/atelier\t${summary}\nDone\n`
}

describe('outcome of the push of a reservation', () => {
  it('recommence quand la branche distante a avancé : refus fetch first, non-fast-forward, ou échec de verrou ou de mise à jour de la ref [FEAT-125 AC-17]', () => {
    const advanced = [
      porcelain('!', '[rejected] (fetch first)'),
      porcelain('!', '[rejected] (non-fast-forward)'),
      porcelain('!', "[remote rejected] (cannot lock ref 'refs/heads/atelier': is at 1111111111111111111111111111111111111111 but expected 2222222222222222222222222222222222222222)"),
      porcelain('!', '[remote rejected] (failed to update ref)'),
    ]
    for (const output of advanced) assert.equal(classifyNumberRegistryPush(output).retry, true, output)
  })

  it('ne recommence pas après une règle de protection ou tout autre échec [FEAT-125 AC-17]', () => {
    const others = [
      porcelain('!', '[remote rejected] (GH006: Protected branch update failed for refs/heads/atelier.)'),
      porcelain('!', '[remote rejected] (pre-receive hook declined)'),
      porcelain('!', '[remote failure] (remote failed to report status)'),
      '', // git stopped before any status (remote unreachable, delay, no identity…)
    ]
    for (const output of others) assert.equal(classifyNumberRegistryPush(output).retry, false, JSON.stringify(output))
  })
})

describe('classification of a pending number', () => {
  it('un numéro en attente ne se compare qu’aux réservations de son compteur : le même numéro pris dans l’autre compteur le laisse sous le compteur sans réservation, une réservation de son compteur est une collision [FEAT-125 AC-19, AC-24]', () => {
    const counters = { workItem: 60, adr: 60 }
    const adr = { id: 'ADR 0056', title: 'Autre' }
    const feat = { id: 'FEAT-56', title: 'Autre' }

    assert.deepEqual(classifyPendingNumber('FEAT-56', counters, [adr]), { status: 'below-counter' })
    assert.deepEqual(classifyPendingNumber('ADR 0056', counters, [feat]), { status: 'below-counter' })
    assert.deepEqual(classifyPendingNumber('FIX-56', counters, [adr, feat]), { status: 'collision', reservation: feat })
  })
})
