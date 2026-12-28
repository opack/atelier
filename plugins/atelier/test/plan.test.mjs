import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { checkPlanValues, planProblems } from '../lib/slices.mjs'
import { assertLine, atelierRun, workItemDirectoryOf, commitFiles, makeSlicedRepository, setHeader, slicesSection, specData, specText } from './helpers.mjs'

// A signed work item as readWorkItem returns it, from spec header values, spec body and plan text.
function workItemOf({ type = 'FIX', tdd = 'yes', body, plan: planText, ...header }) {
  return { id: `${type}-40`, spec: { data: { status: 'signed', type, tdd, ...header }, body }, plan: planText }
}

const specBody = `# FIX-40

## 5. Critère de non-régression
<!-- - [ ] AC-9 : exemple en commentaire -->
- [ ] AC-1 : premier critère
- AC-2 : second critère
- [ ] AC-3 : troisième critère
`

const planWith = (...slices) => `# Plan : FIX-40\n\n${slicesSection(slices)}\n## Risques\n- aucun\n`
const goodPlanWith = ({ firstTdd }) => planWith({ criteria: ['AC-1', 'AC-2'], tdd: firstTdd }, { criteria: ['AC-3'] }, { tdd: 'no' })
const goodPlan = goodPlanWith({ firstTdd: 'yes' })

describe('plan problems (check-plan)', () => {
  it('un plan correct ne produit aucun problème [FIX-20 AC-11]', () => {
    assert.deepEqual(planProblems(workItemOf({ body: specBody, plan: goodPlan })), [])
  })

  it('signale une tranche sans TDD déclaré, une tranche TDD sans AC, un AC non couvert, un AC cité absent de la spec [FIX-20 AC-11]', () => {
    const plan = planWith({ criteria: ['AC-1'], tdd: null }, { criteria: [], tdd: 'yes' }, { criteria: ['AC-2', 'AC-7'] })
    const problems = planProblems(workItemOf({ body: specBody, plan }))
    assert.equal(problems.length, 4, problems.join('\n'))
    assert.ok(problems.some((problem) => /tranche 1/i.test(problem) && /TDD/.test(problem)), 'TDD non déclaré')
    assert.ok(problems.some((problem) => /tranche 2/i.test(problem) && /aucun AC|sans AC/i.test(problem)), 'TDD sans AC')
    assert.ok(problems.some((problem) => /AC-3/.test(problem) && /aucune tranche/.test(problem)), 'AC non couvert')
    assert.ok(problems.some((problem) => /AC-7/.test(problem) && /absent de la spec/.test(problem)), 'AC absent de la spec')
  })

  it('signale deux tranches de même numéro [FIX-20 AC-11]', () => {
    const plan = planWith({ number: 1, criteria: ['AC-1', 'AC-2'] }, { number: 1, criteria: ['AC-3'] })
    const problems = planProblems(workItemOf({ body: specBody, plan }))
    assert.equal(problems.length, 1, problems.join('\n'))
    assert.match(problems[0], /tranche 1/i)
  })

  it('un EPIC n’est pas contrôlé [FIX-20 AC-11]', () => {
    assert.deepEqual(planProblems(workItemOf({ type: 'EPIC', tdd: 'no', body: specBody, plan: planWith({ criteria: ['AC-8'], tdd: null }) })), [])
  })
})

describe('values written by check-plan', () => {
  const values = (header, plan = goodPlan) => checkPlanValues(workItemOf({ body: specBody, plan, ...header }))

  it('écrit slice_tdd d’après la tranche 1, même dans un plan à une seule tranche [FIX-20 AC-12]', () => {
    assert.deepEqual(values({}), { slice_tdd: 'yes' })
    assert.deepEqual(values({}, planWith({ criteria: ['AC-1', 'AC-2', 'AC-3'], tdd: 'no' })), { slice_tdd: 'no' })
    assert.deepEqual(values({ slice: '1' }, planWith({ criteria: ['AC-1', 'AC-2', 'AC-3'] })), { slice_tdd: 'yes' })
  })

  it('n’écrit rien une fois des tests figés, une revue enregistrée ou slice_tdd renseigné [FIX-20 AC-12]', () => {
    assert.deepEqual(values({ tests_commit: 'abc1234' }), {})
    assert.deepEqual(values({ slice: '2', slice_base: 'a'.repeat(40) }), {})
    assert.deepEqual(values({ reviewed_commit: 'a'.repeat(40) }), {})
    assert.deepEqual(values({ slice_tdd: 'no' }), {}, 'le plan dit désormais oui : slice_tdd ne change plus')
  })

  it('atelier check-plan : 0 et slice_tdd écrit sur un plan correct, 2 sur un plan à problèmes, 1 sans plan [FIX-20 AC-12]', () => {
    const directory = makeSlicedRepository({ id: 'FIX-40', plan: goodPlan })
    const specPath = `${workItemDirectoryOf(directory, 'FIX-40')}/spec.md`
    commitFiles(directory, { [specPath.slice(directory.length + 1)]: specText({ id: 'FIX-40', tdd: 'yes', body: specBody }) }, 'docs: spec')

    const ok = atelierRun(directory, 'check-plan')
    assert.equal(ok.status, 0, ok.output)
    assert.equal(specData(directory, 'FIX-40').slice_tdd, 'yes')
    assert.match(ok.output, /[Cc]ommite la spec/)

    setHeader(directory, 'FIX-40', { slice_tdd: 'no' })
    assert.equal(atelierRun(directory, 'check-plan').status, 0)
    assert.equal(specData(directory, 'FIX-40').slice_tdd, 'no', 'relancer check-plan ne touche plus slice_tdd')

    const planPath = `${workItemDirectoryOf(directory, 'FIX-40')}/plan.md`.slice(directory.length + 1)
    commitFiles(directory, { [planPath]: planWith({ criteria: ['AC-1'], tdd: null }) }, 'docs: plan')
    const broken = atelierRun(directory, 'check-plan')
    assert.equal(broken.status, 2, broken.output)
    assert.match(broken.output, /AC-3/)

    assert.equal(atelierRun(directory, 'check-plan', 'docs/absent/plan.md').status, 1)
  })
})

describe('check-plan: what it does not write, what it reports, how it reads criteria, command line', () => {
  const values = (header, body = specBody) => checkPlanValues(workItemOf({ body, plan: goodPlan, ...header }))
  const amended = (entry) => `${specBody}\n## Amendements\n- ${entry}\n`

  it('n’écrit rien après une réouverture ou un regel des tests, ni pour un EPIC ou un SPIKE sans TDD [FIX-20 AC-12]', () => {
    assert.deepEqual(values({}, amended('2026-11-01 : tests rouverts (gel quitté : abc1234) : oubli')), {}, 'tests rouverts')
    assert.deepEqual(values({}, amended('2026-11-02 : tests regelés : def5678')), {}, 'tests regelés')
    assert.deepEqual(values({ type: 'EPIC', tdd: 'no' }), {}, 'EPIC')
    assert.deepEqual(values({ type: 'SPIKE', tdd: 'no' }), {}, 'SPIKE sans TDD')
  })

  it('signale un plan sans tranche et une numérotation trouée [FIX-20 AC-11]', () => {
    const empty = planProblems(workItemOf({ body: specBody, plan: '# Plan\n\n## Tranches\nÀ venir.\n' }))
    assert.ok(empty.some((problem) => /aucune tranche/i.test(problem)), empty.join('\n'))
    const gap = planProblems(workItemOf({ body: specBody, plan: planWith(
      { number: 1, criteria: ['AC-1', 'AC-2'] },
      { number: 3, criteria: ['AC-3'] },
    ) }))
    assert.equal(gap.length, 1, gap.join('\n'))
    assert.match(gap[0], /tranche 2/i)
  })

  it('lit les AC de la spec sans casse, avec les puces -, * ou + [FIX-20 AC-11]', () => {
    const body = '# FIX-40\n\n## 5. Critères\n- [ ] ac-1 : premier\n* AC-2 : second\n+ [x] AC-3 : troisième\n'
    assert.deepEqual(planProblems(workItemOf({ body, plan: goodPlan })), [])
    const problems = planProblems(workItemOf({ body: `${body}* AC-4 : quatrième\n`, plan: goodPlan }))
    assert.deepEqual(problems.filter((problem) => /AC-4/.test(problem)).length, 1, problems.join('\n'))
  })

  it('atelier check-plan : 1 sans argument ni plan.md, et sur un dossier [FIX-20 AC-12]', () => {
    const directory = makeSlicedRepository({ id: 'FIX-40', plan: null })
    const missing = atelierRun(directory, 'check-plan')
    assert.equal(missing.status, 1, missing.output)
    assert.match(missing.output, /introuvable/i)
    const folder = atelierRun(directory, 'check-plan', 'docs')
    assert.equal(folder.status, 1, folder.output)
    assert.match(folder.output, /introuvable/i)
  })

  it('atelier check-plan sur un autre fichier que le plan du chantier : contrôle sans écrire slice_tdd [FIX-20 AC-12]', () => {
    const directory = makeSlicedRepository({ id: 'FIX-40', plan: goodPlanWith({ firstTdd: 'no' }) })
    const workItemDirectory = workItemDirectoryOf(directory, 'FIX-40').slice(directory.length + 1)
    commitFiles(directory, {
      [`${workItemDirectory}/spec.md`]: specText({ id: 'FIX-40', tdd: 'yes', body: specBody }),
      'notes/autre-plan.md': goodPlan,
    }, 'docs: spec')
    const other = atelierRun(directory, 'check-plan', 'notes/autre-plan.md')
    assert.equal(other.status, 0, other.output)
    assert.equal(specData(directory, 'FIX-40').slice_tdd ?? '', '', 'autre fichier : rien d’écrit')
    assert.doesNotMatch(other.output, /[Cc]ommite la spec/)

    const own = atelierRun(directory, 'check-plan', `${workItemDirectory}/plan.md`)
    assert.equal(own.status, 0, own.output)
    assert.equal(specData(directory, 'FIX-40').slice_tdd, 'no', 'le plan du chantier, désigné par son chemin')
  })
})

describe('check-plan on slices written as tables of configuration', () => {
  // FIX-40, whose spec has AC-1 to AC-3, with the plan made of `slices`.
  function repositoryWith(slices) {
    const directory = makeSlicedRepository({ id: 'FIX-40', plan: planWith(...slices) })
    const specPath = `${workItemDirectoryOf(directory, 'FIX-40')}/spec.md`.slice(directory.length + 1)
    commitFiles(directory, { [specPath]: specText({ id: 'FIX-40', tdd: 'yes', body: specBody }) }, 'docs: spec')
    return directory
  }

  it('refuse la numérotation trouée ou en double, le TDD absent, « TDD : oui » sans AC ou sans code, l’AC hors de la spec et l’AC non couvert, sans écrire slice_tdd [FEAT-134 AC-6]', () => {
    const directory = repositoryWith([
      { number: 1, criteria: ['AC-1'], tdd: 'yes', noCode: true },
      { number: 2, criteria: ['AC-2'], tdd: null },
      { number: 2, criteria: [], tdd: 'yes' },
      { number: 4, criteria: ['AC-7'], tdd: 'no' },
    ])
    const { status, output } = atelierRun(directory, 'check-plan')
    assert.equal(status, 2, output)
    const refusals = {
      'numérotation trouée': [/tranche 3/i, /absente/],
      'numéro en double': [/tranche 2/i, /en double/],
      'TDD absent': [/tranche 2/i, /TDD non déclaré/],
      'TDD sans AC': [/tranche 2/i, /TDD : oui/, /sans AC/],
      'TDD sans code': [/tranche 1/i, /TDD : oui/, /Livrable : sans code/],
      'AC hors de la spec': [/AC-7/, /tranche 4/i, /absent de la spec/],
      'AC non couvert': [/AC-3/, /aucune tranche/],
    }
    for (const [label, patterns] of Object.entries(refusals)) {
      assertLine(output, patterns, label)
    }
    assert.equal(specData(directory, 'FIX-40').slice_tdd ?? '', '')
  })

  it('accepte un plan correct et écrit le TDD de la tranche 1 dans slice_tdd [FEAT-134 AC-6]', () => {
    for (const tdd of ['yes', 'no']) {
      const directory = repositoryWith([{ criteria: ['AC-1', 'AC-2'], tdd }, { criteria: ['AC-3'] }, { tdd: 'no', noCode: true }])
      const { status, output } = atelierRun(directory, 'check-plan')
      assert.equal(status, 0, output)
      assert.equal(specData(directory, 'FIX-40').slice_tdd, tdd)
    }
  })
})
