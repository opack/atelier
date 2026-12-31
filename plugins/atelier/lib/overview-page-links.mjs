// The links of the page of the overview (FEAT-143): the identifiers of a text that lead to a row of its
// tables, the anchors of those rows and the addresses of files. Pure: `escape` is given by the page.

import { WORK_ITEM_TYPES } from './common.mjs'
import { DESCRIBED_BY_POPUP } from './overview-page-popup.mjs'

// An identifier, alone or with its follow-up (`TEC-1/F2`), and not a part of a longer word, of a file name
// or of a branch name. The first group is the work item.
const IDENTIFIER = new RegExp(`(?<![\\p{L}\\p{N}_/-])((?:${WORK_ITEM_TYPES.join('|')})-\\d+)(?:/F\\d+)?(?![\\p{L}\\p{N}_/-]|\\.\\p{L})`, 'gu')

// The id of the row of `reference` (work item or follow-up), prefixed as every id of the page.
export function rowAnchor(reference) {
  return `atelier-${reference}`
}

// The path `path`, whatever its separators, as the path of a URL.
export function urlPathOf(path) {
  return path.split(/[\\/]/).map(encodeURIComponent).join('/')
}

// The function that writes a text of the model as `escape` does, then links its identifiers to the rows
// that the page draws. A reference of follow-up without its row leads to its work item. For the content of
// an element only, never for an attribute.
export function linkWriter(model, escape) {
  const unavailable = new Set(model.unavailable.map(({ section }) => section))
  const rowsOf = (section) => (unavailable.has(section) ? [] : model[section].map(({ id }) => id))
  const rows = new Set([...rowsOf('workItems'), ...rowsOf('followUps')])

  function linked(found, workItemId) {
    const target = [found, workItemId].find((candidate) => rows.has(candidate))

    return target ? `<a href="#${rowAnchor(target)}" ${DESCRIBED_BY_POPUP}>${found}</a>` : found
  }

  return (text) => escape(text).replace(IDENTIFIER, linked)
}
