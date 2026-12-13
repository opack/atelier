import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildWorkItemIndex } from '../lib/relations.mjs'
import { STALE_DAYS, staleDaysOf, staleProblems } from '../lib/problems.mjs'

// Stale work items, in codes (`atelier list --problems`, section `stale`): each started work item
// (signed, not closed, in the version shown by `atelier list`) that is judged, sorted by number then
// identifier, as
// - { id, lastCommitAt, stale }: `lastCommitAt` (ISO 8601) is the most recent of the last commits
//   of the local ref and the remote ref of its branch (`branch:`), `stale` whether it is more than
//   `staleDays` days older than `generatedAt`;
// - { id, code: 'branch-not-found' }: its branch exists neither locally nor remotely, or its
//   `branch:` is empty.
// An EPIC is judged on the last commits of the branches of its started direct children that are not
// EPICs (children by `parentsOf`), never on its own branch, unless it has an integration branch.
// `refs` are the refs of the repository holding the branches (the project's, in a companion), the
// current branch included: [{ branch (short name), local, date (unix time) }].

const DAY = 24 * 60 * 60 * 1000
const NOW = Date.parse('2026-12-10T12:00:00.000Z')
const GENERATED_AT = new Date(NOW).toISOString()

const unixDaysAgo = (days) => Math.floor((NOW - days * DAY) / 1000)
const isoDaysAgo = (days) => new Date(unixDaysAgo(days) * 1000).toISOString()

const header = (id, status, extra = {}) => ({ id, type: id.split('-')[0], title: `Essai ${id}`, status, ...extra })

// Index built from headers: `disk` (current tree), `branches` (branch name → headers). The directory
// of a work item is its identifier followed by `-x`.
function indexOf({ disk = [], branches = {} }) {
  const version = (data) => ({ id: data.id, directory: `${data.id}-x`, data, facts: { data } })
  return buildWorkItemIndex(
    disk.map((data) => ({ ...version(data), path: `/p/docs/work-items/${data.id}-x` })),
    Object.entries(branches).flatMap(([branch, headers]) => headers.map((data) => ({
      ...version(data),
      branch,
      date: 0,
      local: !branch.startsWith('origin/'),
    }))),
  )
}

// A ref whose last commit is `days` days before `generatedAt`.
const ref = (branch, days) => ({ branch, local: !branch.startsWith('origin/'), date: unixDaysAgo(days) })

function staleOf(index, refs, options = {}) {
  return staleProblems(index, { currentBranch: 'main', refs, staleDays: STALE_DAYS, generatedAt: GENERATED_AT, ...options })
}

const judged = (problems, id) => problems.find((problem) => problem.id === id)

describe('stale work items: age of the last commit', () => {
  it('dernier commit il y a 15 jours et il y a 13 jours, seuil de 14 : les deux jugés, seul le premier à l’arrêt, avec sa date [FEAT-89 AC-8]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' }), header('FEAT-2', 'signed', { branch: 'feat/FEAT-2-b' })] })
    const problems = staleOf(index, [ref('main', 0), ref('feat/FEAT-1-a', 15), ref('feat/FEAT-2-b', 13)])
    assert.deepEqual(problems, [
      { id: 'FEAT-1', lastCommitAt: isoDaysAgo(15), stale: true },
      { id: 'FEAT-2', lastCommitAt: isoDaysAgo(13), stale: false },
    ])
  })

  it('seuil de 20 jours : aucun chantier à l’arrêt [FEAT-89 AC-8]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' }), header('FEAT-2', 'signed', { branch: 'feat/FEAT-2-b' })] })
    const problems = staleOf(index, [ref('feat/FEAT-1-a', 15), ref('feat/FEAT-2-b', 13)], { staleDays: 20 })
    assert.deepEqual(problems.map((problem) => problem.stale), [false, false])
  })

  it('la branche du chantier est la branche courante : même jugement [FEAT-89 AC-8]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] })
    const problems = staleOf(index, [ref('main', 0), ref('feat/FEAT-1-a', 15)], { currentBranch: 'feat/FEAT-1-a' })
    assert.deepEqual(problems, [{ id: 'FEAT-1', lastCommitAt: isoDaysAgo(15), stale: true }])
  })

  it('jugés triés par numéro puis par identifiant, pas dans l’ordre de l’index [FEAT-89 AC-8]', () => {
    const index = indexOf({
      disk: [
        header('FEAT-12', 'signed', { branch: 'feat/FEAT-12-a' }),
        header('TEC-9', 'signed', { branch: 'tec/TEC-9-a' }),
        header('FEAT-9', 'signed', { branch: 'feat/FEAT-9-a' }),
      ],
    })
    const problems = staleOf(index, [ref('feat/FEAT-12-a', 1), ref('tec/TEC-9-a', 1), ref('feat/FEAT-9-a', 1)])
    assert.deepEqual(problems.map((problem) => problem.id), ['FEAT-9', 'TEC-9', 'FEAT-12'])
  })
})

describe('stale work items: local and remote refs', () => {
  it('ref locale ancienne et ref distante récente : la date retenue est celle de la distante [FEAT-89 AC-9]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] })
    const problems = staleOf(index, [ref('feat/FEAT-1-a', 20), ref('origin/feat/FEAT-1-a', 2)])
    assert.deepEqual(problems, [{ id: 'FEAT-1', lastCommitAt: isoDaysAgo(2), stale: false }])
  })

  it('ref locale récente et ref distante ancienne : la date retenue est celle de la locale [FEAT-89 AC-9]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] })
    const problems = staleOf(index, [ref('origin/feat/FEAT-1-a', 20), ref('feat/FEAT-1-a', 2)])
    assert.deepEqual(problems, [{ id: 'FEAT-1', lastCommitAt: isoDaysAgo(2), stale: false }])
  })

  it('seule la ref distante existe : elle donne la date, pas de branche introuvable [FEAT-89 AC-9]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] })
    const problems = staleOf(index, [ref('origin/feat/FEAT-1-a', 16)])
    assert.deepEqual(problems, [{ id: 'FEAT-1', lastCommitAt: isoDaysAgo(16), stale: true }])
  })
})

describe('stale work items: branch not found, work items not judged', () => {
  it('branche ni locale ni distante, ou branch: vide ou absent : « branche introuvable », pas à l’arrêt [FEAT-89 AC-10]', () => {
    const index = indexOf({
      disk: [
        header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-supprimee' }),
        header('FEAT-2', 'signed', { branch: '' }),
        header('FEAT-3', 'signed'),
      ],
    })
    const problems = staleOf(index, [ref('main', 30), ref('feat/FEAT-9-autre', 30)])
    assert.deepEqual(problems, [
      { id: 'FEAT-1', code: 'branch-not-found' },
      { id: 'FEAT-2', code: 'branch-not-found' },
      { id: 'FEAT-3', code: 'branch-not-found' },
    ])
  })

  it('brouillon, clos (done, abandoned) : jamais jugés, même sur une branche ancienne ou introuvable [FEAT-89 AC-10]', () => {
    const index = indexOf({
      disk: [
        header('FEAT-1', 'draft', { branch: 'feat/FEAT-1-a' }),
        header('FEAT-2', 'done', { branch: 'feat/FEAT-2-a' }),
        header('FEAT-3', 'abandoned', { branch: 'feat/FEAT-3-a' }),
        header('FEAT-4', 'draft', { branch: 'feat/FEAT-4-supprimee' }),
        header('FEAT-5', 'done', { branch: '' }),
      ],
    })
    assert.deepEqual(staleOf(index, [ref('feat/FEAT-1-a', 30), ref('feat/FEAT-2-a', 30), ref('feat/FEAT-3-a', 30)]), [])
  })

  it('le statut est celui de la version montrée par atelier list : signed sur sa branche, brouillon dans l’arbre courant, jugé [FEAT-89 AC-10]', () => {
    const index = indexOf({
      disk: [header('FEAT-1', 'draft', { branch: 'feat/FEAT-1-a' })],
      branches: { 'feat/FEAT-1-a': [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] },
    })
    assert.deepEqual(staleOf(index, [ref('feat/FEAT-1-a', 15)]), [{ id: 'FEAT-1', lastCommitAt: isoDaysAgo(15), stale: true }])
  })
})

describe('stale EPICs: judged on their children', () => {
  const epic = (extra = {}) => header('EPIC-1', 'signed', { branch: 'epic/EPIC-1-supprimee', ...extra })
  const child = (id, status, branch, extra = {}) => header(id, status, { branch, rel_parent: 'EPIC-1', ...extra })

  it('EPIC sans branche d’intégration, sa branche n’existe plus, un enfant commencé a un commit d’il y a 2 jours : ni à l’arrêt ni introuvable [FEAT-89 AC-11]', () => {
    const index = indexOf({ disk: [epic(), child('FEAT-2', 'signed', 'feat/FEAT-2-a'), child('FEAT-3', 'signed', 'feat/FEAT-3-a')] })
    const problems = staleOf(index, [ref('feat/FEAT-2-a', 2), ref('feat/FEAT-3-a', 30)])
    assert.deepEqual(judged(problems, 'EPIC-1'), { id: 'EPIC-1', lastCommitAt: isoDaysAgo(2), stale: false })
  })

  it('le dernier commit de tous ses enfants commencés a plus de N jours : EPIC à l’arrêt avec la date du plus récent [FEAT-89 AC-11]', () => {
    const index = indexOf({ disk: [epic(), child('FEAT-2', 'signed', 'feat/FEAT-2-a'), child('FEAT-3', 'signed', 'feat/FEAT-3-a')] })
    const problems = staleOf(index, [ref('epic/EPIC-1-supprimee', 1), ref('feat/FEAT-2-a', 20), ref('feat/FEAT-3-a', 16)])
    assert.deepEqual(judged(problems, 'EPIC-1'), { id: 'EPIC-1', lastCommitAt: isoDaysAgo(16), stale: true })
  })

  it('sans enfant commencé, ou sans date pour aucun (branches introuvables) : EPIC pas signalé [FEAT-89 AC-11]', () => {
    const withoutStarted = indexOf({ disk: [epic(), child('FEAT-2', 'draft', 'feat/FEAT-2-a'), child('FEAT-3', 'done', 'feat/FEAT-3-a')] })
    assert.equal(judged(staleOf(withoutStarted, [ref('feat/FEAT-2-a', 30), ref('feat/FEAT-3-a', 30)]), 'EPIC-1'), undefined)
    const withoutDate = indexOf({ disk: [epic(), child('FEAT-2', 'signed', 'feat/FEAT-2-supprimee')] })
    const problems = staleOf(withoutDate, [])
    assert.equal(judged(problems, 'EPIC-1'), undefined)
    assert.deepEqual(judged(problems, 'FEAT-2'), { id: 'FEAT-2', code: 'branch-not-found' })
  })

  it('un enfant qui est un EPIC n’entre pas dans le calcul [FEAT-89 AC-11]', () => {
    const index = indexOf({ disk: [epic(), child('EPIC-2', 'signed', 'epic/EPIC-2-a'), child('FEAT-3', 'signed', 'feat/FEAT-3-a')] })
    const problems = staleOf(index, [ref('epic/EPIC-2-a', 1), ref('feat/FEAT-3-a', 20)])
    assert.deepEqual(judged(problems, 'EPIC-1'), { id: 'EPIC-1', lastCommitAt: isoDaysAgo(20), stale: true })
  })

  it('un enfant est un chantier dont parentsOf rend l’EPIC : la version montrée sans parent, une autre version le déclare [FEAT-89 AC-11]', () => {
    const index = indexOf({
      disk: [epic(), header('FEAT-2', 'signed', { branch: 'feat/FEAT-2-a' })],
      branches: { 'feat/FEAT-9-autre': [child('FEAT-2', 'signed', 'feat/FEAT-9-autre')] },
    })
    const problems = staleOf(index, [ref('feat/FEAT-2-a', 3), ref('feat/FEAT-9-autre', 30)], { currentBranch: 'feat/FEAT-2-a' })
    assert.deepEqual(judged(problems, 'EPIC-1'), { id: 'EPIC-1', lastCommitAt: isoDaysAgo(3), stale: false })
  })

  it('EPIC à branche d’intégration : jugé aussi sur sa propre branche [FEAT-89 AC-11]', () => {
    const index = indexOf({
      disk: [epic({ branch: 'epic/EPIC-1-integration', integration_branch: 'yes' }), child('FEAT-2', 'signed', 'feat/FEAT-2-a')],
    })
    const problems = staleOf(index, [ref('epic/EPIC-1-integration', 1), ref('feat/FEAT-2-a', 20)])
    assert.deepEqual(judged(problems, 'EPIC-1'), { id: 'EPIC-1', lastCommitAt: isoDaysAgo(1), stale: false })
  })
})

describe('staleDays of the configuration', () => {
  it('absent : seuil de 14 jours, sans avertissement ; entier strictement positif : retenu [FEAT-89 AC-12]', () => {
    assert.equal(STALE_DAYS, 14)
    assert.deepEqual(staleDaysOf({}), { staleDays: 14, warnings: [] })
    assert.deepEqual(staleDaysOf({ staleDays: 20 }), { staleDays: 20, warnings: [] })
  })

  it('0, -3, 1.5 ou "14" : seuil de 14 jours et avertissement invalid-stale-days qui porte la valeur [FEAT-89 AC-12]', () => {
    for (const value of [0, -3, 1.5, '14']) {
      assert.deepEqual(staleDaysOf({ staleDays: value }), { staleDays: 14, warnings: [{ code: 'invalid-stale-days', value }] }, JSON.stringify(value))
    }
  })
})

describe('stale work items: remote other than origin, null staleDays', () => {
  it('ref distante d’un remote autre qu’origin : retrouvée par son nom déclaré, elle donne la date [FEAT-89 AC-9]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] })
    const problems = staleOf(index, [
      { branch: 'feat/FEAT-1-a', local: true, date: unixDaysAgo(20) },
      { branch: 'upstream/feat/FEAT-1-a', local: false, date: unixDaysAgo(2) },
    ])
    assert.deepEqual(problems, [{ id: 'FEAT-1', lastCommitAt: isoDaysAgo(2), stale: false }])
  })

  it('ref seulement sur un remote autre qu’origin : pas de branche introuvable [FEAT-89 AC-9, AC-10]', () => {
    const index = indexOf({ disk: [header('FEAT-1', 'signed', { branch: 'feat/FEAT-1-a' })] })
    const problems = staleOf(index, [{ branch: 'upstream/feat/FEAT-1-a', local: false, date: unixDaysAgo(16) }])
    assert.deepEqual(problems, [{ id: 'FEAT-1', lastCommitAt: isoDaysAgo(16), stale: true }])
  })

  it('staleDays null : seuil de 14 jours et avertissement invalid-stale-days qui porte null [FEAT-89 AC-12]', () => {
    assert.deepEqual(staleDaysOf({ staleDays: null }), { staleDays: 14, warnings: [{ code: 'invalid-stale-days', value: null }] })
  })
})

// The integration branch option of an EPIC (review of the work item, RD42): judged as the plans of the
// EPICs judge it (the header of the current tree, otherwise of the first branch: headerOf), never on
// the version shown; the branch dated stays the one named by `branch:` of the version shown.

describe('stale EPICs: integration branch option judged on the header of the current tree', () => {
  const epic = (extra = {}) => header('EPIC-1', 'signed', { branch: 'epic/EPIC-1-a', ...extra })
  const child = (id, branch) => header(id, 'signed', { branch, rel_parent: 'EPIC-1' })

  it('arbre courant sans l’option, version montrée (branche qui la déclare) avec : sa propre branche n’est pas datée [FEAT-89 AC-11]', () => {
    const index = indexOf({
      disk: [epic(), child('FEAT-2', 'feat/FEAT-2-a')],
      branches: { 'epic/EPIC-1-a': [epic({ integration_branch: 'yes' })] },
    })
    const problems = staleOf(index, [ref('epic/EPIC-1-a', 1), ref('feat/FEAT-2-a', 20)])
    assert.deepEqual(judged(problems, 'EPIC-1'), { id: 'EPIC-1', lastCommitAt: isoDaysAgo(20), stale: true })
  })

  it('arbre courant avec l’option, version montrée (branche qui la déclare) sans : sa propre branche est datée [FEAT-89 AC-11]', () => {
    const index = indexOf({
      disk: [epic({ integration_branch: 'yes' }), child('FEAT-2', 'feat/FEAT-2-a')],
      branches: { 'epic/EPIC-1-a': [epic()] },
    })
    const problems = staleOf(index, [ref('epic/EPIC-1-a', 1), ref('feat/FEAT-2-a', 20)])
    assert.deepEqual(judged(problems, 'EPIC-1'), { id: 'EPIC-1', lastCommitAt: isoDaysAgo(1), stale: false })
  })
})
