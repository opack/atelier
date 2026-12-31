import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { assertLine, atelierOk, atelierRun, commitSpec, git, makeRepository, makeWorkItemsRepository, planNotAccepted, writeWorkItem } from './helpers.mjs'
import { overviewOf } from './helpers-overview.mjs'

// The `atelier follow-ups` command: open and in-progress follow-ups of the work items done in the
// current tree, with the work items that cite them, here or on other branches.

const report = (suites) => `# Bilan : essai\n\n## 6. Dette assumée\n- une limite.\n\n## 7. Suites\n${suites}\n`
const done = (id, doneAt, suites, relations = {}) => ({ id, status: 'done', relations: { done_at: doneAt, ...relations }, files: { 'report.md': report(suites) } })
// A work item that takes up the follow-up `origin`, its plan not accepted yet.
const citing = (id, status, origin) => ({ id, status, relations: { ...planNotAccepted, rel_origin: origin } })

// main: REF-29 (done 2026-11-10, F10 written before F2), TEC-9 and FIX-22 (done 2026-11-20, sorted
// by number), TEC-51 (done, closes FIX-22/F4), FEAT-52 (signed, works on REF-29/F1), FEAT-53
// (abandoned, cited REF-29/F2), FEAT-54 (signed, its report is not read); FEAT-50 only on its
// branch, works on FIX-22/F3.
function repository() {
  return makeWorkItemsRepository({
    main: [
      done('FIX-22', '2026-11-20', [
        '- F1 : relire les messages',
        '- F2 : nettoyer la branche',
        '  - écartée le 2026-11-21 : déjà fait à la main',
        '- F3 : signaler un commentaire non refermé',
        '- F4 : factoriser la lecture des diffs',
        '- F5 : vérifier au prochain bump',
        '  - faite le 2026-13-01 : vérifié',
      ].join('\n')),
      done('REF-29', '2026-11-10', '- F1 : isoler GIT_DIR des dépôts jetables\n- F10 : écrite avant F2\n- F2 : alléger helpers.mjs'),
      done('TEC-9', '2026-11-20', '- F1 : corriger next-id qui prend AC-27 pour un ID'),
      done('TEC-51', '2026-11-25', 'Aucune.', { rel_origin: 'FIX-22/F4' }),
      citing('FEAT-52', 'signed', 'REF-29/F1'),
      citing('FEAT-53', 'abandoned', 'REF-29/F2'),
      { id: 'FEAT-54', status: 'signed', files: { 'report.md': report('- F1 : pas encore close') } },
    ],
    branches: { 'feat/FEAT-50-x': [citing('FEAT-50', 'signed', 'FIX-22/F3')] },
  })
}

describe('atelier follow-ups', () => {
  it('--json : suites ouvertes et en cours des chantiers done, triées par done_at, numéro de chantier, numéro de suite [FEAT-45 AC-5]', () => {
    const followUps = JSON.parse(atelierOk(repository(), 'follow-ups', '--json'))
    assert.deepEqual(followUps, [
      { id: 'REF-29/F1', origin: 'REF-29', text: 'isoler GIT_DIR des dépôts jetables', state: 'ready', closedAt: '2026-11-10', by: [{ id: 'FEAT-52', state: 'ready', branches: [] }] },
      { id: 'REF-29/F2', origin: 'REF-29', text: 'alléger helpers.mjs', state: 'open', closedAt: '2026-11-10', by: [] },
      { id: 'REF-29/F10', origin: 'REF-29', text: 'écrite avant F2', state: 'open', closedAt: '2026-11-10', by: [] },
      { id: 'TEC-9/F1', origin: 'TEC-9', text: 'corriger next-id qui prend AC-27 pour un ID', state: 'open', closedAt: '2026-11-20', by: [] },
      { id: 'FIX-22/F1', origin: 'FIX-22', text: 'relire les messages', state: 'open', closedAt: '2026-11-20', by: [] },
      { id: 'FIX-22/F3', origin: 'FIX-22', text: 'signaler un commentaire non refermé', state: 'ready', closedAt: '2026-11-20', by: [{ id: 'FEAT-50', state: 'ready', branches: ['feat/FEAT-50-x'] }] },
      { id: 'FIX-22/F5', origin: 'FIX-22', text: 'vérifier au prochain bump', state: 'open', closedAt: '2026-11-20', by: [] },
    ])
  })

  it('sortie texte : identifiant complet, texte, état, date de clôture, chantiers qui la traitent ici ou sur leurs branches [FEAT-45 AC-5]', () => {
    const output = atelierOk(repository(), 'follow-ups')
    assertLine(output, [/REF-29\/F1/, /isoler GIT_DIR/, /prêt/i, /FEAT-52/, /ici/])
    assertLine(output, [/FIX-22\/F3/, /prêt/i, /FEAT-50/, /feat\/FEAT-50-x/])
    assertLine(output, [/TEC-9\/F1/, /corriger next-id/, /ouverte/i])
    assert.match(output, /2026-11-10/)
    assert.match(output, /2026-11-20/)
    for (const hidden of ['FIX-22/F2', 'FIX-22/F4', 'FEAT-54/F1', 'pas encore close']) {
      assert.ok(!output.includes(hidden), `${hidden} ne doit pas apparaître\n${output}`)
    }
  })

  it('signale une ligne de fermeture mal formée avec sa suite, qui reste ouverte [FEAT-45 AC-5]', () => {
    const output = atelierOk(repository(), 'follow-ups')
    assertLine(output, [/FIX-22\/F5/, /mal formée/i])
    assert.match(output, /2026-13-01/)
    assertLine(output, [/FIX-22\/F5/, /ouverte/i])
  })

  it('sans suite ouverte, le dit et sort avec le code 0 ; --json rend un tableau vide [FEAT-45 AC-5]', () => {
    const directory = makeWorkItemsRepository({
      main: [
        done('FIX-22', '2026-11-20', '- F1 : relire les messages\n  - faite le 2026-11-21 : relu'),
        done('TEC-9', '2026-11-20', 'Aucune.'),
      ],
    })
    assert.match(atelierOk(directory, 'follow-ups'), /aucune suite/i)
    assert.deepEqual(JSON.parse(atelierOk(directory, 'follow-ups', '--json')), [])
  })
})

describe('state of a follow-up that another work item works on', () => {
  const started = (id, origin) => ({ id, status: 'signed', relations: { rel_origin: origin }, files: { 'plan.md': '# Plan\n' } })
  const summaryOf = (followUps) => followUps.map(({ id, state, by }) => ({ id, state, by }))

  // Fails unless `atelier follow-ups` and `atelier overview` both give the follow-ups `expected`.
  function assertBothGive(directory, expected) {
    assert.deepEqual(summaryOf(JSON.parse(atelierOk(directory, 'follow-ups', '--json'))), expected, 'atelier follow-ups')
    assert.deepEqual(summaryOf(overviewOf(directory).model.followUps), expected, 'atelier overview')
  }

  it('l’état du chantier qui la reprend, le plus avancé à plusieurs, ouverte sans chantier ou s’il est abandonné ; le même dans la vue d’ensemble [FEAT-151 AC-13]', () => {
    const suites = ['- F1 : libre', '- F2 : un abandonné', '- F3 : un brouillon', '- F4 : un prêt', '- F5 : un en cours', '- F6 : un brouillon et un en cours']
    const directory = makeWorkItemsRepository({
      main: [
        done('FIX-10', '2026-11-20', suites.join('\n')),
        citing('FEAT-2', 'abandoned', 'FIX-10/F2'),
        citing('FEAT-4', 'signed', 'FIX-10/F4'),
        started('FEAT-5', 'FIX-10/F5'),
        citing('FEAT-6', 'draft', 'FIX-10/F6'),
        started('FEAT-7', 'FIX-10/F6'),
      ],
      branches: { 'feat/FEAT-3-x': [citing('FEAT-3', 'draft', 'FIX-10/F3')] },
    })

    assertBothGive(directory, [
      { id: 'FIX-10/F1', state: 'open', by: [] },
      { id: 'FIX-10/F2', state: 'open', by: [] },
      { id: 'FIX-10/F3', state: 'draft', by: [{ id: 'FEAT-3', state: 'draft', branches: ['feat/FEAT-3-x'] }] },
      { id: 'FIX-10/F4', state: 'ready', by: [{ id: 'FEAT-4', state: 'ready', branches: [] }] },
      { id: 'FIX-10/F5', state: 'in-progress', by: [{ id: 'FEAT-5', state: 'in-progress', branches: [] }] },
      {
        id: 'FIX-10/F6',
        state: 'in-progress',
        by: [{ id: 'FEAT-6', state: 'draft', branches: [] }, { id: 'FEAT-7', state: 'in-progress', branches: [] }],
      },
    ])
  })

  // On main, FIX-10/F1 is cited by FEAT-11, which only exists on its branch, with `status`.
  const citedOnItsBranch = (status) => makeWorkItemsRepository({
    main: [done('FIX-10', '2026-11-20', '- F1 : reprise ailleurs')],
    branches: { 'feat/FEAT-11-x': [citing('FEAT-11', status, 'FIX-10/F1')] },
  })

  it('done sur la seule branche du chantier : done ; plus listée une fois le chantier fusionné [FEAT-151 AC-14]', () => {
    const directory = citedOnItsBranch('done')
    assertBothGive(directory, [{ id: 'FIX-10/F1', state: 'done', by: [{ id: 'FEAT-11', state: 'done', branches: ['feat/FEAT-11-x'] }] }])

    git(directory, 'merge', '-q', '--no-edit', 'feat/FEAT-11-x')
    assertBothGive(directory, [])
  })

  it('abandonné sur la seule branche du chantier : ouverte [FEAT-151 AC-15]', () => {
    assertBothGive(citedOnItsBranch('abandoned'), [{ id: 'FIX-10/F1', state: 'open', by: [] }])
  })

  it('sur une branche en retard, livrée quand le chantier est done dans la branche de référence [FEAT-151 AC-16]', () => {
    const directory = makeWorkItemsRepository({
      main: [done('FIX-10', '2026-11-20', '- F1 : reprise'), citing('FEAT-11', 'signed', 'FIX-10/F1')],
      branches: { 'chore/en-retard': [] },
    })
    writeWorkItem(directory, citing('FEAT-11', 'done', 'FIX-10/F1'))
    commitSpec(directory)
    git(directory, 'switch', '-q', 'chore/en-retard')

    const followUps = JSON.parse(atelierOk(directory, 'follow-ups', '--json'))
    assert.deepEqual(summaryOf(followUps), [{ id: 'FIX-10/F1', state: 'delivered', by: [{ id: 'FEAT-11', state: 'delivered', branches: [] }] }])
  })

  it('sans branche de référence, répond en le signalant, et un chantier signé pas commencé donne signed [FEAT-151 AC-16]', () => {
    const directory = makeRepository('trunk')
    writeWorkItem(directory, done('FIX-10', '2026-11-20', '- F1 : reprise'))
    writeWorkItem(directory, citing('FEAT-11', 'signed', 'FIX-10/F1'))
    commitSpec(directory)

    const { status, stdout, stderr } = atelierRun(directory, 'follow-ups', '--json')
    assert.equal(status, 0, stderr)
    assert.deepEqual(summaryOf(JSON.parse(stdout)), [{ id: 'FIX-10/F1', state: 'signed', by: [{ id: 'FEAT-11', state: 'signed', branches: [] }] }])
    assert.match(stderr, /branche de référence est introuvable/)
  })
})
