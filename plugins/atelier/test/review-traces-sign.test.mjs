import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, commitFiles, commitSpec, completeBodies, git, headOf, makeSlicedRepository, makeWorkItemsRepository, setHeader, specData, specFileText, workItemDirectoryOf, writeReview } from './helpers.mjs'

// `atelier sign` requires the trace of a `spec-critic` pass on the draft (`spec_reviewed_at`,
// written by `atelier record-review spec-critic`), whatever the type, the version of the draft or a
// bypass (FEAT-109).

// Body of a SPIKE that satisfies its required sections.
const spikeBody = '## 1. Question à laquelle répondre\nFaut-il un cache ?\n\n## 2. Pourquoi\nLe choix du stockage en dépend.\n\n## 3. Budget\nUne journée.\n\n## 4. Ce qui compte comme réponse\nLe temps de réponse mesuré.\n'

// A complete draft `id` (TEC-40 by default) checked out on its branch and active; `header` adds
// header fields (the trace among them), `body` replaces the complete body of its type.
function draftRepository({ id = 'TEC-40', header = {}, body } = {}) {
  const branch = `${id.split('-')[0].toLowerCase()}/${id}-x`
  const spec = { id, status: 'draft', tdd: 'no', relations: header, ...(body === undefined ? {} : { body }) }
  return makeWorkItemsRepository({ branches: { [branch]: [spec] }, checkout: branch })
}

// Asserts that `atelier sign` is refused with code 2, the spec left as it was, and that the message
// names the reviewer to run and the skill that runs it.
function assertSignRefused(directory, id, label) {
  const before = specFileText(directory, id)
  const { status, output } = atelierRun(directory, 'sign')
  assert.equal(status, 2, `${label} : code 2 attendu\n${output}`)
  assert.equal(specFileText(directory, id), before, `${label} : spec inchangée`)
  assert.match(output, /spec-critic/, `${label} : le message nomme spec-critic\n${output}`)
  assert.match(output, /\/atelier:sign\b/, `${label} : le message nomme /atelier:sign\n${output}`)
}

describe('atelier sign : trace de relecture de la spec exigée', () => {
  it('refuse une spec complète sans trace de relecture, sans la toucher, en nommant spec-critic et /atelier:sign [FEAT-109 AC-2]', () => {
    assertSignRefused(draftRepository(), 'TEC-40', 'sans trace')
  })

  it('refuse une trace vide comme une trace absente [FEAT-109 AC-2]', () => {
    assertSignRefused(draftRepository({ header: { spec_reviewed_at: '' } }), 'TEC-40', 'trace vide')
  })

  it('signe une spec relue puis retouchée, et garde la trace dans l’en-tête [FEAT-109 AC-3]', () => {
    const directory = draftRepository()
    atelierOk(directory, 'record-review', 'spec-critic')
    const recorded = specData(directory, 'TEC-40').spec_reviewed_at
    assert.ok(recorded, 'trace enregistrée par record-review')
    const specPath = join(workItemDirectoryOf(directory, 'TEC-40'), 'spec.md')
    writeFileSync(specPath, specFileText(directory, 'TEC-40').replace('Faire X.', 'Faire X, puis Y.'))
    commitSpec(directory)
    atelierOk(directory, 'sign')
    const data = specData(directory, 'TEC-40')
    assert.equal(data.status, 'signed')
    assert.equal(data.spec_reviewed_at, recorded, 'trace gardée')
  })

  it('signe avec une trace d’une version antérieure du brouillon, quelle que soit sa date [FEAT-109 AC-3]', () => {
    const directory = draftRepository({ header: { spec_reviewed_at: '2026-01-01' } })
    setHeader(directory, 'TEC-40', { title: 'Essai TEC-40 retouché' })
    atelierOk(directory, 'sign')
    const data = specData(directory, 'TEC-40')
    assert.equal(data.status, 'signed')
    assert.equal(data.spec_reviewed_at, '2026-01-01', 'trace gardée telle quelle')
  })

  it('refuse de même sous débrayage actif, et signe une fois la relecture enregistrée [FEAT-109 AC-16]', () => {
    const directory = draftRepository()
    atelierOk(directory, 'bypass', 'on', 'urgence de production')
    assertSignRefused(directory, 'TEC-40', 'débrayage actif')
    atelierOk(directory, 'record-review', 'spec-critic')
    atelierOk(directory, 'sign')
    assert.equal(specData(directory, 'TEC-40').status, 'signed')
  })

  it('exige la trace pour un SPIKE sans TDD et pour un EPIC sans branche d’intégration [FEAT-109 AC-17]', () => {
    for (const [id, body] of [['SPIKE-40', spikeBody], ['EPIC-40', completeBodies.EPIC]]) {
      const without = draftRepository({ id, body })
      assert.equal(specData(without, id).integration_branch, undefined, `${id} : sans branche d’intégration`)
      assertSignRefused(without, id, `${id} sans trace`)
      const reviewed = draftRepository({ id, body })
      atelierOk(reviewed, 'record-review', 'spec-critic')
      atelierOk(reviewed, 'sign')
      assert.equal(specData(reviewed, id).status, 'signed', `${id} relu : signé`)
    }
  })
})

describe('close-check : aucune trace de relecture exigée', () => {
  it('accepte la clôture d’un chantier signé sans aucune trace de relecture dans l’en-tête [FEAT-109 AC-17]', () => {
    const directory = makeSlicedRepository({ tdd: 'no' })
    commitFiles(directory, { 'src/a.mjs': 'code\n' }, 'feat: a')
    writeReview(directory, 'FEAT-20', ['chantier'])
    git(directory, 'add', '-A')
    git(directory, 'commit', '-q', '-m', 'docs(work-items): [FEAT-20] review')
    setHeader(directory, 'FEAT-20', { slice: 'chantier', last_slice: '3', reviewed_commit: headOf(directory) })
    const data = specData(directory, 'FEAT-20')
    for (const field of ['spec_reviewed_at', 'tests_reviewed_at', 'overfit_checked_at', 'adrs_reviewed']) {
      assert.equal(data[field], undefined, `${field} absent`)
    }
    atelierOk(directory, 'close-check')
  })
})
