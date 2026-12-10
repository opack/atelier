import assert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { commit, git, headOf, makeWorkItemsRepository, pointTo, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { GIT_ENV, atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, writeRegistry } from './helpers-companion.mjs'

// `atelier commit-docs <ID of a child> …` also accepts the `plan.md` of the parent EPIC of the child,
// and only it (FEAT-108): the lot written by `atelier epic-lot` is committed with the spec of the child.

const plan = '# Plan : EPIC\n\n## Lots\n| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |\n|---|---|---|---|---|---|\n| 1 |  | lot 1 | TEC | — | AC-1 |\n'

const pathOf = (directory, id, name) => join(workItemDirectoryOf(directory, id), name)

// Modifies `name` of `id` in `directory` without staging it, as an agent's edit does.
function edit(directory, id, name) {
  appendFileSync(pathOf(directory, id, name), '\nModifié.\n')
}

function commitDocs(directory, configDir, ...cliArguments) {
  return atelierWithEnv(directory, { CLAUDE_CONFIG_DIR: configDir, ...GIT_ENV }, 'commit-docs', ...cliArguments)
}

// Paths (relative to the repository) changed by the last commit, sorted.
function filesOfHead(directory) {
  return git(directory, 'show', '--name-only', '--format=', 'HEAD').trim().split('\n').filter(Boolean).sort()
}

const relativeOf = (id, name) => `docs/work-items/${id}-x/${name}`

// A project where TEC-12 is a child of EPIC-41, TEC-13 has no parent, and EPIC-42 is another EPIC;
// both EPICs have a plan.
function project() {
  return makeWorkItemsRepository({
    main: [
      { id: 'EPIC-41', files: { 'plan.md': plan, 'decisions.md': '# Décisions\n' } },
      { id: 'EPIC-42', files: { 'plan.md': plan } },
      { id: 'TEC-12', relations: { rel_parent: 'EPIC-41' } },
      { id: 'TEC-13' },
    ],
  })
}

describe('commit-docs and the plan of the parent EPIC', () => {
  it('commite la spec de l’enfant et le plan de son EPIC parent en un seul commit, au sujet de l’enfant [FEAT-108 AC-8]', () => {
    const directory = project()
    edit(directory, 'TEC-12', 'spec.md')
    edit(directory, 'EPIC-41', 'plan.md')
    const run = commitDocs(directory, configDirectory(), 'TEC-12', 'spec draft', pathOf(directory, 'TEC-12', 'spec.md'), pathOf(directory, 'EPIC-41', 'plan.md'))
    assert.equal(run.status, 0, run.output)
    assert.equal(git(directory, 'log', '-1', '--format=%s').trim(), 'docs(work-items): [TEC-12] spec draft')
    assert.deepEqual(filesOfHead(directory), [relativeOf('EPIC-41', 'plan.md'), relativeOf('TEC-12', 'spec.md')])
    assert.equal(git(directory, 'status', '--porcelain').trim(), '')
  })

  it('refuse le plan d’un autre EPIC, tout autre fichier du dossier de l’EPIC parent, et le plan d’un EPIC pour un chantier sans parent, sans rien commiter [FEAT-108 AC-8]', () => {
    const directory = project()
    edit(directory, 'TEC-12', 'spec.md')
    edit(directory, 'TEC-13', 'spec.md')
    for (const [id, name] of [['EPIC-41', 'plan.md'], ['EPIC-41', 'spec.md'], ['EPIC-41', 'decisions.md'], ['EPIC-42', 'plan.md']]) edit(directory, id, name)
    const head = headOf(directory)
    const refused = [
      ['TEC-12', 'EPIC-42', 'plan.md'],
      ['TEC-12', 'EPIC-41', 'spec.md'],
      ['TEC-12', 'EPIC-41', 'decisions.md'],
      ['TEC-13', 'EPIC-41', 'plan.md'],
    ]
    for (const [child, epic, name] of refused) {
      const label = `${child} + ${epic}/${name}`
      const run = commitDocs(directory, configDirectory(), child, 'spec draft', pathOf(directory, child, 'spec.md'), pathOf(directory, epic, name))
      assert.notEqual(run.status, 0, `${label} accepté\n${run.output}`)
      assert.ok(run.output.includes(`${epic}-x`), `${label} : refus qui ne cite pas le fichier\n${run.output}`)
      assert.equal(headOf(directory), head, `${label} : commit fait`)
      assert.equal(git(directory, 'diff', '--cached', '--name-only').trim(), '', `${label} : fichiers laissés dans l’index`)
    }
  })

  it('en compagnon, commite la spec de l’enfant et le plan de son EPIC dans le compagnon, rien dans le projet [FEAT-108 AC-8]', () => {
    const configDir = configDirectory()
    const companion = companionRepository(['FEAT-1'])
    writeWorkItem(companion, { id: 'FEAT-1', tdd: 'yes', relations: { rel_parent: 'EPIC-3' } })
    writeWorkItem(companion, { id: 'EPIC-3', files: { 'plan.md': plan } })
    git(companion, 'add', '.')
    commit(companion, 'docs(work-items): [EPIC-3] plan')
    const client = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    git(client, 'switch', '-q', '-c', 'feature/login')
    pointTo(client, 'FEAT-1')
    edit(companion, 'FEAT-1', 'spec.md')
    edit(companion, 'EPIC-3', 'plan.md')
    const clientHead = headOf(client)

    const run = commitDocs(client, configDir, 'FEAT-1', 'spec draft', pathOf(companion, 'FEAT-1', 'spec.md'), pathOf(companion, 'EPIC-3', 'plan.md'))
    assert.equal(run.status, 0, run.output)
    assert.equal(git(companion, 'log', '-1', '--format=%s').trim(), 'docs(work-items): [FEAT-1] spec draft')
    assert.deepEqual(filesOfHead(companion), [relativeOf('EPIC-3', 'plan.md'), relativeOf('FEAT-1', 'spec.md')])
    assert.equal(headOf(client), clientHead, 'aucun commit dans le dépôt du projet')
  })
})
