import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { decideStop } from '../lib/stop-hook.mjs'
import { atelierBin, atelierOk, commitFiles, draftWorkItem, git, implementingWorkItem, signedTec, signedWorkItem } from './helpers.mjs'
import { adrRepository, adrRoot, adrText, proposedFolder } from './helpers-adr.mjs'
import { parsePorcelainPaths, parsePorcelainPathsWithSources } from '../lib/common.mjs'

// The end of turn on ADR files (FEAT-53): an uncommitted change to an accepted, superseded or
// rejected ADR is reported once, whatever the phase, the work item or the bypass; never undone.

const checksConfig = { ...DEFAULT_CONFIG, checks: [{ name: 'tests', command: 'npm test' }] }
const failure = { check: checksConfig.checks[0], output: '1 failing' }
const accepted = 'docs/adr/0001-chantiers-identifies.md'

// `changedPathsWithSources`: the uncommitted paths, a rename giving both its source and destination.
function stop(overrides) {
  let checksRun = 0
  const { runChecksResult = null, ...rest } = overrides
  const changedFiles = rest.changedFiles ?? [accepted]
  const decision = decideStop({
    config: checksConfig,
    workItem: signedTec,
    bypass: null,
    changedFiles,
    changedPathsWithSources: changedFiles,
    changedTests: [],
    tree: 'tree-1',
    state: {},
    runChecks: () => { checksRun += 1; return runChecksResult },
    ...rest,
  })
  return { ...decision, checksRun }
}

function assertAdrReport(decision, path, label) {
  assert.equal(decision.block, true, label)
  assert.ok(decision.message.includes(path), `${label} : le message nomme ${path}`)
  assert.match(decision.message, /shell/, label)
  assert.match(decision.message, /\/atelier:adr/, label)
  assert.match(decision.message, /commit/, label)
  assert.doesNotMatch(decision.message, /git (checkout|restore|reset|stash)/, `${label} : jamais défaire`)
}

describe('stop hook: ADR files', () => {
  it("signale une fois par état de l'arbre la modification d'un ADR accepté, même en tests d'abord sans code modifié [FEAT-53 AC-9]", () => {
    const first = stop({ workItem: signedWorkItem })
    assertAdrReport(first, accepted, "tests d'abord")
    assert.equal(stop({ workItem: signedWorkItem, state: first.state }).block, false, 'une seule fois')
    assertAdrReport(stop({ workItem: signedWorkItem, state: first.state, tree: 'tree-2' }), accepted, 'nouvel état')
  })

  it('signale dans toutes les phases, avec ou sans chantier actif, débrayage compris [FEAT-53 AC-9]', () => {
    const done = { ...signedTec, spec: { data: { status: 'done', type: 'TEC', tdd: 'no' } } }
    for (const [label, overrides] of [
      ['sans chantier', { workItem: null }],
      ['brouillon', { workItem: draftWorkItem }],
      ['clos', { workItem: done }],
      ['tests figés', { workItem: implementingWorkItem }],
      ['sans TDD', { workItem: signedTec }],
      ['débrayage', { workItem: null, bypass: { reason: 'prod down' } }],
    ]) {
      assertAdrReport(stop(overrides), accepted, label)
    }
  })

  it('signale un ADR remplacé ou rejeté, ajouté, supprimé ou déplacé hors de son dossier [FEAT-53 AC-9]', () => {
    const superseded = 'docs/adr/superseded/0010-noms-fixes.md'
    assertAdrReport(stop({ changedFiles: [superseded] }), superseded, 'remplacé')
    const rejected = 'docs/work-items/FEAT-12-x/adr/rejected/0014-regle.md'
    const proposed = 'docs/work-items/FEAT-12-x/adr/0014-regle.md'
    assertAdrReport(stop({ changedFiles: [proposed], changedPathsWithSources: [proposed, rejected] }), rejected, 'rejeté remis en proposé')
  })

  it('lit le dossier des ADR et le dossier des chantiers dans la configuration [FEAT-53 AC-9]', () => {
    const config = { ...checksConfig, adrDir: 'architecture/decisions', workItemsDir: 'suivi/items' }
    assertAdrReport(stop({ config, changedFiles: ['architecture/decisions/0003-x.md'] }), 'architecture/decisions/0003-x.md', 'dossier des ADR déclaré')
    assertAdrReport(stop({ config, changedFiles: ['suivi/items/FEAT-12-x/adr/rejected/0014-x.md'] }), 'suivi/items/FEAT-12-x/adr/rejected/0014-x.md', 'adr/rejected/ déclaré')
  })

  it('ignore les ADR proposés et les fichiers qui ne sont pas des ADR [FEAT-53 AC-9]', () => {
    const changedFiles = ['docs/work-items/FEAT-12-x/adr/0014-regle.md', 'docs/adr/.gitkeep', 'docs/work-items/FEAT-12-x/adr/rejected/.gitkeep', 'docs/adr/README.md']
    assert.equal(stop({ workItem: signedWorkItem, changedFiles }).block, false)
    assert.equal(stop({ workItem: null, changedFiles }).block, false)
  })

  it('une fois signalé, laisse la fin de tour suivre son cours (contrôles) [FEAT-53 AC-9]', () => {
    const changedFiles = [accepted, 'src/app.ts']
    const first = stop({ changedFiles, runChecksResult: failure })
    assertAdrReport(first, accepted, 'signalement')
    assert.equal(first.checksRun, 0)
    const next = stop({ changedFiles, state: first.state, runChecksResult: failure })
    assert.equal(next.block, true)
    assert.match(next.message, /1 failing/)
    assert.equal(next.checksRun, 1)
  })
})

describe('hook-gate: ADR files', () => {
  function hookGate(directory) {
    const result = spawnSync(process.execPath, [atelierBin, 'hook-gate'], {
      cwd: directory,
      encoding: 'utf8',
      input: JSON.stringify({ cwd: directory }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
    })
    return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
  }

  it("signale une fois la suppression d'un ADR accepté par le shell, en tests d'abord [FEAT-53 AC-9]", () => {
    const directory = adrRepository({ main: { [`${adrRoot}/0001-un.md`]: adrText('0001') } })
    rmSync(join(directory, adrRoot, '0001-un.md'))
    const first = hookGate(directory)
    assert.equal(first.status, 2, first.output)
    assert.match(first.output, /docs\/adr\/0001-un\.md/)
    assert.equal(hookGate(directory).status, 0, 'une seule fois')
  })

  it("signale le déplacement indexé d'un ADR rejeté hors de adr/rejected/, par son chemin d'origine [FEAT-53 AC-9]", () => {
    const directory = adrRepository()
    commitFiles(directory, { [`${proposedFolder}/rejected/0014-regle.md`]: adrText('0014') }, 'docs: adr rejeté')
    git(directory, 'mv', `${proposedFolder}/rejected/0014-regle.md`, `${proposedFolder}/0014-regle.md`)
    const { status, output } = hookGate(directory)
    assert.equal(status, 2, output)
    assert.ok(output.includes(`${proposedFolder}/rejected/0014-regle.md`), output)
  })

  it("signale l'acceptation par la CLI tant qu'elle n'est pas commitée [FEAT-53 AC-9]", () => {
    const directory = adrRepository({ proposed: { '0014-nouvelle.md': adrText('0014') } })
    atelierOk(directory, 'adr', 'accept', '0014')
    const { status, output } = hookGate(directory)
    assert.equal(status, 2, output)
    assert.ok(output.includes(`${adrRoot}/0014-nouvelle.md`), output)
    assert.match(output, /\/atelier:adr/)
  })
})

describe('stop hook: ADR files, cas limites (OD21)', () => {
  it('signale un ADR dans un sous-dossier quelconque du dossier des ADR, ou à toute profondeur sous adr/rejected/ [FEAT-53 AC-9]', () => {
    for (const path of ['docs/adr/archives/0005-x.md', 'docs/adr/a/b/0007-x.md', 'docs/work-items/FEAT-12-x/adr/rejected/2026/0014-x.md']) {
      assertAdrReport(stop({ changedFiles: [path] }), path, path)
    }
    for (const path of ['docs/work-items/FEAT-12-x/adr/brouillons/0014-x.md', 'docs/work-items/FEAT-12-x/rejected/0014-x.md']) {
      assert.equal(stop({ workItem: signedWorkItem, changedFiles: [path] }).block, false, path)
    }
  })

  it('compare sans casse, nom du fichier compris, quand la configuration ignore la casse, jamais sinon [FEAT-53 AC-9]', () => {
    const config = { ...checksConfig, ignoreCase: true }
    for (const path of ['Docs/ADR/0001-x.md', 'docs/adr/0001-Chantiers-Identifies.md', 'docs/Work-Items/FEAT-12-x/ADR/Rejected/0014-Regle.md']) {
      assertAdrReport(stop({ config, changedFiles: [path] }), path, path)
    }
    assert.equal(stop({ workItem: signedWorkItem, changedFiles: ['docs/adr/0001-Majuscule.md'] }).block, false, 'casse respectée par défaut')
  })
})

describe('lecture de git status avec les chemins d’origine (OD21)', () => {
  it("garde le chemin d'origine d'un renommage ou d'une copie après sa destination [FEAT-53 AC-9]", () => {
    const output = ' M docs/notes/réunion.md\0?? src/a b.ts\0R  docs/work-items/FEAT-12-x/adr/0014-x.md\0docs/work-items/FEAT-12-x/adr/rejected/0014-x.md\0C  docs/adr/0002-copie.md\0docs/adr/0001-un.md\0 D docs/adr/0003-x.md\0'
    assert.deepEqual(parsePorcelainPathsWithSources(output), [
      'docs/notes/réunion.md',
      'src/a b.ts',
      'docs/work-items/FEAT-12-x/adr/0014-x.md',
      'docs/work-items/FEAT-12-x/adr/rejected/0014-x.md',
      'docs/adr/0002-copie.md',
      'docs/adr/0001-un.md',
      'docs/adr/0003-x.md',
    ])
    assert.deepEqual(parsePorcelainPathsWithSources(''), [])
  })

  it('lit un renommage dans le worktree comme dans l’index, et un renommage sans chemin d’origine sans planter [FEAT-53 AC-9]', () => {
    assert.deepEqual(parsePorcelainPathsWithSources(' R docs/b.md\0docs/a.md\0RM docs/d.md\0docs/c.md\0'), ['docs/b.md', 'docs/a.md', 'docs/d.md', 'docs/c.md'])
    assert.deepEqual(parsePorcelainPathsWithSources('R  docs/b.md\0'), ['docs/b.md'])
  })

  it('donne les mêmes destinations que la lecture sans chemins d’origine [FEAT-53 AC-9]', () => {
    const output = ' M a.md\0R  c.md\0b.md\0?? d e.md\0C  g.md\0f.md\0'
    assert.deepEqual(parsePorcelainPathsWithSources(output).filter((path) => !['b.md', 'f.md'].includes(path)), parsePorcelainPaths(output))
  })
})
