import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { epicPlanProblems } from '../lib/epic-lots.mjs'
import { atelierRun, git, makeWorkItemsRepository, workItemDirectoryOf } from './helpers.mjs'
import { assertLine } from './helpers.mjs'

// An EPIC plan whose « Lots » table has `rows` (built by `row`); `before` goes between the section
// title and the table, `after` right after the table. Lines end with `eol`.
const header = ['| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |', '|---|---|---|---|---|---|']
const row = (order, workItems, lot = `lot ${order}`) => `| ${order} | ${workItems} | ${lot} | FEAT | — | AC-${order} |`
const commentedTable = ['<!-- Un lot = un chantier enfant.', ...header, '| 1 |  | <lot> | FEAT | — | AC-1 |', '| 2 |  | <lot> | TEC | lot 1 | AC-2 |', '-->']
function epicPlan(rows, { before = commentedTable, after = ['', '## Risques et points d\'attention', '- aucun', ''], eol = '\n' } = {}) {
  return ['# Plan : EPIC-41 Titre', '', '## Approche', 'Texte.', '', '## Lots', ...before, ...header, ...rows, ...after].join(eol)
}

const epic = (id, plan, status = 'signed') => ({ id, status, files: plan === null ? {} : { 'plan.md': plan } })
const child = (id, relations = {}) => ({ id, status: 'draft', relations })
const ofEpic = (parent = 'EPIC-41', extra = {}) => ({ rel_parent: parent, ...extra })

const planPathOf = (directory, id = 'EPIC-41') => join(workItemDirectoryOf(directory, id), 'plan.md')
const planOf = (directory, id) => readFileSync(planPathOf(directory, id), 'utf8')

// Runs `atelier epic-lot …`, asserts success and returns the plan of EPIC-41 afterwards.
function epicLotOk(directory, ...cliArguments) {
  const result = atelierRun(directory, 'epic-lot', ...cliArguments)
  assert.equal(result.status, 0, result.output)
  return planOf(directory, 'EPIC-41')
}

// `text` where the single occurrence of `from` becomes `to`.
function replacedOnce(text, from, to) {
  assert.equal(text.split(from).length, 2, `« ${from} » doit apparaître une seule fois`)
  return text.replace(from, to)
}

describe('atelier epic-lot <ordre>', () => {
  it('inscrit l’enfant dans la cellule « Chantier » d’un lot vide sans changer aucun autre octet, en LF comme en CRLF, le tableau commenté compris [FEAT-108 AC-4]', () => {
    for (const eol of ['\n', '\r\n']) {
      const plan = epicPlan([row(1, 'TEC-80'), row(2, ''), row(3, '')], { eol })
      const directory = makeWorkItemsRepository({ main: [epic('EPIC-41', plan), child('FEAT-12', ofEpic()), child('TEC-80', ofEpic())] })
      const after = epicLotOk(directory, '2', 'FEAT-12')
      assert.equal(after, replacedOnce(plan, row(2, ''), row(2, 'FEAT-12')), JSON.stringify(eol))
    }
  })

  it('ajoute l’enfant à la suite des chantiers déjà inscrits, après « , » [FEAT-108 AC-4]', () => {
    const plan = epicPlan([row(1, 'TEC-80'), row(2, 'FEAT-12, TEC-81'), row(3, '')])
    const directory = makeWorkItemsRepository({
      main: [epic('EPIC-41', plan), ...['FEAT-12', 'TEC-80', 'TEC-81', 'FIX-13'].map((id) => child(id, ofEpic()))],
    })
    assert.equal(epicLotOk(directory, '2', 'FIX-13'), replacedOnce(plan, row(2, 'FEAT-12, TEC-81'), row(2, 'FEAT-12, TEC-81, FIX-13')))
  })

  it('préserve un plan sans fin de ligne finale dont le tableau est la dernière chose [FEAT-108 AC-4]', () => {
    const plan = epicPlan([row(1, ''), row(2, '')], { after: [] })
    assert.ok(!plan.endsWith('\n'))
    const directory = makeWorkItemsRepository({ main: [epic('EPIC-41', plan), child('FEAT-12', ofEpic())] })
    assert.equal(epicLotOk(directory, '2', 'FEAT-12'), replacedOnce(plan, row(2, ''), row(2, 'FEAT-12')))
  })

  it('relancée à l’identique, ne change rien et sort avec le code 0 [FEAT-108 AC-4]', () => {
    const plan = epicPlan([row(1, 'TEC-80'), row(2, 'FEAT-12, TEC-81')], { eol: '\r\n' })
    const directory = makeWorkItemsRepository({
      main: [epic('EPIC-41', plan), ...['FEAT-12', 'TEC-80', 'TEC-81'].map((id) => child(id, ofEpic()))],
    })
    assert.equal(epicLotOk(directory, '2', 'FEAT-12'), plan)
    assert.equal(epicLotOk(directory, '1', 'TEC-80'), plan)
  })

  it('sans identifiant, inscrit le chantier actif [FEAT-108 AC-4]', () => {
    const plan = epicPlan([row(1, ''), row(2, '')])
    const directory = makeWorkItemsRepository({
      main: [epic('EPIC-41', plan)],
      branches: { 'feat/FEAT-12-x': [child('FEAT-12', ofEpic())] },
      checkout: 'feat/FEAT-12-x',
    })
    assert.equal(epicLotOk(directory, '1'), replacedOnce(plan, row(1, ''), row(1, 'FEAT-12')))
  })
})

describe('atelier epic-lot <ordre> and rel_replaces', () => {
  it('l’enfant qui déclare rel_replaces: X prend la place de X dans la cellule, les autres chantiers restant en place [FEAT-108 AC-5]', () => {
    const plan = epicPlan([row(1, 'TEC-80'), row(2, 'TEC-81, FEAT-12, TEC-82')])
    const directory = makeWorkItemsRepository({
      main: [
        epic('EPIC-41', plan),
        { ...child('FEAT-12', ofEpic()), status: 'abandoned' },
        ...['TEC-80', 'TEC-81', 'TEC-82'].map((id) => child(id, ofEpic())),
        child('FEAT-15', ofEpic('EPIC-41', { rel_replaces: 'FEAT-12' })),
      ],
    })
    assert.equal(epicLotOk(directory, '2', 'FEAT-15'), replacedOnce(plan, row(2, 'TEC-81, FEAT-12, TEC-82'), row(2, 'TEC-81, FEAT-15, TEC-82')))
    assert.equal(epicLotOk(directory, '2', 'FEAT-15'), replacedOnce(plan, row(2, 'TEC-81, FEAT-12, TEC-82'), row(2, 'TEC-81, FEAT-15, TEC-82')))
  })
})

// The line of a lot added by `--add`: next order, the child, the objective, its type, « — » elsewhere.
const addedRow = (order, id, objective, type) => `| ${order} | ${id} | ${objective} | ${type} | — | — |`

describe('atelier epic-lot --add', () => {
  it('ajoute en fin de tableau, avant la ligne vide, un lot d’ordre suivant le plus grand, avec l’enfant, l’objectif, son type et « — » ailleurs ; check-plan passe [FEAT-108 AC-15]', () => {
    for (const eol of ['\n', '\r\n']) {
      const rows = [row(1, 'FEAT-12'), row(5, ''), row(2, '')]
      const plan = epicPlan(rows, { eol })
      const directory = makeWorkItemsRepository({ main: [epic('EPIC-41', plan), child('FEAT-12', ofEpic()), child('TEC-64', ofEpic())] })
      const after = epicLotOk(directory, '--add', 'Essai sur un dépôt client', 'TEC-64')
      const added = addedRow(6, 'TEC-64', 'Essai sur un dépôt client', 'TEC')
      assert.equal(after, replacedOnce(plan, `${row(2, '')}${eol}`, `${row(2, '')}${eol}${added}${eol}`), JSON.stringify(eol))
      assert.deepEqual(epicPlanProblems(after), [])
    }
  })

  it('ajoute la ligne juste après le tableau quand la section suivante le suit sans ligne vide, ou quand il finit le fichier sans fin de ligne [FEAT-108 AC-15]', () => {
    const added = addedRow(3, 'TEC-64', 'Essai', 'TEC')
    const cases = {
      'section suivante collée': [['## Risques', '- aucun', ''], (plan) => replacedOnce(plan, `${row(2, '')}\n## Risques`, `${row(2, '')}\n${added}\n## Risques`)],
      'fin du fichier sans fin de ligne': [[], (plan) => `${plan}\n${added}`],
    }
    for (const [name, [after, expected]] of Object.entries(cases)) {
      const plan = epicPlan([row(1, ''), row(2, '')], { after })
      const directory = makeWorkItemsRepository({ main: [epic('EPIC-41', plan), child('TEC-64', ofEpic())] })
      const result = epicLotOk(directory, '--add', 'Essai', 'TEC-64')
      assert.equal(result, expected(plan), name)
      assert.deepEqual(epicPlanProblems(result), [], name)
    }
  })

  it('sans identifiant, ajoute le lot du chantier actif [FEAT-108 AC-15]', () => {
    const plan = epicPlan([row(1, '')])
    const directory = makeWorkItemsRepository({
      main: [epic('EPIC-41', plan)],
      branches: { 'fix/FIX-13-x': [child('FIX-13', ofEpic())] },
      checkout: 'fix/FIX-13-x',
    })
    assert.equal(epicLotOk(directory, '--add', 'Réparer X'), replacedOnce(plan, `${row(1, '')}\n`, `${row(1, '')}\n${addedRow(2, 'FIX-13', 'Réparer X', 'FIX')}\n`))
  })

  it('relancée avec le même objectif pour l’enfant déjà inscrit dans cette ligne, ne change rien et sort avec le code 0 [FEAT-108 AC-15]', () => {
    const plan = epicPlan([row(1, 'FEAT-12'), addedRow(2, 'TEC-64', 'Essai sur un dépôt client', 'TEC')], { eol: '\r\n' })
    const directory = makeWorkItemsRepository({ main: [epic('EPIC-41', plan), child('FEAT-12', ofEpic()), child('TEC-64', ofEpic())] })
    assert.equal(epicLotOk(directory, '--add', 'Essai sur un dépôt client', 'TEC-64'), plan)
  })
})

describe('atelier epic-lot refusals', () => {
  // One repository for every refusal: none of them writes.
  const goodPlan = epicPlan([row(1, 'FEAT-12'), row(2, ''), addedRow(3, 'TEC-64', 'Essai', 'TEC')])
  const brokenPlan = epicPlan([row(1, ''), row(2, '—')])
  const plans = { 'EPIC-41': goodPlan, 'EPIC-42': goodPlan, 'EPIC-44': brokenPlan }
  const directory = makeWorkItemsRepository({
    main: [
      epic('EPIC-41', goodPlan),
      epic('EPIC-42', goodPlan, 'done'),
      epic('EPIC-43', null),
      epic('EPIC-44', brokenPlan),
      child('FEAT-12', ofEpic()),
      child('TEC-64', ofEpic()),
      child('FEAT-20', ofEpic()),
      child('TEC-21'),
      child('FEAT-22', ofEpic('FEAT-12')),
      child('FEAT-23', ofEpic('EPIC-42')),
      child('FEAT-24', ofEpic('EPIC-43')),
      child('FEAT-25', ofEpic('EPIC-44')),
    ],
  })

  // Asserts that `epic-lot <arguments>` refuses with a message matching every pattern, and that no
  // plan changed and nothing is left to commit.
  function refuses(label, cliArguments, patterns) {
    const result = atelierRun(directory, 'epic-lot', ...cliArguments)
    assert.notEqual(result.status, 0, `${label} : ${result.output}`)
    for (const pattern of patterns) {
      assert.match(result.output, pattern, `${label} : ${result.output}`)
    }
    for (const [id, plan] of Object.entries(plans)) {
      assert.equal(planOf(directory, id), plan, `${label} : plan de ${id}`)
    }
    assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=no'), '', label)
  }

  it('refuse un chantier sans rel_parent, un parent qui n’est pas un EPIC, un EPIC clos, en nommant la cause [FEAT-108 AC-6]', () => {
    refuses('sans parent', ['2', 'TEC-21'], [/TEC-21/, /parent/i])
    refuses('parent non EPIC', ['2', 'FEAT-22'], [/FEAT-12/, /EPIC/])
    refuses('EPIC clos', ['2', 'FEAT-23'], [/EPIC-42/, /clos/i])
    refuses('EPIC clos, --add', ['--add', 'Essai', 'FEAT-23'], [/EPIC-42/, /clos/i])
  })

  it('refuse un plan d’EPIC absent de l’arbre courant, ou qui a des problèmes pour check-plan, en les nommant [FEAT-108 AC-6]', () => {
    refuses('plan absent', ['1', 'FEAT-24'], [/EPIC-43/, /plan/i])
    refuses('plan à problèmes', ['1', 'FEAT-25'], [/EPIC-44/, /lot\W+2(?![\w-])/i])
    refuses('plan à problèmes, --add', ['--add', 'Essai', 'FEAT-25'], [/EPIC-44/, /lot\W+2(?![\w-])/i])
  })

  it('refuse un lot inexistant, un enfant déjà cité par un autre lot, un identifiant inconnu [FEAT-108 AC-6]', () => {
    refuses('lot inexistant', ['9', 'FEAT-20'], [/\b9\b/])
    refuses('ordre qui n’est pas un lot', ['x', 'FEAT-20'], [/\bx\b/])
    refuses('déjà cité par un autre lot', ['2', 'FEAT-12'], [/FEAT-12/, /lot\W+1(?![\w-])/i])
    refuses('déjà cité par un lot ajouté', ['2', 'TEC-64'], [/TEC-64/, /lot\W+3(?![\w-])/i])
    refuses('identifiant inconnu', ['2', 'FEAT-999'], [/FEAT-999/])
  })

  it('refuse --add avec un objectif vide, avec « | » ou un saut de ligne, ou pour un enfant déjà inscrit avec un autre objectif [FEAT-108 AC-6]', () => {
    refuses('objectif vide', ['--add', '', 'FEAT-20'], [/objectif/i])
    refuses('objectif blanc', ['--add', '   ', 'FEAT-20'], [/objectif/i])
    refuses('objectif avec |', ['--add', 'A | B', 'FEAT-20'], [/objectif/i, /«\s*\|\s*»|"\|"|`\|`/])
    refuses('objectif avec saut de ligne', ['--add', 'A\nB', 'FEAT-20'], [/objectif/i, /ligne/i])
    refuses('déjà inscrit dans un lot', ['--add', 'Autre chose', 'FEAT-12'], [/FEAT-12/, /lot\W+1(?![\w-])/i])
    refuses('déjà inscrit dans un lot ajouté', ['--add', 'Autre essai', 'TEC-64'], [/TEC-64/, /lot\W+3(?![\w-])/i])
  })
})

describe('atelier epic-lot and the other branches', () => {
  // The plan of EPIC-41 lives on main; the links of the children may be declared on other branches.
  const plan = epicPlan([row(1, 'TEC-80'), row(2, 'TEC-81, FEAT-12'), row(3, '')])

  it('inscrit un enfant dont la spec n’existe que sur une autre branche, qui y déclare l’EPIC pour parent [FEAT-108 AC-7]', () => {
    const directory = makeWorkItemsRepository({
      main: [epic('EPIC-41', plan), child('TEC-80', ofEpic()), child('TEC-81', ofEpic()), child('FEAT-12', ofEpic())],
      branches: { 'feat/FEAT-30-x': [child('FEAT-30', ofEpic())] },
    })
    assert.equal(epicLotOk(directory, '3', 'FEAT-30'), replacedOnce(plan, row(3, ''), row(3, 'FEAT-30')))
  })

  it('inscrit un enfant dont la version montrée ne déclare pas de parent quand une autre version déclare l’EPIC [FEAT-108 AC-7]', () => {
    const directory = makeWorkItemsRepository({
      main: [epic('EPIC-41', plan), child('TEC-80', ofEpic()), child('TEC-81', ofEpic()), child('FEAT-12', ofEpic()), child('FEAT-33')],
      branches: { 'feat/FEAT-33-x': [child('FEAT-33', ofEpic())] },
    })
    assert.equal(epicLotOk(directory, '3', 'FEAT-33'), replacedOnce(plan, row(3, ''), row(3, 'FEAT-33')))
  })

  it('reprend le lot de X quand rel_replaces: X n’est déclaré que dans une autre version de l’enfant [FEAT-108 AC-7]', () => {
    const directory = makeWorkItemsRepository({
      main: [
        epic('EPIC-41', plan),
        child('TEC-80', ofEpic()),
        child('TEC-81', ofEpic()),
        { ...child('FEAT-12', ofEpic()), status: 'abandoned' },
        child('FEAT-15', ofEpic()),
      ],
      branches: { 'feat/FEAT-15-x': [child('FEAT-15', ofEpic('EPIC-41', { rel_replaces: 'FEAT-12' }))] },
    })
    assert.equal(epicLotOk(directory, '2', 'FEAT-15'), replacedOnce(plan, row(2, 'TEC-81, FEAT-12'), row(2, 'TEC-81, FEAT-15')))
  })
})

describe('atelier epic-lot listing', () => {
  // EPIC-41 planned on main: lot 2 holds the abandoned FEAT-12, that FEAT-15 replaces (declared on
  // its branch only); lot 4 has a long text. On other branches: FEAT-30, a child absent from the
  // plan (« absent du plan, connu sur »), TEC-31, a child already cited by lot 3, FEAT-32, child of another
  // EPIC. FEAT-20 is a child of the current tree absent from the plan: it is not « ailleurs ».
  const longText = 'Retirer les tests de chantier restants et vérifier que la suite reste verte partout'
  const plan = epicPlan([row(1, 'TEC-80'), row(2, 'TEC-81, FEAT-12'), row(3, 'TEC-31'), row(4, '', longText)])
  const directory = makeWorkItemsRepository({
    main: [
      epic('EPIC-41', plan),
      epic('EPIC-42', epicPlan([row(1, '')])),
      child('TEC-80', ofEpic()),
      child('TEC-81', ofEpic()),
      { ...child('FEAT-12', ofEpic()), status: 'abandoned' },
      child('FEAT-15', ofEpic()),
      child('FEAT-20', ofEpic()),
    ],
    branches: {
      'feat/FEAT-15-x': [child('FEAT-15', ofEpic('EPIC-41', { rel_replaces: 'FEAT-12' }))],
      'feat/FEAT-30-x': [child('FEAT-30', ofEpic())],
      'tec/TEC-31-x': [child('TEC-31', ofEpic())],
      'feat/FEAT-32-x': [child('FEAT-32', ofEpic('EPIC-42'))],
    },
  })
  const lots = [
    { order: 1, text: 'lot 1', workItems: ['TEC-80'] },
    { order: 2, text: 'lot 2', workItems: ['TEC-81', 'FEAT-12'] },
    { order: 3, text: 'lot 3', workItems: ['TEC-31'] },
    { order: 4, text: 'Retirer les tests de chantier restants et vérifier que la su…', workItems: [] },
  ]
  const elsewhere = [{ id: 'FEAT-30', branches: ['feat/FEAT-30-x'] }]

  const listedJson = (...cliArguments) => {
    const result = atelierRun(directory, 'epic-lot', '--json', ...cliArguments)
    assert.equal(result.status, 0, result.output)
    return JSON.parse(result.output)
  }

  it('--json rend les lots (ordre, 60 premiers caractères du texte suivis de « … » s’il est plus long, chantiers), le lot d’un chantier remplacé et les enfants absents du plan, connus sur d’autres branches [FEAT-108 AC-3]', () => {
    assert.deepEqual(listedJson('FEAT-15'), {
      epic: 'EPIC-41',
      workItem: 'FEAT-15',
      lots,
      inLot: null,
      replacedLots: [{ id: 'FEAT-12', order: 2 }],
      elsewhere,
    })
  })

  it('--json rend le lot où l’enfant est déjà inscrit [FEAT-108 AC-3]', () => {
    assert.deepEqual(listedJson('TEC-81'), { epic: 'EPIC-41', workItem: 'TEC-81', lots, inLot: 2, replacedLots: [], elsewhere })
  })

  it('--json sans identifiant liste pour le chantier actif [FEAT-108 AC-3]', () => {
    const own = makeWorkItemsRepository({
      main: [epic('EPIC-41', epicPlan([row(1, ''), row(2, 'FEAT-12')])), child('FEAT-12', ofEpic())],
      branches: { 'fix/FIX-13-x': [child('FIX-13', ofEpic())] },
      checkout: 'fix/FIX-13-x',
    })
    const result = atelierRun(own, 'epic-lot', '--json')
    assert.equal(result.status, 0, result.output)
    assert.deepEqual(JSON.parse(result.output), {
      epic: 'EPIC-41',
      workItem: 'FIX-13',
      lots: [{ order: 1, text: 'lot 1', workItems: [] }, { order: 2, text: 'lot 2', workItems: ['FEAT-12'] }],
      inLot: null,
      replacedLots: [],
      elsewhere: [],
    })
  })

  it('sans --json, donne la même liste en texte, sans rien écrire [FEAT-108 AC-3]', () => {
    for (const cliArguments of [['FEAT-15'], ['TEC-81']]) {
      const result = atelierRun(directory, 'epic-lot', ...cliArguments)
      assert.equal(result.status, 0, result.output)
      assert.match(result.output, /EPIC-41/)
      assertLine(result.output, [/(?<![\w-])1(?![\w-])/, /lot 1/, /TEC-80/])
      assertLine(result.output, [/(?<![\w-])2(?![\w-])/, /lot 2/, /TEC-81, FEAT-12/])
      assertLine(result.output, [/(?<![\w-])4(?![\w-])/, /vérifier que la su…/])
      assertLine(result.output, [/FEAT-30/, /feat\/FEAT-30-x/])
    }
    assertLine(atelierRun(directory, 'epic-lot', 'FEAT-15').output, [/FEAT-12/, /remplac/i, /lot\W+2(?![\w-])/i])
    assertLine(atelierRun(directory, 'epic-lot', 'TEC-81').output, [/TEC-81/, /inscrit/i, /lot\W+2(?![\w-])/i])
    assert.equal(planOf(directory, 'EPIC-41'), plan)
    assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=no'), '')
  })
})
