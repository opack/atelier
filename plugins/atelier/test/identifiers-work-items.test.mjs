import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { atelier, atelierBin, atelierRun, commit, decide, git, makeRepository, specText } from './helpers.mjs'
import { pointTo } from './helpers.mjs'

// The folder of the work items (TEC-39): declared by `workItemsDir` in .claude/atelier.json,
// `docs/work-items` when the key is absent; the former key `chantiersDir` is no longer read.

const DECLARED = 'suivi/items'

// A repository whose configuration is `config`, with the given work items written under `folder`
// and committed on main; `checkout` is created from main and left checked out.
function repositoryWith(config, folder, specs, checkout = 'feat/FEAT-12-x') {
  const directory = makeRepository('main')
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify(config))
  for (const spec of specs) {
    const workItemDirectory = join(directory, ...folder.split('/'), `${spec.id}-x`)
    mkdirSync(workItemDirectory, { recursive: true })
    writeFileSync(join(workItemDirectory, 'spec.md'), specText(spec))
  }
  git(directory, 'add', '.')
  commit(directory, 'chore: chantiers')
  if (checkout !== 'main') git(directory, 'switch', '-q', '-c', checkout, 'main')
  if (checkout !== 'main') pointTo(directory, 'FEAT-12')
  return directory
}

// Identifier of the active work item whose spec was found (status names the branch's identifier even
// when no spec matches it, with a null directory).
function activeId(directory) {
  const { workItem } = JSON.parse(atelier(directory, 'status', '--json'))
  return workItem?.directory ? workItem.id : null
}

const samePath = (actual, expected) => assert.equal(realpathSync(actual.trim()), realpathSync(expected))

describe('dossier des chantiers déclaré par workItemsDir', () => {
  it('atelier status trouve le chantier actif dans le dossier déclaré [TEC-39 AC-1]', () => {
    const directory = repositoryWith({ workItemsDir: DECLARED }, DECLARED, [{ id: 'FEAT-12', type: 'FEAT', tdd: 'yes' }])
    const { workItem } = JSON.parse(atelier(directory, 'status', '--json'))
    assert.equal(workItem?.id, 'FEAT-12')
    assert.equal(workItem.title, 'Essai FEAT-12')
    samePath(join(directory, workItem.directory ?? '?'), join(directory, 'suivi', 'items', 'FEAT-12-x'))
  })

  it('sans clé workItemsDir, atelier lit docs/work-items [TEC-39 AC-1]', () => {
    const directory = repositoryWith({}, 'docs/work-items', [{ id: 'FEAT-12', type: 'FEAT', tdd: 'yes' }])
    assert.equal(activeId(directory), 'FEAT-12')
  })

  it('la clé chantiersDir n’est plus lue : seul docs/work-items compte [TEC-39 AC-1]', () => {
    const old = repositoryWith({ 'chantiersDir': 'docs/chantiers' }, 'docs/chantiers', [{ id: 'FEAT-12', type: 'FEAT', tdd: 'yes' }])
    assert.equal(activeId(old), null)
    const migrated = repositoryWith({ 'chantiersDir': 'docs/chantiers' }, 'docs/work-items', [{ id: 'FEAT-12', type: 'FEAT', tdd: 'yes' }])
    assert.equal(activeId(migrated), 'FEAT-12')
  })

  it('atelier next-id compte les chantiers du dossier déclaré [TEC-39 AC-1]', () => {
    const directory = repositoryWith({ workItemsDir: DECLARED }, DECLARED, [{ id: 'FEAT-12', type: 'FEAT', tdd: 'yes' }], 'claude/x')
    assert.equal(atelier(directory, 'next-id', 'FEAT').trim(), 'FEAT-13')
  })

  it('atelier list et atelier path lisent le dossier déclaré [TEC-39 AC-1]', () => {
    const directory = repositoryWith({ workItemsDir: DECLARED }, DECLARED, [{ id: 'FIX-18', type: 'FIX', tdd: 'yes' }], 'claude/x')
    const listed = JSON.parse(atelier(directory, 'list', '--json'))
    assert.deepEqual(listed.map((workItem) => workItem.id), ['FIX-18'])
    samePath(atelier(directory, 'path', 'FIX-18'), join(directory, 'suivi', 'items', 'FIX-18-x'))
  })

  it('les relations lisent le dossier déclaré dans les autres branches [TEC-39 AC-1]', () => {
    const directory = repositoryWith({ workItemsDir: DECLARED }, DECLARED, [], 'main')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-30-x', 'main')
    const elsewhere = join(directory, 'suivi', 'items', 'FEAT-30-x')
    mkdirSync(elsewhere, { recursive: true })
    writeFileSync(join(elsewhere, 'spec.md'), specText({ id: 'FEAT-30', type: 'FEAT', tdd: 'yes' }))
    git(directory, 'add', '.')
    commit(directory, 'docs(work-items): [FEAT-30] spec')
    git(directory, 'switch', '-q', '-c', 'tec/TEC-31-x', 'main')
    const own = join(directory, 'suivi', 'items', 'TEC-31-x')
    mkdirSync(own, { recursive: true })
    writeFileSync(join(own, 'spec.md'), specText({ id: 'TEC-31', status: 'draft', relations: { rel_depends_on: 'FEAT-30' } }))
    const result = atelierRun(directory, 'check-spec', join(own, 'spec.md'))
    assert.doesNotMatch(result.output, /FEAT-30 introuvable|FEAT-30 est introuvable/, result.output)
    assert.match(result.output, /Spec complète/)
  })

  it('la garde des specs s’applique aux specs du dossier déclaré [TEC-39 AC-1]', () => {
    const config = { ...DEFAULT_CONFIG, workItemsDir: DECLARED }
    const existingSpec = { data: { status: 'signed' } }
    const rewrite = (overrides) => decide({ toolName: 'Write', existingSpec, ...overrides })
    assert.match(rewrite({ config, relativePath: `${DECLARED}/FEAT-12-x/spec.md` }).reason ?? '', /ne se réécrit pas/)
    assert.match(rewrite({ relativePath: 'docs/work-items/FEAT-12-x/spec.md' }).reason ?? '', /ne se réécrit pas/)
  })

  it('le hook de garde refuse de réécrire une spec signée du dossier déclaré [TEC-39 AC-1]', () => {
    const directory = repositoryWith({ workItemsDir: DECLARED }, DECLARED, [{ id: 'FEAT-12', type: 'FEAT', tdd: 'yes' }])
    const specPath = join(directory, 'suivi', 'items', 'FEAT-12-x', 'spec.md')
    const output = execFileSync(process.execPath, [atelierBin, 'hook-guard'], {
      cwd: directory,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
      input: JSON.stringify({ cwd: directory, tool_name: 'Write', tool_input: { file_path: specPath, content: '# tout autre chose\n' } }),
    })
    const decision = JSON.parse(output).hookSpecificOutput
    assert.equal(decision.permissionDecision, 'deny')
    assert.match(decision.permissionDecisionReason, /ne se réécrit pas/)
  })
})
