import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelierOk, commitFiles, commitSpec, git, headOf, makeWorkItemsRepository, slicesSection, specData, specFileText } from './helpers.mjs'
import { englishReportOf, englishReviewTextOf, frenchToEnglishTerms, wholeTerm } from './helpers-language.mjs'

// An English work item led by the CLI from its draft spec to its closing. What each command reads and refuses is
// tested with its module: here, that they follow one another. The terms are written in full, never taken from the
// vocabulary under test.

const ID = 'FEAT-20'
const folder = `docs/work-items/${ID}-x`

const body = `## 1. Context
Budgets are added up by hand.

## 2. Description
Show the total of a budget.

## 5. Acceptance criteria
- [ ] AC-1 : Given a budget, when it is opened, then its total is shown.
- [ ] AC-2 : Given an empty budget, when it is opened, then its total is zero.

## 6. Non-functional
- Security : N/A, no new data.

## Amendments
`
const plan = `# Plan : ${ID} Example

${slicesSection([{ title: 'Total', criteria: ['AC-1'] }, { title: 'Empty budget', criteria: ['AC-2'], tdd: 'no', supervision: 'light', deviation: 'two lines' }], { language: 'en' })}`
const decisions = `# Decisions : ${ID} Example

## 2026-12-24 : rounding
- Context : totals have two decimals.
- Scope : work item
`

describe('English work item led from its spec to its closing', () => {
  it('chaque étape aboutit avec des documents anglais, et la CLI n’écrit rien de français dans la spec [FEAT-62 AC-5]', () => {
    const branch = `feat/${ID}-x`
    const draft = { id: ID, status: 'draft', tdd: 'yes', body, relations: { title: 'Example', language: 'en' } }
    const directory = makeWorkItemsRepository({ branches: { [branch]: [draft] }, checkout: branch })
    // Runs the command, then commits what it wrote in the spec.
    const run = (...cliArguments) => {
      atelierOk(directory, ...cliArguments)
      commitSpec(directory)
    }
    const freeze = (content) => {
      run('record-review', 'test-reviewer')
      commitFiles(directory, { 'test/total.test.mjs': content }, 'test: total')
      const commit = git(directory, 'rev-parse', '--short', 'HEAD').trim()
      run('freeze-tests')
      return commit
    }
    const sections = []
    const review = (scope) => {
      const row = scope === 'slice 1' ? [['RB1. Rounding', '`src/total.mjs`', 'fixed']] : [['None', '', '']]
      sections.push({ title: `Review 1 : ${scope} : 2026-12-24`, commit: headOf(directory), blocking: row, discuss: [['None', '', '']] })
      commitFiles(directory, { [`${folder}/review.md`]: englishReviewTextOf(sections) }, 'docs: review')
      run('set-reviewed')
    }

    atelierOk(directory, 'check-spec', `${folder}/spec.md`)
    run('record-review', 'spec-critic')
    run('sign')
    commitFiles(directory, { [`${folder}/plan.md`]: plan }, 'docs: plan')
    run('check-plan')

    const frozen = freeze('total\n')
    run('reopen-tests', 'missing case')
    const refrozen = freeze('total\nmissing case\n')
    commitFiles(directory, { 'src/total.mjs': 'export const total = 1\n' }, 'feat: total')
    run('record-review', 'overfit-checker')
    review('slice 1')

    commitFiles(directory, { 'src/empty.mjs': 'export const empty = 0\n' }, 'feat: empty budget')
    review('slice 2')
    review('work item')

    commitFiles(directory, { [`${folder}/report.md`]: englishReportOf('None.'), [`${folder}/decisions.md`]: decisions }, 'docs: report')
    atelierOk(directory, 'close-check')
    run('set-status', 'done')

    assert.equal(specData(directory, ID).status, 'done')
    const text = specFileText(directory, ID)
    const [, amendments] = text.split('## Amendments\n')
    assert.deepEqual(amendments.trim().split('\n').map((line) => line.replace(/^- \d{4}-\d{2}-\d{2} /, '- DATE ')), [
      `- DATE : tests reopened (previous freeze : ${frozen}) : missing case`,
      `- DATE : tests refrozen : ${refrozen}`,
    ])
    // The value of `slice` is a code, the same in every language.
    const written = text.replace(/^slice:.*$/m, '')
    const french = frenchToEnglishTerms().map(([term]) => term).filter((term) => new RegExp(wholeTerm(term), 'u').test(written))
    assert.deepEqual(french, [], `termes français dans la spec :\n${written}`)
  })
})
