import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildWorkItemIndex } from '../lib/relations.mjs'
import { versionFacts } from '../lib/work-item-facts.mjs'
import { lotsOfPlan } from '../lib/epic-lots.mjs'
import { epicChildProblems } from '../lib/problems-epic-plans.mjs'
import { formatEpicPlanProblem } from '../lib/problems-epic-plans.mjs'

// Cross check of the plans of the EPICs and the parents of their children (`atelier list
// --problems`, section `epicPlans`). `epicChildProblems(index, { currentBranch, planRefOf })`:
// for each EPIC not closed in the version shown by `atelier list`, its plan is read in the version
// of the ref that `planRefOf(epicId)` gives (its base branch, chosen by the caller: a branch of the
// index, or `currentBranch` for its committed version; null: not checked). Entries, sorted by EPIC
// (number then identifier), then by work item (number then identifier), then by code:
// - { epic, code: 'invalid-plan', problems } (`problems` as lotsOfPlan gives them): nothing else for
//   that EPIC;
// - { epic, code: 'unknown-work-item', workItem, orders }: cited, known nowhere;
// - { epic, code: 'other-parent', workItem, orders, parents }: cited, its parents (parentsOf) are not
//   this EPIC;
// - { epic, code: 'cited-twice', workItem, orders }: cited twice or more, in one lot or several;
// - { epic, code: 'not-in-plan', workItem }: its parents (parentsOf) name this EPIC, it is not cited
//   by the plan of the base, nor by the plan of the EPIC in the version its own branch carries.
// `orders` are the orders of the lots citing it, ascending, one per citation.

const header = '| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |\n|---|---|---|---|---|---|'
const row = (order, workItems) => `| ${order} | ${workItems} | lot ${order} | FEAT | — | AC-1 |`
const epicPlan = (rows) => `# Plan\n\n## Lots\n${header}\n${rows.join('\n')}\n\n## Risques\n- aucun\n`
const planWithoutColumn = '# Plan\n\n## Lots\n| Ordre | Lot |\n|---|---|\n| 1 | lot 1 |\n'

const BASE = 'origin/main'
const CURRENT = 'feat/FEAT-89-x'

const spec = (id, status, extra = {}) => ({ id, type: id.split('-')[0], title: `Essai ${id}`, status, ...extra })
const version = (data, planText = null) => ({
  id: data.id,
  directory: `${data.id}-x`,
  data,
  facts: versionFacts({ data, specBody: '', planText }),
})

// Index from versions on the disk (`disk`), on branches (`branches`: name → versions; a name with
// `origin/` is a remote ref) and committed on the current branch (`heads`).
function indexOf({ disk = [], branches = {}, heads = [] }) {
  return buildWorkItemIndex(
    disk.map((entry) => ({ ...entry, path: `/p/docs/work-items/${entry.directory}` })),
    Object.entries(branches).flatMap(([branch, versions]) => versions.map((entry) => ({
      ...entry,
      branch,
      date: 0,
      local: !branch.startsWith('origin/'),
    }))),
    heads,
  )
}

const problemsOf = (index, planRefOf = () => BASE) => epicChildProblems(index, { currentBranch: CURRENT, planRefOf })

const epic = (status = 'signed', extra = {}) => spec('EPIC-7', status, { branch: 'epic/EPIC-7-x', ...extra })
const child = (id, parent, extra = {}) => spec(id, 'signed', { ...(parent ? { rel_parent: parent } : {}), branch: `feat/${id}-x`, ...extra })

describe('EPIC plans and children: cross check', () => {
  it('parent différent, inconnu, cité par deux lots, absent du plan : chacun signalé avec l’EPIC, ses lots et le chantier ; un cité deux fois au bon parent ne l’est que pour la double citation [FEAT-89 AC-17]', () => {
    const plan = epicPlan([row(1, 'FEAT-1, FEAT-2'), row(2, 'FEAT-3'), row(3, 'FEAT-1')])
    const index = indexOf({
      branches: {
        [BASE]: [version(epic(), plan), version(child('FEAT-1', 'EPIC-7')), version(child('FEAT-2', 'EPIC-8')), version(spec('EPIC-8', 'signed'))],
        'origin/feat/FEAT-4-x': [version(child('FEAT-4', 'EPIC-7'))],
      },
    })
    assert.deepEqual(problemsOf(index), [
      { epic: 'EPIC-7', code: 'cited-twice', workItem: 'FEAT-1', orders: [1, 3] },
      { epic: 'EPIC-7', code: 'other-parent', workItem: 'FEAT-2', orders: [1], parents: ['EPIC-8'] },
      { epic: 'EPIC-7', code: 'unknown-work-item', workItem: 'FEAT-3', orders: [2] },
      { epic: 'EPIC-7', code: 'not-in-plan', workItem: 'FEAT-4' },
    ])
  })

  it('un chantier cité deux fois dans un même lot est signalé avec ce lot [FEAT-89 AC-17]', () => {
    const index = indexOf({
      branches: { [BASE]: [version(epic(), epicPlan([row(1, ''), row(2, 'FEAT-1, FEAT-1')])), version(child('FEAT-1', 'EPIC-7'))] },
    })
    assert.deepEqual(problemsOf(index), [{ epic: 'EPIC-7', code: 'cited-twice', workItem: 'FEAT-1', orders: [2, 2] }])
  })

  it('un chantier cité sans parent déclaré est signalé, parents vides [FEAT-89 AC-17]', () => {
    const index = indexOf({
      branches: { [BASE]: [version(epic(), epicPlan([row(1, 'FEAT-1')])), version(child('FEAT-1', null))] },
    })
    assert.deepEqual(problemsOf(index), [{ epic: 'EPIC-7', code: 'other-parent', workItem: 'FEAT-1', orders: [1], parents: [] }])
  })

  it('parent lu par parentsOf : version montrée sans parent mais une autre version déclare l’EPIC, cité au plan : rien ; absent du plan : signalé [FEAT-89 AC-17]', () => {
    const index = indexOf({
      branches: {
        [BASE]: [version(epic(), epicPlan([row(1, 'FEAT-5')]))],
        'origin/feat/FEAT-5-x': [version(child('FEAT-5', 'EPIC-7'))],
        'origin/feat/FEAT-9-x': [version(child('FEAT-9', 'EPIC-7'))],
      },
      disk: [version(child('FEAT-5', null)), version(child('FEAT-9', null))],
    })
    assert.deepEqual(problemsOf(index), [{ epic: 'EPIC-7', code: 'not-in-plan', workItem: 'FEAT-9' }])
  })

  it('inscription pas encore fusionnée : absent du plan de la base mais cité par le plan de l’EPIC dans la version de sa propre branche, locale, distante ou commitée sur la branche courante : rien [FEAT-89 AC-17]', () => {
    const basePlan = epicPlan([row(1, ''), row(2, '')])
    const index = indexOf({
      branches: {
        [BASE]: [version(epic(), basePlan)],
        'origin/feat/FEAT-6-x': [version(child('FEAT-6', 'EPIC-7')), version(epic(), epicPlan([row(1, 'FEAT-6'), row(2, '')]))],
        'feat/FEAT-10-x': [version(child('FEAT-10', 'EPIC-7')), version(epic(), epicPlan([row(1, ''), row(2, 'FEAT-10')]))],
      },
      heads: [version(child('FEAT-89', 'EPIC-7', { branch: CURRENT })), version(epic(), epicPlan([row(1, ''), row(2, 'FEAT-89')]))],
      disk: [version(child('FEAT-89', 'EPIC-7', { branch: CURRENT })), version(epic(), epicPlan([row(1, ''), row(2, 'FEAT-89')]))],
    })
    assert.deepEqual(problemsOf(index), [])
  })

  it('le plan d’une autre branche que celle du chantier ne l’inscrit pas : signalé [FEAT-89 AC-17]', () => {
    const index = indexOf({
      branches: {
        [BASE]: [version(epic(), epicPlan([row(1, '')]))],
        'origin/feat/FEAT-6-x': [version(child('FEAT-6', 'EPIC-7'))],
        'origin/feat/FEAT-11-x': [version(epic(), epicPlan([row(1, 'FEAT-6')]))],
      },
    })
    assert.deepEqual(problemsOf(index), [{ epic: 'EPIC-7', code: 'not-in-plan', workItem: 'FEAT-6' }])
  })

  it('un lot qui cite deux chantiers, chacun avec l’EPIC pour parent : aucun écart [FEAT-89 AC-18]', () => {
    const index = indexOf({
      branches: {
        [BASE]: [version(epic(), epicPlan([row(1, 'FEAT-88, FEAT-100'), row(2, '')])), version(child('FEAT-88', 'EPIC-7'))],
        'origin/feat/FEAT-100-x': [version(child('FEAT-100', 'EPIC-7'))],
      },
    })
    assert.deepEqual(problemsOf(index), [])
  })

  it('les enfants clos ou abandonnés comptent comme les autres [FEAT-89 AC-17]', () => {
    const index = indexOf({
      branches: {
        [BASE]: [
          version(epic(), epicPlan([row(1, 'FEAT-1')])),
          version(child('FEAT-1', 'EPIC-7', { status: 'done' })),
          version(child('FEAT-2', 'EPIC-7', { status: 'abandoned' })),
        ],
      },
    })
    assert.deepEqual(problemsOf(index), [{ epic: 'EPIC-7', code: 'not-in-plan', workItem: 'FEAT-2' }])
  })

  it('les écarts sont triés par EPIC puis par chantier, par numéro puis identifiant [FEAT-89 AC-17]', () => {
    const index = indexOf({
      branches: {
        [BASE]: [
          version(spec('EPIC-12', 'signed'), epicPlan([row(1, 'TEC-3, FEAT-20, FEAT-3')])),
          version(epic(), epicPlan([row(1, 'FIX-40')])),
        ],
      },
    })
    assert.deepEqual(problemsOf(index).map(({ epic: id, workItem }) => [id, workItem]), [
      ['EPIC-7', 'FIX-40'],
      ['EPIC-12', 'FEAT-3'],
      ['EPIC-12', 'TEC-3'],
      ['EPIC-12', 'FEAT-20'],
    ])
  })
})

describe('EPIC plans and children: what is checked', () => {
  it('EPIC clos dans la version montrée, plan sans colonne « Chantier », EPIC sans plan : aucun écart [FEAT-89 AC-19]', () => {
    const orphan = version(child('FEAT-1', 'EPIC-7'))
    const cases = [
      [version(epic('done'), epicPlan([row(1, 'FEAT-3')])), orphan],
      [version(epic('abandoned'), epicPlan([row(1, 'FEAT-3')])), orphan],
      [version(epic(), planWithoutColumn), orphan],
      [version(epic(), '# Plan\n\n## Lots\nPas de tableau.\n'), orphan],
      [version(epic(), null), orphan],
    ]
    for (const versions of cases) {
      assert.deepEqual(problemsOf(indexOf({ branches: { [BASE]: versions } })), [], versions[0].data.status)
    }
  })

  it('le plan se lit dans la branche de base, jamais dans la branche que nomme son branch: [FEAT-89 AC-19]', () => {
    const orphan = version(child('FEAT-1', 'EPIC-7'))
    const baseWithColumn = indexOf({
      branches: {
        [BASE]: [version(epic(), epicPlan([row(1, '')])), orphan],
        'origin/epic/EPIC-7-x': [version(epic(), planWithoutColumn)],
      },
    })
    assert.deepEqual(problemsOf(baseWithColumn), [{ epic: 'EPIC-7', code: 'not-in-plan', workItem: 'FEAT-1' }])
    const branchWithColumn = indexOf({
      branches: {
        [BASE]: [version(epic(), planWithoutColumn), orphan],
        'origin/epic/EPIC-7-x': [version(epic(), epicPlan([row(1, 'FEAT-3')]))],
      },
    })
    assert.deepEqual(problemsOf(branchWithColumn), [])
    const absentFromBase = indexOf({
      branches: {
        [BASE]: [orphan],
        'origin/epic/EPIC-7-x': [version(epic(), epicPlan([row(1, 'FEAT-3')]))],
      },
    })
    assert.deepEqual(problemsOf(absentFromBase), [])
  })

  it('la base est celle que rend planRefOf pour chaque EPIC : une branche d’intégration, la version commitée de la branche courante, ou aucune [FEAT-89 AC-19]', () => {
    const orphan = version(child('FEAT-1', 'EPIC-7'))
    const index = indexOf({
      branches: {
        [BASE]: [version(epic(), epicPlan([row(1, '')])), orphan],
        'epic/EPIC-7-x': [version(epic(), epicPlan([row(1, 'FEAT-1')]))],
      },
      heads: [version(epic(), epicPlan([row(1, 'FEAT-3')]))],
      disk: [version(epic(), epicPlan([row(1, 'FEAT-1')]))],
    })
    const asked = []
    assert.deepEqual(problemsOf(index, (id) => (asked.push(id), 'epic/EPIC-7-x')), [])
    assert.deepEqual(asked, ['EPIC-7'])
    assert.deepEqual(problemsOf(index, () => CURRENT), [
      { epic: 'EPIC-7', code: 'not-in-plan', workItem: 'FEAT-1' },
      { epic: 'EPIC-7', code: 'unknown-work-item', workItem: 'FEAT-3', orders: [1] },
    ])
    assert.deepEqual(problemsOf(index, () => null), [])
  })

  it('plan invalide : signalé avec ses problèmes en codes, sans autre écart pour cet EPIC [FEAT-89 AC-19]', () => {
    const plan = epicPlan([row(1, 'FEAT-3'), row(1, 'FEAT-2'), row(2, 'FEAT-5 FEAT-6')])
    const index = indexOf({
      branches: { [BASE]: [version(epic(), plan), version(child('FEAT-1', 'EPIC-7')), version(child('FEAT-2', 'EPIC-8'))] },
    })
    assert.deepEqual(problemsOf(index), [{ epic: 'EPIC-7', code: 'invalid-plan', problems: lotsOfPlan(plan).problems }])
    assert.deepEqual(lotsOfPlan(plan).problems.map((problem) => problem.code), ['duplicate-order', 'malformed-cell'])
  })
})

describe('EPIC plans and children: several codes for one work item', () => {
  it('un chantier inconnu ou d’un autre parent, cité deux fois : les deux codes, triés par code [FEAT-89 AC-17]', () => {
    const plan = epicPlan([row(1, 'FEAT-2, FEAT-3'), row(2, 'FEAT-3'), row(3, 'FEAT-2')])
    const index = indexOf({
      branches: { [BASE]: [version(epic(), plan), version(child('FEAT-2', 'EPIC-8')), version(spec('EPIC-8', 'signed'))] },
    })
    assert.deepEqual(problemsOf(index), [
      { epic: 'EPIC-7', code: 'cited-twice', workItem: 'FEAT-2', orders: [1, 3] },
      { epic: 'EPIC-7', code: 'other-parent', workItem: 'FEAT-2', orders: [1, 3], parents: ['EPIC-8'] },
      { epic: 'EPIC-7', code: 'cited-twice', workItem: 'FEAT-3', orders: [1, 2] },
      { epic: 'EPIC-7', code: 'unknown-work-item', workItem: 'FEAT-3', orders: [1, 2] },
    ])
  })
})

// The text of a double citation (`atelier list --problems` and the page): the orders of the lots are
// shown once each; a work item cited twice in the same lot says so with that lot.

describe('text of a work item cited twice', () => {
  it('cité deux fois dans un même lot : ce lot, une seule fois [FEAT-89 AC-17]', () => {
    const text = formatEpicPlanProblem({ epic: 'EPIC-7', code: 'cited-twice', workItem: 'FEAT-1', orders: [2, 2] })
    assert.ok(text.includes('FEAT-1 cité deux fois dans le lot 2'), text)
    assert.doesNotMatch(text, /2, 2|plusieurs lots/, text)
  })

  it('cité par deux lots : les deux lots, chacun une fois [FEAT-89 AC-17]', () => {
    const text = formatEpicPlanProblem({ epic: 'EPIC-7', code: 'cited-twice', workItem: 'FEAT-1', orders: [1, 3, 3] })
    assert.match(text, /\b1, 3\b/, text)
    assert.doesNotMatch(text, /3, 3/, text)
  })

  it('chantier inconnu ou d’un autre parent cité deux fois dans un même lot : ce lot, une seule fois [FEAT-89 AC-17]', () => {
    const unknown = formatEpicPlanProblem({ epic: 'EPIC-7', code: 'unknown-work-item', workItem: 'FEAT-3', orders: [2, 2] })
    const other = formatEpicPlanProblem({ epic: 'EPIC-7', code: 'other-parent', workItem: 'FEAT-2', orders: [2, 2], parents: ['EPIC-8'] })
    for (const text of [unknown, other]) {
      assert.match(text, /\blot 2\b/, text)
      assert.doesNotMatch(text, /2, 2|lots/, text)
    }
  })
})

describe('text of a work item cited by several lots', () => {
  it('chantier inconnu ou d’un autre parent cité par deux lots : « les lots 1, 3 » [FEAT-89 AC-17]', () => {
    const unknown = formatEpicPlanProblem({ epic: 'EPIC-7', code: 'unknown-work-item', workItem: 'FEAT-3', orders: [1, 3] })
    const other = formatEpicPlanProblem({ epic: 'EPIC-7', code: 'other-parent', workItem: 'FEAT-2', orders: [1, 3, 3], parents: ['EPIC-8'] })
    for (const text of [unknown, other]) {
      assert.ok(text.includes('les lots 1, 3'), text)
      assert.doesNotMatch(text, /\ble lots\b|3, 3/, text)
    }
  })

  it('cité trois fois dans un même lot : le nombre réel de citations [FEAT-89 AC-17]', () => {
    const text = formatEpicPlanProblem({ epic: 'EPIC-7', code: 'cited-twice', workItem: 'FEAT-1', orders: [2, 2, 2] })
    assert.ok(text.includes('FEAT-1 cité 3 fois dans le lot 2'), text)
    assert.doesNotMatch(text, /deux fois|2, 2/, text)
  })
})

// The text of a problem of an invalid plan whose lot has no order (review 1 of slice 7, RD28): it
// names a lot without order, never « plan », which stays for the problems of the whole table.

describe('text of an invalid plan: lot without order', () => {
  it('problème d’un lot sans ordre : « lot sans ordre », jamais « plan » ; problème du tableau : « plan » [FEAT-89 AC-17]', () => {
    const text = formatEpicPlanProblem({
      epic: 'EPIC-7',
      code: 'invalid-plan',
      problems: [
        { code: 'invalid-order', order: null, workItems: ['FEAT-1'] },
        { code: 'malformed-cell', order: null, workItems: [] },
        { code: 'several-tables', order: null, workItems: [] },
      ],
    })
    assert.ok(text.includes('lot sans ordre : ordre qui n’est pas un entier positif (FEAT-1)'), text)
    assert.ok(text.includes('lot sans ordre : cellule des chantiers mal formée'), text)
    assert.ok(text.includes('plan : plusieurs tableaux dans la section des lots'), text)
    assert.doesNotMatch(text, /plan : (ordre|cellule)/, text)
  })
})
