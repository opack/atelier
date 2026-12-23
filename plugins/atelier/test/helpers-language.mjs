import { VOCABULARIES } from '../lib/vocabulary.mjs'

// Pseudo-language of the tests: a vocabulary that shares no term with a real language, to be given to the
// functions that read or write a document. Each French term is written between marks (`[Amendements~]`),
// which a term left hard-coded does not match and which a regular expression has to escape. One term for
// each kind of document ends with an accented letter, where `\b` finds no word boundary.
// The values of `criteria` are keys of `sections`, not terms: they stay as they are.
const marked = (value, key) => {
  if (key === 'criteria') return value
  if (typeof value === 'string') return `[${value}~]`
  if (Array.isArray(value)) return value.map((item) => marked(item))
  return Object.fromEntries(Object.entries(value).map(([childKey, child]) => [childKey, marked(child, childKey)]))
}

const pseudoVocabulary = marked(VOCABULARIES.fr)
pseudoVocabulary.sections.TEC.what = 'Sí'
pseudoVocabulary.plan.yes = 'sí'
pseudoVocabulary.review.treatments.fixed = 'corrigió'
pseudoVocabulary.followUps.closures.done = 'cerró'
pseudoVocabulary.adr.scope.project = 'aquí'
pseudoVocabulary.adr.fields.supersedes = 'Reemplazó'

export { pseudoVocabulary }

// Documents of an English work item. Their terms are written in full, never taken from the vocabulary under test.
const englishPlan = `# Plan : FEAT-20

## Slices
1. One — ACs covered : AC-1 — TDD : yes
2. Two — ACs covered : AC-2 — TDD : yes
3. Three — ACs covered : AC-3 — TDD : no
`

// A review.md in English, from the same sections as `reviewTextOf` (helpers.mjs).
function englishReviewTextOf(sections) {
  const table = (rows) => ['| Point | File | Resolution |', '|---|---|---|', ...rows.map((cells) => `| ${cells.join(' | ')} |`)].join('\n')
  const body = sections.map(({ title, commit = 'abc1234', blocking = [], discuss = [] }) =>
    `## ${title}\n- Reviewed commit : ${commit}\n\n### Blocking\n${table(blocking)}\n\n### To discuss\n${table(discuss)}\n\n- Review summary : ok\n`)
  return `# Review : FEAT-20 Example\n\n<!-- instruction -->\n\n${body.join('\n')}`
}

// A report.md in English whose « Follow-ups » section holds `followUps`.
const englishReportOf = (followUps) => `# Report : FEAT-21 Example

## 6. Accepted debt
- F9 : a limit, not a follow-up.

## 7. Follow-ups
${followUps}

## 8. Review verdict
- F8 : not a follow-up either.
`

export { englishPlan, englishReviewTextOf }
export { englishReportOf }
