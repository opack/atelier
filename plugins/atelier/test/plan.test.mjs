import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { planSlices, planSliceCount } from '../lib/slices.mjs'
import { checkPlanValues, planProblems } from '../lib/slices.mjs'
import { atelierRun, workItemDirectoryOf, commitFiles, makeSlicedRepository, planNotAccepted, setHeader, specData, specText } from './helpers.mjs'

// Plan of AC-1: one slice per way of writing it (TDD and supervision declared, tolerant spelling, undeclared),
// plus an HTML comment, indented sub-lists and a later numbered section that must be ignored.
const plan = `# Plan : FIX-20

## Approche
Texte.

## Tranches
<!-- 1. <tranche> — AC couverts : AC-x — TDD : oui|non
4. Exemple — AC couverts : AC-4 — TDD : oui -->
1. Analyse — AC couverts : AC-1, AC-27 (plugin) — TDD : oui — Supervision : light (textes seuls)
   1. sous-étape — AC couverts : AC-9 — TDD : non — Supervision : full
   - AC-8 évoqué en passant
2. Site — AC couverts : aucun — tdd:non — supervision:minimal
3. Export — AC couverts : AC-3

## Risques et points d'attention
1. pas une tranche — AC couverts : AC-5 — TDD : oui
2. toujours pas
3. non
4. non
`

const expected = [
  { number: 1, criteria: ['AC-1', 'AC-27'], tdd: 'yes', supervision: 'light' },
  { number: 2, criteria: [], tdd: 'no', supervision: 'minimal' },
  { number: 3, criteria: ['AC-3'], tdd: null, supervision: null },
]

describe('reading the slices of the plan', () => {
  it('lit le numéro, les AC et le TDD de chaque tranche [FIX-20 AC-1]', () => {
    assert.deepEqual(planSlices(plan), expected)
  })

  it('lit de même un plan en CRLF [FIX-20 AC-1]', () => {
    assert.deepEqual(planSlices(plan.replace(/\n/g, '\r\n')), expected)
  })

  it('sans plan ou sans section « Tranches », aucune tranche [FIX-20 AC-1]', () => {
    for (const text of [null, '', '# Plan\n\n## Approche\n1. pas une tranche — TDD : oui\n']) {
      assert.deepEqual(planSlices(text), [], String(text))
    }
  })

  it('planSliceCount compte les tranches lues par planSlices [FIX-20 AC-1]', () => {
    assert.equal(planSliceCount(plan), 3)
  })
})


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

const slices = (...lines) => `# Plan : FIX-40\n\n## Tranches\n${lines.join('\n')}\n\n## Risques\n- aucun\n`
const goodPlan = slices(
  '1. Lecture — AC couverts : AC-1, AC-2 — TDD : oui — Supervision : full',
  '2. Commande — AC couverts : AC-3 — TDD:oui — Supervision:full',
  '3. Site — AC couverts : aucun — TDD : non — Supervision : light (textes seuls)',
)

describe('plan problems (check-plan)', () => {
  it('un plan correct ne produit aucun problème [FIX-20 AC-11]', () => {
    assert.deepEqual(planProblems(workItemOf({ body: specBody, plan: goodPlan })), [])
  })

  it('signale une tranche sans TDD déclaré, une tranche TDD sans AC, un AC non couvert, un AC cité absent de la spec [FIX-20 AC-11]', () => {
    const plan = slices(
      '1. Lecture — AC couverts : AC-1 — Supervision : full',
      '2. Commande — AC couverts : aucun — TDD : oui — Supervision : full',
      '3. Export — AC couverts : AC-2, AC-7 — TDD : oui — Supervision : full',
    )
    const problems = planProblems(workItemOf({ body: specBody, plan }))
    assert.equal(problems.length, 4, problems.join('\n'))
    assert.ok(problems.some((problem) => /tranche 1/i.test(problem) && /TDD/.test(problem)), 'TDD non déclaré')
    assert.ok(problems.some((problem) => /tranche 2/i.test(problem) && /aucun AC|sans AC/i.test(problem)), 'TDD sans AC')
    assert.ok(problems.some((problem) => /AC-3/.test(problem) && /aucune tranche/.test(problem)), 'AC non couvert')
    assert.ok(problems.some((problem) => /AC-7/.test(problem) && /absent de la spec/.test(problem)), 'AC absent de la spec')
  })

  it('signale deux tranches de même numéro [FIX-20 AC-11]', () => {
    const plan = slices(
      '1. Lecture — AC couverts : AC-1, AC-2 — TDD : oui — Supervision : full',
      '1. Commande — AC couverts : AC-3 — TDD : oui — Supervision : full',
    )
    const problems = planProblems(workItemOf({ body: specBody, plan }))
    assert.equal(problems.length, 1, problems.join('\n'))
    assert.match(problems[0], /tranche 1/i)
  })

  it('lit le plan avec tolérance : tiret demi-cadratin, texte après oui/non, AC en minuscules [FIX-20 AC-11]', () => {
    const plan = slices(
      '1. Lecture – AC couverts : ac-1, AC-2 – TDD : oui (logique pure). – Supervision : full',
      '2. Commande — AC couverts:AC-3 — TDD:OUI — SUPERVISION : light',
      '3. Site — AC couverts : aucun — tdd : non, rien à tester — Supervision : minimal (textes)',
    )
    assert.deepEqual(planSlices(plan), [
      { number: 1, criteria: ['AC-1', 'AC-2'], tdd: 'yes', supervision: 'full' },
      { number: 2, criteria: ['AC-3'], tdd: 'yes', supervision: 'light' },
      { number: 3, criteria: [], tdd: 'no', supervision: 'minimal' },
    ])
    assert.deepEqual(planProblems(workItemOf({ body: specBody, plan })), [])
  })

  it('un EPIC n’est pas contrôlé [FIX-20 AC-11]', () => {
    assert.deepEqual(planProblems(workItemOf({ type: 'EPIC', tdd: 'no', body: specBody, plan: slices('1. Lot — AC couverts : AC-8') })), [])
  })
})

describe('values written by check-plan', () => {
  const values = (header, plan = goodPlan) => checkPlanValues(workItemOf({ body: specBody, plan, ...header }))

  it('écrit le TDD et la supervision de la tranche 1, même dans un plan à une seule tranche [FIX-20 AC-12]', () => {
    assert.deepEqual(values({}), { slice_tdd: 'yes', slice_supervision: 'full' })
    assert.deepEqual(values({}, slices('1. Site — AC couverts : AC-1, AC-2, AC-3 — TDD : non — Supervision : minimal (textes)')), { slice_tdd: 'no', slice_supervision: 'minimal' })
    assert.deepEqual(values({ slice: '1' }, slices('1. Tout — AC couverts : AC-1, AC-2, AC-3 — TDD : oui — Supervision : light')), { slice_tdd: 'yes', slice_supervision: 'light' })
  })

  it('ne change ni le TDD ni la supervision déjà écrits [FIX-20 AC-12]', () => {
    assert.deepEqual(values({ slice_tdd: 'no', slice_supervision: 'minimal' }), {}, 'le plan dit désormais oui et full')
  })

  it('atelier check-plan : 0 et slice_tdd écrit sur un plan correct, 2 sur un plan à problèmes, 1 sans plan [FIX-20 AC-12]', () => {
    const directory = makeSlicedRepository({ id: 'FIX-40', plan: goodPlan })
    const specPath = `${workItemDirectoryOf(directory, 'FIX-40')}/spec.md`
    commitFiles(directory, { [specPath.slice(directory.length + 1)]: specText({ id: 'FIX-40', tdd: 'yes', body: specBody, relations: planNotAccepted }) }, 'docs: spec')

    const ok = atelierRun(directory, 'check-plan')
    assert.equal(ok.status, 0, ok.output)
    assert.equal(specData(directory, 'FIX-40').slice_tdd, 'yes')
    assert.match(ok.output, /[Cc]ommite la spec/)

    setHeader(directory, 'FIX-40', { slice_tdd: 'no' })
    assert.equal(atelierRun(directory, 'check-plan').status, 0)
    assert.equal(specData(directory, 'FIX-40').slice_tdd, 'no', 'relancer check-plan ne touche plus slice_tdd')

    const planPath = `${workItemDirectoryOf(directory, 'FIX-40')}/plan.md`.slice(directory.length + 1)
    commitFiles(directory, { [planPath]: slices('1. Lecture — AC couverts : AC-1 — Supervision : full') }, 'docs: plan')
    const broken = atelierRun(directory, 'check-plan')
    assert.equal(broken.status, 2, broken.output)
    assert.match(broken.output, /AC-3/)

    assert.equal(atelierRun(directory, 'check-plan', 'docs/absent/plan.md').status, 1)
  })
})

describe('check-plan: what it does not write, what it reports, how it reads criteria, command line', () => {
  const values = (header) => checkPlanValues(workItemOf({ body: specBody, plan: goodPlan, ...header }))

  it('n’écrit rien pour un EPIC [FIX-20 AC-12]', () => {
    assert.deepEqual(values({ type: 'EPIC', tdd: 'no' }), {}, 'EPIC')
  })

  it('signale un plan sans tranche et une numérotation trouée [FIX-20 AC-11]', () => {
    const empty = planProblems(workItemOf({ body: specBody, plan: '# Plan\n\n## Tranches\nÀ venir.\n' }))
    assert.ok(empty.some((problem) => /aucune tranche/i.test(problem)), empty.join('\n'))
    const gap = planProblems(workItemOf({ body: specBody, plan: slices(
      '1. Lecture — AC couverts : AC-1, AC-2 — TDD : oui — Supervision : full',
      '3. Commande — AC couverts : AC-3 — TDD : oui — Supervision : full',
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
    const directory = makeSlicedRepository({ id: 'FIX-40', plan: goodPlan.replace('TDD : oui', 'TDD : non') })
    const workItemDirectory = workItemDirectoryOf(directory, 'FIX-40').slice(directory.length + 1)
    commitFiles(directory, {
      [`${workItemDirectory}/spec.md`]: specText({ id: 'FIX-40', tdd: 'yes', body: specBody, relations: planNotAccepted }),
      'notes/autre-plan.md': goodPlan,
    }, 'docs: spec')
    const other = atelierRun(directory, 'check-plan', 'notes/autre-plan.md')
    assert.equal(other.status, 0, other.output)
    assert.equal(specData(directory, 'FIX-40').slice_tdd ?? '', '', 'autre fichier : rien d’écrit')
    assert.equal(specData(directory, 'FIX-40').slice_supervision ?? '', '', 'autre fichier : aucun niveau écrit')
    assert.doesNotMatch(other.output, /[Cc]ommite la spec/)

    const own = atelierRun(directory, 'check-plan', `${workItemDirectory}/plan.md`)
    assert.equal(own.status, 0, own.output)
    assert.equal(specData(directory, 'FIX-40').slice_tdd, 'no', 'le plan du chantier, désigné par son chemin')
  })
})
