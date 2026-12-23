import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { decide, implementingWorkItem, signedWorkItem } from './helpers.mjs'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { atelierBin } from './helpers.mjs'
import { adrRepository, adrRoot, adrText } from './helpers-adr.mjs'
import { assertAdrRecipe } from './helpers-adr.mjs'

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

describe('write guard: ADR files, cas limites (OD21)', () => {
  it('refuse un ADR dans un sous-dossier quelconque du dossier des ADR [FEAT-53 AC-8]', () => {
    for (const relativePath of ['docs/adr/archives/0005-x.md', 'docs/adr/superseded/vieux/0003-x.md', 'docs/adr/a/b/c/0007-x.md']) {
      refused(decide({ relativePath, toolName: 'Write' }), relativePath)
    }
  })

  it("refuse à toute profondeur sous adr/rejected/, jamais dans le dossier adr/ du chantier ni ailleurs [FEAT-53 AC-8]", () => {
    refused(decide({ relativePath: 'docs/work-items/FEAT-12-x/adr/rejected/2026/0014-x.md' }), 'sous-dossier de rejected/')
    for (const relativePath of ['docs/work-items/FEAT-12-x/adr/brouillons/0014-x.md', 'docs/work-items/FEAT-12-x/rejected/0014-x.md', 'docs/work-items/adr/rejected/0014-x.md', 'docs/notes/adr/rejected/0014-x.md']) {
      const decision = decide({ relativePath, toolName: 'Write' })
      assert.ok(decision.allowed || !/\/atelier:adr/.test(decision.reason), relativePath)
    }
  })

  it('compare aussi le nom du fichier sans casse quand la configuration ignore la casse, jamais sinon [FEAT-53 AC-8]', () => {
    const config = { ...DEFAULT_CONFIG, ignoreCase: true }
    refused(decide({ config, relativePath: 'docs/adr/0001-Chantiers-Identifies.md' }), 'nom en majuscules')
    refused(decide({ config, relativePath: 'DOCS/ADR/SUPERSEDED/0010-NOMS.MD' }), 'tout en majuscules')
    refused(decide({ config, relativePath: 'docs/work-items/FEAT-12-x/adr/rejected/0014-Regle.md' }), 'rejeté, nom en majuscules')
    assert.equal(decide({ relativePath: 'docs/adr/0001-Majuscule.md', toolName: 'Write' }).allowed, true, 'casse respectée par défaut')
  })

  it('passe avant la règle des tests figés et celle des tests d’abord, même pour un chemin de test [FEAT-53 AC-8]', () => {
    const config = { ...DEFAULT_CONFIG, testPaths: [...DEFAULT_CONFIG.testPaths, 'docs/adr/**'], freePaths: [] }
    refused(decide({ config, relativePath: 'docs/adr/0001-x.md', workItem: implementingWorkItem }), 'tests figés')
    refused(decide({ config, relativePath: 'docs/adr/0001-x.md', workItem: signedWorkItem }), "tests d'abord")
  })

  it('reconnaît un ADR figé dans un chemin absolu ou avec ./ passé au hook [FEAT-53 AC-8]', () => {
    const directory = adrRepository({ main: { [`${adrRoot}/0001-un.md`]: adrText('0001') } })
    for (const filePath of [join(directory, adrRoot, '0001-un.md'), `${directory}/./${adrRoot}/0001-un.md`, `${directory}/docs/./adr/../adr/0001-un.md`, join(directory, adrRoot, 'superseded', '0002-nouveau.md')]) {
      const output = execFileSync(process.execPath, [atelierBin, 'hook-guard'], {
        cwd: directory,
        encoding: 'utf8',
        env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
        input: JSON.stringify({ cwd: directory, tool_name: 'Write', tool_input: { file_path: filePath, content: 'x' } }),
      })
      assert.ok(output.trim(), `${filePath} accepté`)
      assert.match(JSON.parse(output).hookSpecificOutput.permissionDecisionReason, /\/atelier:adr/, filePath)
    }
  })
})

describe('write guard: ADR files, renvoi à la recette de création', () => {
  it("donne la recette pour créer le nouvel ADR, en gardant /atelier:adr et « Remplace : NNNN » [FIX-118 AC-3]", () => {
    for (const relativePath of protectedPaths) {
      const decision = decide({ relativePath, toolName: 'Write' })
      refused(decision, relativePath)
      assertAdrRecipe(decision.reason, relativePath)
      assert.ok(decision.reason.includes('Remplace : NNNN'), `${relativePath} : ${decision.reason}`)
    }
  })
})
