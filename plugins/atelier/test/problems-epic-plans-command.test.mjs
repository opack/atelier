import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it } from 'node:test'
import { git, makeRepository, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { commitAll, run } from './helpers-overview.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { lotsOfPlan } from '../lib/epic-lots.mjs'

// `atelier list --problems`, section `epicPlans` (FEAT-89 slice 7), on real repositories: the plan of
// each EPIC not closed is read in its base branch (its integration branch when it declares one, else
// the reference branch), never in the branch its `branch:` names; its children are found by
// parentsOf; in a companion, the work items and the plans are those of the companion. The cost in git
// calls does not depend on the number of worktrees and branches (AC-22, without integration branch).

const typesPath = fileURLToPath(new URL('../types/overview.d.ts', import.meta.url))

const header = '| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |\n|---|---|---|---|---|---|'
const row = (order, workItems) => `| ${order} | ${workItems} | lot ${order} | FEAT | — | AC-1 |`
const epicPlan = (rows) => `# Plan\n\n## Lots\n${header}\n${rows.join('\n')}\n\n## Risques\n- aucun\n`
const planWithoutColumn = '# Plan\n\n## Lots\n| Ordre | Lot |\n|---|---|\n| 1 | lot 1 |\n'
const INVALID_PLAN = epicPlan([row(1, 'FEAT-1'), row(1, '')])

const writeEpic = (directory, id, plan, relations = {}) =>
  writeWorkItem(directory, { id, relations: { branch: `epic/${id}-x`, ...relations }, files: plan === null ? {} : { 'plan.md': plan } })
const writeChild = (directory, id, parent) =>
  writeWorkItem(directory, { id, relations: { branch: `feat/${id}-x`, ...(parent ? { rel_parent: parent } : {}) } })

// Creates `branch` from `from`, runs `write` there, commits, then comes back to main.
function onBranch(directory, branch, from, write) {
  git(directory, 'switch', '-q', '-c', branch, from)
  write()
  commitAll(directory)
  git(directory, 'switch', '-q', 'main')
}

// A bare `origin` holding main, its HEAD known: the reference branch is origin/main.
function pushToOrigin(directory) {
  const origin = temporaryDirectory('atelier-feat89-origin-')
  git(origin, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', 'origin', origin)
  git(directory, 'push', '-q', 'origin', 'main')
  git(directory, 'fetch', '-q', 'origin')
  git(directory, 'remote', 'set-head', 'origin', '--auto')
}

// A repository on main, pushed to origin, with:
// - EPIC-7 (branch: epic/EPIC-7-x) whose plan cites FEAT-1 (lots 1 and 3), FEAT-2 (lot 1) and FEAT-3
//   (lot 2); on epic/EPIC-7-x, a plan without « Chantier » column;
// - FEAT-1 (parent EPIC-7), FEAT-2 (parent EPIC-8, signed, without plan), FEAT-3 unknown;
// - FEAT-4 (parent EPIC-7) on its branch only, absent from the plan;
// - FEAT-6 (parent EPIC-7) on its branch, whose version of the plan of EPIC-7 cites it (lot 4);
// - EPIC-9 whose plan has no « Chantier » column on main, and cites the unknown FEAT-99 on epic/EPIC-9-x;
// - EPIC-10 with an integration branch (epic/EPIC-10-x): on main its plan cites the unknown FEAT-12, on
//   its integration branch it cites FEAT-11 (parent EPIC-10, on its branch from main);
// - EPIC-13 whose plan has two lots of order 1 (invalid plan).
function epicPlansWorld() {
  const directory = makeRepository('main')
  writeEpic(directory, 'EPIC-7', epicPlan([row(1, 'FEAT-1, FEAT-2'), row(2, 'FEAT-3'), row(3, 'FEAT-1')]))
  writeEpic(directory, 'EPIC-8', null)
  writeChild(directory, 'FEAT-1', 'EPIC-7')
  writeChild(directory, 'FEAT-2', 'EPIC-8')
  writeEpic(directory, 'EPIC-9', planWithoutColumn)
  writeEpic(directory, 'EPIC-10', epicPlan([row(1, 'FEAT-12')]), { integration_branch: 'yes' })
  writeEpic(directory, 'EPIC-13', INVALID_PLAN)
  commitAll(directory)
  onBranch(directory, 'feat/FEAT-4-x', 'main', () => writeChild(directory, 'FEAT-4', 'EPIC-7'))
  onBranch(directory, 'feat/FEAT-6-x', 'main', () => {
    writeChild(directory, 'FEAT-6', 'EPIC-7')
    writeEpic(directory, 'EPIC-7', epicPlan([row(1, 'FEAT-1, FEAT-2'), row(2, 'FEAT-3'), row(3, 'FEAT-1'), row(4, 'FEAT-6')]))
  })
  onBranch(directory, 'epic/EPIC-7-x', 'main', () => writeEpic(directory, 'EPIC-7', planWithoutColumn))
  onBranch(directory, 'epic/EPIC-9-x', 'main', () => writeEpic(directory, 'EPIC-9', epicPlan([row(1, 'FEAT-99')])))
  onBranch(directory, 'epic/EPIC-10-x', 'main', () => writeEpic(directory, 'EPIC-10', epicPlan([row(1, 'FEAT-11')]), { integration_branch: 'yes' }))
  onBranch(directory, 'feat/FEAT-11-x', 'main', () => writeChild(directory, 'FEAT-11', 'EPIC-10'))
  pushToOrigin(directory)
  return directory
}

const EXPECTED = [
  { epic: 'EPIC-7', code: 'cited-twice', workItem: 'FEAT-1', orders: [1, 3] },
  { epic: 'EPIC-7', code: 'other-parent', workItem: 'FEAT-2', orders: [1], parents: ['EPIC-8'] },
  { epic: 'EPIC-7', code: 'unknown-work-item', workItem: 'FEAT-3', orders: [2] },
  { epic: 'EPIC-7', code: 'not-in-plan', workItem: 'FEAT-4' },
  { epic: 'EPIC-13', code: 'invalid-plan', problems: lotsOfPlan(INVALID_PLAN).problems },
]

function problemsOf(directory) {
  const result = run(directory, 'list', '--problems', '--json')
  assert.equal(result.status, 0, result.output)
  return JSON.parse(result.stdout)
}

const lineWith = (text, ...fragments) => text.split(/\r?\n/).find((line) => fragments.every((fragment) => line.includes(fragment)))

describe('atelier list --problems: EPIC plans and children', () => {
  it('JSON : écarts du plan lu dans la branche de base, inscription de la branche d’un enfant admise, plan invalide en codes [FEAT-89 AC-17, AC-19]', () => {
    const directory = epicPlansWorld()
    assert.deepEqual(problemsOf(directory).epicPlans, EXPECTED)
  })

  it('le plan ne se lit jamais dans la branche que nomme branch:, quelle que soit la branche courante [FEAT-89 AC-19]', () => {
    const directory = epicPlansWorld()
    for (const branch of ['epic/EPIC-7-x', 'epic/EPIC-9-x', 'feat/FEAT-6-x']) {
      git(directory, 'switch', '-q', branch)
      assert.deepEqual(problemsOf(directory).epicPlans, EXPECTED, `depuis ${branch}`)
    }
  })

  it('EPIC à branche d’intégration : plan lu dans sa branche d’intégration, jamais dans la branche de référence [FEAT-89 AC-19]', () => {
    const directory = epicPlansWorld()
    const entries = problemsOf(directory).epicPlans.filter((entry) => entry.epic === 'EPIC-10')
    assert.deepEqual(entries, [])
    git(directory, 'switch', '-q', 'epic/EPIC-10-x')
    writeEpic(directory, 'EPIC-10', epicPlan([row(1, '')]), { integration_branch: 'yes' })
    commitAll(directory)
    git(directory, 'switch', '-q', 'main')
    assert.deepEqual(problemsOf(directory).epicPlans.filter((entry) => entry.epic === 'EPIC-10'), [
      { epic: 'EPIC-10', code: 'not-in-plan', workItem: 'FEAT-11' },
    ])
  })

  it('texte : un bloc des plans d’EPIC, chaque écart avec l’EPIC, ses lots et le chantier, les problèmes du plan invalide en phrases [FEAT-89 AC-17, AC-19]', () => {
    const directory = epicPlansWorld()
    const result = run(directory, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    assert.match(result.stdout, /plans? d.EPIC/i, result.stdout)
    assert.match(lineWith(result.stdout, 'EPIC-7', 'FEAT-1') ?? '', /\b1\b.*\b3\b/, result.stdout)
    assert.match(lineWith(result.stdout, 'EPIC-7', 'FEAT-2') ?? '', /\bEPIC-8\b/, result.stdout)
    assert.match(lineWith(result.stdout, 'EPIC-7', 'FEAT-3') ?? '', /inconnu/i, result.stdout)
    assert.match(lineWith(result.stdout, 'EPIC-7', 'FEAT-4') ?? '', /absent/i, result.stdout)
    assert.match(lineWith(result.stdout, 'EPIC-13') ?? '', /plan invalide/i, result.stdout)
    assert.doesNotMatch(result.stdout, /duplicate-order|cited-twice|other-parent|unknown-work-item|not-in-plan|invalid-plan/, result.stdout)
    for (const absent of ['FEAT-6', 'EPIC-9', 'FEAT-99', 'EPIC-10', 'FEAT-11', 'FEAT-12']) {
      assert.equal(lineWith(result.stdout, absent), undefined, `${absent} signalé : ${result.stdout}`)
    }
  })

  it('overview --json porte les mêmes écarts dans problems.epicPlans [FEAT-89 AC-17]', () => {
    const directory = epicPlansWorld()
    const overview = run(directory, 'overview', '--json')
    assert.equal(overview.status, 0, overview.output)
    assert.deepEqual(JSON.parse(overview.stdout).problems.epicPlans, EXPECTED)
  })
})

describe('the EPIC plans in types/overview.d.ts', () => {
  it('les entrées de epicPlans et les problèmes d’un plan invalide sont déclarés [FEAT-89 AC-17, AC-19]', () => {
    const text = readFileSync(typesPath, 'utf8')
    const declarationOf = (name) => {
      const start = text.search(new RegExp(`^(export\\s+)?(type|interface)\\s+${name}\\b`, 'm'))
      assert.ok(start >= 0, `type ${name} absent de types/overview.d.ts`)
      const rest = text.slice(start + 1)
      const next = rest.search(/^(export\s+)?(type|interface)\s+\w+/m)
      return next >= 0 ? rest.slice(0, next) : rest
    }
    assert.match(declarationOf('ProblemsSection'), /epicPlans\s*:\s*EpicPlanProblem\[\]/)
    const entries = problemsOf(epicPlansWorld()).epicPlans
    for (const entry of entries) {
      for (const key of Object.keys(entry)) {
        assert.match(declarationOf('EpicPlanProblem'), new RegExp(`(^|[\\s{;,|&(])${key}\\??\\s*:`, 'm'), `clé ${key} non déclarée dans le type EpicPlanProblem`)
      }
    }
    for (const code of ['invalid-plan', 'unknown-work-item', 'other-parent', 'cited-twice', 'not-in-plan']) {
      assert.match(declarationOf('EpicPlanProblem'), new RegExp(`'${code}'`), `code ${code} absent de EpicPlanProblem`)
    }
    assert.match(declarationOf('EpicPlanProblem'), /problems\s*:\s*EpicPlanLotProblem\[\]/)
    for (const problem of entries.find((entry) => entry.code === 'invalid-plan').problems) {
      for (const key of Object.keys(problem)) {
        assert.match(declarationOf('EpicPlanLotProblem'), new RegExp(`(^|[\\s{;,|&(])${key}\\??\\s*:`, 'm'), `clé ${key} non déclarée dans le type EpicPlanLotProblem`)
      }
    }
    for (const code of ['several-tables', 'empty-table', 'invalid-order', 'duplicate-order', 'cell-count', 'malformed-cell']) {
      assert.match(declarationOf('EpicPlanLotProblem'), new RegExp(`'${code}'`), `code ${code} absent de EpicPlanLotProblem`)
    }
  })
})

describe('atelier list --problems: EPIC plans in a companion', () => {
  it('plans et chantiers lus dans le compagnon, jamais les leurres du dépôt du projet, aucun fichier suivi modifié [FEAT-89 AC-20]', () => {
    const configDir = configDirectory()
    const companion = companionRepository([], { branchFormat: null })
    writeEpic(companion, 'EPIC-7', epicPlan([row(1, 'FEAT-1'), row(2, 'FEAT-3, FEAT-9')]))
    writeChild(companion, 'FEAT-1', 'EPIC-7')
    writeChild(companion, 'FEAT-2', 'EPIC-7')
    commitAll(companion)
    const project = clientWithDecoys()
    writeRegistry(configDir, { 'github.com/client/app': companion })
    const status = (directory) => git(directory, 'status', '--porcelain', '--untracked-files=all')
    const before = { companion: status(companion), project: status(project) }
    const result = inClient(project, configDir, 'list', '--problems', '--json')
    assert.equal(result.status, 0, result.output)
    assert.deepEqual(JSON.parse(result.stdout).epicPlans, [
      { epic: 'EPIC-7', code: 'not-in-plan', workItem: 'FEAT-2' },
      { epic: 'EPIC-7', code: 'unknown-work-item', workItem: 'FEAT-3', orders: [2] },
      { epic: 'EPIC-7', code: 'unknown-work-item', workItem: 'FEAT-9', orders: [2] },
    ])
    assert.deepEqual({ companion: status(companion), project: status(project) }, before)
  })
})

// The number of git processes of `atelier <cliArguments>` in `directory` (one trace file per process).
function gitProcessesOf(directory, cliArguments) {
  const traces = temporaryDirectory('atelier-feat89-trace-')
  const result = atelierWithEnv(directory, { GIT_TRACE2_EVENT: traces }, ...cliArguments)
  assert.equal(result.status, 0, result.output)
  const count = (folder) => readdirSync(folder, { withFileTypes: true })
    .reduce((total, entry) => total + (entry.isDirectory() ? count(join(folder, entry.name)) : 1), 0)
  return { processes: count(traces), stdout: result.stdout }
}

// A repository pushed to origin with EPIC-7 (no integration branch) whose plan cites FEAT-1 to FEAT-3
// (its children, on main) and FEAT-5 (unknown), `branches` branches feat/FEAT-<k>-x of one commit each,
// and `worktrees` worktrees (the main one and detached ones).
function costWorld({ worktrees, branches }) {
  const directory = makeRepository('main')
  writeEpic(directory, 'EPIC-7', epicPlan([row(1, 'FEAT-1, FEAT-2'), row(2, 'FEAT-3, FEAT-5')]))
  for (const id of ['FEAT-1', 'FEAT-2', 'FEAT-3']) writeChild(directory, id, 'EPIC-7')
  commitAll(directory)
  for (let k = 1; k <= branches; k++) {
    onBranch(directory, `feat/FEAT-${k}-x`, 'main', () => writeChild(directory, `FEAT-${k}`, 'EPIC-7'))
  }
  for (let k = 1; k < worktrees; k++) {
    git(directory, 'worktree', 'add', '-q', '--detach', join(temporaryDirectory('atelier-feat89-worktree-'), 'arbre'), 'main')
  }
  pushToOrigin(directory)
  return directory
}

describe('atelier list --problems --json, git processes', () => {
  it('appels à git identiques avec 1 ou 3 worktrees et 1 ou 3 branches, au plus deux de plus que list --json [FEAT-89 AC-22]', () => {
    const counts = {}
    for (const worktrees of [1, 3]) {
      for (const branches of [1, 3]) {
        const directory = costWorld({ worktrees, branches })
        const problems = gitProcessesOf(directory, ['list', '--problems', '--json'])
        assert.deepEqual(JSON.parse(problems.stdout).epicPlans, [
          { epic: 'EPIC-7', code: 'unknown-work-item', workItem: 'FEAT-5', orders: [2] },
        ], `${worktrees} worktrees, ${branches} branches`)
        const list = gitProcessesOf(directory, ['list', '--json'])
        assert.ok(list.processes > 0, 'aucune trace de git : GIT_TRACE2_EVENT ignoré')
        counts[`${worktrees}/${branches}`] = { problems: problems.processes, list: list.processes }
      }
    }
    const reference = counts['1/1'].problems
    for (const [key, { problems, list }] of Object.entries(counts)) {
      assert.equal(problems, reference, `worktrees/branches ${key} : ${JSON.stringify(counts)}`)
      assert.ok(problems - list <= 2, `worktrees/branches ${key} : ${JSON.stringify(counts)}`)
    }
  })
})
