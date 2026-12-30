// Section « Incohérences » of the page of the overview (FEAT-89): its texts, and the families that have no table
// (duplicates, bypasses, EPIC plans). Pure: `e` (escaping) and `link` (escaping, then linking the identifiers)
// are given by the page, which avoids an import cycle; every datum of the model goes through one of them. The
// texts of the CLI are reused. The halted work items: overview-page-halted.mjs.

import { EPIC_PLAN_TEXTS, formatEpicPlanProblem } from './problems-epic-plans.mjs'
import { PROBLEMS_SHARED_TEXTS, formatBypass, formatDuplicate, problemsWarningMessage } from './problems.mjs'
import { VOCABULARY } from './vocabulary.mjs'

export const PROBLEMS_PAGE_TEXTS = {
  duplicates: 'Doublons',
  subTabs: 'Parties des incohérences',
  haltedTab: 'Chantiers à l’arrêt',
  unattachedTab: 'Sans chantier',
  halted: (days) => `Chantiers signés sans commit depuis plus de ${days} ${days > 1 ? 'jours' : 'jour'}.`,
  noHalted: 'Aucun chantier à l’arrêt',
  // For a field that keeps no row, when there are halted work items.
  noHaltedResult: 'Aucun des chantiers à l’arrêt ne correspond.',
  bypasses: 'Débrayages',
  epicPlans: EPIC_PLAN_TEXTS.title,
  notFound: PROBLEMS_SHARED_TEXTS.notFound,
  lastCommit: PROBLEMS_SHARED_TEXTS.lastCommit,
  haltedColumns: { id: VOCABULARY.epicPlan.columns.workItem, lastCommit: 'Dernier commit', halted: 'À l’arrêt' },
  // Around the number of days, in the column « À l’arrêt ».
  haltedBefore: 'depuis ',
  haltedAfter: ' jours',
  haltedAfterOne: ' jour',
}

const same = (path) => path

// The `<ul>` of `items`, each already escaped.
function list(items) {
  return `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`
}

// What is said above the sub-tabs of the section: warnings, then one subsection per non-empty family; nothing
// without any. `problems` is the section `problems` of the model.
export function problemsBody(problems, { e, link }) {
  const texts = PROBLEMS_PAGE_TEXTS
  const parts = []
  if (problems.warnings.length) {
    parts.push(list(problems.warnings.map((warning) => link(problemsWarningMessage(warning)))))
  }
  if (problems.duplicates.length) {
    parts.push(`<h3>${e(texts.duplicates)}</h3>${list(problems.duplicates.map((problem) => link(formatDuplicate(problem))))}`)
  }
  if (problems.bypasses.length) {
    parts.push(`<h3>${e(texts.bypasses)}</h3>${list(problems.bypasses.map((problem) => link(formatBypass(problem, same, same))))}`)
  }
  if (problems.epicPlans.length) {
    parts.push(`<h3>${e(texts.epicPlans)}</h3>${list(problems.epicPlans.map((problem) => link(formatEpicPlanProblem(problem))))}`)
  }
  return parts.join('')
}
