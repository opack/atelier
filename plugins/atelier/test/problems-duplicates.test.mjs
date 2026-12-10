import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildWorkItemIndex } from '../lib/relations.mjs'
import { duplicateProblems } from '../lib/problems.mjs'

// Duplicates among the work items, in codes (`atelier list --problems`, section `duplicates`):
// - { kind: 'same-tree', id, directories, locations }: an identifier carried by several directories
//   of one tree; one entry per identifier and set of directories, `locations` listing the trees
//   where it occurs (null for the current tree, otherwise the branch as listed in the index);
// - { kind: 'number', number, workItems: [{ id, versions: [{ location, directory }] }] }: one number
//   under several prefixes, wherever they are;
// - { kind: 'branch', id, branches }: a work item not closed (shown version) whose versions on two
//   branches each declare the branch carrying them (`branch:`, a remote compared without its remote).
// The order of the entries and of their lists is not part of the contract: the tests sort them.

const CURRENT = 'feat/FEAT-9-courante'

const header = (id, status, branch = null) => ({ id, type: id.split('-')[0], title: `Essai ${id}`, status, ...(branch ? { branch } : {}) })

// Index built from [header, directory] pairs: `disk` (current tree), `branches` (branch name →
// pairs, `dates` giving the date of a branch's last commit, 0 by default).
function indexOf({ disk = [], branches = {}, dates = {} }) {
  const version = ([data, directory]) => ({ id: data.id, directory, data, facts: { data } })
  return buildWorkItemIndex(
    disk.map((pair) => ({ ...version(pair), path: `/p/docs/work-items/${pair[1]}` })),
    Object.entries(branches).flatMap(([branch, pairs]) => pairs.map((pair) => ({
      ...version(pair),
      branch,
      date: dates[branch] ?? 0,
      local: !branch.startsWith('origin/'),
    }))),
  )
}

// Duplicates with their lists sorted (null first among locations).
function duplicatesOf(index, options = { currentBranch: CURRENT, companion: false }) {
  const byLocation = (a, b) => (a === null ? -1 : b === null ? 1 : a.localeCompare(b))
  return duplicateProblems(index, options).map((problem) => {
    if (problem.kind === 'same-tree') {
      return { ...problem, directories: [...problem.directories].sort(), locations: [...problem.locations].sort(byLocation) }
    }
    if (problem.kind === 'number') {
      return {
        ...problem,
        workItems: problem.workItems
          .map((workItem) => ({ ...workItem, versions: [...workItem.versions].sort((a, b) => byLocation(a.location, b.location) || a.directory.localeCompare(b.directory)) }))
          .sort((a, b) => a.id.localeCompare(b.id)),
      }
    }
    return { ...problem, branches: [...problem.branches].sort() }
  })
}

const ofKind = (problems, kind) => problems.filter((problem) => problem.kind === kind)

describe('duplicates in one tree', () => {
  it('identifiant porté par deux dossiers de l’arbre courant : doublon avec l’identifiant, les dossiers et l’arbre courant [FEAT-89 AC-3]', () => {
    const index = indexOf({ disk: [[header('FEAT-1', 'signed'), 'FEAT-1-a'], [header('FEAT-1', 'signed'), 'FEAT-1-b'], [header('FEAT-2', 'draft'), 'FEAT-2-x']] })
    assert.deepEqual(duplicatesOf(index), [{ kind: 'same-tree', id: 'FEAT-1', directories: ['FEAT-1-a', 'FEAT-1-b'], locations: [null] }])
  })

  it('identifiant porté par deux dossiers dans l’arbre d’une autre branche : doublon avec cette branche [FEAT-89 AC-3]', () => {
    const index = indexOf({
      disk: [[header('FEAT-2', 'draft'), 'FEAT-2-x']],
      branches: { 'feat/FEAT-1-x': [[header('FEAT-1', 'signed'), 'FEAT-1-a'], [header('FEAT-1', 'signed'), 'FEAT-1-b']] },
    })
    assert.deepEqual(duplicatesOf(index), [{ kind: 'same-tree', id: 'FEAT-1', directories: ['FEAT-1-a', 'FEAT-1-b'], locations: ['feat/FEAT-1-x'] }])
  })

  it('même doublon dans plusieurs arbres : signalé une fois, avec tous ses arbres [FEAT-89 AC-3]', () => {
    const pairs = [[header('FEAT-1', 'signed'), 'FEAT-1-a'], [header('FEAT-1', 'signed'), 'FEAT-1-b']]
    const index = indexOf({ disk: pairs, branches: { main: pairs, 'origin/main': pairs } })
    assert.deepEqual(duplicatesOf(index), [{ kind: 'same-tree', id: 'FEAT-1', directories: ['FEAT-1-a', 'FEAT-1-b'], locations: [null, 'main', 'origin/main'] }])
  })

  it('doublons d’un même identifiant avec des dossiers différents selon l’arbre : un doublon par jeu de dossiers [FEAT-89 AC-3]', () => {
    const index = indexOf({
      disk: [[header('FEAT-1', 'signed'), 'FEAT-1-a'], [header('FEAT-1', 'signed'), 'FEAT-1-b']],
      branches: { main: [[header('FEAT-1', 'signed'), 'FEAT-1-a'], [header('FEAT-1', 'signed'), 'FEAT-1-c']] },
    })
    const sameTree = ofKind(duplicatesOf(index), 'same-tree').sort((a, b) => a.directories.join().localeCompare(b.directories.join()))
    assert.deepEqual(sameTree, [
      { kind: 'same-tree', id: 'FEAT-1', directories: ['FEAT-1-a', 'FEAT-1-b'], locations: [null] },
      { kind: 'same-tree', id: 'FEAT-1', directories: ['FEAT-1-a', 'FEAT-1-c'], locations: ['main'] },
    ])
  })
})

describe('duplicates of number', () => {
  it('FEAT-80 sur une branche et TEC-80 sur une autre : doublon de numéro avec les deux identifiants, leurs dossiers et leurs branches [FEAT-89 AC-4]', () => {
    const index = indexOf({
      branches: {
        'feat/FEAT-80-x': [[header('FEAT-80', 'signed', 'feat/FEAT-80-x'), 'FEAT-80-x']],
        'tec/TEC-80-y': [[header('TEC-80', 'signed', 'tec/TEC-80-y'), 'TEC-80-y']],
      },
    })
    assert.deepEqual(duplicatesOf(index), [{
      kind: 'number',
      number: 80,
      workItems: [
        { id: 'FEAT-80', versions: [{ location: 'feat/FEAT-80-x', directory: 'FEAT-80-x' }] },
        { id: 'TEC-80', versions: [{ location: 'tec/TEC-80-y', directory: 'TEC-80-y' }] },
      ],
    }])
  })

  it('FEAT-80 et TEC-80 dans le même arbre : doublon de numéro [FEAT-89 AC-4]', () => {
    const index = indexOf({ disk: [[header('FEAT-80', 'draft'), 'FEAT-80-x'], [header('TEC-80', 'draft'), 'TEC-80-y']] })
    assert.deepEqual(duplicatesOf(index), [{
      kind: 'number',
      number: 80,
      workItems: [
        { id: 'FEAT-80', versions: [{ location: null, directory: 'FEAT-80-x' }] },
        { id: 'TEC-80', versions: [{ location: null, directory: 'TEC-80-y' }] },
      ],
    }])
  })

  it('chaque identifiant du doublon de numéro porte toutes ses versions, arbre courant compris [FEAT-89 AC-4]', () => {
    const index = indexOf({
      disk: [[header('FEAT-80', 'done'), 'FEAT-80-x']],
      branches: {
        main: [[header('FEAT-80', 'done'), 'FEAT-80-x']],
        'tec/TEC-80-y': [[header('TEC-80', 'signed', 'tec/TEC-80-y'), 'TEC-80-y']],
      },
    })
    const [problem] = ofKind(duplicatesOf(index), 'number')
    assert.deepEqual(problem.workItems, [
      { id: 'FEAT-80', versions: [{ location: null, directory: 'FEAT-80-x' }, { location: 'main', directory: 'FEAT-80-x' }] },
      { id: 'TEC-80', versions: [{ location: 'tec/TEC-80-y', directory: 'TEC-80-y' }] },
    ])
  })

  it('trois préfixes sur un même numéro : un seul doublon qui les cite tous [FEAT-89 AC-4]', () => {
    const index = indexOf({ disk: [[header('FEAT-7', 'draft'), 'FEAT-7-x'], [header('FIX-7', 'draft'), 'FIX-7-y'], [header('TEC-7', 'draft'), 'TEC-7-z']] })
    const numbers = ofKind(duplicatesOf(index), 'number')
    assert.equal(numbers.length, 1)
    assert.equal(numbers[0].number, 7)
    assert.deepEqual(numbers[0].workItems.map((workItem) => workItem.id), ['FEAT-7', 'FIX-7', 'TEC-7'])
  })
})

describe('duplicates of branch', () => {
  it('chantier pas clos dont deux branches portent chacune une version qui les nomme : doublon avec les deux branches [FEAT-89 AC-5]', () => {
    const index = indexOf({
      branches: {
        'feat/FEAT-1-a': [[header('FEAT-1', 'signed', 'feat/FEAT-1-a'), 'FEAT-1-x']],
        'feat/FEAT-1-b': [[header('FEAT-1', 'signed', 'feat/FEAT-1-b'), 'FEAT-1-x']],
      },
    })
    assert.deepEqual(duplicatesOf(index), [{ kind: 'branch', id: 'FEAT-1', branches: ['feat/FEAT-1-a', 'feat/FEAT-1-b'] }])
  })

  it('la branche courante compte : sa version sur le disque la nomme, une autre branche se nomme aussi [FEAT-89 AC-5]', () => {
    const index = indexOf({
      disk: [[header('FEAT-1', 'signed', CURRENT), 'FEAT-1-x']],
      branches: { 'feat/FEAT-1-b': [[header('FEAT-1', 'signed', 'feat/FEAT-1-b'), 'FEAT-1-x']] },
    })
    assert.deepEqual(duplicatesOf(index), [{ kind: 'branch', id: 'FEAT-1', branches: [CURRENT, 'feat/FEAT-1-b'].sort() }])
  })

  it('une branche distante se compare sans son remote : origin/feat/FEAT-1-b qui nomme feat/FEAT-1-b compte [FEAT-89 AC-5]', () => {
    const index = indexOf({
      branches: {
        'feat/FEAT-1-a': [[header('FEAT-1', 'signed', 'feat/FEAT-1-a'), 'FEAT-1-x']],
        'origin/feat/FEAT-1-b': [[header('FEAT-1', 'signed', 'feat/FEAT-1-b'), 'FEAT-1-x']],
      },
    })
    assert.deepEqual(duplicatesOf(index), [{ kind: 'branch', id: 'FEAT-1', branches: ['feat/FEAT-1-a', 'feat/FEAT-1-b'] }])
  })

  it('chantier clos dans ce cas, selon la version montrée par atelier list : pas signalé [FEAT-89 AC-5]', () => {
    const doneOnBothBranches = indexOf({
      branches: {
        'feat/FEAT-1-a': [[header('FEAT-1', 'done', 'feat/FEAT-1-a'), 'FEAT-1-x']],
        'feat/FEAT-1-b': [[header('FEAT-1', 'abandoned', 'feat/FEAT-1-b'), 'FEAT-1-x']],
      },
      dates: { 'feat/FEAT-1-a': 2, 'feat/FEAT-1-b': 1 },
    })
    assert.deepEqual(ofKind(duplicatesOf(doneOnBothBranches), 'branch'), [])
    const doneHere = indexOf({
      disk: [[header('FEAT-1', 'done', 'feat/FEAT-1-a'), 'FEAT-1-x']],
      branches: {
        'feat/FEAT-1-a': [[header('FEAT-1', 'signed', 'feat/FEAT-1-a'), 'FEAT-1-x']],
        'feat/FEAT-1-b': [[header('FEAT-1', 'signed', 'feat/FEAT-1-b'), 'FEAT-1-x']],
      },
    })
    assert.deepEqual(ofKind(duplicatesOf(doneHere, { currentBranch: 'main', companion: false }), 'branch'), [])
  })

  it('dans un compagnon, aucun doublon de branche n’est cherché [FEAT-89 AC-5]', () => {
    const index = indexOf({
      branches: {
        'feat/FEAT-1-a': [[header('FEAT-1', 'signed', 'feat/FEAT-1-a'), 'FEAT-1-x']],
        'feat/FEAT-1-b': [[header('FEAT-1', 'signed', 'feat/FEAT-1-b'), 'FEAT-1-x']],
      },
    })
    assert.deepEqual(duplicatesOf(index, { currentBranch: 'main', companion: true }), [])
  })
})

describe('what is not a duplicate', () => {
  it('chantier présent sur plusieurs branches par fusion, même branch: partout : aucun doublon [FEAT-89 AC-6]', () => {
    const version = [header('FEAT-1', 'signed', 'feat/FEAT-1-x'), 'FEAT-1-x']
    const index = indexOf({ disk: [version], branches: { main: [version], 'origin/main': [version], 'feat/FEAT-1-x': [version], 'feat/FEAT-2-y': [version] } })
    assert.deepEqual(duplicatesOf(index), [])
  })

  it('dossier renommé d’une branche à l’autre, un dossier par arbre : aucun doublon [FEAT-89 AC-6]', () => {
    const index = indexOf({
      disk: [[header('FEAT-1', 'signed', CURRENT), 'FEAT-1-nouveau']],
      branches: { main: [[header('FEAT-1', 'signed', CURRENT), 'FEAT-1-ancien']], 'origin/main': [[header('FEAT-1', 'signed', CURRENT), 'FEAT-1-ancien']] },
    })
    assert.deepEqual(duplicatesOf(index), [])
  })

  it('ref locale et sa ref distante qui portent la même version : aucun doublon [FEAT-89 AC-6]', () => {
    const version = [header('FEAT-1', 'signed', 'feat/FEAT-1-a'), 'FEAT-1-x']
    const index = indexOf({ branches: { 'feat/FEAT-1-a': [version], 'origin/feat/FEAT-1-a': [version] } })
    assert.deepEqual(duplicatesOf(index), [])
  })

  it('ref distante de la branche courante qui la nomme : aucun doublon avec la branche courante [FEAT-89 AC-6]', () => {
    const version = [header('FEAT-1', 'signed', CURRENT), 'FEAT-1-x']
    const index = indexOf({ disk: [version], branches: { [`origin/${CURRENT}`]: [version] } })
    assert.deepEqual(duplicatesOf(index), [])
  })
})

describe('duplicates of branch: the shown version decides', () => {
  it('ancienne branche done et branche plus récente, montrée, signed : doublon de branche signalé avec les deux [FEAT-89 AC-5]', () => {
    const index = indexOf({
      branches: {
        'feat/FEAT-1-a': [[header('FEAT-1', 'done', 'feat/FEAT-1-a'), 'FEAT-1-x']],
        'feat/FEAT-1-b': [[header('FEAT-1', 'signed', 'feat/FEAT-1-b'), 'FEAT-1-x']],
      },
      dates: { 'feat/FEAT-1-a': 1, 'feat/FEAT-1-b': 2 },
    })
    assert.deepEqual(ofKind(duplicatesOf(index), 'branch'), [{ kind: 'branch', id: 'FEAT-1', branches: ['feat/FEAT-1-a', 'feat/FEAT-1-b'] }])
  })

  it('branche signed plus ancienne et branche montrée, plus récente, done : pas signalé [FEAT-89 AC-5]', () => {
    const index = indexOf({
      branches: {
        'feat/FEAT-1-a': [[header('FEAT-1', 'done', 'feat/FEAT-1-a'), 'FEAT-1-x']],
        'feat/FEAT-1-b': [[header('FEAT-1', 'signed', 'feat/FEAT-1-b'), 'FEAT-1-x']],
      },
      dates: { 'feat/FEAT-1-a': 2, 'feat/FEAT-1-b': 1 },
    })
    assert.deepEqual(ofKind(duplicatesOf(index), 'branch'), [])
  })
})

describe('duplicates in a companion', () => {
  it('compagnon : doublon de numéro signalé, doublon de branche non cherché [FEAT-89 AC-20]', () => {
    const index = indexOf({
      disk: [[header('FEAT-3', 'signed'), 'FEAT-3-x'], [header('TEC-3', 'signed'), 'TEC-3-x']],
      branches: {
        'feat/FEAT-1-a': [[header('FEAT-1', 'signed', 'feat/FEAT-1-a'), 'FEAT-1-x']],
        'feat/FEAT-1-b': [[header('FEAT-1', 'signed', 'feat/FEAT-1-b'), 'FEAT-1-x']],
      },
    })
    const problems = duplicatesOf(index, { currentBranch: 'main', companion: true })
    assert.deepEqual(ofKind(problems, 'branch'), [])
    assert.deepEqual(ofKind(problems, 'number'), [{
      kind: 'number',
      number: 3,
      workItems: [
        { id: 'FEAT-3', versions: [{ location: null, directory: 'FEAT-3-x' }] },
        { id: 'TEC-3', versions: [{ location: null, directory: 'TEC-3-x' }] },
      ],
    }])
  })
})

describe('order of the duplicates', () => {
  it('doublons triés par numéro (pas dans l’ordre de l’index), chantiers d’un doublon de numéro par identifiant [FEAT-89 AC-3, AC-4, AC-5]', () => {
    const index = indexOf({
      disk: [
        [header('FEAT-12', 'signed'), 'FEAT-12-a'],
        [header('FEAT-12', 'signed'), 'FEAT-12-b'],
        [header('FEAT-9', 'signed'), 'FEAT-9-a'],
        [header('FEAT-9', 'signed'), 'FEAT-9-b'],
        [header('TEC-7', 'signed'), 'TEC-7-x'],
        [header('FEAT-7', 'signed'), 'FEAT-7-x'],
      ],
      branches: {
        'feat/FEAT-2-a': [[header('FEAT-2', 'signed', 'feat/FEAT-2-a'), 'FEAT-2-x']],
        'feat/FEAT-2-b': [[header('FEAT-2', 'signed', 'feat/FEAT-2-b'), 'FEAT-2-x']],
      },
    })
    const problems = duplicateProblems(index, { currentBranch: CURRENT, companion: false })
    assert.deepEqual(problems.map((problem) => [problem.kind, problem.id ?? problem.number]), [['branch', 'FEAT-2'], ['number', 7], ['same-tree', 'FEAT-9'], ['same-tree', 'FEAT-12']])
    assert.deepEqual(ofKind(problems, 'number')[0].workItems.map((workItem) => workItem.id), ['FEAT-7', 'TEC-7'])
  })
})
