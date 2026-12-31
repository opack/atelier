import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { makeWorkItemsRepository, threeSlices } from './helpers.mjs'
import { escapeRegExp } from '../lib/common.mjs'
import { WORD } from './helpers.mjs'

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
1. One — ACs covered : AC-1 — TDD : yes — Supervision : full
2. Two — ACs covered : AC-2 — TDD : yes — Supervision : full
3. Three — ACs covered : AC-3 — TDD : no — Supervision : full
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

// The « Lots » section of an EPIC plan in each language, its terms written in full.
const EPIC_PLAN_TERMS = {
  fr: ['Lots', 'Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts'],
  en: ['Batches', 'Order | Work item | Batch | Planned type | Expected dependencies | Global ACs covered'],
}

// A row of that table: the lot of order `order`, citing `workItems`.
const lotRow = (order, workItems) => `| ${order} | ${workItems} | goal ${order} | FEAT | — | AC-1 |`

// The plan of an EPIC in `language`, whose table holds one row per entry of `cells` (what each lot cites), in order.
function epicPlanIn(language, cells) {
  const [section, columns] = EPIC_PLAN_TERMS[language]
  const rows = cells.map((workItems, index) => lotRow(index + 1, workItems))
  return `# Plan\n\n## ${section}\n| ${columns} |\n|---|---|---|---|---|---|\n${rows.join('\n')}\n\n## Notes\nEnd.\n`
}

// Sets (or removes, when undefined) the language of the project in its configuration, without a commit.
function setProjectLanguage(directory, language) {
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', language }))
}

// The languages of the configuration that must change nothing in what reads every work item: absent, known, invalid.
const PROJECT_LANGUAGES = [undefined, 'en', 'de', 'EN', '', null]

// A repository on main whose work items are in French, in English and in unknown languages:
// - EPIC-1 (fr) cites FEAT-11, FEAT-30 and the unknown FEAT-98; EPIC-2 (en) cites FEAT-10 and the unknown FEAT-99;
// - FEAT-10 (fr, child of EPIC-2) in slice 2 of 3, works on FEAT-21/F1; FEAT-11 (en, child of EPIC-1) in slice 1 of 3;
//   FEAT-12 (en) at the review of the whole work item, its tests reopened; TEC-13 (en) and TEC-14 (fr) drafts;
// - FEAT-20 (fr) and FEAT-21 (en) done, with follow-ups;
// - of unknown language, with French documents that nothing may read: FEAT-30 signed in slice 2 of 3, FEAT-31 draft (empty
//   value), FEAT-32 done with a follow-up, FEAT-33 abandoned, EPIC-34 citing the unknown FEAT-97, TEC-35 on its branch only.
function mixedLanguagesRepository() {
  const en = { language: 'en' }
  const unknown = { language: 'de' }
  const reopened = '## Amendments\n- 2026-12-10 : tests reopened (previous freeze : abc1234) : missing case\n'
  const done = (id, doneAt, header, report) => ({ id, status: 'done', relations: { done_at: doneAt, ...header }, files: { 'report.md': report } })
  return makeWorkItemsRepository({
    main: [
      { id: 'EPIC-1', files: { 'plan.md': epicPlanIn('fr', ['FEAT-11, FEAT-30', 'FEAT-98']) } },
      { id: 'EPIC-2', relations: en, files: { 'plan.md': epicPlanIn('en', ['FEAT-10', 'FEAT-99']) } },
      { id: 'FEAT-10', tdd: 'yes', relations: { slice: 2, rel_parent: 'EPIC-2', rel_origin: 'FEAT-21/F1' }, files: { 'plan.md': threeSlices } },
      { id: 'FEAT-11', tdd: 'yes', relations: { ...en, rel_parent: 'EPIC-1' }, files: { 'plan.md': englishPlan } },
      { id: 'FEAT-12', tdd: 'yes', relations: { ...en, slice: 'work-item' }, body: reopened, files: { 'plan.md': englishPlan } },
      { id: 'TEC-13', status: 'draft', relations: { ...en, rel_depends_on: 'FEAT-20' } },
      { id: 'TEC-14', status: 'draft', relations: { rel_depends_on: 'FEAT-21' } },
      done('FEAT-20', '2026-12-01', {}, '# Bilan\n\n## 7. Suites\n- F1 : one\n- F2 : two\n  - faite le 2026-12-02 : checked\n'),
      done('FEAT-21', '2026-12-03', en, englishReportOf('- F1 : one\n- F2 : two\n  - done on 2026-12-04 : checked\n- F3 : three')),
      { id: 'FEAT-30', tdd: 'yes', relations: { ...unknown, slice: 2, rel_parent: 'EPIC-1' }, files: { 'plan.md': threeSlices } },
      { id: 'FEAT-31', status: 'draft', relations: { language: '' } },
      done('FEAT-32', '2026-12-05', unknown, '# Bilan\n\n## 7. Suites\n- F1 : unread\n'),
      { id: 'FEAT-33', status: 'abandoned', relations: unknown },
      { id: 'EPIC-34', relations: unknown, files: { 'plan.md': epicPlanIn('fr', ['FEAT-97']) } },
    ],
    branches: { 'tec/TEC-35-x': [{ id: 'TEC-35', status: 'draft', relations: unknown }] },
  })
}

// The unreadable work items of that repository, by number, each with the cause that `list` and `overview` give.
const UNREADABLE_CAUSES = [['FEAT-30', 'de'], ['FEAT-31', ''], ['FEAT-32', 'de'], ['FEAT-33', 'de'], ['EPIC-34', 'de'], ['TEC-35', 'de']]
  .map(([id, value]) => [id, { file: `docs/work-items/${id}-x/spec.md`, key: 'language', value }])

export { EPIC_PLAN_TERMS, PROJECT_LANGUAGES, UNREADABLE_CAUSES, epicPlanIn, lotRow, mixedLanguagesRepository, setProjectLanguage }

// Every term of the French vocabulary with the English one of the same key ([french, english]), those that are
// the same in both languages left out. `criteria` holds keys, not terms; `except` names other parts to leave out.
function frenchToEnglishTerms({ except = [] } = {}) {
  const left = ['criteria', ...except]
  const pairsOf = (french, english) => (typeof french === 'string'
    ? [[french, english]]
    : Object.keys(french).filter((key) => !left.includes(key)).flatMap((key) => pairsOf(french[key], english[key])))
  return pairsOf(VOCABULARIES.fr, VOCABULARIES.en).filter(([french, english]) => french !== english)
}

// The source of a regular expression (flag `u`) matching `term` as a whole: « Lot » is not found in « Lots ».
function wholeTerm(term) {
  const before = WORD.test(term[0]) ? '(?<![\\p{L}\\p{N}_])' : ''
  const after = WORD.test(term.at(-1)) ? '(?![\\p{L}\\p{N}_])' : ''
  return `${before}${escapeRegExp(term)}${after}`
}

export { frenchToEnglishTerms, wholeTerm }
