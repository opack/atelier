import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { shownVersions } from '../lib/list-versions.mjs'
import { followUpReports, overviewModel } from '../lib/overview.mjs'
import { buildWorkItemIndex } from '../lib/relations.mjs'
import { VOCABULARY } from '../lib/vocabulary.mjs'
import { versionFacts } from '../lib/work-item-facts.mjs'

// The follow-ups section of the overview model (FEAT-88), computed on an index given in memory and on
// report texts given by the caller (read in the reference branch by the CLI): judged in the index
// projected on the reference branch, as `atelier follow-ups` judges them in the current tree.

const CURRENT = 'feat/FEAT-1-x'
const READY = { ready: [], blocked: [], wip: { limit: null, count: 0, reached: false }, warnings: [] }
const { section, closures, dateMarker, none } = VOCABULARY.followUps

// A version of a work item: header from `status` and `fields`, in the directory `directory`.
function version(id, status, fields = {}, directory = `${id}-x`) {
  const data = { id, type: id.split('-')[0], title: `Essai ${id}`, status, ...fields }
  return { id, directory, data, facts: versionFacts({ data, specBody: '', planText: '', files: ['spec.md'] }) }
}

// Index built from versions: `disk` (current tree on disk), `head` (committed version of the current
// branch, the disk one when not given), `branches` (branch name → versions; origin/… is remote).
function indexOf({ disk = [], head = disk, branches = {} }) {
  return buildWorkItemIndex(
    disk.map((entry) => ({ ...entry, path: `/p/docs/work-items/${entry.directory}` })),
    Object.entries(branches).flatMap(([branch, versions]) => versions.map((entry) => ({ ...entry, branch, date: 0, local: !branch.startsWith('origin/') }))),
    head,
  )
}

// The model of `index` with the report texts `reports` (id → text) and the states of its work items `states`
// (id → state), the current branch being CURRENT.
function modelOf(index, { referenceBranch = 'main', reports = {}, states = {} } = {}) {
  return overviewModel({
    index,
    versions: shownVersions(index, CURRENT),
    ready: READY,
    states: new Map(Object.entries(states).map(([id, state]) => [id, { state, causes: [] }])),
    referenceBranch,
    currentBranch: CURRENT,
    mode: 'project',
    generatedAt: '2026-12-09T12:00:00.000Z',
    reports: new Map(Object.entries(reports)),
  })
}

// A report whose « Suites » section lists `items` (lines, written as is under the title).
const report = (...items) => `# Bilan\n\n## ${section}\n\n${items.join('\n')}\n`
const closing = (kind, date) => `  - ${closures[kind]} ${dateMarker} ${date} : constat`

const reportsOf = (index, referenceBranch = 'main') => followUpReports(index, { referenceBranch, currentBranch: CURRENT })
  .slice()
  .sort((a, b) => a.id.localeCompare(b.id))

describe('reports to read in the reference branch', () => {
  it('chantiers done dans la branche de référence, avec le dossier de leur version dans cette branche, même renommé sur la branche courante [FEAT-88 AC-3]', () => {
    const index = indexOf({
      disk: [version('FEAT-10', 'done', {}, 'FEAT-10-nouveau-nom'), version('FEAT-11', 'done', {}, 'FEAT-11-y')],
      branches: {
        main: [version('FEAT-10', 'done', {}, 'FEAT-10-ancien-nom'), version('FEAT-11', 'signed', {}, 'FEAT-11-y'), version('FEAT-12', 'done', {}, 'FEAT-12-z')],
        'feat/FEAT-13-x': [version('FEAT-13', 'done', {}, 'FEAT-13-w')],
      },
    })
    assert.deepEqual(reportsOf(index), [
      { id: 'FEAT-10', directory: 'FEAT-10-ancien-nom' },
      { id: 'FEAT-12', directory: 'FEAT-12-z' },
    ])
  })

  it('branche de référence égale à la branche courante : chantiers done dans sa version commitée, avec le dossier commité, pas celui du disque [FEAT-88 AC-3]', () => {
    const index = indexOf({
      disk: [version('FEAT-10', 'done', {}, 'FEAT-10-renomme-non-commite'), version('FEAT-11', 'done', {}, 'FEAT-11-y')],
      head: [version('FEAT-10', 'done', {}, 'FEAT-10-commite'), version('FEAT-11', 'signed', {}, 'FEAT-11-y')],
    })
    assert.deepEqual(reportsOf(index, CURRENT), [{ id: 'FEAT-10', directory: 'FEAT-10-commite' }])
  })

  it('sans branche de référence : aucun bilan à lire [FEAT-88 AC-6]', () => {
    const index = indexOf({ disk: [version('FEAT-10', 'done')], branches: { main: [version('FEAT-10', 'done')] } })
    assert.deepEqual(followUpReports(index, { referenceBranch: null, currentBranch: CURRENT }), [])
  })
})

describe('follow-ups of the model, on an index in memory', () => {
  it('clés du modèle dans l’ordre du contrat, followUps entre ready et unavailable, schemaVersion 4 [FEAT-88 AC-1]', () => {
    const model = modelOf(indexOf({ disk: [version('FEAT-10', 'signed')] }))
    assert.deepEqual(Object.keys(model), ['schemaVersion', 'generatedAt', 'mode', 'referenceBranch', 'fetch', 'workItems', 'relations', 'ready', 'followUps', 'problems', 'history', 'unavailable'])
    assert.equal(model.schemaVersion, 4)
  })

  it('chaque suite a exactement les clés de atelier follow-ups --json, dans l’ordre (date de clôture, numéro du chantier, numéro de la suite), closedAt vide quand done_at manque [FEAT-88 AC-1]', () => {
    const origins = [
      version('FEAT-20', 'done', { done_at: '2026-12-05' }),
      version('FEAT-3', 'done', { done_at: '2026-12-05' }),
      version('FIX-7', 'done', { done_at: '2026-11-30' }),
      version('TEC-9', 'done'),
    ]
    const index = indexOf({ disk: origins, branches: { main: origins } })
    const model = modelOf(index, {
      reports: {
        'FEAT-20': report('- F1 : vingt un'),
        'FEAT-3': report('- F10 : trois dix', '- F2 : trois deux'),
        'FIX-7': report('- F1 : sept un'),
        'TEC-9': report('- F1 : neuf un'),
      },
    })
    assert.deepEqual(model.followUps.map((entry) => [entry.id, entry.closedAt]), [
      ['TEC-9/F1', ''],
      ['FIX-7/F1', '2026-11-30'],
      ['FEAT-3/F2', '2026-12-05'],
      ['FEAT-3/F10', '2026-12-05'],
      ['FEAT-20/F1', '2026-12-05'],
    ])
    for (const entry of model.followUps) {
      assert.deepEqual(Object.keys(entry), ['id', 'origin', 'text', 'state', 'closedAt', 'by'])
    }
    assert.deepEqual(model.followUps[0], { id: 'TEC-9/F1', origin: 'TEC-9', text: 'neuf un', state: 'open', closedAt: '', by: [] })
  })

  it('citeurs jugés dans la branche de référence : done ferme, en cours met in-progress sans branche même done ailleurs, abandoned ignoré, ligne de fermeture faite ou écartée ferme [FEAT-88 AC-4]', () => {
    const inMain = [
      version('FEAT-10', 'done', { done_at: '2026-12-01' }),
      version('FEAT-11', 'done', { rel_origin: 'FEAT-10/F1' }),
      version('FEAT-12', 'signed', { rel_origin: 'FEAT-10/F2' }),
      version('FEAT-13', 'abandoned', { rel_origin: 'FEAT-10/F3' }),
    ]
    const index = indexOf({
      disk: inMain,
      branches: { main: inMain, 'feat/FEAT-12-x': [version('FEAT-12', 'done', { rel_origin: 'FEAT-10/F2' })] },
    })
    const model = modelOf(index, {
      reports: {
        'FEAT-10': report(
          '- F1 : fermée par un citeur done',
          '- F2 : citée par un chantier en cours',
          '- F3 : citée par un chantier abandonné',
          '- F4 : faite',
          closing('done', '2026-12-02'),
          '- F5 : écartée',
          closing('dismissed', '2026-12-03'),
          '- F6 : ouverte',
        ),
      },
      states: { 'FEAT-10': 'delivered', 'FEAT-11': 'delivered', 'FEAT-12': 'in-progress', 'FEAT-13': 'abandoned' },
    })
    assert.deepEqual(model.followUps, [
      { id: 'FEAT-10/F2', origin: 'FEAT-10', text: 'citée par un chantier en cours', state: 'in-progress', closedAt: '2026-12-01', by: [{ id: 'FEAT-12', state: 'in-progress', branches: [] }] },
      { id: 'FEAT-10/F3', origin: 'FEAT-10', text: 'citée par un chantier abandonné', state: 'open', closedAt: '2026-12-01', by: [] },
      { id: 'FEAT-10/F6', origin: 'FEAT-10', text: 'ouverte', state: 'open', closedAt: '2026-12-01', by: [] },
    ])
  })

  it('citeur absent de la branche de référence, passé done sur la branche courante sans être fusionné : la suite reste, done avec la branche courante [FEAT-88 AC-2]', () => {
    const origin = version('FEAT-10', 'done', { done_at: '2026-12-01' })
    const citer = version('FEAT-14', 'done', { rel_origin: 'FEAT-10/F1' })
    const index = indexOf({ disk: [origin, citer], branches: { main: [origin] } })
    const model = modelOf(index, { reports: { 'FEAT-10': report('- F1 : citée sur la branche courante') }, states: { 'FEAT-10': 'delivered', 'FEAT-14': 'done' } })
    assert.deepEqual(model.followUps, [
      { id: 'FEAT-10/F1', origin: 'FEAT-10', text: 'citée sur la branche courante', state: 'done', closedAt: '2026-12-01', by: [{ id: 'FEAT-14', state: 'done', branches: [CURRENT] }] },
    ])
  })

  it('citeurs supprimés du disque, donc sans état : signé, il ne reprend rien ; done dans la branche de référence, il ferme toujours [FEAT-151 AC-13]', () => {
    const origin = version('FEAT-10', 'done', { done_at: '2026-12-01' })
    const deleted = [version('FEAT-14', 'signed', { rel_origin: 'FEAT-10/F1' }), version('FEAT-15', 'done', { rel_origin: 'FEAT-10/F2' })]
    const model = modelOf(indexOf({ disk: [origin], head: [origin, ...deleted] }), {
      referenceBranch: CURRENT,
      reports: { 'FEAT-10': report('- F1 : citée par un signé', '- F2 : citée par un done') },
      states: { 'FEAT-10': 'delivered' },
    })

    assert.deepEqual(model.followUps.map(({ id, state, by }) => ({ id, state, by })), [{ id: 'FEAT-10/F1', state: 'open', by: [] }])
  })

  it('chantier done seulement sur la branche courante ou sur une autre branche : aucune de ses suites, même si son bilan est fourni [FEAT-88 AC-3]', () => {
    const index = indexOf({
      disk: [version('FEAT-15', 'done', { done_at: '2026-12-01' })],
      branches: {
        main: [version('FEAT-15', 'signed'), version('FEAT-16', 'signed')],
        'feat/FEAT-16-x': [version('FEAT-16', 'done', { done_at: '2026-12-01' })],
      },
    })
    const model = modelOf(index, { reports: { 'FEAT-15': report('- F1 : pas livrée'), 'FEAT-16': report('- F1 : pas livrée non plus') } })
    assert.deepEqual(model.followUps, [])
  })

  it('date de clôture lue dans la version de la branche de référence, pas dans celle de l’arbre courant [FEAT-88 AC-3]', () => {
    const index = indexOf({
      disk: [version('FEAT-10', 'done', { done_at: '2026-12-08' })],
      branches: { main: [version('FEAT-10', 'done', { done_at: '2026-12-01' })] },
    })
    const model = modelOf(index, { reports: { 'FEAT-10': report('- F1 : texte') } })
    assert.deepEqual(model.followUps.map((entry) => entry.closedAt), ['2026-12-01'])
  })

  it('aucun bilan, bilan « Aucune. » ou suites toutes fermées : followUps vide et aucune section indisponible [FEAT-88 AC-5]', () => {
    const inMain = [
      version('FEAT-10', 'done'),
      version('FEAT-11', 'done'),
      version('FEAT-12', 'done'),
      version('FEAT-13', 'done', { rel_origin: 'FEAT-12/F2' }),
    ]
    const index = indexOf({ disk: inMain, branches: { main: inMain } })
    const model = modelOf(index, {
      reports: {
        'FEAT-11': report(none),
        'FEAT-12': report('- F1 : faite', closing('done', '2026-12-02'), '- F2 : fermée par FEAT-13'),
      },
    })
    assert.deepEqual(model.followUps, [])
    assert.deepEqual(model.unavailable, [])
  })

  it('sans branche de référence : followUps vide et section followUps indisponible, faute de branche de référence [FEAT-88 AC-6]', () => {
    const index = indexOf({ disk: [version('FEAT-10', 'done')], branches: { main: [version('FEAT-10', 'done')] } })
    const model = modelOf(index, { referenceBranch: null, reports: { 'FEAT-10': report('- F1 : texte') } })
    assert.deepEqual(model.followUps, [])
    assert.deepEqual(model.unavailable, [{ section: 'followUps', reason: 'no-reference-branch' }])
  })
})
