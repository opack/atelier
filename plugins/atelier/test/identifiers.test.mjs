import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { branchNameIdentifiers, workItemIdFromText, commitSubjectIdentifiers, highestWorkItemNumber, nextWorkItemId } from '../lib/identifiers.mjs'
import { git, commit, makeRepository, atelier, makeWorkItemsRepository, pointTo, temporaryDirectory, writeWorkItem } from './helpers.mjs'

describe('chantier identifiers', () => {
  it('extracts the chantier id from a branch name', () => {
    assert.equal(workItemIdFromText('fix/FIX-431-ca9-reconnect'), 'FIX-431')
    assert.equal(workItemIdFromText('feat/feat-12-budget'), 'FEAT-12')
    assert.equal(workItemIdFromText('main'), null)
  })

  it('continues the shared counter, legacy prefixes included', () => {
    const used = ['FEAT-3-x', 'FEAT(ENVELOPES): [FEA-26] ADD', 'FIX(CI): [TEC-437] BUMP', '[BUG-421] FIX']
    assert.equal(highestWorkItemNumber(used), 437)
    assert.equal(nextWorkItemId('fix', used), 'FIX-438')
  })

  it('starts at 1 on an empty project and rejects unknown types', () => {
    assert.equal(nextWorkItemId('TEC', []), 'TEC-1')
    assert.throws(() => nextWorkItemId('CHORE', []))
  })
})

function addWorkItemSpec(directory, id, slug) {
  const workItemDirectory = join(directory, 'docs', 'work-items', `${id}-${slug}`)
  mkdirSync(workItemDirectory, { recursive: true })
  writeFileSync(join(workItemDirectory, 'spec.md'), `---\nid: ${id}\ntype: TEC\ntitle: Essai ${id}\nstatus: draft\ntdd: yes\n---\n\n# ${id}\n`)
  git(directory, 'add', '.')
  commit(directory, `docs(work-items): [${id}] spec draft`)
}

// main ← claude/x (TEC-9 committed) ← tec/TEC-8-y (no own commit)
function makeTwoBranchesRepository() {
  const directory = makeRepository('main')
  git(directory, 'switch', '-q', '-c', 'claude/x')
  addWorkItemSpec(directory, 'TEC-9', 'x')
  git(directory, 'branch', 'tec/TEC-8-y')
  return directory
}

describe('chantier source shown to the user', () => {
  it('status --json porte workItem et workItemSource, pas chantier ni chantierSource [REF-41 AC-4]', () => {
    const directory = makeTwoBranchesRepository()
    git(directory, 'switch', '-q', 'tec/TEC-8-y')
    pointTo(directory, 'TEC-9')
    const active = JSON.parse(atelier(directory, 'status', '--json'))
    assert.ok(active.workItem)
    assert.ok('workItem' in active && 'workItemSource' in active)
    assert.ok(!('chantier' in active) && !('chantierSource' in active))
    git(directory, 'switch', '-q', 'main')
    const none = JSON.parse(atelier(directory, 'status', '--json'))
    assert.equal(none.workItem, null)
    assert.equal(none.workItemSource, null)
    assert.ok(!('chantier' in none) && !('chantierSource' in none))
  })
})

describe('EPIC identifiers', () => {
  it('next-id EPIC suit le compteur unique [FEAT-4 AC-6]', () => {
    assert.equal(nextWorkItemId('EPIC', ['FEAT-12-x', '[BUG-421] FIX']), 'EPIC-422')
    assert.equal(workItemIdFromText('epic/EPIC-7-x'), 'EPIC-7')
    const directory = makeWorkItemsRepository({ branches: { 'epic/EPIC-7-x': [{ id: 'EPIC-7' }] }, checkout: 'epic/EPIC-7-x' })
    assert.equal(atelier(directory, 'next-id', 'EPIC').trim(), 'EPIC-8')
  })
})

// A repository with atelier installed, the given work item folders (not committed), one empty
// commit per subject on main, and the given extra branches pointing at main.
function makeCounterRepository({ folders = [], subjects = [], branches = [] }) {
  const directory = makeRepository('main')
  folders.forEach((folder) => mkdirSync(join(directory, 'docs', 'work-items', folder), { recursive: true }))
  subjects.forEach((subject) => commit(directory, subject))
  branches.forEach((branch) => git(directory, 'branch', branch))
  return directory
}

describe('default branch read from origin/HEAD', () => {
  it('la base d’un chantier suit origin/HEAD (develop), puis origin/main sans origin/HEAD [TEC-6 AC-8]', () => {
    const origin = temporaryDirectory('atelier-origin-head-')
    git(origin, 'init', '-q', '--bare', '-b', 'main')
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'origin', origin)
    git(directory, 'branch', 'develop')
    git(directory, 'push', '-q', 'origin', 'main', 'develop')
    git(directory, 'fetch', '-q', 'origin')
    git(directory, 'switch', '-q', '-c', 'feat/FEAT-1-x', 'develop')
    writeWorkItem(directory, { id: 'FEAT-1' })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [FEAT-1] spec')
    pointTo(directory, 'FEAT-1')
    const baseBranch = () => JSON.parse(atelier(directory, 'status', '--json')).workItem?.baseBranch
    git(directory, 'remote', 'set-head', 'origin', 'develop')
    assert.equal(baseBranch(), 'develop')
    git(directory, 'remote', 'set-head', 'origin', '-d')
    assert.equal(baseBranch(), 'main')
  })
})

describe('Next identifier: where the counter reads identifiers', () => {
  it('commit subjects count only bracketed identifiers [FIX-18 AC-1]', () => {
    const subjects = [
      'test(plugin): [FEAT-7] add failing tests for AC-13',
      'fix: support UTF-8 and ISO-8601 dates',
      'docs: follow RFC-7231',
    ]
    const directory = makeCounterRepository({ folders: ['FEAT-7-x'], subjects })
    assert.equal(atelier(directory, 'next-id', 'EPIC').trim(), 'EPIC-8')
    assert.deepEqual(commitSubjectIdentifiers(subjects[0]), ['FEAT-7'])
    assert.deepEqual(commitSubjectIdentifiers(subjects[1]), [])
    assert.deepEqual(commitSubjectIdentifiers(subjects[2]), [])
  })

  it('bracketed identifiers keep the counter going, legacy prefixes included [FIX-18 AC-2]', () => {
    const directory = makeCounterRepository({
      subjects: ['feat(envelopes): [FEA-26] add', '[BUG-421] fix', 'test(plugin): [TEC-437 AC-3] cover'],
    })
    assert.equal(atelier(directory, 'next-id', 'FIX').trim(), 'FIX-438')
  })

  it('branch names and chantier folders count without any bracketed commit [FIX-18 AC-3]', () => {
    const directory = makeCounterRepository({
      folders: ['FEA-26-y'],
      subjects: ['docs: AC-900 checked'],
      branches: ['fix/BUG-421-x'],
    })
    assert.equal(atelier(directory, 'next-id', 'FEAT').trim(), 'FEAT-422')
  })

  it('branch names count only an identifier opening a segment [FIX-18 AC-4]', () => {
    const botBranches = ['renovate/node-20.x', 'dependabot/npm_and_yarn/vite-5.4.12']
    const directory = makeCounterRepository({ folders: ['FEAT-7-x'], branches: botBranches })
    assert.equal(atelier(directory, 'next-id', 'FEAT').trim(), 'FEAT-8')
    botBranches.forEach((branch) => assert.deepEqual(branchNameIdentifiers(branch), [], branch))
    assert.deepEqual(branchNameIdentifiers('origin/fix/BUG-421-x'), ['BUG-421'])
  })

  it('identifiers are read whatever their case, without a closing bracket, at the end of a branch name [FIX-18 AC-1, AC-2, AC-4]', () => {
    assert.deepEqual(commitSubjectIdentifiers('test(plugin): [feat-7] add'), ['FEAT-7'])
    assert.deepEqual(commitSubjectIdentifiers('test(plugin): [TEC-437 AC-3] cover'), ['TEC-437'])
    assert.deepEqual(branchNameIdentifiers('fix/fix-18-x'), ['FIX-18'])
    assert.deepEqual(branchNameIdentifiers('feature/JIRA-123'), ['JIRA-123'])
  })
})

// A repository with atelier installed, `conventions` declared in its configuration, and one empty
// commit per subject on a branch `wip` whose name carries no identifier.
function makeWipRepository(conventions, subjects) {
  const directory = makeRepository('main')
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', ...conventions }))
  git(directory, 'switch', '-q', '-c', 'wip')
  subjects.forEach((subject) => commit(directory, subject))
  return directory
}

describe('Next identifier: subjects following the declared commitFormat', () => {
  it('compte l’identifiant d’un sujet conforme au commitFormat déclaré [FEAT-47 AC-11]', () => {
    const directory = makeWipRepository({ commitFormat: '<ID>: <description>' }, ['FEAT-60: spec draft'])
    assert.equal(atelier(directory, 'next-id', 'FEAT').trim(), 'FEAT-61')
  })

  it('compte toujours les identifiants entre crochets avec un commitFormat déclaré [FEAT-47 AC-11]', () => {
    const directory = makeWipRepository({ commitFormat: '<ID>: <description>' }, ['FEAT-60: spec draft', '[FEAT-70] x'])
    assert.equal(atelier(directory, 'next-id', 'FEAT').trim(), 'FEAT-71')
  })

  it('ne compte ni un type étranger à atelier ni un sujet non conforme [FEAT-47 AC-11]', () => {
    const directory = makeWipRepository({ commitFormat: '<ID>: <description>' }, ['FEAT-60: spec draft', 'JIRA-99: x', 'FEAT-80 x'])
    assert.equal(atelier(directory, 'next-id', 'FEAT').trim(), 'FEAT-61')
  })

  it('ne compte que les identifiants entre crochets avec le format par défaut [FEAT-47 AC-11]', () => {
    const directory = makeWipRepository({}, ['FEAT-60: spec draft', 'feat(cli): [FEAT-20] add'])
    assert.equal(atelier(directory, 'next-id', 'FEAT').trim(), 'FEAT-21')
  })

  it('sort en erreur sur un commitFormat refusé, en nommant la clé', () => {
    const directory = makeWipRepository({ commitFormat: '<ticket>: <description>' }, ['FEAT-60: spec draft'])
    assert.throws(() => atelier(directory, 'next-id', 'FEAT'), (error) => error.status === 1 && /commitFormat/.test(error.stderr))
  })
})
