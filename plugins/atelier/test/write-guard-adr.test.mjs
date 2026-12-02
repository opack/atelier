import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { decide, implementingWorkItem, signedWorkItem } from './helpers.mjs'

// The write guard on ADR files (FEAT-53): the accepted, superseded and rejected ones are written by
// /atelier:adr only; the proposed ones, in the adr/ folder of an open work item, stay free.

const protectedPaths = [
  'docs/adr/0001-chantiers-identifies.md',
  'docs/adr/superseded/0010-noms-fixes.md',
  'docs/work-items/FEAT-12-x/adr/rejected/0014-regle-des-adr.md',
]

const refused = (decision, label) => {
  assert.equal(decision.allowed, false, label)
  assert.match(decision.reason, /\/atelier:adr/, label)
}

describe('write guard: ADR files', () => {
  for (const relativePath of protectedPaths) {
    it(`refuse d'écrire ${relativePath} par Edit, MultiEdit ou Write, existant ou non, en renvoyant à /atelier:adr [FEAT-53 AC-8]`, () => {
      for (const toolName of ['Edit', 'MultiEdit', 'Write']) {
        for (const fileExists of [true, false]) {
          refused(decide({ relativePath, toolName, fileExists }), `${toolName}, fichier existant : ${fileExists}`)
        }
      }
    })
  }

  it("refuse pendant un débrayage, sans chantier actif, en tests d'abord comme tests figés [FEAT-53 AC-8]", () => {
    for (const relativePath of protectedPaths) {
      refused(decide({ relativePath, bypass: { reason: 'prod down' } }), `débrayage : ${relativePath}`)
      refused(decide({ relativePath, workItem: null }), `sans chantier : ${relativePath}`)
      refused(decide({ relativePath, workItem: signedWorkItem }), `tests d'abord : ${relativePath}`)
      refused(decide({ relativePath, workItem: implementingWorkItem }), `tests figés : ${relativePath}`)
    }
  })

  it('lit le dossier des ADR et le dossier des chantiers dans la configuration [FEAT-53 AC-8]', () => {
    const config = { ...DEFAULT_CONFIG, adrDir: 'architecture/decisions', workItemsDir: 'suivi/items' }
    refused(decide({ config, relativePath: 'architecture/decisions/0003-x.md' }), 'dossier des ADR déclaré')
    refused(decide({ config, relativePath: 'architecture/decisions/superseded/0003-x.md' }), 'superseded/ du dossier déclaré')
    refused(decide({ config, relativePath: 'suivi/items/FEAT-12-x/adr/rejected/0014-x.md' }), 'adr/rejected/ du dossier des chantiers déclaré')
    assert.equal(decide({ config, relativePath: 'docs/adr/0003-x.md' }).allowed, true, 'docs/adr n’est plus le dossier des ADR')
  })

  it('refuse un chemin dont seule la casse diffère quand la configuration ignore la casse [FEAT-53 AC-8]', () => {
    const config = { ...DEFAULT_CONFIG, ignoreCase: true }
    refused(decide({ config, relativePath: 'Docs/ADR/0001-chantiers-identifies.md' }), 'dossier des ADR')
    refused(decide({ config, relativePath: 'docs/Work-Items/FEAT-12-x/ADR/Rejected/0014-regle.md' }), 'adr/rejected/')
  })

  it("laisse le dossier adr/ d'un chantier ouvert aux règles ordinaires [FEAT-53 AC-8]", () => {
    const relativePath = 'docs/work-items/FEAT-12-x/adr/0014-regle-des-adr.md'
    for (const toolName of ['Edit', 'MultiEdit', 'Write']) {
      assert.equal(decide({ relativePath, toolName, fileExists: false }).allowed, true, toolName)
    }
    assert.equal(decide({ relativePath, workItem: signedWorkItem }).allowed, true, "tests d'abord")
    const noFreePaths = { ...DEFAULT_CONFIG, freePaths: [] }
    const ordinary = decide({ config: noFreePaths, relativePath, workItem: signedWorkItem })
    assert.equal(ordinary.allowed, false, 'hors chemins libres, la règle des tests d’abord s’applique')
    assert.doesNotMatch(ordinary.reason, /\/atelier:adr/)
  })

  it("laisse aux règles ordinaires les fichiers de ces dossiers qui ne sont pas des ADR [FEAT-53 AC-8]", () => {
    for (const relativePath of ['docs/adr/.gitkeep', 'docs/adr/superseded/.gitkeep', 'docs/work-items/FEAT-12-x/adr/rejected/.gitkeep', 'docs/adr/README.md', 'docs/adr/14-court.md', 'docs/adr/0001-Majuscule.md']) {
      assert.equal(decide({ relativePath, toolName: 'Write' }).allowed, true, relativePath)
    }
  })

  it("laisse passer d'abord la règle des chemins sensibles [FEAT-53 AC-8]", () => {
    const config = { ...DEFAULT_CONFIG, sensitivePaths: ['docs/adr/**'] }
    const decision = decide({ config, relativePath: 'docs/adr/0001-chantiers-identifies.md' })
    assert.equal(decision.allowed, false)
    assert.match(decision.reason, /fichier sensible/)
  })
})
