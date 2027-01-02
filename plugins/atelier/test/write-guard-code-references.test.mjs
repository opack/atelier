import assert from 'node:assert/strict'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { decide, draftWorkItem, implementingWorkItem, signedTec, signedWorkItem } from './helpers.mjs'
import { clientWithCompanionInside, hookIn, inClient } from './helpers-companion.mjs'

// The write guard on the reference files (docs/code-references/ at the atelier root): agents read
// them, only the user writes them, whatever the phase of the work item and even during a bypass.

const REFERENCE = 'docs/code-references/list-open.mjs'

// Refused by the rule of the references: the reason names the user as the only writer, and does not
// offer the bypass, which would change nothing.
function assertReservedToUser(decision, label) {
  assert.equal(decision.allowed, false, label)
  assert.match(decision.reason, /l[’']utilisateur seul\b|\bseul l[’']utilisateur/i, label)
  assert.doesNotMatch(decision.reason, /atelier:off/, label)
}

describe('write guard: reference files of a project', () => {
  it('refuse de créer ou de modifier un fichier de référence, sous-dossiers et README.md compris [FEAT-140 AC-10]', () => {
    for (const relativePath of [REFERENCE, 'docs/code-references/README.md', 'docs/code-references/cli/list-open.mjs']) {
      assertReservedToUser(decide({ relativePath, toolName: 'Write', fileExists: false }), `création : ${relativePath}`)
      for (const toolName of ['Write', 'Edit', 'MultiEdit', 'NotebookEdit']) {
        assertReservedToUser(decide({ relativePath, toolName, fileExists: true }), `${toolName} : ${relativePath}`)
      }
    }
  })

  it('refuse sans chantier actif, à chaque phase d’un chantier et pendant un débrayage [FEAT-140 AC-10]', () => {
    const situations = {
      'sans chantier': { workItem: null },
      'spec en brouillon': { workItem: draftWorkItem },
      'tests d’abord': { workItem: signedWorkItem },
      'tests figés': { workItem: implementingWorkItem },
      'signé sans TDD': { workItem: signedTec },
      'débrayage': { workItem: null, bypass: { reason: 'prod down' } },
    }
    for (const [label, situation] of Object.entries(situations)) {
      assertReservedToUser(decide({ relativePath: REFERENCE, ...situation }), label)
    }
  })

  it('refuse un chemin dont seule la casse diffère quand la configuration ignore la casse [FEAT-140 AC-10]', () => {
    const config = { ...DEFAULT_CONFIG, ignoreCase: true }
    assertReservedToUser(decide({ config, relativePath: 'Docs/Code-References/List-Open.mjs' }))
  })

  it('laisse aux règles ordinaires un dossier voisin ou du même nom ailleurs qu’à la racine [FEAT-140 AC-10]', () => {
    for (const relativePath of ['docs/code-references-old/list-open.mjs', 'docs/code-references.md', 'site/docs/code-references/list-open.mjs']) {
      const decision = decide({ relativePath, workItem: signedTec })
      assert.equal(decision.allowed, true, `${relativePath} : ${decision.reason}`)
    }
  })
})

describe('write guard: reference files with a companion', () => {
  // A client project and its companion, where the signed work item TEC-3 (without TDD) is active unless `point` is null.
  function clientProject({ point = 'TEC-3' } = {}) {
    return clientWithCompanionInside({ items: [{ id: 'TEC-3', tdd: 'no' }], point })
  }

  // The decision of the write guard hook, run in the client project, for the creation of `filePath`.
  function guard({ project, configDir }, filePath) {
    const run = hookIn(project, configDir, 'hook-guard', { cwd: project, tool_name: 'Write', tool_input: { file_path: filePath, content: 'x' } })
    assert.equal(run.status, 0, run.stderr)
    const output = run.stdout.trim() === '' ? null : JSON.parse(run.stdout).hookSpecificOutput
    return { allowed: output?.permissionDecision !== 'deny', reason: output?.permissionDecisionReason ?? '' }
  }

  it('refuse les références du compagnon, sans chantier, avec un chantier signé et pendant un débrayage [FEAT-140 AC-10]', () => {
    const withoutWorkItem = clientProject({ point: null })
    assertReservedToUser(guard(withoutWorkItem, join(withoutWorkItem.companion, REFERENCE)), 'sans chantier')

    const signed = clientProject()
    assertReservedToUser(guard(signed, join(signed.companion, REFERENCE)), 'chantier signé')

    const bypass = inClient(signed.project, signed.configDir, 'bypass', 'on', 'prod down')
    assert.equal(bypass.status, 0, bypass.output)
    assertReservedToUser(guard(signed, join(signed.companion, REFERENCE)), 'débrayage')
  })

  it('traite le même chemin du projet client comme du code : refusé sans chantier, accepté avec un chantier signé [FEAT-140 AC-10]', () => {
    const withoutWorkItem = clientProject({ point: null })
    const refused = guard(withoutWorkItem, join(withoutWorkItem.project, REFERENCE))
    assert.equal(refused.allowed, false)
    assert.match(refused.reason, /atelier:off/, 'motif habituel d’une écriture sans chantier')

    const signed = clientProject()
    const accepted = guard(signed, join(signed.project, REFERENCE))
    assert.equal(accepted.allowed, true, accepted.reason)
  })
})
