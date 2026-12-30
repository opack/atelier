// Section « Incohérences » of the page of the overview (FEAT-89): families 1 to 4 (duplicates, stale
// work items, bypasses, EPIC plans). Pure: `e` (the single escaping utility of the page) and `link`
// (escaping, then linking the identifiers) are given by the page, which avoids an import cycle; every datum
// of the model goes through one of them. The texts of the CLI are reused.

import { EPIC_PLAN_TEXTS, formatEpicPlanProblem } from './problems-epic-plans.mjs'
import { PROBLEMS_SHARED_TEXTS, formatBypass, formatDuplicate, problemsWarningMessage } from './problems.mjs'
import { VOCABULARY } from './vocabulary.mjs'

export const PROBLEMS_PAGE_TEXTS = {
  none: PROBLEMS_SHARED_TEXTS.none,
  duplicates: 'Doublons',
  stale: (days) => `Chantiers signés (à l’arrêt au-delà de ${days} jours sans commit)`,
  bypasses: 'Débrayages',
  epicPlans: EPIC_PLAN_TEXTS.title,
  notFound: PROBLEMS_SHARED_TEXTS.notFound,
  lastCommit: PROBLEMS_SHARED_TEXTS.lastCommit,
  staleColumns: [VOCABULARY.epicPlan.columns.workItem, 'Dernier commit', 'À l’arrêt'],
  // Around the number of days, in the column « À l’arrêt ».
  haltedBefore: 'depuis ',
  haltedAfter: ' jours',
}

const same = (path) => path

// The `<ul>` of `items`, each already escaped.
function list(items) {
  return `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`
}

// The row of a signed work item. The script fills its last cell (textContent) once it judged the age at
// display; a work item whose branch is not found has no age.
function signedRow(problem, { e, link }) {
  const texts = PROBLEMS_PAGE_TEXTS
  const [attributes, lastCommit, mark] = problem.code
    ? ['', e(texts.notFound), '']
    : [` data-stale-id="${e(problem.id)}"`, e(String(problem.lastCommitAt).slice(0, 10)), '<span data-halted-mark></span>']

  return `<tr${attributes}><td class="identifier centered">${link(problem.id)}</td><td class="date centered">${lastCommit}</td><td class="centered">${mark}</td></tr>`
}

function signedTable(stale, writers) {
  const heads = PROBLEMS_PAGE_TEXTS.staleColumns.map((title) => `<th scope="col" class="centered">${writers.e(title)}</th>`)
  const rows = stale.map((problem) => signedRow(problem, writers))

  return `<table><thead><tr>${heads.join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>`
}

// The body of the section (after its heading): warnings, then one subsection per non-empty family, or one line
// saying there is no inconsistency. `problems` is the section `problems` of the model.
export function problemsBody(problems, { e, link }) {
  const texts = PROBLEMS_PAGE_TEXTS
  const parts = []
  if (problems.warnings.length) {
    parts.push(list(problems.warnings.map((warning) => link(problemsWarningMessage(warning)))))
  }
  const families = []
  if (problems.duplicates.length) {
    families.push(`<h3>${e(texts.duplicates)}</h3>${list(problems.duplicates.map((problem) => link(formatDuplicate(problem))))}`)
  }
  if (problems.stale.length) {
    families.push(`<h3>${e(texts.stale(problems.staleDays))}</h3>${signedTable(problems.stale, { e, link })}`)
  }
  if (problems.bypasses.length) {
    families.push(`<h3>${e(texts.bypasses)}</h3>${list(problems.bypasses.map((problem) => link(formatBypass(problem, same, same))))}`)
  }
  if (problems.epicPlans.length) {
    families.push(`<h3>${e(texts.epicPlans)}</h3>${list(problems.epicPlans.map((problem) => link(formatEpicPlanProblem(problem))))}`)
  }
  // Judged on what the generation found: signed work items that are not stale do not count.
  const anything = problems.duplicates.length || problems.bypasses.length || problems.epicPlans.length || problems.stale.some((problem) => problem.code || problem.stale)
  if (!anything) {
    parts.push(`<p data-problems-none>${e(texts.none)}</p>`)
  }
  return parts.concat(families).join('')
}
