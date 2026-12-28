import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { planProblems, planSlices } from '../lib/slices.mjs'
import { checkSpec } from '../lib/spec.mjs'

// Acceptance criteria are written AC-n.

// A signed FIX work item as readWorkItem returns it, from a spec body and a plan text.
function workItemOf(body, planText) {
  return { id: 'FIX-40', spec: { data: { status: 'signed', type: 'FIX', tdd: 'yes' }, body }, plan: planText }
}

const planOf = (...entries) => `# Plan : FIX-40\n\n## Tranches\n${entries.join('\n')}\n`

// The criteria of the spec covered by no slice: planProblems names each of them.
function uncoveredCriteria(body) {
  const problems = planProblems(workItemOf(body, planOf('1. Rien — TDD : non — Supervision : full')))
  return problems.filter((problem) => /aucune tranche/.test(problem)).map((problem) => problem.match(/^\S+/)[0])
}

const feat = (criteria) => `---\nid: FEAT-40\ntype: FEAT\ntitle: Essai\nstatus: draft\ntdd: yes\n---\n\n# FEAT-40 Essai\n\n## 4. Critères d'acceptation\n${criteria}\n`
const noCriterionProblems = (text) => checkSpec(text).filter((problem) => /aucun critère numéroté/.test(problem))

describe('critères d’acceptation de la spec', () => {
  it('les critères AC-n se lisent en tête d’élément de liste, sans distinction de casse [TEC-37 AC-1]', () => {
    const body = '# FIX-40\n\n## 5. Critère de non-régression\n- [ ] AC-1 : premier\n- AC-2 : second\n- ac-3 : troisième\n'
    assert.deepEqual(uncoveredCriteria(body), ['AC-1', 'AC-2', 'AC-3'])
  })
})

describe('section obligatoire de critères dans check-spec', () => {
  it('une section qui porte des AC-n, en majuscules ou non, n’est pas signalée [TEC-37 AC-2]', () => {
    assert.deepEqual(noCriterionProblems(feat('- [ ] AC-1 : Étant donné un budget, quand je l’ouvre, alors je vois le total.')), [])
    assert.deepEqual(noCriterionProblems(feat('- [ ] ac-1 : Étant donné un budget, quand je l’ouvre, alors je vois le total.')), [])
  })

  it('une section sans critère numéroté est signalée, et le message cite l’exemple en AC [TEC-37 AC-2]', () => {
    const problems = noCriterionProblems(feat('- Un budget s’ouvre sur son total.'))
    assert.equal(problems.length, 1)
    assert.match(problems[0], /AC-1, AC-2…/)
  })
})

describe('couverture d’une tranche du plan', () => {
  it('le segment « AC couverts » donne les critères de la tranche [TEC-37 AC-3]', () => {
    assert.deepEqual(planSlices(planOf('1. Lecture — AC couverts : AC-1, AC-2 — TDD : oui — Supervision : full')), [
      { number: 1, criteria: ['AC-1', 'AC-2'], tdd: 'yes', supervision: 'full' },
    ])
  })
})
