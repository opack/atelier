import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { buildWorkItemIndex, childrenOf, describeRelation, projectIndex, relationCloseProblems, statusHere } from '../lib/relations.mjs'
import { knownLinks } from '../lib/relations.mjs'
import { readWorkItemIndex, workItemIndex } from '../lib/cli/relations.mjs'
import { commit, git, makeRepository, writeWorkItem } from './helpers.mjs'

// Projection of the work item index on a ref: each work item takes as its version « here » its
// version in the tree of the ref; the other versions (other branches, committed version of the
// current branch, version on disk) stay known among its branches.

const CURRENT = 'feat/FEAT-9-x'

const header = (id, status, relations = {}) => ({ id, type: id.split('-')[0], title: `Essai ${id}`, status, ...relations })

// Index built from headers: `disk` (current tree on disk), `head` (committed version of the current
// branch), `branches` (branch name → headers).
function indexOf({ disk = [], head = [], branches = {} }) {
  const version = (data) => ({ id: data.id, directory: `${data.id}-x`, data, facts: { data } })
  return buildWorkItemIndex(
    disk.map((data) => ({ ...version(data), path: `/p/docs/work-items/${data.id}-x` })),
    Object.entries(branches).flatMap(([branch, headers]) => headers.map((data) => ({ ...version(data), branch, date: 0, local: !branch.startsWith('origin/') }))),
    head.map(version),
  )
}

// Branches of a projected entry, sorted: « <branch> <status> », suffixed with « (non commitée) »
// for the version on disk.
function branchesOf(entry) {
  return entry.branches.map((version) => `${version.branch} ${version.data.status}${version.uncommitted ? ' (non commitée)' : ''}`).sort()
}

describe('projection of the index on a ref', () => {
  it('chantier présent dans la ref : statut « ici » de la ref, pas celui du disque ni des autres branches, sans chemin [FEAT-86 AC-17]', () => {
    const index = indexOf({
      disk: [header('FEAT-1', 'signed')],
      head: [header('FEAT-1', 'signed')],
      branches: { main: [header('FEAT-1', 'done')], 'feat/FEAT-1-x': [header('FEAT-1', 'signed')] },
    })
    const entry = projectIndex(index, { ref: 'main', currentBranch: CURRENT }).get('FEAT-1')
    assert.equal(statusHere(entry), 'done')
    assert.equal(entry.herePath, null)
    assert.deepEqual(branchesOf(entry), ['feat/FEAT-1-x signed', `${CURRENT} signed`])
  })

  it('chantier absent de la ref : statut null, avec les branches où il vit [FEAT-86 AC-17]', () => {
    const index = indexOf({
      branches: { main: [], 'feat/FEAT-2-x': [header('FEAT-2', 'signed')], 'origin/feat/FEAT-2-x': [header('FEAT-2', 'signed')] },
    })
    const projected = projectIndex(index, { ref: 'main', currentBranch: CURRENT })
    assert.equal(statusHere(projected.get('FEAT-2')), null)
    assert.deepEqual(describeRelation(projected, 'FEAT-2'), { id: 'FEAT-2', status: null, closed: false, branches: ['feat/FEAT-2-x', 'origin/feat/FEAT-2-x'] })
  })

  it('chantier commité seulement sur la branche courante, disque identique : la branche courante parmi ses branches, sans marqueur [FEAT-86 AC-17]', () => {
    const index = indexOf({ disk: [header('FEAT-3', 'done')], head: [header('FEAT-3', 'done')], branches: { main: [] } })
    const projected = projectIndex(index, { ref: 'main', currentBranch: CURRENT })
    assert.deepEqual(branchesOf(projected.get('FEAT-3')), [`${CURRENT} done`])
    assert.deepEqual(describeRelation(projected, 'FEAT-3'), { id: 'FEAT-3', status: null, closed: false, branches: [CURRENT] })
  })

  it('disque différent du commit : les deux versions sous le nom de la branche courante, celle du disque « non commitée », nom non répété par describeRelation [FEAT-86 AC-17]', () => {
    const index = indexOf({ disk: [header('FEAT-4', 'done')], head: [header('FEAT-4', 'signed')], branches: { main: [] } })
    const projected = projectIndex(index, { ref: 'main', currentBranch: CURRENT })
    assert.deepEqual(branchesOf(projected.get('FEAT-4')), [`${CURRENT} done (non commitée)`, `${CURRENT} signed`])
    assert.deepEqual(describeRelation(projected, 'FEAT-4').branches, [CURRENT])
  })

  it('chantier sur le disque seulement : connu sous la branche courante, « non commitée », jamais introuvable [FEAT-86 AC-17]', () => {
    const index = indexOf({ disk: [header('FEAT-5', 'draft')], branches: { main: [] } })
    const projected = projectIndex(index, { ref: 'main', currentBranch: CURRENT })
    assert.deepEqual(branchesOf(projected.get('FEAT-5')), [`${CURRENT} draft (non commitée)`])
    assert.deepEqual(describeRelation(projected, 'FEAT-5'), { id: 'FEAT-5', status: null, closed: false, branches: [CURRENT] })
  })

  it('ref = branche courante : la version commitée est « ici », jamais le disque, qui reste parmi les branches s’il diffère [FEAT-86 AC-17]', () => {
    const index = indexOf({
      disk: [header('FEAT-6', 'done'), header('FEAT-7', 'draft'), header('FEAT-8', 'signed')],
      head: [header('FEAT-6', 'signed'), header('FEAT-8', 'signed')],
      branches: { main: [header('FEAT-6', 'draft')] },
    })
    const projected = projectIndex(index, { ref: CURRENT, currentBranch: CURRENT })
    assert.equal(statusHere(projected.get('FEAT-6')), 'signed')
    assert.deepEqual(branchesOf(projected.get('FEAT-6')), [`${CURRENT} done (non commitée)`, 'main draft'])
    assert.equal(statusHere(projected.get('FEAT-7')), null, 'sur le disque seulement : absent de l’arbre commité')
    assert.deepEqual(branchesOf(projected.get('FEAT-7')), [`${CURRENT} draft (non commitée)`])
    assert.equal(statusHere(projected.get('FEAT-8')), 'signed')
    assert.deepEqual(branchesOf(projected.get('FEAT-8')), [])
  })

  it('les liens restent l’union de toutes les versions, disque et commit de la branche courante compris [FEAT-86 AC-17]', () => {
    const index = indexOf({
      disk: [header('FEAT-10', 'draft', { rel_parent: 'EPIC-12' })],
      head: [header('FEAT-11', 'draft', { rel_parent: 'EPIC-12' })],
      branches: { main: [header('EPIC-12', 'signed'), header('FEAT-10', 'draft'), header('FEAT-11', 'draft')] },
    })
    const projected = projectIndex(index, { ref: 'main', currentBranch: CURRENT })
    assert.deepEqual(childrenOf(projected, 'EPIC-12').map((entry) => entry.id).sort(), ['FEAT-10', 'FEAT-11'])
  })

  it('describeRelation et relationCloseProblems sur l’index projeté jugent dans la ref [FEAT-86 AC-17]', () => {
    const index = indexOf({
      disk: [header('FIX-21', 'signed'), header('FIX-22', 'done'), header('FIX-24', 'done')],
      head: [header('FIX-21', 'signed'), header('FIX-22', 'done')],
      branches: { main: [header('FIX-21', 'done'), header('FIX-23', 'abandoned')] },
    })
    const projected = projectIndex(index, { ref: 'main', currentBranch: CURRENT })
    assert.deepEqual(describeRelation(projected, 'FIX-21'), { id: 'FIX-21', status: 'done', closed: true, branches: [] })
    const problems = relationCloseProblems('FEAT-20', header('FEAT-20', 'signed', { rel_depends_on: 'FIX-21, FIX-22, FIX-23, FIX-24, FIX-25' }), projected)
    const about = (id) => problems.filter((problem) => new RegExp(`\\b${id}\\b`).test(problem))
    assert.deepEqual(about('FIX-21'), [], 'done dans la ref : livrée')
    assert.match(about('FIX-22').join('\n'), new RegExp(`pas fusionnée.*${CURRENT}`))
    assert.match(about('FIX-23').join('\n'), /abandonnée/)
    assert.match(about('FIX-24').join('\n'), new RegExp(`pas fusionnée.*${CURRENT}`), 'sur le disque seulement : connue, pas introuvable')
    assert.match(about('FIX-25').join('\n'), /introuvable/)
  })

  it('l’index brut n’est pas modifié par la projection : « ici » reste le disque [FEAT-86 AC-17]', () => {
    const index = indexOf({
      disk: [header('FEAT-30', 'done')],
      head: [header('FEAT-30', 'signed')],
      branches: { main: [header('FEAT-30', 'draft')] },
    })
    const before = structuredClone(index)
    projectIndex(index, { ref: 'main', currentBranch: CURRENT })
    projectIndex(index, { ref: CURRENT, currentBranch: CURRENT })
    assert.deepEqual(index, before)
    assert.equal(statusHere(index.get('FEAT-30')), 'done')
    assert.deepEqual(describeRelation(index, 'FEAT-30').branches, [])
  })

  it('disque identique au commit hors liste des fichiers : pas de version « non commitée » ; une autre différence en donne une [FEAT-86 AC-17]', () => {
    const data = header('FEAT-40', 'signed')
    const facts = (files, sliceCount = 2) => ({ data, sliceCount, reopened: false, refreezing: false, files })
    const indexWith = (diskFacts) => buildWorkItemIndex(
      [{ id: 'FEAT-40', directory: 'FEAT-40-x', data, facts: diskFacts, path: '/p/docs/work-items/FEAT-40-x' }],
      [],
      [{ id: 'FEAT-40', directory: 'FEAT-40-x', data, facts: facts(['plan.md', 'spec.md']) }],
    )
    const projectedBranches = (diskFacts) => branchesOf(projectIndex(indexWith(diskFacts), { ref: 'main', currentBranch: CURRENT }).get('FEAT-40'))
    assert.deepEqual(projectedBranches(facts(['spec.md', '.DS_Store', 'plan.md'])), [`${CURRENT} signed`])
    assert.deepEqual(projectedBranches(facts(['plan.md', 'spec.md'], 3)), [`${CURRENT} signed`, `${CURRENT} signed (non commitée)`])
  })

  it('chantier seulement dans la version commitée de la branche courante : absent de l’index brut, connu dans la projection [FEAT-86 AC-17]', () => {
    const index = indexOf({ head: [header('FEAT-41', 'signed')], branches: { main: [] } })
    assert.equal(index.has('FEAT-41'), false)
    assert.deepEqual(branchesOf(projectIndex(index, { ref: 'main', currentBranch: CURRENT }).get('FEAT-41')), [`${CURRENT} signed`])
    assert.equal(statusHere(projectIndex(index, { ref: CURRENT, currentBranch: CURRENT }).get('FEAT-41')), 'signed')
  })
})

describe('committed version of the current branch read from git', () => {
  it('l’index lu porte la version commitée de la branche courante, projetable sur elle comme sur une autre ref [FEAT-86 AC-17]', () => {
    const directory = makeRepository('main')
    writeWorkItem(directory, { id: 'FEAT-1', status: 'done' })
    git(directory, 'add', '-A')
    commit(directory, 'docs: FEAT-1')
    git(directory, 'switch', '-q', '-c', CURRENT)
    writeWorkItem(directory, { id: 'FEAT-9', status: 'signed' })
    git(directory, 'add', '-A')
    commit(directory, 'docs: FEAT-9')
    writeWorkItem(directory, { id: 'FEAT-9', status: 'done' })
    writeWorkItem(directory, { id: 'FEAT-8', status: 'draft' })

    const config = { ...DEFAULT_CONFIG, workItemsDir: 'docs/work-items' }
    const { index, refs } = readWorkItemIndex(directory, config)
    assert.ok(refs.includes('main'), JSON.stringify(refs))
    assert.equal(statusHere(workItemIndex(directory, config).get('FEAT-9')), 'done', 'index brut : le disque')

    const onCurrent = projectIndex(index, { ref: CURRENT, currentBranch: CURRENT })
    assert.equal(statusHere(onCurrent.get('FEAT-9')), 'signed')
    assert.deepEqual(branchesOf(onCurrent.get('FEAT-9')), [`${CURRENT} done (non commitée)`])
    assert.equal(statusHere(onCurrent.get('FEAT-8')), null)
    assert.deepEqual(branchesOf(onCurrent.get('FEAT-8')), [`${CURRENT} draft (non commitée)`])

    const onMain = projectIndex(index, { ref: 'main', currentBranch: CURRENT })
    assert.equal(statusHere(onMain.get('FEAT-1')), 'done')
    assert.deepEqual(describeRelation(onMain, 'FEAT-9'), { id: 'FEAT-9', status: null, closed: false, branches: [CURRENT] })
  })

  it('un fichier non suivi dans le dossier d’un chantier identique au commit ne le marque pas « non commitée » [FEAT-86 AC-17]', () => {
    const directory = makeRepository('main')
    const specPath = writeWorkItem(directory, { id: 'FEAT-1', status: 'done' })
    git(directory, 'add', '-A')
    commit(directory, 'docs: FEAT-1')
    git(directory, 'switch', '-q', '-c', CURRENT)
    writeFileSync(join(dirname(specPath), 'notes.txt'), 'brouillon\n')

    const { index } = readWorkItemIndex(directory, { ...DEFAULT_CONFIG, workItemsDir: 'docs/work-items' })
    assert.deepEqual(branchesOf(projectIndex(index, { ref: 'main', currentBranch: CURRENT }).get('FEAT-1')), [`${CURRENT} done`])
  })
})

describe('inputs of projectIndex and knownLinks', () => {
  it('index sans versions de HEAD (copie, filtre) : projectIndex et knownLinks lèvent une erreur claire [FEAT-86 AC-17]', () => {
    const copy = new Map(indexOf({ branches: { main: [header('FEAT-1', 'done')] } }))
    assert.throws(() => projectIndex(copy, { ref: 'main', currentBranch: CURRENT }), /buildWorkItemIndex/)
    assert.throws(() => knownLinks(copy, 'FEAT-1', 'dependsOn'), /buildWorkItemIndex/)
  })

  it('sans branche courante (branche sans commit) : projectIndex lève une erreur claire au lieu de ranger le disque sous un nom vide', () => {
    const index = indexOf({ disk: [header('FEAT-2', 'draft')], branches: { main: [] } })
    assert.throws(() => projectIndex(index, { ref: 'main', currentBranch: null }), /branche courante/)
  })

  it('knownLinks : union des liens de toutes les versions, celle commitée sur la branche courante comprise, même seule [FEAT-86 AC-1]', () => {
    const index = indexOf({
      disk: [header('FEAT-60', 'draft')],
      head: [header('FEAT-60', 'draft', { rel_depends_on: 'FIX-61' }), header('FEAT-62', 'draft', { rel_parent: 'EPIC-63' })],
      branches: { main: [header('FEAT-60', 'draft', { rel_depends_on: 'FIX-64' })] },
    })
    assert.deepEqual(knownLinks(index, 'FEAT-60', 'dependsOn').sort(), ['FIX-61', 'FIX-64'])
    assert.deepEqual(knownLinks(index, 'FEAT-62', 'parent'), ['EPIC-63'])
    assert.deepEqual(knownLinks(index, 'TEC-99', 'dependsOn'), [])
  })
})

// Index built from versions in named directories: `disk`, `head` and `branches` (branch name →
// versions) take [header, directory] pairs.
function indexWithDirectories({ disk = [], head = [], branches = {} }) {
  const version = ([data, directory]) => ({ id: data.id, directory, data, facts: { data } })
  return buildWorkItemIndex(
    disk.map((pair) => ({ ...version(pair), path: `/p/docs/work-items/${pair[1]}` })),
    Object.entries(branches).flatMap(([branch, pairs]) => pairs.map((pair) => ({ ...version(pair), branch, date: 0, local: true }))),
    head.map(version),
  )
}

describe('directory of the versions of a work item', () => {
  it('chaque version de branche garde le nom de son dossier ; le dossier de premier niveau reste celui de l’arbre courant [FEAT-88 AC-3]', () => {
    const index = indexWithDirectories({
      disk: [[header('FEAT-1', 'signed'), 'FEAT-1-nouveau']],
      branches: { main: [[header('FEAT-1', 'done'), 'FEAT-1-ancien']], 'feat/FEAT-1-y': [[header('FEAT-1', 'signed'), 'FEAT-1-autre']] },
    })
    const entry = index.get('FEAT-1')
    assert.equal(entry.directory, 'FEAT-1-nouveau')
    assert.deepEqual(entry.branches.map((version) => [version.branch, version.directory]).sort(), [['feat/FEAT-1-y', 'FEAT-1-autre'], ['main', 'FEAT-1-ancien']])
  })

  it('projection sur une ref : le dossier est celui de la version de la ref, pas celui de l’arbre courant [FEAT-88 AC-3]', () => {
    const index = indexWithDirectories({
      disk: [[header('FEAT-1', 'signed'), 'FEAT-1-nouveau']],
      head: [[header('FEAT-1', 'signed'), 'FEAT-1-nouveau']],
      branches: { main: [[header('FEAT-1', 'done'), 'FEAT-1-ancien']] },
    })
    assert.equal(projectIndex(index, { ref: 'main', currentBranch: CURRENT }).get('FEAT-1').directory, 'FEAT-1-ancien')
    assert.equal(index.get('FEAT-1').directory, 'FEAT-1-nouveau', 'index brut modifié')
  })

  it('projection sur la branche courante : le dossier est celui de la version commitée, pas celui du disque [FEAT-88 AC-3]', () => {
    const index = indexWithDirectories({
      disk: [[header('FEAT-1', 'done'), 'FEAT-1-renomme-non-commite']],
      head: [[header('FEAT-1', 'done'), 'FEAT-1-commite']],
    })
    assert.equal(projectIndex(index, { ref: CURRENT, currentBranch: CURRENT }).get('FEAT-1').directory, 'FEAT-1-commite')
  })
})
