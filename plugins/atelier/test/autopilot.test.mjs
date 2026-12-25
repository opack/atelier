import assert from 'node:assert/strict'
import { mkdirSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { autopilotDecision } from '../lib/autopilot.mjs'
import { atelierRun, commit, commitFiles, git, headOf, makeSlicedRepository, makeWorkItemsRepository, pointTo, setHeader, temporaryDirectory, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { adrRepository, adrText } from './helpers-adr.mjs'
import { clientRepository, clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { facts } from './helpers-autopilot.mjs'

// What `atelier autopilot --json` decides without `--after` (FEAT-79, slice 1): run the step command
// the CLI designates, or stop with a stable reason and the command the user runs.
// `autopilotDecision(facts)`: `facts` is the summary of `atelier status --json`, plus `proposedAdrs`,
// the names of the ADR files proposed in the `adr/` folder of the active work item.

const RUNNABLE = ['/atelier:plan', '/atelier:write-tests', '/atelier:build', '/atelier:review']

// Asserts the shape every decision shares: a non-empty French message.
function assertDecision(decision, expected, label) {
  assert.equal(decision.action, expected.action, `${label} : action`)
  assert.equal(decision.command, expected.command, `${label} : command`)
  assert.equal(decision.reason, expected.reason, `${label} : reason`)
  assert.equal(typeof decision.message, 'string', `${label} : message`)
  assert.ok(decision.message.length > 0, `${label} : message vide`)
}

const run = (command) => ({ action: 'run', command, reason: null })
const stop = (reason, command = null) => ({ action: 'stop', command, reason })

// `atelier autopilot --json` in `directory`, parsed; the exit code must be 0 for run and stop.
function autopilotOf(directory) {
  const result = atelierRun(directory, 'autopilot', '--json')
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout)
}

function inClientAutopilot(project, configDir) {
  const result = inClient(project, configDir, 'autopilot', '--json')
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout)
}

describe('autopilot: step commands it runs', () => {
  const cases = [
    ['FEAT signé sans plan', facts({ workItem: { files: ['spec.md'], slice: null, sliceCount: null, testDrivenPhase: 'writing-tests' }, nextCommand: '/atelier:plan' }), '/atelier:plan'],
    ['tranche en écriture des tests', facts(), '/atelier:write-tests'],
    ['tranche en implémentation', facts({ workItem: { testDrivenPhase: 'implementing', testsCommit: 'abc1234', codeCommitted: false }, nextCommand: '/atelier:build' }), '/atelier:build'],
    ['tranche implémentée', facts({ workItem: { testDrivenPhase: 'implementing', testsCommit: 'abc1234', codeCommitted: true }, nextCommand: '/atelier:review' }), '/atelier:review'],
    ['FIX à tranche unique sans TDD, à implémenter', facts({ workItem: { id: 'FIX-9', type: 'FIX', testDrivenPhase: 'none', slice: null, sliceCount: null, sliceTdd: null, files: ['spec.md'], codeCommitted: false }, nextCommand: '/atelier:build' }), '/atelier:build'],
    ['SPIKE en TDD, en écriture des tests', facts({ workItem: { id: 'SPIKE-4', type: 'SPIKE', slice: null, sliceCount: null, sliceTdd: null, files: ['spec.md'] } }), '/atelier:write-tests'],
    ['supervision full', facts({ workItem: { supervision: 'full' } }), '/atelier:write-tests'],
    ['supervision minimal', facts({ workItem: { supervision: 'minimal' } }), '/atelier:write-tests'],
  ]

  it('lance la commande d’étape désignée, sans raison, avec l’empreinte de l’état [FEAT-79 AC-1]', () => {
    for (const [label, input, command] of cases) {
      const decision = autopilotDecision(input)
      assertDecision(decision, run(command), label)
      assert.equal(typeof decision.fingerprint, 'string', `${label} : empreinte`)
      assert.ok(decision.fingerprint.length > 0, `${label} : empreinte vide`)
    }
  })

  it('lance l’étape d’un SPIKE en TDD sur une tranche sans TDD et à sa revue du chantier sans tests figés [FEAT-79 AC-1, AC-5]', () => {
    const spike = { id: 'SPIKE-4', type: 'SPIKE', tdd: 'yes', testDrivenPhase: 'none', testsCommit: null }
    for (const [label, input, command] of [
      ['tranche « TDD : non »', facts({ workItem: { ...spike, slice: 2, sliceCount: 2, sliceTdd: 'no', codeCommitted: false }, nextCommand: '/atelier:build' }), '/atelier:build'],
      ['revue du chantier sans tests figés', facts({ workItem: { ...spike, slice: 'work-item', sliceCount: 2, sliceTdd: null, codeCommitted: true }, nextCommand: '/atelier:review' }), '/atelier:review'],
    ]) {
      assertDecision(autopilotDecision(input), run(command), label)
    }
  })

  it('un chantier lisible sans commande désignée s’arrête en reserved-command, sans commande, avec l’empreinte [FEAT-79 AC-2]', () => {
    for (const nextCommand of [null, '']) {
      const decision = autopilotDecision(facts({ nextCommand }))
      assertDecision(decision, stop('reserved-command'), String(nextCommand))
      assert.equal(typeof decision.fingerprint, 'string', `${nextCommand} : empreinte`)
    }
  })

  it('rend la même empreinte pour le même état [FEAT-79 AC-1]', () => {
    for (const [label, input] of cases) {
      assert.equal(autopilotDecision(input).fingerprint, autopilotDecision(structuredClone(input)).fingerprint, label)
    }
  })

  it('ne lance jamais une commande hors de plan, write-tests, build et review, quelle que soit la prochaine commande [FEAT-79 AC-1, AC-2]', () => {
    const commands = ['/atelier:sign', '/atelier:plan', '/atelier:write-tests', '/atelier:build', '/atelier:review', '/atelier:close', '/atelier:new', '/atelier:init', '/atelier:adr', '/atelier:amend', '/atelier:autopilot', '/atelier:plan-x', 'atelier set-status abandoned', '', null]
    for (const nextCommand of commands) {
      const decision = autopilotDecision(facts({ nextCommand }))
      if (RUNNABLE.includes(nextCommand)) {
        assertDecision(decision, run(nextCommand), String(nextCommand))
      } else {
        assert.equal(decision.action, 'stop', `${nextCommand} : jamais lancée`)
      }
    }
  })

  it('autopilot --json rend run, la commande et une empreinte stable, code 0 [FEAT-79 AC-1]', () => {
    const directory = makeSlicedRepository()
    const first = autopilotOf(directory)
    assert.deepEqual({ action: first.action, command: first.command, reason: first.reason }, run('/atelier:write-tests'))
    assert.equal(typeof first.message, 'string')
    assert.equal(typeof first.fingerprint, 'string')
    assert.equal(autopilotOf(directory).fingerprint, first.fingerprint, 'même état, même empreinte')
  })

  it('autopilot sans --json est refusé (erreur d’usage), sans sortie JSON implicite', () => {
    const result = atelierRun(makeSlicedRepository(), 'autopilot')
    assert.notEqual(result.status, 0, result.output)
    assert.throws(() => JSON.parse(result.stdout))
    assert.match(result.output, /--json/, 'le refus est celui d’autopilot, pas celui d’une commande inconnue')
  })
})

describe('autopilot: commands reserved to the user', () => {
  it('s’arrête sur /atelier:sign et /atelier:close, en les donnant à lancer [FEAT-79 AC-2]', () => {
    for (const [label, input, command] of [
      ['spec en brouillon', facts({ workItem: { status: 'draft', testDrivenPhase: 'writing-tests', slice: null, sliceCount: null, files: ['spec.md'] }, nextCommand: '/atelier:sign' }), '/atelier:sign'],
      ['revue à jour', facts({ workItem: { testDrivenPhase: 'implementing', testsCommit: 'abc1234', reviewedCommit: 'abc1234', reviewState: 'current', slice: 'work-item' }, nextCommand: '/atelier:close' }), '/atelier:close'],
      ['FIX à tranche unique, revue à jour', facts({ workItem: { id: 'FIX-9', type: 'FIX', testDrivenPhase: 'none', slice: null, sliceCount: null, reviewState: 'current', reviewedCommit: 'abc1234' }, nextCommand: '/atelier:close' }), '/atelier:close'],
    ]) {
      assertDecision(autopilotDecision(input), stop('reserved-command', command), label)
    }
  })

  it('autopilot --json s’arrête sur une spec en brouillon, code 0 [FEAT-79 AC-2]', () => {
    const directory = makeWorkItemsRepository({ branches: { 'feat/FEAT-7-x': [{ id: 'FEAT-7', status: 'draft' }] }, checkout: 'feat/FEAT-7-x' })
    const decision = autopilotOf(directory)
    assertDecision(decision, stop('reserved-command', '/atelier:sign'), 'brouillon')
  })
})

describe('autopilot: review of the work item', () => {
  const allReviewed = { slice: 'work-item', testDrivenPhase: 'implementing', testsCommit: 'abc1234', reviewState: 'none' }

  it('lance la revue du chantier comme une autre étape : toutes tranches revues, revue unique, revue obsolète [FEAT-79 AC-3]', () => {
    for (const [label, input] of [
      ['toutes les tranches revues', facts({ workItem: allReviewed, nextCommand: '/atelier:review' })],
      ['tranche unique à sa revue', facts({ workItem: { id: 'FIX-9', type: 'FIX', testDrivenPhase: 'none', slice: null, sliceCount: null, sliceTdd: null, files: ['spec.md'], codeCommitted: true }, nextCommand: '/atelier:review' })],
      ['revue du chantier obsolète', facts({ workItem: { ...allReviewed, reviewedCommit: 'abc1234', reviewState: 'stale' }, nextCommand: '/atelier:review' })],
    ]) {
      assertDecision(autopilotDecision(input), run('/atelier:review'), label)
    }
  })

  it('une fois la revue du chantier à jour, s’arrête sur /atelier:close [FEAT-79 AC-3]', () => {
    const input = facts({ workItem: { ...allReviewed, reviewedCommit: 'abc1234', reviewState: 'current' }, nextCommand: '/atelier:close' })
    assertDecision(autopilotDecision(input), stop('reserved-command', '/atelier:close'), 'revue à jour')
  })

  it('autopilot --json relance une revue devenue obsolète, puis s’arrête sur /atelier:close une fois revue à jour [FEAT-79 AC-3]', () => {
    const directory = makeSlicedRepository({ id: 'FIX-20', tdd: 'no', plan: null })
    commitFiles(directory, { 'src/fix.mjs': 'export const fix = 1\n' }, 'fix: fix')
    setHeader(directory, 'FIX-20', { reviewed_commit: headOf(directory), slice: '1' })
    commitFiles(directory, { 'src/more.mjs': 'export const more = 1\n' }, 'fix: more')
    assertDecision(autopilotOf(directory), run('/atelier:review'), 'revue obsolète')
    setHeader(directory, 'FIX-20', { reviewed_commit: headOf(directory) })
    assertDecision(autopilotOf(directory), stop('reserved-command', '/atelier:close'), 'revue à jour')
  })
})

// A proposed ADR stops the autopilot only when the next command is `/atelier:close` (FEAT-126);
// `proposedAdrs` of the decision gives the numbers of the proposed ADRs, for a run as for a stop.
describe('autopilot: proposed ADR', () => {
  const several = ['0047-regle.md', '0012-autre.md', '0031-trois.md']
  const reviewed = { slice: 'work-item', testDrivenPhase: 'implementing', testsCommit: 'abc1234', codeCommitted: true, reviewedCommit: 'abc1234', reviewState: 'current' }
  const toClose = (values = {}) => facts({ workItem: reviewed, nextCommand: '/atelier:close', ...values })

  // Writes `files` ({ name: text }) in the adr/ folder of the work item, uncommitted; returns the folder.
  function writeProposed(directory, id, files) {
    const folder = join(workItemDirectoryOf(directory, id), 'adr')
    mkdirSync(folder, { recursive: true })
    for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text)
    return folder
  }

  function writeRejected(directory, id, name, text) {
    const folder = join(workItemDirectoryOf(directory, id), 'adr', 'rejected')
    mkdirSync(folder, { recursive: true })
    writeFileSync(join(folder, name), text)
  }

  it('lance chaque commande d’étape malgré un ou plusieurs ADR proposés [FEAT-126 AC-1]', () => {
    const implementing = { testDrivenPhase: 'implementing', testsCommit: 'abc1234' }
    for (const [label, input, command] of [
      ['plan', { workItem: { files: ['spec.md'], slice: null, sliceCount: null } }, '/atelier:plan'],
      ['écriture des tests', {}, '/atelier:write-tests'],
      ['implémentation', { workItem: { ...implementing, codeCommitted: false } }, '/atelier:build'],
      ['revue de tranche', { workItem: { ...implementing, codeCommitted: true } }, '/atelier:review'],
      ['revue du chantier', { workItem: { ...implementing, codeCommitted: true, slice: 'work-item' } }, '/atelier:review'],
    ]) {
      for (const proposedAdrs of [['0003-seul.md'], several]) {
        assertDecision(autopilotDecision(facts({ ...input, nextCommand: command, proposedAdrs })), run(command), `${label}, ${proposedAdrs.length} ADR`)
      }
    }
  })

  it('à la clôture, s’arrête sur le plus petit ADR proposé [FEAT-126 AC-2]', () => {
    assertDecision(autopilotDecision(toClose({ proposedAdrs: ['0003-seul.md'] })), stop('adr-to-accept', '/atelier:adr 0003'), 'un ADR')
    assertDecision(autopilotDecision(toClose({ proposedAdrs: several })), stop('adr-to-accept', '/atelier:adr 0012'), 'plusieurs ADR')
  })

  it('autopilot --json, revue à jour : réclame chaque ADR proposé, puis s’arrête sur /atelier:close une fois tous acceptés ou rejetés [FEAT-126 AC-2]', () => {
    const directory = makeSlicedRepository({ id: 'FIX-20', tdd: 'no', plan: null })
    commitFiles(directory, { 'src/fix.mjs': 'export const fix = 1\n' }, 'fix: fix')
    setHeader(directory, 'FIX-20', { reviewed_commit: headOf(directory), slice: '1' })
    const folder = writeProposed(directory, 'FIX-20', { '0012-autre.md': adrText('0012'), '0047-regle.md': adrText('0047') })
    assertDecision(autopilotOf(directory), stop('adr-to-accept', '/atelier:adr 0012'), 'deux ADR proposés')
    mkdirSync(join(directory, 'docs/adr'), { recursive: true })
    renameSync(join(folder, '0012-autre.md'), join(directory, 'docs/adr/0012-autre.md'))
    assertDecision(autopilotOf(directory), stop('adr-to-accept', '/atelier:adr 0047'), 'le premier accepté')
    mkdirSync(join(folder, 'rejected'))
    renameSync(join(folder, '0047-regle.md'), join(folder, 'rejected/0047-regle.md'))
    assertDecision(autopilotOf(directory), stop('reserved-command', '/atelier:close'), 'le second rejeté')
  })

  it('autopilot --json sur un brouillon avec un ADR proposé : s’arrête sur /atelier:sign et cite l’ADR [FEAT-126 AC-3, AC-4]', () => {
    const directory = makeWorkItemsRepository({ branches: { 'feat/FEAT-7-x': [{ id: 'FEAT-7', status: 'draft' }] }, checkout: 'feat/FEAT-7-x' })
    writeProposed(directory, 'FEAT-7', { '0012-regle.md': adrText('0012') })
    const decision = autopilotOf(directory)
    assertDecision(decision, stop('reserved-command', '/atelier:sign'), 'brouillon')
    assert.deepEqual(decision.proposedAdrs, ['0012'])
  })

  it('rend les numéros des ADR proposés, triés et sans doublon, pour un run comme pour un arrêt ; une liste vide sans ADR proposé [FEAT-126 AC-4]', () => {
    for (const [label, input] of [
      ['run', {}],
      ['clôture', { workItem: reviewed, nextCommand: '/atelier:close' }],
      ['brouillon', { workItem: { status: 'draft' }, nextCommand: '/atelier:sign' }],
      ['sans commande désignée', { nextCommand: null }],
      ['chantier clos', { workItem: { status: 'done' }, nextCommand: null }],
      ['EPIC', { workItem: { type: 'EPIC', testDrivenPhase: 'none' } }],
      ['SPIKE sans TDD', { workItem: { type: 'SPIKE', tdd: 'no', testDrivenPhase: 'none' }, nextCommand: '/atelier:build' }],
      ['supervision illisible', { workItem: { supervision: null, supervisionProblem: 'illisible' } }],
    ]) {
      const proposedAdrs = ['0047-regle.md', '0012-autre.md', '0047-meme-numero.md']
      assert.deepEqual(autopilotDecision(facts({ ...input, proposedAdrs })).proposedAdrs, ['0012', '0047'], label)
      assert.deepEqual(autopilotDecision(facts(input)).proposedAdrs, [], `${label}, sans ADR proposé`)
    }
  })

  it('sans chantier lisible, la liste des ADR proposés est vide, même avec un dossier adr/ rempli [FEAT-126 AC-4]', () => {
    const withoutSpec = { type: null, status: null, testDrivenPhase: null, files: ['decisions.md'], supervision: null }
    for (const [reason, input] of [
      ['not-installed', { installed: false }],
      ['companion', facts({ mode: 'companion', companionProblem: 'Compagnon introuvable', workItem: null, nextCommand: '/atelier:init' })],
      ['no-work-item', facts({ workItem: null, nextCommand: null })],
      ['no-spec', facts({ workItem: withoutSpec, nextCommand: '/atelier:new', proposedAdrs: several })],
    ]) {
      const decision = autopilotDecision(input)
      assert.equal(decision.reason, reason)
      assert.deepEqual(decision.proposedAdrs, [], reason)
    }
  })

  it('autopilot --json lit le dossier adr/ du chantier : ADR proposés, sans compter les rejetés, les fichiers qui ne sont pas des ADR ni les ADR d’un autre chantier [FEAT-126 AC-1, AC-4]', () => {
    const directory = adrRepository({ proposed: { '0047-regle.md': adrText('0047'), '0012-autre.md': adrText('0012'), 'notes.md': 'pas un ADR\n' } })
    writeRejected(directory, 'FEAT-20', '0005-rejetee.md', adrText('0005'))
    writeProposed(directory, 'FEAT-9', { '0002-ailleurs.md': adrText('0002') })
    const decision = autopilotOf(directory)
    assertDecision(decision, run('/atelier:write-tests'), 'ADR proposés')
    assert.deepEqual(decision.proposedAdrs, ['0012', '0047'])
  })

  it('autopilot --json rend une liste vide quand le dossier adr/ ne contient que des ADR rejetés ou des fichiers qui ne sont pas des ADR [FEAT-126 AC-4]', () => {
    const directory = adrRepository({ proposed: { 'notes.md': 'pas un ADR\n' } })
    writeRejected(directory, 'FEAT-20', '0005-rejetee.md', adrText('0005'))
    const decision = autopilotOf(directory)
    assertDecision(decision, run('/atelier:write-tests'), 'aucun ADR proposé')
    assert.deepEqual(decision.proposedAdrs, [])
  })

  it('autopilot --json lit le dossier adr/ du chantier dans le compagnon [FEAT-126 AC-1, AC-4]', () => {
    const configDir = configDirectory()
    const companion = companionRepository([])
    writeWorkItem(companion, { id: 'FEAT-1', tdd: 'yes' })
    git(companion, 'add', '.')
    commit(companion, 'docs(work-items): [FEAT-1] spec')
    writeProposed(companion, 'FEAT-1', { '0008-regle.md': adrText('0008') })
    const project = clientWithDecoys()
    git(project, 'switch', '-q', '-c', 'feature/login')
    writeRegistry(configDir, { 'github.com/client/app': companion })
    pointTo(project, 'FEAT-1')
    const decision = inClientAutopilot(project, configDir)
    assertDecision(decision, run('/atelier:plan'), 'compagnon')
    assert.deepEqual(decision.proposedAdrs, ['0008'])
  })

  it('garde la raison des arrêts prioritaires avec un ADR proposé [FEAT-126 AC-6]', () => {
    for (const [label, input, reason] of [
      ['EPIC', toClose({ workItem: { ...reviewed, type: 'EPIC' }, proposedAdrs: several }), 'epic'],
      ['SPIKE sans TDD', toClose({ workItem: { ...reviewed, type: 'SPIKE', tdd: 'no' }, proposedAdrs: several }), 'spike-without-tdd'],
      ['chantier clos', facts({ workItem: { ...reviewed, status: 'done' }, nextCommand: null, proposedAdrs: several }), 'closed'],
      ['chantier abandonné', facts({ workItem: { ...reviewed, status: 'abandoned' }, nextCommand: null, proposedAdrs: several }), 'closed'],
      ['supervision illisible', toClose({ workItem: { ...reviewed, supervision: null, supervisionProblem: 'illisible' }, proposedAdrs: several }), 'supervision-invalid'],
    ]) {
      assertDecision(autopilotDecision(input), stop(reason), label)
    }
  })
})

describe('autopilot: other stops', () => {
  const noWorkItem = { workItem: null, nextCommand: null }

  it('s’arrête pour chaque état que l’autopilot ne mène pas, avec sa raison et la commande à lancer [FEAT-79 AC-5]', () => {
    for (const [label, input, expected] of [
      ['EPIC', facts({ workItem: { id: 'EPIC-5', type: 'EPIC', testDrivenPhase: 'none', slice: null, sliceCount: null, sliceTdd: null }, nextCommand: '/atelier:review' }), stop('epic')],
      ['EPIC sans plan', facts({ workItem: { id: 'EPIC-5', type: 'EPIC', testDrivenPhase: 'none', slice: null, sliceCount: null, sliceTdd: null, files: ['spec.md'] }, nextCommand: '/atelier:plan' }), stop('epic')],
      ['EPIC sans enfant', facts({ workItem: { id: 'EPIC-5', type: 'EPIC', testDrivenPhase: 'none', slice: null, sliceCount: null, sliceTdd: null }, nextCommand: '/atelier:new' }), stop('epic')],
      ['EPIC aux enfants ouverts', facts({ workItem: { id: 'EPIC-5', type: 'EPIC', testDrivenPhase: 'none', slice: null, sliceCount: null, sliceTdd: null }, nextCommand: null }), stop('epic')],
      ['SPIKE sans TDD dont la tranche se dit en TDD', facts({ workItem: { id: 'SPIKE-4', type: 'SPIKE', tdd: 'no', sliceTdd: 'yes', testDrivenPhase: 'writing-tests', slice: null, sliceCount: null, files: ['spec.md'] }, nextCommand: '/atelier:write-tests' }), stop('spike-without-tdd')],
      ['SPIKE sans TDD', facts({ workItem: { id: 'SPIKE-4', type: 'SPIKE', tdd: 'no', testDrivenPhase: 'none', slice: null, sliceCount: null, sliceTdd: null, files: ['spec.md'], codeCommitted: false }, nextCommand: '/atelier:build' }), stop('spike-without-tdd')],
      ['chantier sans spec', facts({ workItem: { id: 'FEAT-3', directory: null, title: null, type: null, status: null, testDrivenPhase: null, slice: null, sliceCount: null, sliceTdd: null, files: [], supervision: null }, nextCommand: '/atelier:new' }), stop('no-spec', '/atelier:new')],
      ['dossier de chantier sans spec', facts({ workItem: { id: 'FEAT-3', directory: '/p/docs/work-items/FEAT-3-x', title: null, type: null, status: null, testDrivenPhase: null, slice: null, sliceCount: null, sliceTdd: null, files: ['decisions.md'], supervision: null }, nextCommand: '/atelier:new' }), stop('no-spec', '/atelier:new')],
      ['projet non initialisé', { installed: false }, stop('not-installed', '/atelier:init')],
      ['supervision illisible', facts({ workItem: { supervision: null, supervisionProblem: 'supervision: « total » inconnu dans spec.md' } }), stop('supervision-invalid')],
      ['compagnon inutilisable', { installed: true, mode: 'companion', atelierRoot: null, companionProblem: 'Compagnon introuvable', workItem: null, nextCommand: '/atelier:init' }, stop('companion', '/atelier:init')],
      ['chantier clos', facts({ workItem: { status: 'done' }, nextCommand: null }), stop('closed')],
      ['chantier abandonné', facts({ workItem: { status: 'abandoned' }, nextCommand: null }), stop('closed')],
      ['aucun chantier actif', facts(noWorkItem), stop('no-work-item')],
    ]) {
      assertDecision(autopilotDecision(input), expected, label)
    }
  })

  it('sans chantier lisible, l’empreinte vaut null [FEAT-79 AC-5]', () => {
    for (const [label, input] of [
      ['aucun chantier actif', facts(noWorkItem)],
      ['projet non initialisé', { installed: false }],
      ['compagnon inutilisable', { installed: true, companionProblem: 'Compagnon introuvable', workItem: null, nextCommand: '/atelier:init' }],
      ['chantier sans spec', facts({ workItem: { directory: null, type: null, status: null, testDrivenPhase: null, supervision: null }, nextCommand: '/atelier:new' })],
      ['dossier de chantier sans spec', facts({ workItem: { directory: '/p/docs/work-items/FEAT-3-x', type: null, status: null, testDrivenPhase: null, files: ['decisions.md'], supervision: null }, nextCommand: '/atelier:new' })],
    ]) {
      assert.equal(autopilotDecision(input).fingerprint, null, label)
    }
  })

  it('applique l’ordre des arrêts quand plusieurs s’appliquent [FEAT-79 AC-4, AC-5]', () => {
    const adr = ['0012-regle.md']
    for (const [label, input, expected] of [
      ['EPIC avec un ADR proposé', facts({ workItem: { type: 'EPIC', testDrivenPhase: 'none' }, nextCommand: '/atelier:close', proposedAdrs: adr }), stop('epic')],
      ['chantier clos avec un ADR proposé', facts({ workItem: { status: 'done' }, nextCommand: null, proposedAdrs: adr }), stop('closed')],
      ['EPIC clos', facts({ workItem: { type: 'EPIC', status: 'done', testDrivenPhase: 'none' }, nextCommand: null }), stop('closed')],
      ['SPIKE sans TDD avec un ADR proposé', facts({ workItem: { type: 'SPIKE', tdd: 'no', testDrivenPhase: 'none', slice: null, sliceCount: null }, nextCommand: '/atelier:build', proposedAdrs: adr }), stop('spike-without-tdd')],
      ['supervision illisible avec un ADR proposé', facts({ workItem: { supervision: null, supervisionProblem: 'illisible' }, proposedAdrs: adr }), stop('supervision-invalid')],
      ['supervision illisible sur un brouillon', facts({ workItem: { status: 'draft', supervision: null, supervisionProblem: 'illisible' }, nextCommand: '/atelier:sign' }), stop('supervision-invalid')],
      ['SPIKE sans TDD arrivé à la clôture', facts({ workItem: { type: 'SPIKE', tdd: 'no', testDrivenPhase: 'none', slice: null, sliceCount: null, codeCommitted: true }, nextCommand: '/atelier:close' }), stop('spike-without-tdd')],
      ['EPIC à la supervision illisible', facts({ workItem: { type: 'EPIC', testDrivenPhase: 'none', supervision: null, supervisionProblem: 'illisible' }, nextCommand: '/atelier:close' }), stop('epic')],
      ['chantier clos à la supervision illisible', facts({ workItem: { status: 'done', supervision: null, supervisionProblem: 'illisible' }, nextCommand: null }), stop('closed')],
      ['SPIKE sans TDD à la supervision illisible', facts({ workItem: { type: 'SPIKE', tdd: 'no', testDrivenPhase: 'none', slice: null, sliceCount: null, supervision: null, supervisionProblem: 'illisible' }, nextCommand: '/atelier:build' }), stop('spike-without-tdd')],
      ['brouillon avec un ADR proposé', facts({ workItem: { status: 'draft' }, nextCommand: '/atelier:sign', proposedAdrs: adr }), stop('reserved-command', '/atelier:sign')],
    ]) {
      assertDecision(autopilotDecision(input), expected, label)
    }
  })

  it('autopilot --json, projet non initialisé : arrêt not-installed, /atelier:init, code 0 [FEAT-79 AC-5]', () => {
    const decision = inClientAutopilot(clientRepository(), configDirectory())
    assertDecision(decision, stop('not-installed', '/atelier:init'), 'non initialisé')
    assert.equal(decision.fingerprint, null)
  })

  it('autopilot --json, compagnon inutilisable : arrêt companion, /atelier:init [FEAT-79 AC-5]', () => {
    const configDir = configDirectory()
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': join(temporaryDirectory('atelier-gone-'), 'absent') })
    const decision = inClientAutopilot(project, configDir)
    assertDecision(decision, stop('companion', '/atelier:init'), 'compagnon')
    assert.equal(decision.fingerprint, null)
  })

  it('autopilot --json lit le tdd de la spec d’un SPIKE : arrêt sans TDD, étape lancée en TDD [FEAT-79 AC-1, AC-5]', () => {
    assertDecision(autopilotOf(makeSlicedRepository({ id: 'SPIKE-4', tdd: 'no', plan: null })), stop('spike-without-tdd'), 'SPIKE sans TDD')
    assertDecision(autopilotOf(makeSlicedRepository({ id: 'SPIKE-4', tdd: 'yes', plan: null })), run('/atelier:write-tests'), 'SPIKE en TDD')
    const slicedWithoutTdd = makeSlicedRepository({ id: 'SPIKE-4', tdd: 'yes', plan: null })
    setHeader(slicedWithoutTdd, 'SPIKE-4', { slice_tdd: 'no' })
    assertDecision(autopilotOf(slicedWithoutTdd), run('/atelier:build'), 'SPIKE en TDD, tranche « TDD : non »')
  })

  it('autopilot --json sans chantier actif : arrêt no-work-item [FEAT-79 AC-5]', () => {
    const directory = makeWorkItemsRepository({ main: [{ id: 'FEAT-6', status: 'done' }] })
    const decision = autopilotOf(directory)
    assertDecision(decision, stop('no-work-item'), 'aucun chantier')
    assert.equal(decision.fingerprint, null)
  })
})
