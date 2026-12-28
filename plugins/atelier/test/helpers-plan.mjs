// The slices section of a plan: the one place of the tests that knows how a slice is written.

// Terms written in full, never taken from the vocabulary under test.
const PLAN_TERMS = {
  fr: { heading: 'Tranches', slice: 'Tranche', coverage: 'AC couverts', tdd: 'TDD', yes: 'oui', no: 'non', noCode: 'sans livrable de code' },
  en: { heading: 'Slices', slice: 'Slice', coverage: 'ACs covered', tdd: 'TDD', yes: 'yes', no: 'no', noCode: 'no code deliverable' },
}

// The section holding `slices`, in `language` ('fr' or 'en'); `intro`: what comes before the first slice.
// Each slice, every field optional:
//   `number`: its rank by default; `title`: « Tranche N » by default;
//   `criteria`: the identifiers it covers, none by default;
//   `tdd`: 'yes' by default, 'no', or null for a slice that does not declare it; `reason`: why it has none;
//   `noCode`: true when it delivers only documents of the work item;
//   `text`: free text under the slice, on one or several lines.
export function slicesSection(slices, { language = 'fr', intro = '' } = {}) {
  const terms = PLAN_TERMS[language]
  const entries = slices.map((slice, index) => sliceEntry(terms, { number: index + 1, ...slice }))
  return `## ${terms.heading}\n${intro && `${intro}\n`}${entries.join('')}`
}

function sliceEntry(terms, { number, title = `${terms.slice} ${number}`, criteria = [], tdd = 'yes', reason = '', noCode = false, text = '' }) {
  const segments = [`${number}. ${title}`]
  if (criteria.length) {
    segments.push(`${terms.coverage} : ${criteria.join(', ')}`)
  }
  if (tdd) {
    segments.push(`${terms.tdd} : ${terms[tdd]}${reason && ` (${reason})`}`)
  }
  if (noCode) {
    segments.push(terms.noCode)
  }
  // Indented, so that a numbered list in the text is not read as slices.
  const indentedText = text && `${text.replace(/^(?=.)/gm, '   ')}\n`
  return `${segments.join(' — ')}\n${indentedText}`
}
