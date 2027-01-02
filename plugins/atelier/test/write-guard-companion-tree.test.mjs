import assert from 'node:assert/strict'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { workItemDirectoryOf } from './helpers.mjs'
import { clientWithCompanionInside, hookIn } from './helpers-companion.mjs'
import { pointTo } from './helpers.mjs'
import { inClient, worktreeOf } from './helpers-companion.mjs'

// The write guard with a companion inside the project's tree (FEAT-111): the files of the companion follow
// the rules of the atelier root, as for a companion next to the project, and the rest of `.atelier/` stays
// the local state of atelier.

const SPEC_BODY = '## 1. Contexte\nTexte d’origine.\n\n## Amendements\n- 2026-12-01 : première entrée\n'
const PLACES = ['.atelier/companion', 'notes/companion']

// The project and its companion at `relativePath`, holding FEAT-1 signed in TDD (tests not written yet).
function treeClient(relativePath = '.atelier/companion', point = 'FEAT-1') {
  return clientWithCompanionInside({ relativePath, items: [{ id: 'FEAT-1', tdd: 'yes', body: SPEC_BODY }], point })
}

// The decision of the write guard for `toolName` on `filePath` (tool input completed by `toolInput`).
function guard({ project, configDir }, toolName, filePath, toolInput = { content: 'x' }) {
  const run = hookIn(project, configDir, 'hook-guard', { cwd: project, tool_name: toolName, tool_input: { file_path: filePath, ...toolInput } })
  assert.equal(run.status, 0, run.stderr)
  const output = run.stdout.trim() === '' ? null : JSON.parse(run.stdout).hookSpecificOutput
  return { allowed: output?.permissionDecision !== 'deny', reason: output?.permissionDecisionReason ?? '' }
}

describe('the write guard in a companion inside the project', () => {
  it('protège la spec signée du compagnon : réécriture et modification sans entrée refusées, entrée d’amendement acceptée [FEAT-111 AC-5]', () => {
    for (const place of PLACES) {
      const setup = treeClient(place)
      const spec = join(workItemDirectoryOf(setup.companion, 'FEAT-1'), 'spec.md')
      const write = guard(setup, 'Write', spec, { content: 'réécrite' })
      assert.equal(write.allowed, false, `${place} : réécriture`)
      assert.match(write.reason, /brouillon/, place)
      const edit = guard(setup, 'Edit', spec, { old_string: 'Texte d’origine.', new_string: 'Texte changé.' })
      assert.equal(edit.allowed, false, `${place} : modification sans entrée`)
      assert.match(edit.reason, /Amendements/, place)
      const amended = guard(setup, 'Edit', spec, {
        old_string: 'Texte d’origine.\n\n## Amendements\n- 2026-12-01 : première entrée\n',
        new_string: 'Texte changé.\n\n## Amendements\n- 2026-12-01 : première entrée\n- 2026-12-02 : contexte précisé\n',
      })
      assert.equal(amended.allowed, true, `${place} : ${amended.reason}`)
    }
  })

  it('laisse écrire plan.md et decisions.md du chantier, même en phase tests d’abord [FEAT-111 AC-5]', () => {
    for (const place of PLACES) {
      const setup = treeClient(place)
      const directory = workItemDirectoryOf(setup.companion, 'FEAT-1')
      for (const name of ['plan.md', 'decisions.md']) {
        const decision = guard(setup, 'Write', join(directory, name))
        assert.equal(decision.allowed, true, `${place}/${name} : ${decision.reason}`)
      }
    }
  })

  it('refuse de modifier la configuration du compagnon comme état d’atelier [FEAT-111 AC-5]', () => {
    for (const place of PLACES) {
      const setup = treeClient(place)
      const decision = guard(setup, 'Edit', join(setup.companion, '.claude', 'atelier.json'), { old_string: '{', new_string: '{ ' })
      assert.equal(decision.allowed, false, place)
      assert.match(decision.reason, /état d’atelier/, place)
    }
  })

  it('refuse l’état local du projet et un dossier voisin du compagnon dans .atelier/ [FEAT-111 AC-5]', () => {
    const setup = treeClient()
    for (const file of ['.atelier/bypass.json', '.atelier/gate.json', '.atelier/companion-old/notes.md', '.atelier/notes.md']) {
      const decision = guard(setup, 'Write', join(setup.project, ...file.split('/')))
      assert.equal(decision.allowed, false, file)
      assert.match(decision.reason, /état d’atelier/, file)
    }
  })

  it('refuse le code du projet sans chantier actif ou avec un chantier en brouillon, l’accepte pour un chantier signé sans TDD [FEAT-111 AC-5]', () => {
    for (const place of PLACES) {
      const idle = treeClient(place, null)
      const refused = guard(idle, 'Write', join(idle.project, 'src', 'app.js'))
      assert.equal(refused.allowed, false, `${place} : sans chantier actif`)
      assert.doesNotMatch(refused.reason, /état d’atelier/, place)
      assert.match(refused.reason, /Aucun chantier actif/, place)
      const draft = clientWithCompanionInside({ relativePath: place, items: [{ id: 'FEAT-2', status: 'draft' }], point: 'FEAT-2' })
      const unsigned = guard(draft, 'Write', join(draft.project, 'src', 'app.js'))
      assert.equal(unsigned.allowed, false, `${place} : chantier en brouillon`)
      assert.match(unsigned.reason, /n’est pas signée/, place)
      const active = clientWithCompanionInside({ relativePath: place, items: [{ id: 'TEC-3', tdd: 'no' }], point: 'TEC-3' })
      const allowed = guard(active, 'Write', join(active.project, 'src', 'app.js'))
      assert.equal(allowed.allowed, true, `${place} : ${allowed.reason}`)
    }
  })
})

describe('the write guard in a linked worktree, with the companion inside the main copy', () => {
  it('protège la spec signée du compagnon depuis le worktree comme depuis la copie principale [FEAT-111 AC-8]', () => {
    const main = treeClient()
    const worktree = worktreeOf(main.project)
    pointTo(worktree, 'FEAT-1')
    const setup = { ...main, project: worktree }
    assert.equal(inClient(worktree, main.configDir, 'companion', 'setup').status, 0)
    const spec = join(workItemDirectoryOf(main.companion, 'FEAT-1'), 'spec.md')
    const write = guard(setup, 'Write', spec, { content: 'réécrite' })
    assert.equal(write.allowed, false, 'réécriture')
    assert.match(write.reason, /brouillon/)
    const edit = guard(setup, 'Edit', spec, { old_string: 'Texte d’origine.', new_string: 'Texte changé.' })
    assert.equal(edit.allowed, false, 'modification sans entrée')
    assert.match(edit.reason, /Amendements/)
    const amended = guard(setup, 'Edit', spec, {
      old_string: 'Texte d’origine.\n\n## Amendements\n- 2026-12-01 : première entrée\n',
      new_string: 'Texte changé.\n\n## Amendements\n- 2026-12-01 : première entrée\n- 2026-12-02 : contexte précisé\n',
    })
    assert.equal(amended.allowed, true, amended.reason)
    const code = guard(setup, 'Write', join(worktree, 'src', 'app.js'))
    assert.equal(code.allowed, false, 'code en phase tests d’abord')
  })
})
