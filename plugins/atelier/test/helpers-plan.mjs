// The slices section of a plan: the one place of the tests that knows how a slice is written.

// Terms written in full, never taken from the vocabulary under test.
const PLAN_TERMS = {
  fr: {
    heading: 'Tranches',
    slice: 'Tranche',
    workItemReview: 'Revue du chantier',
    columns: ['Champ', 'Valeur', 'Détail'],
    coverage: 'AC couverts',
    tdd: 'TDD',
    yes: 'oui',
    no: 'non',
    supervision: 'Supervision',
    deliverable: 'Livrable',
    noCode: 'sans code',
    agent: 'Agent',
  },
  en: {
    heading: 'Slices',
    slice: 'Slice',
    workItemReview: 'Review of the work item',
    columns: ['Field', 'Value', 'Detail'],
    coverage: 'ACs covered',
    tdd: 'TDD',
    yes: 'yes',
    no: 'no',
    supervision: 'Supervision',
    deliverable: 'Deliverable',
    noCode: 'no code',
    agent: 'Agent',
  },
}

// The section holding `slices`, in `language` ('fr' or 'en'); `intro`: what comes before the first slice;
// `workItemReview`: the choices for the review of the whole work item, in the form of `agents`, no subsection by default.
// Each slice, every field optional:
//   `number`: its rank by default; `title`: « Tranche N » by default;
//   `criteria`: the identifiers it covers, none by default;
//   `tdd`: 'yes' by default, 'no', another text written as such, or null for a slice that does not declare it; `reason`: why it has none;
//   `supervision`: its level, 'full' by default, or null for a slice that does not declare it, or an array for one
//     row per value; `deviation`: why it departs from the wished level;
//   `noCode`: true when it delivers only documents of the work item;
//   `agents`: its choices by subagent, `{ implementer: { model: 'fable', effort: 'high' } }`, model or effort alone too,
//     each with an optional `detail`, the text of its « Détail » cell, empty by default;
//   `text`: free text under its table, on one or several lines.
export function slicesSection(slices, { language = 'fr', intro = '', workItemReview = null } = {}) {
  const terms = PLAN_TERMS[language]
  const blocks = slices.map((slice, index) => sliceSubsection(terms, { number: index + 1, ...slice }))
  if (intro) {
    blocks.unshift(`${intro}\n`)
  }
  if (workItemReview) {
    blocks.push(subsection(terms, terms.workItemReview, agentRows(terms, workItemReview)))
  }
  return [`## ${terms.heading}\n`, ...blocks].join('\n')
}

function sliceSubsection(terms, { number, title = `${terms.slice} ${number}`, criteria = [], tdd = 'yes', reason = '', supervision = 'full', deviation = '', noCode = false, agents = {}, text = '' }) {
  const rows = []
  if (criteria.length) {
    rows.push([terms.coverage, criteria.join(', '), ''])
  }
  if (tdd) {
    rows.push([terms.tdd, terms[tdd] ?? tdd, reason])
  }
  for (const level of [supervision ?? []].flat()) {
    rows.push([terms.supervision, level, deviation])
  }
  if (noCode) {
    rows.push([terms.deliverable, terms.noCode, ''])
  }
  rows.push(...agentRows(terms, agents))
  return `${subsection(terms, `${number}. ${title}`, rows)}${text && `\n${text}\n`}`
}

function agentRows(terms, agents) {
  return Object.entries(agents).map(([agent, { model, effort, detail = '' }]) => {
    const choice = [model, effort].filter(Boolean).map((value) => `\`${value}\``).join(' / ')
    return [`${terms.agent} \`${agent}\``, choice, detail]
  })
}

// A title and its table of configuration, one line per row.
function subsection(terms, title, rows) {
  const table = [terms.columns, ['---', '---', '---'], ...rows].map((cells) => `| ${cells.join(' | ')} |\n`)
  return `### ${title}\n\n${table.join('')}`
}
