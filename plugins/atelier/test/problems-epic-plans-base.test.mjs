import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { git, makeRepository, temporaryDirectory, writeWorkItem } from './helpers.mjs'
import { commitAll, run } from './helpers-overview.mjs'
import { commitFiles } from './helpers.mjs'
import { assertLine } from './helpers.mjs'
import { escapeRegExp } from '../lib/common.mjs'
import { renderOverviewPage } from '../lib/overview-page.mjs'
import { problemsWarningMessage } from '../lib/problems.mjs'
import { sectionTitled, visibleText } from './helpers-overview-page.mjs'

// `atelier list --problems`, section `epicPlans` (FEAT-89 slice 7): the base branch where the plan of
// an EPIC is read, on real repositories. An EPIC with an integration branch is read in that branch
// (the one its `branch:` declares) as ADR 0083 chooses it: the most advanced of its local and remote
// refs; diverged, or with neither, it is not checked, never read in another branch instead. The other
// EPICs are read in their own base: their `branch_base`, that of an ancestor EPIC, `branchBase`, else
// the default branch, on the remote ADR 0081 chooses; a base missing from that remote leaves the plan
// unchecked. `atelier overview --json` gives the same entries in `problems.epicPlans`.

const header = '| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |\n|---|---|---|---|---|---|'
const row = (order, workItems) => `| ${order} | ${workItems} | lot ${order} | FEAT | — | AC-1 |`
const epicPlan = (rows) => `# Plan\n\n## Lots\n${header}\n${rows.join('\n')}\n\n## Risques\n- aucun\n`

const writeEpic = (directory, id, workItems, relations = {}) =>
  writeWorkItem(directory, { id, relations: { branch: `epic/${id}-x`, ...relations }, files: { 'plan.md': epicPlan([row(1, workItems)]) } })
const writeChild = (directory, id, parent) =>
  writeWorkItem(directory, { id, relations: { branch: `feat/${id}-x`, rel_parent: parent } })

// Creates `branch` from `from`, runs `write` there, commits, then comes back to main.
function onBranch(directory, branch, from, write) {
  git(directory, 'switch', '-q', '-c', branch, from)
  write()
  commitAll(directory)
  git(directory, 'switch', '-q', 'main')
}

// Commits `write` on the existing `branch`, then comes back to main.
function commitOn(directory, branch, write) {
  git(directory, 'switch', '-q', branch)
  write()
  commitAll(directory)
  git(directory, 'switch', '-q', 'main')
}

// A bare remote `name` added to `directory`.
function addRemote(directory, name) {
  const remote = temporaryDirectory(`atelier-feat89-${name}-`)
  git(remote, 'init', '-q', '--bare', '-b', 'main')
  git(directory, 'remote', 'add', name, remote)
  return remote
}

// The entries of `epicPlans` of `list --problems --json`, checked equal to `problems.epicPlans` of
// `overview --json`.
function epicPlansOf(directory) {
  const list = run(directory, 'list', '--problems', '--json')
  assert.equal(list.status, 0, list.output)
  const overview = run(directory, 'overview', '--json')
  assert.equal(overview.status, 0, overview.output)
  const entries = JSON.parse(list.stdout).epicPlans
  assert.deepEqual(JSON.parse(overview.stdout).problems.epicPlans, entries, 'overview --json et list --problems --json diffèrent')
  return entries
}

const ofEpic = (entries, epic) => entries.filter((entry) => entry.epic === epic)

// A repository on main, pushed to origin (HEAD known), with EPIC-10 (delivered as a whole, `branch:`
// given by `epicBranch`) whose plan on main cites the unknown FEAT-12 (read in the reference branch, it
// would give FEAT-12 unknown and FEAT-11, FEAT-13 absent), and its children FEAT-11 and FEAT-13, each on
// its branch. epic/EPIC-10-x, named after the directory of EPIC-10, is its integration branch only when
// `epicBranch` says so: created from main with a plan citing FEAT-11 only (FEAT-13 absent), or not at
// all when `integration` is false.
function integrationWorld({ integration = true, epicBranch = 'epic/EPIC-10-x' } = {}) {
  const directory = makeRepository('main')
  writeEpic(directory, 'EPIC-10', 'FEAT-12', { branch: epicBranch, epic_delivery: 'whole' })
  commitAll(directory)
  onBranch(directory, 'feat/FEAT-11-x', 'main', () => writeChild(directory, 'FEAT-11', 'EPIC-10'))
  onBranch(directory, 'feat/FEAT-13-x', 'main', () => writeChild(directory, 'FEAT-13', 'EPIC-10'))
  if (integration) {
    onBranch(directory, 'epic/EPIC-10-x', 'main', () => writeEpic(directory, 'EPIC-10', 'FEAT-11', { branch: epicBranch, epic_delivery: 'whole' }))
  }
  addRemote(directory, 'origin')
  git(directory, 'push', '-q', 'origin', 'main')
  git(directory, 'fetch', '-q', 'origin')
  git(directory, 'remote', 'set-head', 'origin', '--auto')
  return directory
}

// Pushes epic/EPIC-10-x with its plan citing FEAT-11 and FEAT-13 (no inconsistency), then moves the
// local branch back to its previous commit: the remote ref is ahead of the local one.
function remoteAhead(directory) {
  const before = git(directory, 'rev-parse', 'epic/EPIC-10-x').trim()
  commitOn(directory, 'epic/EPIC-10-x', () => writeEpic(directory, 'EPIC-10', 'FEAT-11, FEAT-13', { epic_delivery: 'whole' }))
  git(directory, 'push', '-q', '-u', 'origin', 'epic/EPIC-10-x')
  git(directory, 'branch', '-f', 'epic/EPIC-10-x', before)
}

describe('atelier list --problems: plan of an EPIC with an integration branch', () => {
  it('ref distante en avance sur la locale : plan lu dans la distante [FEAT-89 AC-19]', () => {
    const directory = integrationWorld()
    remoteAhead(directory)
    assert.deepEqual(ofEpic(epicPlansOf(directory), 'EPIC-10'), [])
  })

  it('ref locale en avance sur la distante : plan lu dans la locale [FEAT-89 AC-19]', () => {
    const directory = integrationWorld()
    git(directory, 'push', '-q', '-u', 'origin', 'epic/EPIC-10-x')
    commitOn(directory, 'epic/EPIC-10-x', () => writeEpic(directory, 'EPIC-10', 'FEAT-11, FEAT-13', { epic_delivery: 'whole' }))
    assert.deepEqual(ofEpic(epicPlansOf(directory), 'EPIC-10'), [])
  })

  it('refs locale et distante divergées : EPIC non vérifié, jamais lu dans la branche de référence [FEAT-89 AC-19]', () => {
    const directory = integrationWorld()
    remoteAhead(directory)
    commitOn(directory, 'epic/EPIC-10-x', () => writeEpic(directory, 'EPIC-10', 'FEAT-11, FEAT-13, FEAT-21', { epic_delivery: 'whole' }))
    assert.deepEqual(ofEpic(epicPlansOf(directory), 'EPIC-10'), [])
  })

  it('aucune ref de la branche d’intégration : EPIC non vérifié, jamais lu dans la branche de référence [FEAT-89 AC-19]', () => {
    const directory = integrationWorld({ integration: false })
    assert.deepEqual(ofEpic(epicPlansOf(directory), 'EPIC-10'), [])
  })
})

// A repository on main with EPIC-7 (no integration branch) whose plan cites the unknown FEAT-31;
// `setup` adds remotes; then local main moves on to a plan citing the unknown FEAT-32, never pushed.
// The unknown work item reported tells which branch the plan was read in.
function referenceWorld(setup) {
  const directory = makeRepository('main')
  writeEpic(directory, 'EPIC-7', 'FEAT-31')
  commitAll(directory)
  setup(directory)
  writeEpic(directory, 'EPIC-7', 'FEAT-32')
  commitAll(directory)
  return directory
}

const unknown = (workItem) => [{ epic: 'EPIC-7', code: 'unknown-work-item', workItem, orders: [1] }]

describe('atelier list --problems: plan of an EPIC read in the reference branch', () => {
  it('sans remote : la branche locale main [FEAT-89 AC-1, AC-19]', () => {
    const directory = referenceWorld(() => {})
    assert.deepEqual(epicPlansOf(directory), unknown('FEAT-32'))
  })

  it('origin sans origin/HEAD : origin/main, jamais la branche locale [FEAT-89 AC-1, AC-19]', () => {
    const directory = referenceWorld((directory) => {
      addRemote(directory, 'origin')
      git(directory, 'push', '-q', 'origin', 'main')
      git(directory, 'fetch', '-q', 'origin')
    })
    assert.deepEqual(epicPlansOf(directory), unknown('FEAT-31'))
  })

  it('un seul remote, autre qu’origin, dont HEAD désigne trunk : upstream/trunk avant upstream/main [FEAT-89 AC-1, AC-19]', () => {
    const directory = referenceWorld((directory) => {
      addRemote(directory, 'upstream')
      onBranch(directory, 'trunk', 'main', () => writeEpic(directory, 'EPIC-7', 'FEAT-33'))
      git(directory, 'push', '-q', 'upstream', 'main', 'trunk')
      git(directory, 'fetch', '-q', 'upstream')
      git(directory, 'remote', 'set-head', 'upstream', 'trunk')
    })
    assert.deepEqual(epicPlansOf(directory), unknown('FEAT-33'))
  })

  it('deux remotes sans origin : branche de référence inconnue, plan non vérifié [FEAT-89 AC-1, AC-19]', () => {
    const directory = referenceWorld((directory) => {
      for (const name of ['alpha', 'beta']) {
        addRemote(directory, name)
        git(directory, 'push', '-q', name, 'main')
        git(directory, 'fetch', '-q', name)
      }
    })
    assert.deepEqual(epicPlansOf(directory), [])
  })
})

describe('atelier list --problems: integration branch of an EPIC judged as for its children', () => {
  it('option de branche d’intégration jugée comme la base de ses enfants (arbre courant), pas sur la version montrée [FEAT-89 AC-19]', () => {
    // EPIC-10 on main: no integration branch, its plan cites FEAT-11 and FEAT-13 (no inconsistency);
    // on epic/EPIC-10-x (the version shown, which declares its branch): the option, and a plan citing
    // the unknown FEAT-14 too. Its children are judged on the reference branch: so is its plan.
    const directory = makeRepository('main')
    writeEpic(directory, 'EPIC-10', 'FEAT-11, FEAT-13')
    commitAll(directory)
    onBranch(directory, 'feat/FEAT-11-x', 'main', () => writeChild(directory, 'FEAT-11', 'EPIC-10'))
    onBranch(directory, 'feat/FEAT-13-x', 'main', () => writeChild(directory, 'FEAT-13', 'EPIC-10'))
    onBranch(directory, 'epic/EPIC-10-x', 'main', () => writeEpic(directory, 'EPIC-10', 'FEAT-11, FEAT-13, FEAT-14', { epic_delivery: 'whole' }))
    addRemote(directory, 'origin')
    git(directory, 'push', '-q', 'origin', 'main')
    git(directory, 'fetch', '-q', 'origin')
    git(directory, 'remote', 'set-head', 'origin', '--auto')
    assert.deepEqual(ofEpic(epicPlansOf(directory), 'EPIC-10'), [])
  })
})

// `list --problems --json` and `overview --json` (problems) of `directory`, checked to agree on the warnings.
function problemsWarningsOf(directory) {
  const list = run(directory, 'list', '--problems', '--json')
  assert.equal(list.status, 0, list.output)
  const overview = run(directory, 'overview', '--json')
  assert.equal(overview.status, 0, overview.output)
  const { warnings } = JSON.parse(list.stdout)
  assert.deepEqual(JSON.parse(overview.stdout).problems.warnings, warnings, 'overview --json et list --problems --json diffèrent')
  return warnings
}

const twoRemotes = (directory) => {
  for (const name of ['alpha', 'beta']) {
    addRemote(directory, name)
    git(directory, 'push', '-q', name, 'main')
    git(directory, 'fetch', '-q', name)
  }
}

describe('atelier list --problems: plans not checked for want of a reference branch', () => {
  it('branche de référence inconnue avec un EPIC à vérifier : avertissement no-reference-branch, en JSON et en texte, code 0 [FEAT-89 AC-1, AC-19]', () => {
    const directory = referenceWorld(twoRemotes)
    assert.deepEqual(problemsWarningsOf(directory), [{ code: 'no-reference-branch' }])
    const result = run(directory, 'list', '--problems')
    assert.equal(result.status, 0, result.output)
    const line = result.output.split(/\r?\n/).find((text) => /branche de référence/i.test(text))
    assert.match(line ?? '', /plans? d.EPIC/i, result.output)
    assert.doesNotMatch(result.output, /no-reference-branch/, result.output)
  })

  it('branche de référence inconnue sans EPIC à vérifier, ou branche de référence connue : aucun avertissement [FEAT-89 AC-1, AC-19]', () => {
    const withoutEpic = makeRepository('main')
    writeChild(withoutEpic, 'FEAT-1', null)
    commitAll(withoutEpic)
    twoRemotes(withoutEpic)
    assert.deepEqual(problemsWarningsOf(withoutEpic), [])
    assert.deepEqual(problemsWarningsOf(referenceWorld(() => {})), [])
  })

  it('le code no-reference-branch est déclaré dans ProblemsWarning [FEAT-89 AC-1]', () => {
    const text = readFileSync(fileURLToPath(new URL('../types/overview.d.ts', import.meta.url)), 'utf8')
    const declaration = text.slice(text.search(/^export type ProblemsWarning\b/m)).split(/\n(?=export )/)[0]
    assert.match(declaration, /'no-reference-branch'/)
  })
})

// Diverged refs, each with its own inconsistency (review 1 of slice 7, RD26): neither the local nor
// the remote ref is read, so neither inconsistency is reported.

describe('atelier list --problems: diverged refs of an integration branch', () => {
  it('refs divergées, chacune avec son écart : aucun des deux signalé, la distante pas plus que la locale [FEAT-89 AC-19]', () => {
    const directory = integrationWorld()
    const before = git(directory, 'rev-parse', 'epic/EPIC-10-x').trim()
    commitOn(directory, 'epic/EPIC-10-x', () => writeEpic(directory, 'EPIC-10', 'FEAT-11, FEAT-13, FEAT-22', { epic_delivery: 'whole' }))
    git(directory, 'push', '-q', '-u', 'origin', 'epic/EPIC-10-x')
    git(directory, 'branch', '-f', 'epic/EPIC-10-x', before)
    commitOn(directory, 'epic/EPIC-10-x', () => writeEpic(directory, 'EPIC-10', 'FEAT-11, FEAT-13, FEAT-21', { epic_delivery: 'whole' }))
    assert.deepEqual(ofEpic(epicPlansOf(directory), 'EPIC-10'), [])
  })
})

describe('atelier list --problems: plan of an EPIC read in its own base', () => {
  it('EPIC livré d’un bloc : plan lu dans la branche qu’il déclare, pas dans celle qui porte le nom de son dossier [FEAT-152 AC-12]', () => {
    const directory = integrationWorld({ epicBranch: 'epic/crm' })
    onBranch(directory, 'epic/crm', 'main', () => writeEpic(directory, 'EPIC-10', 'FEAT-14', { branch: 'epic/crm', epic_delivery: 'whole' }))

    assert.deepEqual(ofEpic(epicPlansOf(directory), 'EPIC-10'), [
      { epic: 'EPIC-10', code: 'not-in-plan', workItem: 'FEAT-11' },
      { epic: 'EPIC-10', code: 'not-in-plan', workItem: 'FEAT-13' },
      { epic: 'EPIC-10', code: 'unknown-work-item', workItem: 'FEAT-14', orders: [1] },
    ])
  })

  it('EPIC livré d’un bloc au branch vide : plan non vérifié, lu ni dans la branche de référence ni dans celle qui porte le nom de son dossier [FEAT-152 AC-12, AC-14]', () => {
    assert.deepEqual(ofEpic(epicPlansOf(integrationWorld({ epicBranch: '' })), 'EPIC-10'), [])
  })

  // main, dev and release/1.x on origin, each with a plan of EPIC-7 citing an unknown work item of its own.
  function worldOfBases({ config = {}, epicHeader = {} }) {
    const directory = makeRepository('main')
    commitFiles(directory, { '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', ...config }) })
    writeEpic(directory, 'EPIC-7', 'FEAT-31', epicHeader)
    commitAll(directory)
    onBranch(directory, 'dev', 'main', () => writeEpic(directory, 'EPIC-7', 'FEAT-32', epicHeader))
    onBranch(directory, 'release/1.x', 'main', () => writeEpic(directory, 'EPIC-7', 'FEAT-33', epicHeader))

    addRemote(directory, 'origin')
    git(directory, 'push', '-q', 'origin', 'main', 'dev', 'release/1.x')
    git(directory, 'fetch', '-q', 'origin')
    return directory
  }

  it('EPIC livré lot par lot : plan lu dans sa branch_base, sinon dans la branchBase du projet [FEAT-152 AC-1, AC-5]', () => {
    const config = { branchBase: 'dev' }
    assert.deepEqual(epicPlansOf(worldOfBases({ config, epicHeader: { branch_base: 'release/1.x' } })), unknown('FEAT-33'))
    assert.deepEqual(epicPlansOf(worldOfBases({ config })), unknown('FEAT-32'))
  })

  it('EPIC livré lot par lot dont la base est absente du remote : plan non vérifié, jamais lu dans une autre branche [FEAT-152 AC-3, AC-5]', () => {
    assert.deepEqual(epicPlansOf(worldOfBases({ epicHeader: { branch_base: 'release/2.x' } })), [])
    assert.deepEqual(epicPlansOf(worldOfBases({ config: { branchBase: 'develop' } })), [])
  })

  // Where a base that origin does not have is declared: the key, its value, and the options of worldOfBases.
  const UNAVAILABLE_BASES = [
    ['branch_base', 'release/2.x', { epicHeader: { branch_base: 'release/2.x' } }],
    ['branchBase', 'develop', { config: { branchBase: 'develop' } }],
  ]

  // worldOfBases, plus EPIC-8 whose base is unavailable too: without a plan, it has nothing to check.
  function worldWithEpicWithoutPlan(world) {
    const directory = worldOfBases(world)
    writeWorkItem(directory, { id: 'EPIC-8', relations: { branch_base: 'release/3.x' } })
    commitAll(directory)
    return directory
  }

  it('EPIC livré lot par lot dont la base est absente du remote : la sortie dit que son plan n’est pas vérifié, avec le git fetch à lancer [FEAT-152 AC-3, AC-5]', () => {
    for (const [key, declared, world] of UNAVAILABLE_BASES) {
      const directory = worldWithEpicWithoutPlan(world)
      const { status, output } = run(directory, 'list', '--problems')
      assert.equal(status, 0, output)
      assertLine(output, [/\bplans?\b/i, new RegExp(`\\b${key}\\b`), new RegExp(escapeRegExp(declared)), /git fetch origin\b/], key)
      assert.doesNotMatch(output, /release\/3\.x/, key)
    }
  })

  it('EPIC livré lot par lot dont la base est absente du remote : un avertissement epic-base-unavailable nomme l’EPIC ; aucun quand sa base se lit [FEAT-152 AC-3, AC-5]', () => {
    for (const [key, , world] of UNAVAILABLE_BASES) {
      const warnings = problemsWarningsOf(worldWithEpicWithoutPlan(world))
      assert.deepEqual(warnings.map(({ code, epic }) => ({ code, epic })), [{ code: 'epic-base-unavailable', epic: 'EPIC-7' }], key)
    }
    assert.deepEqual(problemsWarningsOf(worldOfBases({ config: { branchBase: 'dev' } })), [])
  })

  it('EPIC livré lot par lot dont la base n’est pas un nom de branche : même avertissement, et la sortie nomme la clé et sa valeur sans proposer de git fetch [FEAT-152 AC-3, AC-5]', () => {
    const invalidBases = { branch_base: { epicHeader: { branch_base: 'dev..x' } }, branchBase: { config: { branchBase: 'dev..x' } } }
    for (const [key, world] of Object.entries(invalidBases)) {
      const directory = worldOfBases(world)
      const warnings = problemsWarningsOf(directory)
      assert.deepEqual(warnings.map(({ code, epic }) => ({ code, epic })), [{ code: 'epic-base-unavailable', epic: 'EPIC-7' }], key)

      const { status, output } = run(directory, 'list', '--problems')
      assert.equal(status, 0, output)
      assertLine(output, [/\bplans?\b/i, new RegExp(`\\b${key}\\b`), /dev\.\.x/], key)
      assert.doesNotMatch(output, /git fetch/, key)
    }
  })

  it('la page de la vue d’ensemble montre cet avertissement dans « Incohérences », dans les mots de la CLI [FEAT-152 AC-3, AC-5]', () => {
    for (const [key, declared, world] of UNAVAILABLE_BASES) {
      const model = JSON.parse(run(worldOfBases(world), 'overview', '--json').stdout)
      const warning = model.problems.warnings.find(({ code }) => code === 'epic-base-unavailable')
      assert.ok(warning, `${key} : avertissement absent du modèle`)

      const shown = visibleText(sectionTitled(renderOverviewPage(model), 'Incohérences'))
      for (const words of ['EPIC-7', declared, problemsWarningMessage(warning)]) {
        assert.ok(shown.includes(words), `${key} : « ${words} » absent de ${shown}`)
      }
      assert.doesNotMatch(shown, /epic-base-unavailable/, key)
    }
  })

  it('le code epic-base-unavailable et l’EPIC qu’il nomme sont déclarés dans ProblemsWarning [FEAT-152 AC-3, AC-5]', () => {
    const contract = readFileSync(fileURLToPath(new URL('../types/overview.d.ts', import.meta.url)), 'utf8')
    const declaration = contract.match(/^export type ProblemsWarning\b[\s\S]*?(?=^export )/m)[0]
    assert.match(declaration, /code: 'epic-base-unavailable'[^}]*\bepic: string/)
  })
})
