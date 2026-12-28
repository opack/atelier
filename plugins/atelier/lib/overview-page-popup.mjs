// The popup of the identifiers of the page of the overview (FEAT-143): its element, written hidden with
// its labels, and its style. Pure: `e` escapes, given by the page. `startPopup` (overview-popup-script.mjs)
// fills the lines named by the `data-` attributes and opens it.

import { TEXTS } from './overview-page-texts.mjs'

const POPUP_ID = 'atelier-popup'

// The attribute of an element that the popup describes.
export const DESCRIBED_BY_POPUP = `aria-describedby="${POPUP_ID}"`

// The columns of the table of the work items that the popup repeats, in order.
const COLUMN_KEYS = ['id', 'title', 'epic', 'lot', 'state', 'progress', 'causes']

// Above the tables, limited in size so that it fits on one side of its identifier. It appears after a
// short delay, so that crossing the page does not make it blink; transparent, it already takes the pointer.
export const POPUP_STYLE = [
  // The focus outline of an identifier without a link stays inside its box, which the popup does not cover.
  '.identifier[tabindex]{padding:0 4px;margin:0 -4px}',
  '.identifier[tabindex]:focus-visible{outline:2px solid #0b57d0;outline-offset:-2px}',
  `#${POPUP_ID}{position:absolute;z-index:3;box-sizing:border-box;width:max-content;max-width:min(28rem,90vw);max-height:45vh;overflow-y:auto}`,
  `#${POPUP_ID}{padding:.5rem .75rem;background:#fff;color:#1a1a1a;border:1px solid #555;border-radius:.3rem;box-shadow:0 2px 8px #0004;overflow-wrap:anywhere}`,
  `#${POPUP_ID}{animation:atelier-popup-in 0s .15s backwards}`,
  '@keyframes atelier-popup-in{from{opacity:0}}',
  `#${POPUP_ID} dl{margin:0}`,
  `#${POPUP_ID} dl>div{display:flex;gap:.75rem}`,
  `#${POPUP_ID} dt{flex:0 0 7.5rem;color:#4d4d4d}`,
  `#${POPUP_ID} dd{margin:0;white-space:pre-line}`,
].join('')

function lineHtml(attribute, label, e) {
  return `<div ${attribute}><dt>${e(label)}</dt><dd></dd></div>`
}

// The texts of the relations are written as within a sentence; as a label, each one starts with a capital.
const capitalized = (text) => text.charAt(0).toUpperCase() + text.slice(1)

export function popupHtml(e) {
  const columns = COLUMN_KEYS.map((key) => lineHtml(`data-popup-column="${key}"`, TEXTS.workItems.columns[key], e))
  const relations = Object.entries(TEXTS.popupRelations).map(([key, label]) => lineHtml(`data-popup-relation="${key}"`, capitalized(label), e))

  return `<div id="${POPUP_ID}" role="tooltip" hidden><dl>${[...columns, ...relations].join('')}</dl></div>`
}
