import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, specData, specFileText } from './helpers.mjs'
import { adrRepository, adrRoot, adrText, changedPaths, proposedFolder } from './helpers-adr.mjs'

// `atelier adr accept NNNN` requires the trace of a `spec-critic` pass in ADR mode on that ADR (its
// number in `adrs_reviewed`, written by `atelier record-review spec-critic --adr NNNN`), even under a
// bypass; `--check`, run by the skill before the review, does not (FEAT-109).

const decisionsPath = 'docs/work-items/FEAT-20-x/decisions.md'

// Asserts that `atelier adr accept <number>` is refused with code 2, nothing written (no path
// changed, spec of FEAT-20 untouched, ADR still proposed), and that the message names spec-critic
// in ADR mode and /atelier:adr.
function assertAcceptRefused(directory, label, number = '0014') {
  const before = changedPaths(directory)
  const spec = specFileText(directory, 'FEAT-20')
  const { status, output } = atelierRun(directory, 'adr', 'accept', number)
  assert.equal(status, 2, `${label} : code 2 attendu\n${output}`)
  assert.match(output, /spec-critic/, `${label} : le message nomme spec-critic\n${output}`)
  assert.match(output, /mode ADR/, `${label} : le message nomme le mode ADR\n${output}`)
  assert.match(output, /\/atelier:adr\b/, `${label} : le message nomme /atelier:adr\n${output}`)
  assert.deepEqual(changedPaths(directory), before, `${label} : rien écrit`)
  assert.equal(specFileText(directory, 'FEAT-20'), spec, `${label} : spec inchangée`)
  assert.equal(existsSync(join(directory, adrRoot, `${number}-nouvelle.md`)), false, `${label} : ADR non déplacé`)
  assert.equal(existsSync(join(directory, decisionsPath)), false, `${label} : aucune trace d'acceptation`)
}

describe('atelier adr accept : trace de relecture de l’ADR exigée', () => {
  it('refuse un ADR proposé sans trace de relecture, sans rien écrire, en nommant spec-critic en mode ADR et /atelier:adr [FEAT-109 AC-15]', () => {
    assertAcceptRefused(adrRepository({ proposed: { '0014-nouvelle.md': adrText('0014') } }), 'sans trace')
  })

  it('refuse un ADR dont seul un autre ADR a été relu [FEAT-109 AC-15]', () => {
    const directory = adrRepository({ proposed: { '0014-nouvelle.md': adrText('0014'), '0015-autre.md': adrText('0015') } })
    atelierOk(directory, 'record-review', 'spec-critic', '--adr', '0015')
    assertAcceptRefused(directory, 'autre ADR relu')
  })

  it('accepte un ADR relu, au milieu d’autres numéros relus [FEAT-109 AC-15]', () => {
    const directory = adrRepository({ proposed: { '0014-nouvelle.md': adrText('0014'), '0015-autre.md': adrText('0015'), '0016-troisieme.md': adrText('0016') } })
    for (const number of ['0015', '0014', '0016']) atelierOk(directory, 'record-review', 'spec-critic', '--adr', number)
    atelierOk(directory, 'adr', 'accept', '0014')
    assert.ok(existsSync(join(directory, adrRoot, '0014-nouvelle.md')), 'ADR accepté')
    assert.equal(existsSync(join(directory, proposedFolder, '0014-nouvelle.md')), false, 'ADR quitte le dossier du chantier')
  })

  it('n’exige pas la trace avec --check, qui précède la relecture, et ne l’écrit pas [FEAT-109 AC-15]', () => {
    const directory = adrRepository({ proposed: { '0014-nouvelle.md': adrText('0014') } })
    const before = changedPaths(directory)
    atelierOk(directory, 'adr', 'accept', '0014', '--check')
    assert.deepEqual(changedPaths(directory), before, 'rien écrit')
    assert.equal(specData(directory, 'FEAT-20').adrs_reviewed, undefined, 'aucune trace écrite')
  })

  it('refuse de même sous débrayage actif, et accepte une fois la relecture enregistrée [FEAT-109 AC-16]', () => {
    const directory = adrRepository({ proposed: { '0014-nouvelle.md': adrText('0014') } })
    atelierOk(directory, 'bypass', 'on', 'urgence de production')
    assertAcceptRefused(directory, 'débrayage actif')
    atelierOk(directory, 'record-review', 'spec-critic', '--adr', '0014')
    atelierOk(directory, 'adr', 'accept', '0014')
    assert.ok(existsSync(join(directory, adrRoot, '0014-nouvelle.md')), 'ADR accepté')
  })
})
