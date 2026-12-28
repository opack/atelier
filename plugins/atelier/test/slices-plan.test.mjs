import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { planSliceCount, planSlices } from '../lib/slices.mjs'
import { planForm } from '../lib/slices-plan.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { slicesSection } from './helpers.mjs'

// Reading of a plan: one subsection per slice, its table of configuration right under its title.
// Contract of planForm(planText, vocabulary), read here:
//   `slices`: { number, criteria, tdd, noCode, agents } each, in the order of the plan, other keys free; `tdd` is 'yes',
//     'no', or null when not declared; `agents` gives { model, effort } by subagent, null for the one not chosen;
//   `workItemReview`: { agents }, the choices for the review of the whole work item.

// Written in full, with everything that must be ignored: a comment, a code block, free text holding a numbered list and
// a table of the same form, another section.
const PLAN = [
  '# Plan : FEAT-20', '',
  '## Approche', 'Texte.', '',
  '## Tranches',
  '<!-- ### 1. <tranche>', '',
  '| Champ       | Valeur | Détail |',
  '|-------------|--------|--------|',
  '| AC couverts | AC-9   |        |',
  '| TDD         | non    |        |',
  '-->', '',
  '### 1. Analyse', '',
  '| Champ                   | Valeur           | Détail                       |',
  '|-------------------------|------------------|------------------------------|',
  '| AC couverts             | AC-1, AC-27      | la règle d’AC-9 vient après  |',
  '| TDD                     | oui              |                              |',
  '| Agent `implementer`     | `fable` / `high` | cœur de la règle             |',
  '| Agent `reviewer`        | `opus`           | à relire ligne à ligne       |',
  '| Agent `overfit-checker` | `low`            |                              |', '',
  'Texte libre, AC-8 évoqué en passant.', '',
  '1. une étape',
  '2. une autre', '',
  '| Champ    | Valeur    | Détail                 |',
  '|----------|-----------|------------------------|',
  '| TDD      | non       | tableau du texte libre |',
  '| Livrable | sans code |                        |', '',
  '### 2. Site', '',
  '<!-- à préciser -->', '',
  '| Champ | Valeur | Détail         |',
  '|-------|--------|----------------|',
  '| TDD   | non    | relu à l’écran |', '',
  '```markdown',
  '### 4. Exemple', '',
  '| Champ       | Valeur | Détail |',
  '|-------------|--------|--------|',
  '| AC couverts | AC-7   |        |',
  '| TDD         | oui    |        |',
  '```', '',
  '### 3. Journal de l’essai', '',
  '| Champ       | Valeur    | Détail |',
  '|-------------|-----------|--------|',
  '| AC couverts | AC-3      |        |',
  '| TDD         | non       |        |',
  '| Livrable    | sans code |        |', '',
  '### Revue du chantier', '',
  '| Champ            | Valeur           | Détail           |',
  '|------------------|------------------|------------------|',
  '| Agent `reviewer` | `fable` / `high` | vue transversale |', '',
  '## Risques et points d’attention',
  '### 5. pas une tranche', '',
  '| Champ | Valeur | Détail |',
  '|-------|--------|--------|',
  '| TDD   | oui    |        |', '',
].join('\n')

const SLICES = [
  {
    number: 1,
    criteria: ['AC-1', 'AC-27'],
    tdd: 'yes',
    noCode: false,
    agents: {
      implementer: { model: 'fable', effort: 'high' },
      reviewer: { model: 'opus', effort: null },
      'overfit-checker': { model: null, effort: 'low' },
    },
  },
  { number: 2, criteria: [], tdd: 'no', noCode: false, agents: {} },
  { number: 3, criteria: ['AC-3'], tdd: 'no', noCode: true, agents: {} },
]
const REVIEW_AGENTS = { reviewer: { model: 'fable', effort: 'high' } }

const inCrlf = (text) => text.replace(/\n/g, '\r\n')

// Checks what planForm reads in `text`, the keys that it may add left out.
function assertRead(text, { slices, reviewAgents }, { vocabulary, label } = {}) {
  const form = planForm(text, vocabulary)
  const read = form.slices.map(({ number, criteria, tdd, noCode, agents }) => ({ number, criteria, tdd, noCode, agents }))
  assert.deepEqual(read, slices, label)
  assert.deepEqual(form.workItemReview.agents, reviewAgents, label)
}

describe('reading the slices of the plan', () => {
  it('lit de chaque tranche ses AC, son TDD, son « sans code » et ses choix par sous-agent, et ceux de la revue du chantier, sans lire commentaires, blocs de code ni texte libre [FEAT-134 AC-1]', () => {
    assertRead(PLAN, { slices: SLICES, reviewAgents: REVIEW_AGENTS })
    assertRead(inCrlf(PLAN), { slices: SLICES, reviewAgents: REVIEW_AGENTS }, { label: 'plan en CRLF' })
  })

  it('lit un plan anglais, choix par sous-agent et revue du chantier compris [FEAT-134 AC-1]', () => {
    const plan = slicesSection([
      { criteria: ['AC-1'], agents: { 'test-writer': { model: 'fable', effort: 'high' }, reviewer: { effort: 'max' } } },
      { tdd: 'no', noCode: true },
    ], { language: 'en', workItemReview: { reviewer: { model: 'opus' } } })
    const slices = [
      { number: 1, criteria: ['AC-1'], tdd: 'yes', noCode: false, agents: { 'test-writer': { model: 'fable', effort: 'high' }, reviewer: { model: null, effort: 'max' } } },
      { number: 2, criteria: [], tdd: 'no', noCode: true, agents: {} },
    ]
    assertRead(plan, { slices, reviewAgents: { reviewer: { model: 'opus', effort: null } } }, { vocabulary: VOCABULARIES.en })
  })

  it('lit la même chose avec ou sans accents graves, colonnes alignées ou non, en majuscules ou en minuscules [FEAT-134 AC-2]', () => {
    const rewritings = {
      'sans accents graves': (line) => line.replaceAll('`', ''),
      'accents graves sur toutes les valeurs': (line) => line.replace(/\b(?:AC-\d+|oui|non|sans code)\b/g, '`$&`'),
      'colonnes non alignées': (line) => line.replace(/ *\| */g, '|'),
      'alignement déclaré sous l’en-tête': (line) => line.replace(/^\|[-|]+\|$/, '|:---|:--:|---:|'),
      majuscules: (line) => line.toUpperCase(),
      minuscules: (line) => line.toLowerCase(),
    }
    for (const [label, rewrite] of Object.entries(rewritings)) {
      const rewritten = PLAN.split('\n').map((line) => (line.startsWith('|') ? rewrite(line) : line)).join('\n')
      assert.notEqual(rewritten, PLAN, label)
      assertRead(rewritten, { slices: SLICES, reviewAgents: REVIEW_AGENTS }, { label })
    }
  })

  const numberCriteriaAndTdd = SLICES.map(({ number, criteria, tdd }) => ({ number, criteria, tdd }))

  it('lit le numéro, les AC et le TDD de chaque tranche [FIX-20 AC-1]', () => {
    assert.deepEqual(planSlices(PLAN), numberCriteriaAndTdd)
  })

  it('lit de même un plan en CRLF [FIX-20 AC-1]', () => {
    assert.deepEqual(planSlices(inCrlf(PLAN)), numberCriteriaAndTdd)
  })

  it('sans plan ou sans section « Tranches », aucune tranche [FIX-20 AC-1]', () => {
    for (const text of [null, '', PLAN.replace('## Tranches', '## Étapes')]) {
      assert.deepEqual(planSlices(text), [], String(text))
    }
  })

  it('planSliceCount compte les tranches lues par planSlices [FIX-20 AC-1]', () => {
    assert.equal(planSliceCount(PLAN), 3)
  })
})
