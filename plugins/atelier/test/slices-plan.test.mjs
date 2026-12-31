import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sliceTddReasons } from '../lib/decisions-slices.mjs'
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
  '| Supervision             | full             |                              |',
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
  '| TDD   | non    | relu à l’écran |',
  '| Supervision | light | textes seuls |', '',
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
  '| Supervision | minimal   |        |',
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

  it('lit le titre « Revue du chantier » sans tenir compte de la casse [FEAT-134 AC-2]', () => {
    for (const title of ['REVUE DU CHANTIER', 'revue du chantier']) {
      assertRead(PLAN.replace('Revue du chantier', title), { slices: SLICES, reviewAgents: REVIEW_AGENTS }, { label: title })
    }
  })

  it('ignore un commentaire HTML au milieu d’une ligne du tableau, « Détail » compris [FEAT-134 AC-1]', () => {
    const annotated = PLAN
      .replace('AC-1, AC-27', 'AC-1, <!-- AC-9, --> AC-27')
      .replace('| non    | relu à l’écran |', '| non <!-- ou oui --> | relu à l’écran <!-- à confirmer --> |')

    assertRead(annotated, { slices: SLICES, reviewAgents: REVIEW_AGENTS })
    assert.equal(sliceTddReasons(annotated).get(2).reason, 'relu à l’écran')
  })

  it('ignore une ligne du tableau mise en commentaire et lit les suivantes [FEAT-134 AC-1]', () => {
    const [analysis, ...otherSlices] = SLICES
    const { implementer, 'overfit-checker': overfitChecker } = analysis.agents
    const slices = [{ ...analysis, agents: { implementer, 'overfit-checker': overfitChecker } }, ...otherSlices]

    const reviewerRow = PLAN.split('\n').find((line) => line.startsWith('| Agent `reviewer`'))
    const comments = {
      'commentaire sur une ligne': `<!-- ${reviewerRow} -->`,
      'commentaire sur plusieurs lignes': `<!--\n${reviewerRow}\n-->`,
    }
    for (const [label, comment] of Object.entries(comments)) {
      assertRead(PLAN.replace(reviewerRow, comment), { slices, reviewAgents: REVIEW_AGENTS }, { label })
    }
  })

  it('prend pour du texte libre un tableau placé après un texte sous le titre [FEAT-134 AC-1]', () => {
    const title = '### 3. Journal de l’essai'
    const unconfigured = { number: 3, criteria: [], tdd: null, noCode: false, agents: {} }

    const plan = PLAN.replace(title, `${title}\n\nTexte libre avant le tableau.`)
    assertRead(plan, { slices: [...SLICES.slice(0, 2), unconfigured], reviewAgents: REVIEW_AGENTS })
  })

  it('prend pour du texte libre un second tableau, séparé du premier par une seule ligne vide [FEAT-134 AC-1]', () => {
    const textBetweenTables = 'Texte libre, AC-8 évoqué en passant.\n\n1. une étape\n2. une autre\n\n'
    const plan = PLAN.replace(textBetweenTables, '')

    assert.notEqual(plan, PLAN)
    assertRead(plan, { slices: SLICES, reviewAgents: REVIEW_AGENTS })
  })

  it('lit une seule fois un AC répété [FEAT-134 AC-1]', () => {
    const repeated = PLAN.replace('AC-1, AC-27', 'AC-1, AC-27, AC-1')
    assertRead(repeated, { slices: SLICES, reviewAgents: REVIEW_AGENTS })
  })

  const LEVELS = ['full', 'light', 'minimal']
  const numberCriteriaAndConduct = SLICES.map(({ number, criteria, tdd }) => ({ number, criteria, tdd, supervision: LEVELS[number - 1] }))

  it('lit le numéro, les AC et le TDD de chaque tranche [FIX-20 AC-1]', () => {
    assert.deepEqual(planSlices(PLAN), numberCriteriaAndConduct)
  })

  it('lit un niveau de supervision avec des accents graves comme sans [FEAT-134 AC-2]', () => {
    const quoted = PLAN.replace(/\b(?:full|light|minimal)\b/g, '`$&`')
    assert.notEqual(quoted, PLAN)
    assert.deepEqual(planSlices(quoted), numberCriteriaAndConduct)
    assert.deepEqual(planForm(quoted).problems, [])
  })

  it('lit de même un plan en CRLF [FIX-20 AC-1]', () => {
    assert.deepEqual(planSlices(inCrlf(PLAN)), numberCriteriaAndConduct)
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
