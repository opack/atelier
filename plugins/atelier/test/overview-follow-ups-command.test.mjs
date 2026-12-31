import assert from 'node:assert/strict'
import { appendFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { git, makeWorkItemsRepository, planNotAccepted, pointTo, temporaryDirectory, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { commitAll, overviewOf, run } from './helpers-overview.mjs'

// `atelier overview --json`, section `followUps` (FEAT-88 slice 2): the follow-ups of the reports read
// in the tree of the reference branch, judged on the index projected on it, never on the disk.

const FOLLOW_UP_KEYS = ['by', 'closedAt', 'id', 'origin', 'state', 'text']

const report = (suites) => `# Bilan : essai\n\n## 6. Dette assumée\n- une limite.\n\n## 7. Suites\n${suites}\n`
const done = (id, doneAt, suites, relations = {}) => ({ id, status: 'done', relations: { done_at: doneAt, ...relations }, files: { 'report.md': report(suites) } })
// A work item that takes up the follow-up `origin`, its plan not accepted yet.
const citing = (id, status, origin, relations = {}) => ({ id, status, relations: { ...planNotAccepted, rel_origin: origin, ...relations } })

const FIX_10_SUITES = [
  '- F1 : relire les messages',
  '- F2 : citée par un chantier en cours',
  '- F3 : fermée par une ligne',
  '  - faite le 2026-11-21 : relu',
  '- F4 : citée par un chantier done',
  '- F5 : citée par un chantier abandonné',
  '- F6 : citée par un chantier done ailleurs',
  '- F7 : fermée sur la branche courante par un commit',
  '- F8 : fermée sur la branche courante sans commit',
  '- F9 : citée par un chantier absent de la référence',
]

// A repository whose reference branch is origin/main, checked out on feat/FEAT-15-x (current branch):
// - main (pushed): FIX-10 done (2026-11-20, F1 to F9), REF-20 done (2026-11-10) in REF-20-x, FEAT-11
//   (signed, cites FIX-10/F2), FEAT-12 (done, closes FIX-10/F4), FEAT-13 (abandoned, cites FIX-10/F5),
//   FEAT-14 (signed, cites FIX-10/F6);
// - feat/FEAT-14-x: FEAT-14 done;
// - feat/FEAT-15-x, committed: FEAT-15 done citing FIX-10/F9, TEC-30 done with its own follow-up,
//   F7 closed by a line, REF-20 moved to REF-20-renomme with another text;
// - on the disk only: F8 closed by a line, F1 text changed, F10 added to the report of FIX-10.
function referenceWorld() {
  const directory = makeWorkItemsRepository({
    main: [
      done('FIX-10', '2026-11-20', FIX_10_SUITES.join('\n')),
      done('REF-20', '2026-11-10', '- F1 : lue dans la branche de référence'),
      citing('FEAT-11', 'signed', 'FIX-10/F2'),
      citing('FEAT-12', 'done', 'FIX-10/F4', { done_at: '2026-11-22' }),
      citing('FEAT-13', 'abandoned', 'FIX-10/F5'),
      citing('FEAT-14', 'signed', 'FIX-10/F6'),
    ],
    branches: { 'feat/FEAT-14-x': [citing('FEAT-14', 'done', 'FIX-10/F6', { done_at: '2026-11-23' })] },
  })
  const origin = temporaryDirectory('atelier-feat88-origin-')
  git(origin, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', 'origin', origin)
  git(directory, 'push', '-q', 'origin', 'main')
  git(directory, 'fetch', '-q', 'origin')

  git(directory, 'switch', '-q', '-c', 'feat/FEAT-15-x', 'main')
  writeWorkItem(directory, citing('FEAT-15', 'done', 'FIX-10/F9', { done_at: '2026-11-24' }))
  writeWorkItem(directory, done('TEC-30', '2026-11-24', '- F1 : suite d’un bilan non fusionné'))
  const fix10Report = join(workItemDirectoryOf(directory, 'FIX-10'), 'report.md')
  const withF7Closed = FIX_10_SUITES.flatMap((line) => line.startsWith('- F7') ? [line, '  - faite le 2026-11-25 : fait'] : [line])
  writeFileSync(fix10Report, report(withF7Closed.join('\n')))
  git(directory, 'mv', join('docs', 'work-items', 'REF-20-x'), join('docs', 'work-items', 'REF-20-renomme'))
  writeFileSync(join(directory, 'docs', 'work-items', 'REF-20-renomme', 'report.md'), report('- F1 : lue dans la branche courante'))
  commitAll(directory, 'docs(work-items): [FEAT-15] branche')
  pointTo(directory, 'FEAT-15')

  const onDisk = withF7Closed
    .map((line) => line.startsWith('- F1 :') ? '- F1 : texte modifié sans commit' : line)
    .flatMap((line) => line.startsWith('- F8') ? [line, '  - écartée le 2026-11-26 : inutile'] : [line])
  writeFileSync(fix10Report, report([...onDisk, '- F10 : ajoutée sans commit'].join('\n')))
  return directory
}

describe('atelier overview --json, follow-ups judged in the reference branch', () => {
  const directory = referenceWorld()
  let computed = null
  const modelOf = () => (computed ??= overviewOf(directory).model)
  const followUp = (id) => modelOf().followUps.find((entry) => entry.id === id)
  const ids = () => modelOf().followUps.map((entry) => entry.id)

  it('clé followUps aux entrées de clés exactes, dans l’ordre de atelier follow-ups (date de clôture, numéro de chantier, numéro de suite), schemaVersion 5 [FEAT-88 AC-1]', () => {
    const model = modelOf()
    assert.equal(model.referenceBranch, 'origin/main')
    assert.equal(model.schemaVersion, 5)
    assert.deepEqual(model.unavailable, [])
    assert.deepEqual(ids(), ['REF-20/F1', 'FIX-10/F1', 'FIX-10/F2', 'FIX-10/F5', 'FIX-10/F6', 'FIX-10/F7', 'FIX-10/F8', 'FIX-10/F9'])
    for (const entry of model.followUps) {
      assert.deepEqual(Object.keys(entry).sort(), FOLLOW_UP_KEYS, entry.id)
    }
    assert.deepEqual(followUp('FIX-10/F1'), { id: 'FIX-10/F1', origin: 'FIX-10', text: 'relire les messages', state: 'open', closedAt: '2026-11-20', by: [] })
  })

  it('fermée sur la seule branche courante (ligne commitée ou non, citeur done absent de la référence) : la suite reste, à l’état done avec la branche courante pour le citeur [FEAT-88 AC-2]', () => {
    assert.equal(followUp('FIX-10/F7')?.state, 'open', 'fermeture commitée sur la branche courante seulement')
    assert.equal(followUp('FIX-10/F8')?.state, 'open', 'fermeture non commitée')
    assert.deepEqual(followUp('FIX-10/F9'), {
      id: 'FIX-10/F9', origin: 'FIX-10', text: 'citée par un chantier absent de la référence', state: 'done', closedAt: '2026-11-20',
      by: [{ id: 'FEAT-15', state: 'done', branches: ['feat/FEAT-15-x'] }],
    })
  })

  it('bilan d’un chantier done hors de la référence ignoré, bilan modifié sur le disque ignoré, dossier renommé lu dans la référence [FEAT-88 AC-3]', () => {
    assert.ok(!ids().some((id) => id.startsWith('TEC-30/')), ids().join(', '))
    assert.ok(!ids().includes('FIX-10/F10'), 'suite ajoutée sans commit')
    assert.equal(followUp('FIX-10/F1')?.text, 'relire les messages')
    assert.deepEqual(followUp('REF-20/F1'), { id: 'REF-20/F1', origin: 'REF-20', text: 'lue dans la branche de référence', state: 'open', closedAt: '2026-11-10', by: [] })
  })

  it('citeurs jugés dans la référence : done ferme, signé donne son état avec branches vides même done ailleurs, abandonné ignoré, ligne de fermeture ferme [FEAT-88 AC-4]', () => {
    assert.ok(!ids().includes('FIX-10/F4'), 'citée par un chantier done')
    assert.ok(!ids().includes('FIX-10/F3'), 'fermée par une ligne')
    assert.deepEqual(followUp('FIX-10/F2')?.by, [{ id: 'FEAT-11', state: 'ready', branches: [] }])
    assert.equal(followUp('FIX-10/F2')?.state, 'ready')
    assert.deepEqual(followUp('FIX-10/F5')?.by, [])
    assert.equal(followUp('FIX-10/F5')?.state, 'open')
    assert.deepEqual(followUp('FIX-10/F6')?.by, [{ id: 'FEAT-14', state: 'done', branches: [] }])
    assert.equal(followUp('FIX-10/F6')?.state, 'done')
  })
})

describe('atelier overview --json on the reference branch itself', () => {
  it('sur main sans remote (référence = branche courante, arbre commité) : mêmes suites que atelier follow-ups --json, citeurs compris [FEAT-88 AC-1]', () => {
    const directory = makeWorkItemsRepository({
      main: [
        done('FIX-22', '2026-11-20', '- F1 : relire les messages\n- F2 : nettoyer la branche\n  - écartée le 2026-11-21 : fait\n- F3 : signaler un commentaire'),
        done('REF-29', '2026-11-10', '- F1 : isoler GIT_DIR\n- F10 : écrite avant F2\n- F2 : alléger helpers.mjs'),
        citing('FEAT-52', 'signed', 'REF-29/F1'),
        citing('FEAT-53', 'abandoned', 'REF-29/F2'),
      ],
      branches: { 'feat/FEAT-50-x': [citing('FEAT-50', 'signed', 'FIX-22/F3')] },
    })
    const listed = run(directory, 'follow-ups', '--json')
    assert.equal(listed.status, 0, listed.output)
    const { model } = overviewOf(directory)
    assert.equal(model.referenceBranch, 'main')
    const comparable = (entries) => entries.map(({ id, origin, text, state, closedAt, by }) => ({ id, origin, text, state, closedAt, by: by.map((citer) => citer.id) }))
    const expected = comparable(JSON.parse(listed.stdout))
    assert.equal(expected.length, 5, listed.stdout)
    assert.deepEqual(comparable(model.followUps), expected)
  })
})

describe('atelier overview --json in a companion, follow-ups', () => {
  it('suites jugées dans l’arbre commité de la branche du compagnon, jamais dans le dépôt du projet [FEAT-88 AC-7]', () => {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1', 'FEAT-2'], { branchFormat: null })
    git(companion, 'switch', '-q', '-c', 'trunk')
    writeWorkItem(companion, done('FEAT-1', '2026-11-20', '- F1 : ouverte\n- F2 : citée par FEAT-2\n- F3 : fermée\n  - faite le 2026-11-21 : fait'))
    writeWorkItem(companion, citing('FEAT-2', 'signed', 'FEAT-1/F2', { branch: '' }))
    commitAll(companion)
    appendFileSync(join(workItemDirectoryOf(companion, 'FEAT-1'), 'report.md'), '  - faite le 2026-11-22 : non commitée\n- F4 : ajoutée sans commit\n')
    const project = clientWithDecoys()
    writeWorkItem(project, done('FEAT-8', '2026-11-20', '- F1 : leurre du projet'))
    commitAll(project, 'fix: [FEAT-8] leurre du client')
    writeRegistry(configDir, { 'github.com/client/app': companion })

    const result = inClient(project, configDir, 'overview', '--json')
    assert.equal(result.status, 0, result.output)
    const model = JSON.parse(result.stdout)
    assert.equal(model.referenceBranch, 'trunk')
    assert.deepEqual(model.followUps, [
      { id: 'FEAT-1/F1', origin: 'FEAT-1', text: 'ouverte', state: 'open', closedAt: '2026-11-20', by: [] },
      { id: 'FEAT-1/F2', origin: 'FEAT-1', text: 'citée par FEAT-2', state: 'ready', closedAt: '2026-11-20', by: [{ id: 'FEAT-2', state: 'ready', branches: [] }] },
    ])
  })
})

// The git processes of a run of `atelier overview --json`: one trace file each in a directory
// (GIT_TRACE2_EVENT), counted recursively (a measurement of the suite may redirect them to a subfolder).
function gitProcessesOf(directory, cliArguments = ['overview', '--json']) {
  const traces = temporaryDirectory('atelier-feat88-trace-')
  const result = atelierWithEnv(directory, { GIT_TRACE2_EVENT: traces }, ...cliArguments)
  assert.equal(result.status, 0, result.output)
  const count = (folder) => readdirSync(folder, { withFileTypes: true })
    .reduce((total, entry) => total + (entry.isDirectory() ? count(join(folder, entry.name)) : 1), 0)
  return { processes: count(traces), model: JSON.parse(result.stdout) }
}

// Three work items on main with one follow-up each, the `n` first done (their reports to read), the
// others signed: the same index for every `n`.
function reportsWorld(n) {
  const directory = makeWorkItemsRepository({
    main: ['FIX-1', 'FIX-2', 'FIX-3'].map((id, position) => position < n
      ? done(id, '2026-11-20', `- F1 : suite de ${id}`)
      : { id, status: 'signed', files: { 'report.md': report(`- F1 : suite de ${id}`) } }),
  })
  return directory
}

describe('atelier overview --json, git processes', () => {
  it('appels à git indépendants du nombre de bilans : au plus un de plus pour 1 bilan, autant pour 3 que pour 1 [FEAT-88 AC-10]', () => {
    const noReport = reportsWorld(0)
    const none = gitProcessesOf(noReport)
    const ready = gitProcessesOf(noReport, ['list', '--ready', '--json'])
    const one = gitProcessesOf(reportsWorld(1))
    const three = gitProcessesOf(reportsWorld(3))
    assert.deepEqual(none.model.followUps, [])
    assert.deepEqual(one.model.followUps.map((entry) => entry.id), ['FIX-1/F1'])
    assert.deepEqual(three.model.followUps.map((entry) => entry.id), ['FIX-1/F1', 'FIX-2/F1', 'FIX-3/F1'])
    assert.ok(none.processes > 0, 'aucune trace de git : GIT_TRACE2_EVENT ignoré')
    // Beyond list --ready (the index and the ready section), a fixed number of reads: one `git worktree
    // list` (bypasses) and at most eight for the history (graph, shallow limit, commits of the window,
    // versions of the documents and their contents, search of the merge commits in three calls).
    assert.ok(none.processes - ready.processes <= 1 + 8, `aucun bilan : ${none.processes} appels, list --ready : ${ready.processes}`)
    assert.ok(one.processes - none.processes <= 1, `aucun bilan : ${none.processes} appels, un bilan : ${one.processes}`)
    assert.equal(three.processes, one.processes, `un bilan : ${one.processes} appels, trois : ${three.processes}`)
  })
})

describe('atelier overview --json, reference branch with a homonymous tag', () => {
  it('référence main locale lancée depuis une autre branche, tag main homonyme sur un autre commit : bilans lus dans la branche, jamais sous le tag [FEAT-88 AC-3]', () => {
    const directory = makeWorkItemsRepository({ main: [done('FIX-10', '2026-11-20', '- F1 : lue dans la branche main')] })
    const fix10Report = join(workItemDirectoryOf(directory, 'FIX-10'), 'report.md')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-15-x', 'main')
    writeFileSync(fix10Report, report('- F1 : lue sous le tag main'))
    commitAll(directory, 'docs(work-items): [FEAT-15] tag')
    git(directory, 'tag', 'main')
    writeFileSync(fix10Report, report('- F1 : lue sur la branche courante'))
    commitAll(directory, 'docs(work-items): [FEAT-15] branche')
    const { model } = overviewOf(directory)
    assert.equal(model.referenceBranch, 'main')
    assert.deepEqual(model.followUps.map(({ id, text }) => ({ id, text })), [{ id: 'FIX-10/F1', text: 'lue dans la branche main' }])
  })
})
