import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { autopilotDecision } from '../lib/autopilot.mjs'
import { atelierRun, commit, commitFiles, git, makeSlicedRepository, makeWorkItemsRepository, tracedSlice, pointTo, setHeader, threeSlices, writeWorkItem } from './helpers.mjs'
import { adrRepository, adrText, proposedFolder } from './helpers-adr.mjs'
import { facts } from './helpers-autopilot.mjs'

// `atelier autopilot --json --after <fingerprint>` (FEAT-79, slice 2): the fingerprint returned by the
// previous call tells whether the last step moved the state of the work item on the disk. Same state:
// stop `no-progress`; a step that succeeded, or another active work item: the decision of a call
// without `--after`. An unreadable fingerprint is an error (exit code 2), never a fallback.

// The decision without `--after`, then the one with the fingerprint of `before`.
function decisionsAfter(before, after) {
  return { plain: autopilotDecision(after), compared: autopilotDecision(after, autopilotDecision(before).fingerprint) }
}

// `command`: the step without effect, which the user runs again by hand.
function assertNoProgress(decision, command, label) {
  assert.equal(decision.action, 'stop', `${label} : action`)
  assert.equal(decision.reason, 'no-progress', `${label} : reason`)
  assert.equal(decision.command, command, `${label} : command`)
  assert.equal(typeof decision.message, 'string', `${label} : message`)
  assert.ok(decision.message.length > 0, `${label} : message vide`)
}

// `atelier autopilot --json [--after <fingerprint>]` in `directory`, parsed; exit code 0.
function autopilotOf(directory, after) {
  const result = after === undefined ? atelierRun(directory, 'autopilot', '--json') : atelierRun(directory, 'autopilot', '--json', '--after', after)
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout)
}

// The decision with `--after` equals the one without, and is not `no-progress`.
function assertProgressed(directory, fingerprint, label) {
  const compared = autopilotOf(directory, fingerprint)
  assert.notEqual(compared.reason, 'no-progress', `${label} : progrès non vu`)
  assert.deepEqual(compared, autopilotOf(directory), label)
  return compared
}

// Exit code 2, no decision on the standard output, an error message.
function assertUnreadable(result, label) {
  assert.equal(result.status, 2, `${label} : ${result.output}`)
  assert.throws(() => JSON.parse(result.stdout), `${label} : aucune décision rendue`)
  assert.ok(result.output.trim().length > 0, `${label} : message d’erreur`)
}

const reencoded = (value) => Buffer.from(JSON.stringify(value), 'utf8').toString('base64url')

const planToWrite = facts({ workItem: { files: ['spec.md'], slice: null, sliceCount: null }, nextCommand: '/atelier:plan' })
const writingTests = facts()
const toBuild = facts({ workItem: { testDrivenPhase: 'implementing', testsCommit: 'abc1234', codeCommitted: false }, nextCommand: '/atelier:build' })
const toReview = facts({ workItem: { testDrivenPhase: 'implementing', testsCommit: 'abc1234', codeCommitted: true }, nextCommand: '/atelier:review' })
const lastSliceToReview = facts({ workItem: { slice: 3, testDrivenPhase: 'implementing', testsCommit: 'abc1234', codeCommitted: true }, nextCommand: '/atelier:review' })
const workItemToReview = facts({ workItem: { slice: 'work-item', testDrivenPhase: 'implementing', testsCommit: 'abc1234', codeCommitted: true }, nextCommand: '/atelier:review' })
const nextSlice = facts({ workItem: { slice: 2, testDrivenPhase: 'writing-tests', testsCommit: null, codeCommitted: null }, nextCommand: '/atelier:write-tests' })

describe('autopilot: step without effect', () => {
  it('s’arrête en no-progress quand l’état n’a pas changé depuis l’empreinte passée [FEAT-79 AC-6]', () => {
    for (const [label, input] of [
      ['plan', planToWrite],
      ['écriture des tests', writingTests],
      ['implémentation', toBuild],
      ['revue de tranche', toReview],
      ['revue du chantier', workItemToReview],
    ]) {
      const { fingerprint } = autopilotDecision(input)
      assertNoProgress(autopilotDecision(structuredClone(input), fingerprint), input.nextCommand, label)
    }
  })

  it('un arrêt garde sa raison avec l’empreinte de son propre état : no-progress ne remplace qu’un run [FEAT-79 AC-6]', () => {
    for (const [label, input, reason] of [
      ['clôture', facts({ workItem: { slice: 'work-item', testDrivenPhase: 'implementing', testsCommit: 'abc1234', reviewedCommit: 'abc1234', reviewState: 'current' }, nextCommand: '/atelier:close' }), 'reserved-command'],
      ['brouillon', facts({ workItem: { status: 'draft' }, nextCommand: '/atelier:sign' }), 'reserved-command'],
      ['chantier clos', facts({ workItem: { status: 'done' }, nextCommand: null }), 'closed'],
      ['supervision illisible', facts({ workItem: { supervision: null, supervisionProblem: 'illisible' } }), 'supervision-invalid'],
    ]) {
      const { fingerprint } = autopilotDecision(input)
      assert.equal(autopilotDecision(input, fingerprint).reason, reason, label)
    }
  })

  it('une étape qui n’a fait que proposer un ADR s’arrête en no-progress et cite l’ADR [FEAT-126 AC-5]', () => {
    const directory = adrRepository()
    const { fingerprint } = autopilotOf(directory)
    writeFileSync(join(directory, proposedFolder, '0012-regle.md'), adrText('0012'))
    const decision = autopilotOf(directory, fingerprint)
    assertNoProgress(decision, '/atelier:write-tests', 'ADR proposé par l’étape')
    assert.deepEqual(decision.proposedAdrs, ['0012'])
  })
})

describe('autopilot: step that moved the state', () => {
  it('après une étape aboutie, décide comme sans empreinte : plan écrit, tests figés, code commité, revue de tranche enregistrée, tranche suivante [FEAT-79 AC-6]', () => {
    for (const [label, before, after] of [
      ['plan écrit', planToWrite, writingTests],
      ['tests figés', writingTests, toBuild],
      ['code commité', toBuild, toReview],
      ['revue de la dernière tranche enregistrée', lastSliceToReview, workItemToReview],
      ['tranche suivante', toReview, nextSlice],
      ['revue du chantier enregistrée', workItemToReview, facts({ workItem: { slice: 'work-item', testDrivenPhase: 'implementing', testsCommit: 'abc1234', codeCommitted: true, reviewedCommit: 'abc1234', reviewState: 'current' }, nextCommand: '/atelier:close' })],
    ]) {
      const { plain, compared } = decisionsAfter(before, after)
      assert.notEqual(compared.reason, 'no-progress', `${label} : progrès non vu`)
      assert.deepEqual(compared, plain, label)
    }
  })

  it('voit des tests regelés pendant l’implémentation, la commande restant /atelier:build [FEAT-79 AC-6]', () => {
    const refrozen = facts({ workItem: { testDrivenPhase: 'implementing', testsCommit: 'def5678', codeCommitted: false }, nextCommand: '/atelier:build' })
    const { plain, compared } = decisionsAfter(toBuild, refrozen)
    assert.notEqual(compared.reason, 'no-progress', 'progrès non vu')
    assert.deepEqual(compared, plain)
  })

  it('voit le code commité avant la vérification d’overfit-checker, la commande restant /atelier:build [FEAT-79 AC-6]', () => {
    const builtUnchecked = facts({ workItem: { testDrivenPhase: 'implementing', testsCommit: 'abc1234', codeCommitted: true }, nextCommand: '/atelier:build' })
    const { plain, compared } = decisionsAfter(toBuild, builtUnchecked)
    assert.notEqual(compared.reason, 'no-progress', 'progrès non vu')
    assert.deepEqual(compared, plain)
    assert.equal(compared.command, '/atelier:build')
  })

  it('après un changement de chantier actif, décide comme sans empreinte, même à la même étape [FEAT-79 AC-6]', () => {
    for (const [label, after] of [
      ['autre chantier, même étape', facts({ workItem: { id: 'FEAT-21', directory: '/p/docs/work-items/FEAT-21-y' } })],
      ['plus de chantier actif', facts({ workItem: null, nextCommand: null })],
    ]) {
      const { plain, compared } = decisionsAfter(writingTests, after)
      assert.notEqual(compared.reason, 'no-progress', `${label} : changement non vu`)
      assert.deepEqual(compared, plain, label)
    }
  })
})

describe('autopilot --json --after', () => {
  it('même état : arrêt no-progress, code 0 [FEAT-79 AC-6]', () => {
    const directory = makeSlicedRepository()
    const { fingerprint } = autopilotOf(directory)
    assertNoProgress(autopilotOf(directory, fingerprint), '/atelier:write-tests', 'même état')
  })

  it('voit les tests figés puis le code commité sur le disque [FEAT-79 AC-6]', () => {
    const directory = makeSlicedRepository()
    const writing = autopilotOf(directory)
    commitFiles(directory, { 'test/now.test.mjs': 'test\n' }, 'test: now')
    // Frozen after the test-reviewer pass, as /atelier:write-tests does (trace required since ADR 0035).
    setHeader(directory, 'FEAT-20', { slice: '1', tests_commit: git(directory, 'rev-parse', '--short', 'HEAD').trim(), tests_reviewed_at: '2026-12-10' })
    const building = assertProgressed(directory, writing.fingerprint, 'tests figés')
    assert.equal(building.command, '/atelier:build')
    assertNoProgress(autopilotOf(directory, building.fingerprint), '/atelier:build', 'rien depuis le gel')
    commitFiles(directory, { 'src/now.mjs': 'export const now = 1\n' }, 'feat: now')
    // The code checked by overfit-checker, as /atelier:build records it before the review (ADR 0035).
    setHeader(directory, 'FEAT-20', { overfit_checked_at: '2026-12-10' })
    assert.equal(assertProgressed(directory, building.fingerprint, 'code commité').command, '/atelier:review')
  })

  it('voit le code commité sur le disque avant la trace d’overfit-checker, puis la trace [FEAT-79 AC-6]', () => {
    const directory = makeSlicedRepository()
    commitFiles(directory, { 'test/now.test.mjs': 'test\n' }, 'test: now')
    setHeader(directory, 'FEAT-20', { slice: '1', tests_commit: git(directory, 'rev-parse', '--short', 'HEAD').trim(), tests_reviewed_at: '2026-12-10' })
    const building = autopilotOf(directory)
    assert.equal(building.command, '/atelier:build')
    commitFiles(directory, { 'src/now.mjs': 'export const now = 1\n' }, 'feat: now')
    const unchecked = assertProgressed(directory, building.fingerprint, 'code commité sans trace')
    assert.equal(unchecked.command, '/atelier:build')
    setHeader(directory, 'FEAT-20', { overfit_checked_at: '2026-12-10' })
    assert.equal(assertProgressed(directory, unchecked.fingerprint, 'trace d’overfit-checker').command, '/atelier:review')
  })

  it('voit la revue de la dernière tranche enregistrée, la commande restant /atelier:review [FEAT-79 AC-6]', () => {
    const { directory } = tracedSlice({ slice: 3 })
    const sliceReview = autopilotOf(directory)
    assert.equal(sliceReview.command, '/atelier:review')
    setHeader(directory, 'FEAT-20', { slice: 'work-item' })
    assert.equal(assertProgressed(directory, sliceReview.fingerprint, 'revue de tranche enregistrée').command, '/atelier:review')
  })

  it('voit le changement de chantier actif, à la même étape [FEAT-79 AC-6]', () => {
    const directory = makeSlicedRepository()
    const first = autopilotOf(directory)
    writeWorkItem(directory, { id: 'FEAT-21', tdd: 'yes', files: { 'plan.md': threeSlices } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-21] spec')
    assertNoProgress(autopilotOf(directory, first.fingerprint), '/atelier:write-tests', 'autre chantier écrit, pas désigné')
    pointTo(directory, 'FEAT-21')
    assert.equal(assertProgressed(directory, first.fingerprint, 'chantier actif changé').command, '/atelier:write-tests')
  })

  it('une empreinte tronquée, forgée ou vide fait sortir la commande en erreur, code 2, sans décision [FEAT-79 AC-6]', () => {
    const directory = makeSlicedRepository()
    const { fingerprint } = autopilotOf(directory)
    const decoded = JSON.parse(Buffer.from(fingerprint, 'base64url').toString('utf8'))
    const keys = Object.keys(decoded)
    assert.ok(keys.length > 0, 'l’empreinte réelle porte des faits')
    const { [keys[0]]: _removed, ...withoutKey } = decoded
    for (const [label, after] of [
      ['tronquée', fingerprint.slice(0, Math.floor(fingerprint.length / 2))],
      ['vide', ''],
      ['pas du base64url', '!!pas une empreinte!!'],
      ['pas du JSON', Buffer.from('pas du json', 'utf8').toString('base64url')],
      ['JSON qui n’est pas un objet', reencoded([1, 2])],
      ['null', reencoded(null)],
      ['objet étranger', reencoded({ a: 1 })],
      ['clé manquante', reencoded(withoutKey)],
    ]) {
      assertUnreadable(atelierRun(directory, 'autopilot', '--json', '--after', after), label)
    }
  })

  it('une empreinte illisible est une erreur aussi quand la décision est un arrêt, code 2 [FEAT-79 AC-6]', () => {
    const directory = makeWorkItemsRepository({ branches: { 'feat/FEAT-7-x': [{ id: 'FEAT-7', status: 'draft' }] }, checkout: 'feat/FEAT-7-x' })
    const { fingerprint, reason } = autopilotOf(directory)
    assert.equal(reason, 'reserved-command', 'brouillon : arrêt')
    for (const [label, after] of [
      ['tronquée', fingerprint.slice(0, Math.floor(fingerprint.length / 2))],
      ['objet étranger', reencoded({ a: 1 })],
    ]) {
      assertUnreadable(atelierRun(directory, 'autopilot', '--json', '--after', after), label)
    }
  })

  it('--after sans empreinte est une erreur, code 2, sans décision [FEAT-79 AC-6]', () => {
    assertUnreadable(atelierRun(makeSlicedRepository(), 'autopilot', '--json', '--after'), '--after sans valeur')
  })

  it('une option inconnue, --after=<empreinte> compris, est une erreur, code 2, sans décision, jamais ignorée [FEAT-79 AC-6]', () => {
    const directory = makeSlicedRepository()
    const { fingerprint } = autopilotOf(directory)
    for (const [label, options] of [
      ['--after=<empreinte>', ['--json', `--after=${fingerprint}`]],
      ['option inconnue', ['--json', '--inconnue']],
      ['mot isolé', ['--json', 'build']],
      ['option inconnue après --after', ['--json', '--after', fingerprint, '--verbose']],
    ]) {
      const result = atelierRun(directory, 'autopilot', ...options)
      assertUnreadable(result, label)
      assert.match(result.output, /Usage.*atelier autopilot --json.*--after <empreinte>/, `${label} : usage de la commande`)
    }
  })
})
