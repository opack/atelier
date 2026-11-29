import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { activeWorkItem } from '../lib/cli/identifiers.mjs'
import { branchNameIdentifiers, workItemIdFromCommitSubjects, workItemIdFromText, commitSubjectIdentifiers, highestWorkItemNumber, nextWorkItemId } from '../lib/identifiers.mjs'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { atelierBin, temporaryDirectory, git, commit, makeRepository, atelier, makeWorkItemsRepository } from './helpers.mjs'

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

describe('chantier id from commit subjects', () => {
  it('rend l’identifiant du commit le plus récent qui en porte un [TEC-6 AC-1]', () => {
    assert.equal(
      workItemIdFromCommitSubjects(['wip', 'docs(work-items): [TEC-5] spec draft', 'docs(work-items): [TEC-4] spec draft']),
      'TEC-5',
    )
  })

  it('crochets obligatoires, casse ignorée, type inconnu ignoré, liste vide [TEC-6 AC-2]', () => {
    assert.equal(workItemIdFromCommitSubjects(['merge after FEAT-4']), null)
    assert.equal(workItemIdFromCommitSubjects(['fix(x): [feat-12] typo']), 'FEAT-12')
    assert.equal(workItemIdFromCommitSubjects(['chore: [JIRA-3] bump']), null)
    assert.equal(workItemIdFromCommitSubjects(['chore: [JIRA-3] bump', 'docs: [SPIKE-2] notes']), 'SPIKE-2')
    assert.equal(workItemIdFromCommitSubjects([]), null)
  })
})

function addWorkItemSpec(directory, id, slug) {
  const workItemDirectory = join(directory, 'docs', 'work-items', `${id}-${slug}`)
  mkdirSync(workItemDirectory, { recursive: true })
  writeFileSync(join(workItemDirectory, 'spec.md'), `---\nid: ${id}\ntype: TEC\ntitle: Essai ${id}\nstatus: draft\ntdd: yes\n---\n\n# ${id}\n`)
  git(directory, 'add', '.')
  commit(directory, `docs(work-items): [${id}] spec draft`)
}

// main ← claude/x (commit [TEC-9] + its work item folder) ← tec/TEC-8-y (no own commit)
function makeDeductionRepository() {
  const directory = makeRepository('main')
  git(directory, 'switch', '-q', '-c', 'claude/x')
  addWorkItemSpec(directory, 'TEC-9', 'x')
  git(directory, 'branch', 'tec/TEC-8-y')
  return directory
}

describe('active chantier deduced from commits', () => {
  const config = { ...DEFAULT_CONFIG, workItemsDir: 'docs/work-items' }

  it('sur une branche non conforme, déduit le chantier du commit [<ID>] [TEC-6 AC-3]', () => {
    const directory = makeDeductionRepository()
    const { branch, workItem, source } = activeWorkItem(directory, config)
    assert.equal(branch, 'claude/x')
    assert.equal(workItem?.id, 'TEC-9')
    assert.ok(workItem.directory, 'le dossier du chantier déduit est trouvé')
    assert.equal(workItem.spec?.data.status, 'draft')
    assert.equal(source, 'commits')
  })

  it('sur la branche par défaut, aucun chantier [TEC-6 AC-3]', () => {
    const directory = makeDeductionRepository()
    git(directory, 'switch', '-q', 'main')
    const { workItem, source } = activeWorkItem(directory, config)
    assert.equal(workItem, null)
    assert.equal(source, null)
  })

  it('le nom de branche reste prioritaire sur les commits [TEC-6 AC-3]', () => {
    const directory = makeDeductionRepository()
    git(directory, 'switch', '-q', 'tec/TEC-8-y')
    const { workItem, source } = activeWorkItem(directory, config)
    assert.equal(workItem?.id, 'TEC-8')
    assert.equal(source, 'branch')
  })

  it('sans branche par défaut identifiable, aucun chantier et aucune erreur [TEC-6 AC-4]', () => {
    const directory = makeRepository('trunk')
    git(directory, 'switch', '-q', '-c', 'claude/x')
    addWorkItemSpec(directory, 'TEC-9', 'x')
    const { branch, workItem, source } = activeWorkItem(directory, config)
    assert.equal(branch, 'claude/x')
    assert.equal(workItem, null)
    assert.equal(source, null)
  })

  it('HEAD détachée, aucun chantier déduit [TEC-6 AC-4]', () => {
    const directory = makeDeductionRepository()
    git(directory, 'switch', '-q', '--detach', 'claude/x')
    const { workItem } = activeWorkItem(directory, config)
    assert.equal(workItem, null)
  })

  it('un main local en avance sur origin/main n’a pas de chantier actif [TEC-6 AC-5]', () => {
    const origin = temporaryDirectory('atelier-tec6-origin-')
    git(origin, 'init', '-q', '--bare', '-b', 'main')
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'origin', origin)
    git(directory, 'push', '-q', 'origin', 'main')
    git(directory, 'fetch', '-q', 'origin')
    addWorkItemSpec(directory, 'TEC-9', 'x')
    // Without refs/remotes/origin/HEAD (as in cloud clones), then with it.
    assert.equal(activeWorkItem(directory, config).workItem, null)
    git(directory, 'remote', 'set-head', 'origin', 'main')
    assert.equal(activeWorkItem(directory, config).workItem, null)
  })

  it('avec une origine, la base est origin/main pour une branche non conforme [TEC-6 AC-5]', () => {
    const origin = temporaryDirectory('atelier-tec6-origin-')
    git(origin, 'init', '-q', '--bare', '-b', 'main')
    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'origin', origin)
    git(directory, 'push', '-q', 'origin', 'main')
    git(directory, 'fetch', '-q', 'origin')
    git(directory, 'switch', '-q', '-c', 'claude/x')
    addWorkItemSpec(directory, 'TEC-9', 'x')
    const { workItem, source } = activeWorkItem(directory, config)
    assert.equal(workItem?.id, 'TEC-9')
    assert.equal(source, 'commits')
  })
})

describe('chantier source shown to the user', () => {
  it('status --json expose workItemSource [TEC-6 AC-6]', () => {
    const directory = makeDeductionRepository()
    assert.equal(JSON.parse(atelier(directory, 'status', '--json')).workItemSource, 'commits')
    git(directory, 'switch', '-q', 'tec/TEC-8-y')
    assert.equal(JSON.parse(atelier(directory, 'status', '--json')).workItemSource, 'branch')
    git(directory, 'switch', '-q', 'main')
    assert.equal(JSON.parse(atelier(directory, 'status', '--json')).workItemSource, null)
  })

  it('status --json porte workItem et workItemSource, pas chantier ni chantierSource [REF-41 AC-4]', () => {
    const directory = makeDeductionRepository()
    git(directory, 'switch', '-q', 'tec/TEC-8-y')
    const active = JSON.parse(atelier(directory, 'status', '--json'))
    assert.ok('workItem' in active && 'workItemSource' in active)
    assert.ok(!('chantier' in active) && !('chantierSource' in active))
    git(directory, 'switch', '-q', 'main')
    const none = JSON.parse(atelier(directory, 'status', '--json'))
    assert.equal(none.workItem, null)
    assert.equal(none.workItemSource, null)
    assert.ok(!('chantier' in none) && !('chantierSource' in none))
  })

  it('status et le hook de démarrage signalent un chantier déduit des commits [TEC-6 AC-6]', () => {
    const directory = makeDeductionRepository()
    assert.match(atelier(directory, 'status'), /TEC-9.*\(déduit des commits\)/)
    assert.match(atelier(directory, 'hook-session-start'), /TEC-9.*\(déduit des commits\)/)
  })

  it('rien de tel quand le chantier vient du nom de branche [TEC-6 AC-6]', () => {
    const directory = makeDeductionRepository()
    git(directory, 'switch', '-q', 'tec/TEC-8-y')
    assert.doesNotMatch(atelier(directory, 'status'), /déduit des commits/)
    assert.doesNotMatch(atelier(directory, 'hook-session-start'), /déduit des commits/)
  })
})

// A repository whose origin (local bare repository) holds `main` and the given extra branches.
function makeRepositoryWithOrigin(extraBranches = []) {
  const origin = temporaryDirectory('atelier-tec6-origin-')
  git(origin, 'init', '-q', '--bare', '-b', 'main')
  const directory = makeRepository('main')
  git(directory, 'remote', 'add', 'origin', origin)
  for (const [branch, subject] of extraBranches) {
    git(directory, 'switch', '-q', '-c', branch, 'main')
    commit(directory, subject)
  }
  git(directory, 'push', '-q', 'origin', 'main', ...extraBranches.map(([branch]) => branch))
  git(directory, 'fetch', '-q', 'origin')
  return directory
}

describe('default branch resolved through origin/HEAD', () => {
  const config = { ...DEFAULT_CONFIG, workItemsDir: 'docs/work-items' }

  it('avec origin/HEAD vers origin/main, déduit le chantier sur une branche non conforme [TEC-6 AC-7]', () => {
    const directory = makeRepositoryWithOrigin()
    git(directory, 'remote', 'set-head', 'origin', 'main')
    git(directory, 'switch', '-q', '-c', 'claude/x', 'main')
    addWorkItemSpec(directory, 'TEC-9', 'x')
    const { workItem, source } = activeWorkItem(directory, config)
    assert.equal(workItem?.id, 'TEC-9')
    assert.equal(source, 'commits')
  })

  it('origin/HEAD vers develop : aucun chantier sur develop, déduction depuis develop ailleurs [TEC-6 AC-8]', () => {
    // develop carries a merged work item commit that main does not have.
    const directory = makeRepositoryWithOrigin([['develop', 'feat(x): [TEC-7] merged work']])
    git(directory, 'remote', 'set-head', 'origin', 'develop')

    git(directory, 'switch', '-q', 'develop')
    assert.deepEqual(
      (({ workItem, source }) => ({ workItem, source }))(activeWorkItem(directory, config)),
      { workItem: null, source: null },
    )

    git(directory, 'switch', '-q', '-c', 'claude/empty', 'develop')
    assert.equal(activeWorkItem(directory, config).workItem, null, 'la base est origin/develop, pas origin/main')

    git(directory, 'switch', '-q', '-c', 'claude/x', 'develop')
    addWorkItemSpec(directory, 'TEC-9', 'x')
    const { workItem, source } = activeWorkItem(directory, config)
    assert.equal(workItem?.id, 'TEC-9')
    assert.equal(source, 'commits')
  })

  it('la garde d’écriture applique les règles du chantier déduit des commits [TEC-6 AC-10]', () => {
    const directory = makeDeductionRepository()
    const guard = () => execFileSync(process.execPath, [atelierBin, 'hook-guard'], {
      cwd: directory,
      encoding: 'utf8',
      env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
      input: JSON.stringify({
        cwd: directory,
        tool_name: 'Write',
        tool_input: { file_path: join(directory, 'src', 'app.js'), content: 'export const a = 1\n' },
      }),
    })

    // Draft spec: code is refused, with the deduced work item named.
    const draftDecision = JSON.parse(guard()).hookSpecificOutput
    assert.equal(draftDecision.permissionDecision, 'deny')
    assert.match(draftDecision.permissionDecisionReason, /TEC-9/)

    // Signed spec (no TDD), committed on the same imposed branch: code is allowed.
    writeFileSync(
      join(directory, 'docs', 'work-items', 'TEC-9-x', 'spec.md'),
      '---\nid: TEC-9\ntype: TEC\ntitle: Essai TEC-9\nstatus: signed\ntdd: no\nsigned_by: Test\nsigned_at: 2026-11-20\n---\n\n# TEC-9\n',
    )
    git(directory, 'add', '.')
    commit(directory, 'docs(work-items): [TEC-9] sign spec')
    assert.equal(guard().trim(), '')
  })

  it('une branche non conforme sans commit propre n’a pas de chantier [TEC-6 AC-9]', () => {
    const directory = makeDeductionRepository()
    git(directory, 'switch', '-q', '-c', 'claude/empty', 'main')
    const { branch, workItem, source } = activeWorkItem(directory, config)
    assert.equal(branch, 'claude/empty')
    assert.equal(workItem, null)
    assert.equal(source, null)
  })
})

describe('EPIC identifiers', () => {
  it('next-id EPIC suit le compteur unique ; epic/EPIC-7-x et [EPIC-7] désignent EPIC-7 [FEAT-4 AC-6]', () => {
    assert.equal(nextWorkItemId('EPIC', ['FEAT-12-x', '[BUG-421] FIX']), 'EPIC-422')
    assert.equal(workItemIdFromText('epic/EPIC-7-x'), 'EPIC-7')
    assert.equal(workItemIdFromCommitSubjects(['docs(work-items): [EPIC-7] plan']), 'EPIC-7')
    const directory = makeWorkItemsRepository({ branches: { 'epic/EPIC-7-x': [{ id: 'EPIC-7' }] }, checkout: 'epic/EPIC-7-x' })
    assert.equal(atelier(directory, 'next-id', 'EPIC').trim(), 'EPIC-8')
    assert.equal(JSON.parse(atelier(directory, 'status', '--json')).workItem.id, 'EPIC-7')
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
