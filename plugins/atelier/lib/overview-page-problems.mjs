// Section « Incohérences » of the page of the overview (FEAT-89): families 1 to 4 (duplicates, stale
// work items, bypasses, EPIC plans). Pure: `escape` (the single escaping utility of the page) is given by the page, which
// avoids an import cycle. Every datum of the model goes through it, or through `link`, which also links the
// identifiers; the texts of the CLI are reused.

import { EPIC_PLAN_TEXTS, formatEpicPlanProblem } from './problems-epic-plans.mjs'
import { PROBLEMS_SHARED_TEXTS, formatBypass, formatDuplicate, problemsWarningMessage } from './problems.mjs'

export const PROBLEMS_PAGE_TEXTS = {
  none: PROBLEMS_SHARED_TEXTS.none,
  duplicates: 'Doublons',
  stale: (days) => `Chantiers signés (à l’arrêt au-delà de ${days} jours sans commit)`,
  bypasses: 'Débrayages',
  epicPlans: EPIC_PLAN_TEXTS.title,
  notFound: PROBLEMS_SHARED_TEXTS.notFound,
  lastCommit: PROBLEMS_SHARED_TEXTS.lastCommit,
  haltedBefore: ' (à l’arrêt : ',
  haltedAfter: ' jours sans commit)',
}

const same = (path) => path

// The `<ul>` of `items` ({ html, attributes }), already escaped.
function list(items) {
  return `<ul>${items.map((item) => `<li${item.attributes}>${item.html}</li>`).join('')}</ul>`
}

// The body of the section (after its heading): warnings, then one subsection per non-empty family, or one line
// saying there is no inconsistency. `problems` is the section `problems` of the model.
export function problemsBody(problems, { escape: e, link }) {
  const texts = PROBLEMS_PAGE_TEXTS
  const item = (text, attributes = '') => ({ html: link(text), attributes })
  const parts = []
  if (problems.warnings.length) {
    parts.push(list(problems.warnings.map((warning) => item(problemsWarningMessage(warning)))))
  }
  const families = []
  if (problems.duplicates.length) {
    families.push(`<h3>${e(texts.duplicates)}</h3>${list(problems.duplicates.map((problem) => item(formatDuplicate(problem))))}`)
  }
  if (problems.stale.length) {
    const rows = problems.stale.map((problem) => {
      if (problem.code) {
        return item(`${problem.id} : ${texts.notFound}`)
      }
      // The script marks the item (textContent) once it judged the age at display; the date stays without it.
      return { html: `${link(`${problem.id} : ${texts.lastCommit(String(problem.lastCommitAt).slice(0, 10))}`)}<span data-halted-mark></span>`, attributes: ` data-stale-id="${e(problem.id)}"` }
    })
    families.push(`<h3>${e(texts.stale(problems.staleDays))}</h3>${list(rows)}`)
  }
  if (problems.bypasses.length) {
    families.push(`<h3>${e(texts.bypasses)}</h3>${list(problems.bypasses.map((problem) => item(formatBypass(problem, same, same))))}`)
  }
  if (problems.epicPlans.length) {
    families.push(`<h3>${e(texts.epicPlans)}</h3>${list(problems.epicPlans.map((problem) => item(formatEpicPlanProblem(problem))))}`)
  }
  // Judged on what the generation found: signed work items that are not stale do not count.
  const anything = problems.duplicates.length || problems.bypasses.length || problems.epicPlans.length || problems.stale.some((problem) => problem.code || problem.stale)
  if (!anything) {
    parts.push(`<p data-problems-none>${e(texts.none)}</p>`)
  }
  return parts.concat(families).join('')
}
