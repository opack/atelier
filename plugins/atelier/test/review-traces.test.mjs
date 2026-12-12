import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { describe, it } from 'node:test'
import { parseFrontMatter } from '../lib/common.mjs'
import { atelierOk, atelierRun, git, implementedSlice, makeRepository, makeSlicedRepository, makeWorkItemsRepository, setHeader, specFileText, workItemDirectoryOf } from './helpers.mjs'
import { adrRepository, adrRoot, adrText, today } from './helpers-adr.mjs'
import { adrTraceRefusal, freezeTraceRefusal, reviewTraceRefusal, signTraceRefusal } from '../lib/review-traces.mjs'
import { planOf, slicedWorkItem, threeSlices } from './helpers.mjs'
import { reviewTraces } from '../lib/review-traces.mjs'

// `atelier record-review <spec-critic|test-reviewer|overfit-checker> [--adr NNNN]` (FEAT-109): writes
// in the spec header the trace of a reviewer's pass for the current step, and `reviewTraces` in
// `atelier status --json`.

// A draft FEAT-30 on feat/FEAT-30-x, committed and active.
function draftRepository() {
  return makeWorkItemsRepository({ branches: { 'feat/FEAT-30-x': [{ id: 'FEAT-30', status: 'draft', tdd: 'yes', body: '## 1. Contexte\nTexte du brouillon.\n' }] }, checkout: 'feat/FEAT-30-x' })
}

const specPathOf = (directory, id) => resolve(workItemDirectoryOf(directory, id), 'spec.md')
const headerOf = (directory, id) => parseFrontMatter(specFileText(directory, id)).data
const fieldLines = (directory, id, field) => specFileText(directory, id).split(/\r?\n/).filter((line) => line.startsWith(`${field}:`))
const adrsOf = (directory, id) => String(headerOf(directory, id).adrs_reviewed ?? '').split(/[,\s]+/).filter(Boolean)
const statusOf = (directory) => JSON.parse(atelierOk(directory, 'status', '--json'))

// Asserts that the command is refused with code 2 and leaves the repository untouched.
function assertRefusedWithoutWriting(directory, cliArguments, label) {
  const result = atelierRun(directory, 'record-review', ...cliArguments)
  assert.equal(result.status, 2, `${label} : code 2 attendu\n${result.output}`)
  assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=all'), '', `${label} : rien d’écrit`)
}

describe('atelier record-review : enregistrement', () => {
  it('écrit la date du passage de spec-critic dans l’en-tête du brouillon, rien d’autre, et affiche la commande commit-docs de la spec [FEAT-109 AC-1]', () => {
    const directory = draftRepository()
    const before = parseFrontMatter(specFileText(directory, 'FEAT-30'))
    const output = atelierOk(directory, 'record-review', 'spec-critic')
    const after = parseFrontMatter(specFileText(directory, 'FEAT-30'))
    assert.equal(after.data.spec_reviewed_at, today())
    assert.deepEqual({ ...after.data, spec_reviewed_at: undefined }, { ...before.data, spec_reviewed_at: undefined }, 'aucun autre champ touché')
    assert.equal(after.body, before.body, 'aucun contenu de relecture dans la spec')
    const command = output.match(/atelier commit-docs FEAT-30 '[^']+' "([^"]+)"/)
    assert.ok(command, `commande commit-docs absente de\n${output}`)
    assert.equal(resolve(directory, command[1]), specPathOf(directory, 'FEAT-30'), 'la commande commite la spec')
  })

  it('écrit la date du passage de test-reviewer pendant l’écriture des tests [FEAT-109 AC-1]', () => {
    const directory = makeSlicedRepository()
    atelierOk(directory, 'record-review', 'test-reviewer')
    assert.equal(headerOf(directory, 'FEAT-20').tests_reviewed_at, today())
  })

  it('écrit la date du passage d’overfit-checker une fois les tests de la tranche figés [FEAT-109 AC-1]', () => {
    const { directory } = implementedSlice({ slice: 1 })
    atelierOk(directory, 'record-review', 'overfit-checker')
    assert.equal(headerOf(directory, 'FEAT-20').overfit_checked_at, today())
  })

  it('ajoute le numéro d’un ADR proposé du chantier à la liste des ADR relus, même sur une spec signée [FEAT-109 AC-1]', () => {
    const directory = adrRepository({ proposed: { '0014-nouvelle.md': adrText('0014'), '0015-autre.md': adrText('0015') } })
    atelierOk(directory, 'record-review', 'spec-critic', '--adr', '0014')
    assert.deepEqual(adrsOf(directory, 'FEAT-20'), ['0014'])
    atelierOk(directory, 'record-review', 'spec-critic', '--adr', '0015')
    assert.deepEqual(adrsOf(directory, 'FEAT-20').sort(), ['0014', '0015'])
  })

  it('remplace la date d’une trace déjà enregistrée, sans doublon, et ne répète pas un ADR déjà relu [FEAT-109 AC-5]', () => {
    const draft = draftRepository()
    setHeader(draft, 'FEAT-30', { spec_reviewed_at: '2026-01-01' })
    atelierOk(draft, 'record-review', 'spec-critic')
    assert.equal(headerOf(draft, 'FEAT-30').spec_reviewed_at, today())
    assert.equal(fieldLines(draft, 'FEAT-30', 'spec_reviewed_at').length, 1, 'une seule ligne spec_reviewed_at')

    const writing = makeSlicedRepository()
    setHeader(writing, 'FEAT-20', { tests_reviewed_at: '2026-01-01' })
    atelierOk(writing, 'record-review', 'test-reviewer')
    atelierOk(writing, 'record-review', 'test-reviewer')
    assert.equal(headerOf(writing, 'FEAT-20').tests_reviewed_at, today())
    assert.equal(fieldLines(writing, 'FEAT-20', 'tests_reviewed_at').length, 1, 'une seule ligne tests_reviewed_at')

    const { directory: implemented } = implementedSlice({ slice: 1, extra: { overfit_checked_at: '2026-01-01' } })
    atelierOk(implemented, 'record-review', 'overfit-checker')
    assert.equal(headerOf(implemented, 'FEAT-20').overfit_checked_at, today())
    assert.equal(fieldLines(implemented, 'FEAT-20', 'overfit_checked_at').length, 1, 'une seule ligne overfit_checked_at')

    const adr = adrRepository({ proposed: { '0014-nouvelle.md': adrText('0014') } })
    atelierOk(adr, 'record-review', 'spec-critic', '--adr', '0014')
    atelierOk(adr, 'record-review', 'spec-critic', '--adr', '0014')
    assert.deepEqual(adrsOf(adr, 'FEAT-20'), ['0014'])
    assert.equal(fieldLines(adr, 'FEAT-20', 'adrs_reviewed').length, 1, 'une seule ligne adrs_reviewed')
  })

  it('rend les traces enregistrées dans reviewTraces de status --json [FEAT-109 AC-1, AC-5]', () => {
    const directory = adrRepository({ proposed: { '0014-nouvelle.md': adrText('0014') } })
    assert.deepEqual(statusOf(directory).workItem.reviewTraces, { spec: null, tests: null, overfit: null, adrs: [] }, 'aucune trace')
    atelierOk(directory, 'record-review', 'test-reviewer')
    atelierOk(directory, 'record-review', 'spec-critic', '--adr', '0014')
    assert.deepEqual(statusOf(directory).workItem.reviewTraces, { spec: null, tests: today(), overfit: null, adrs: ['0014'] })
    setHeader(directory, 'FEAT-20', { spec_reviewed_at: '2026-12-01' })
    assert.equal(statusOf(directory).workItem.reviewTraces.spec, '2026-12-01')
  })
})

describe('atelier record-review : refus', () => {
  it('refuse sans chantier actif, sans rien écrire [FEAT-109 AC-4]', () => {
    assertRefusedWithoutWriting(makeRepository(), ['spec-critic'], 'sans chantier actif')
  })

  it('refuse un relecteur absent ou inconnu, sans rien écrire [FEAT-109 AC-4]', () => {
    const directory = draftRepository()
    assertRefusedWithoutWriting(directory, [], 'sans relecteur')
    assertRefusedWithoutWriting(directory, ['inconnu'], 'relecteur inconnu')
    assertRefusedWithoutWriting(directory, ['reviewer'], 'reviewer, dont la trace est la section de review.md')
  })

  it('refuse spec-critic sur une spec déjà signée, sans rien écrire [FEAT-109 AC-4]', () => {
    assertRefusedWithoutWriting(makeSlicedRepository(), ['spec-critic'], 'spec signée')
  })

  it('refuse test-reviewer hors de l’écriture des tests : tests figés, tranche sans TDD [FEAT-109 AC-4]', () => {
    assertRefusedWithoutWriting(implementedSlice({ slice: 1 }).directory, ['test-reviewer'], 'tests figés')
    assertRefusedWithoutWriting(makeSlicedRepository({ header: { slice_tdd: 'no' } }), ['test-reviewer'], 'tranche « TDD : non »')
    assertRefusedWithoutWriting(makeSlicedRepository({ tdd: 'no' }), ['test-reviewer'], 'chantier sans TDD')
  })

  it('refuse test-reviewer sur une spec en brouillon, même en TDD, sans rien écrire [FEAT-109 AC-4]', () => {
    assertRefusedWithoutWriting(draftRepository(), ['test-reviewer'], 'brouillon tdd: yes')
  })

  it('refuse overfit-checker dans une tranche sans TDD ou avant le gel de ses tests [FEAT-109 AC-4]', () => {
    assertRefusedWithoutWriting(implementedSlice({ slice: 1, tdd: 'no' }).directory, ['overfit-checker'], 'chantier sans TDD')
    assertRefusedWithoutWriting(makeSlicedRepository({ header: { slice_tdd: 'no' } }), ['overfit-checker'], 'tranche « TDD : non »')
    assertRefusedWithoutWriting(makeSlicedRepository(), ['overfit-checker'], 'tests pas encore figés')
  })

  it('refuse un ADR qui n’est pas proposé dans le dossier du chantier actif, sans rien écrire [FEAT-109 AC-4]', () => {
    const directory = adrRepository({ main: { [`${adrRoot}/0001-un.md`]: adrText('0001') }, proposed: { '0014-nouvelle.md': adrText('0014') } })
    git(directory, 'add', '-A')
    git(directory, 'commit', '-q', '-m', 'docs: adr proposé')
    assertRefusedWithoutWriting(directory, ['spec-critic', '--adr', '0001'], 'ADR déjà accepté')
    assertRefusedWithoutWriting(directory, ['spec-critic', '--adr', '0099'], 'ADR inexistant')
    assertRefusedWithoutWriting(directory, ['spec-critic', '--adr'], 'numéro absent')
  })
})

// The refusals for want of a trace, as pure functions (FEAT-109 OD3, OD11).
const workItemWith = (data, plan = threeSlices) => slicedWorkItem(data, { plan })

describe('refus pour trace manquante (fonctions pures)', () => {
  it('signTraceRefusal : rien avec la trace de spec-critic ; sans elle, un refus qui nomme spec-critic et /atelier:sign [FEAT-109 AC-2]', () => {
    assert.equal(signTraceRefusal(workItemWith({ status: 'draft', spec_reviewed_at: '2026-12-10' })), null)
    for (const data of [{ status: 'draft' }, { status: 'draft', spec_reviewed_at: '' }]) {
      const refusal = signTraceRefusal(workItemWith(data))
      assert.match(refusal ?? '', /spec-critic/, JSON.stringify(data))
      assert.match(refusal ?? '', /\/atelier:sign/, JSON.stringify(data))
    }
  })

  it('freezeTraceRefusal : rien avec la trace de test-reviewer ; sans elle, un refus qui nomme test-reviewer et /atelier:write-tests [FEAT-109 AC-6]', () => {
    assert.equal(freezeTraceRefusal(workItemWith({ tests_reviewed_at: '2026-12-10' })), null)
    for (const data of [{}, { tests_reviewed_at: '' }]) {
      const refusal = freezeTraceRefusal(workItemWith(data))
      assert.match(refusal ?? '', /test-reviewer/, JSON.stringify(data))
      assert.match(refusal ?? '', /\/atelier:write-tests/, JSON.stringify(data))
    }
  })

  it('reviewTraceRefusal : exigée seulement pour une tranche en TDD, hors revue du chantier ; le refus nomme la tranche, overfit-checker et /atelier:build [FEAT-109 AC-9, AC-10]', () => {
    assert.equal(reviewTraceRefusal(workItemWith({ slice: '2', tests_commit: 'abc1234', overfit_checked_at: '2026-12-10' }), true), null, 'trace présente')
    assert.equal(reviewTraceRefusal(workItemWith({ slice: '2' }), false), null, 'tranche sans TDD')
    assert.equal(reviewTraceRefusal(workItemWith({ slice: 'chantier', last_slice: '3', tests_commit: 'abc1234' }), true), null, 'revue du chantier')
    const sliced = reviewTraceRefusal(workItemWith({ slice: '2', tests_commit: 'abc1234' }), true)
    assert.match(sliced ?? '', /tranche 2 de FEAT-20/)
    assert.match(sliced ?? '', /overfit-checker/)
    assert.match(sliced ?? '', /\/atelier:build/)
    const single = reviewTraceRefusal(workItemWith({ tests_commit: 'abc1234', overfit_checked_at: '' }, planOf([1])), true)
    assert.match(single ?? '', /FEAT-20/, 'tranche unique : le chantier')
    assert.doesNotMatch(single ?? '', /tranche \d/, 'tranche unique : pas de numéro de tranche')
    assert.match(single ?? '', /overfit-checker/)
  })

  it('adrTraceRefusal : le numéro exact dans adrs_reviewed, quels que soient les séparateurs ; absent ou seulement proche, un refus qui nomme spec-critic et /atelier:adr [FEAT-109 AC-15]', () => {
    for (const adrs of ['0014', '0013,0014', '0013 ,  0014,0015', '0013, 0014 0015']) {
      assert.equal(adrTraceRefusal(workItemWith({ adrs_reviewed: adrs }), '0014'), null, adrs)
    }
    for (const data of [{}, { adrs_reviewed: '' }, { adrs_reviewed: '014, 00140' }, { adrs_reviewed: '0015' }]) {
      const refusal = adrTraceRefusal(workItemWith(data), '0014')
      assert.match(refusal ?? '', /0014/, JSON.stringify(data))
      assert.match(refusal ?? '', /spec-critic/, JSON.stringify(data))
      assert.match(refusal ?? '', /\/atelier:adr/, JSON.stringify(data))
    }
  })
})

describe('traces lues dans l’en-tête (fonction pure)', () => {
  it('reviewTraces : une trace vide ou faite d’espaces est absente (null), comme pour les refus [FEAT-109 AC-1]', () => {
    const traces = reviewTraces({ spec_reviewed_at: '  ', tests_reviewed_at: '', overfit_checked_at: '2026-12-10' })
    assert.equal(traces.spec, null, 'espaces')
    assert.equal(traces.tests, null, 'vide')
    assert.equal(traces.overfit, '2026-12-10')
    assert.equal(signTraceRefusal({ id: 'FEAT-30', spec: { data: { spec_reviewed_at: '  ' } } }) === null, false, 'le refus de sign lit la même absence')
  })
})
