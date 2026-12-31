import assert from 'node:assert/strict'

// Shared by the tests of the page of the overview (FEAT-87): models given without a repository, and
// readings of the HTML (visible text, rows, folded blocks, embedded model).

// The state of a work item of the model when its test does not give one: the usual state of its status.
function usualState({ status = 'signed', awaitingDelivery = false }) {
  if (status === 'done') {
    return awaitingDelivery ? 'done' : 'delivered'
  }
  return status === 'signed' ? 'in-progress' : status
}

// A work item of the model with every key of the contract; `fields` replaces the defaults.
function workItemOf(id, fields = {}) {
  return {
    id,
    type: id.split('-')[0],
    title: `Titre de ${id}`,
    status: 'signed',
    step: 'build',
    state: usualState(fields),
    causes: [],
    lot: null,
    slice: null,
    branch: null,
    location: null,
    closed: false,
    awaitingDelivery: false,
    delivery: null,
    parent: [],
    dependsOn: [],
    origin: [],
    replaces: [],
    createdAt: null,
    documents: { review: null, report: null },
    ...fields,
  }
}

// A model of the contract (schemaVersion 6); `fields` replaces the defaults.
function modelOf(fields = {}) {
  return {
    schemaVersion: 6,
    generatedAt: '2026-12-08T18:30:00.000Z',
    mode: 'project',
    referenceBranch: 'origin/main',
    fetch: { outcome: 'done' },
    workItems: [],
    relations: [],
    ready: { ready: [], blocked: [], drafts: [], wip: { limit: null, count: 0, reached: false }, warnings: [] },
    followUps: [],
    problems: { duplicates: [], stale: [], bypasses: [], epicPlans: [], staleDays: 14, warnings: [] },
    history: { historyDays: 90, since: '2026-09-09T18:30:00.000Z', until: '2026-12-08T18:30:00.000Z', incomplete: false, mergesUnavailable: null, unattachedCommits: [], workItems: [], unattachedBypasses: [] },
    unavailable: [],
    ...fields,
  }
}

// An item of the ready section (ready or, with `causes`, blocked).
function readyItemOf(id, fields = {}) {
  return { id, type: id.split('-')[0], title: `Titre de ${id}`, status: 'signed', step: 'draft', location: null, parent: [], ...fields }
}

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' }

// Text of `html` with its character references decoded (named, decimal, hexadecimal).
function decodeEntities(html) {
  return html.replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (whole, reference) => {
    if (reference.startsWith('#x') || reference.startsWith('#X')) {
      return String.fromCodePoint(parseInt(reference.slice(2), 16))
    }
    if (reference.startsWith('#')) {
      return String.fromCodePoint(Number(reference.slice(1)))
    }
    return NAMED_ENTITIES[reference] ?? whole
  })
}

// What a reader sees of `html`: without scripts, styles and tags, references decoded, ASCII spaces
// collapsed (U+2028 and U+2029 are kept: they are part of the texts to show as written). As in a browser, a
// link or a span adds no space to the text around it.
function visibleText(html) {
  const withoutBlocks = html.replace(/<script\b[\s\S]*?<\/script>/gi, ' ').replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
  const withoutInlineTags = withoutBlocks.replace(/<\/?(?:a|span)\b[^>]*>/gi, '')
  return decodeEntities(withoutInlineTags.replace(/<[^>]*>/g, ' ')).replace(/[ \t\r\n\f]+/g, ' ').trim()
}

// The `<details>` blocks of `html`, whole.
function foldedBlocks(html) {
  return html.match(/<details\b[\s\S]*?<\/details>/gi) ?? []
}

// `html` without its `<details>` blocks: what is visible without unfolding.
function unfolded(html) {
  return html.replace(/<details\b[\s\S]*?<\/details>/gi, ' ')
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// The rows of the tables of `html`, headers left out, whose visible text names `id` as a whole word.
function rowsNaming(html, id) {
  const word = new RegExp(`(^|[^A-Za-z0-9-])${escapeRegExp(id)}($|[^A-Za-z0-9-])`)
  return (html.match(/<tr\b[\s\S]*?<\/tr>/gi) ?? []).filter((row) => /<td\b/i.test(row) && word.test(visibleText(row)))
}

// The visible text of the single row of `id` (fails when there is none or more than one).
function rowText(html, id) {
  const rows = rowsNaming(html, id)
  assert.equal(rows.length, 1, `une ligne attendue pour ${id}, ${rows.length} trouvée(s)`)
  return visibleText(rows[0])
}

// The title of each header of a row: its first text, which its buttons may follow.
const headerTitles = (rowHtml) => [...rowHtml.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)]
  .map(([, header]) => header.split(/<[^>]*>/).map(visibleText).find((text) => text !== '') ?? '')
const cellTexts = (rowHtml) => [...rowHtml.matchAll(/<(td|th)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((match) => visibleText(match[2]))
const classesOf = (rowHtml) => (rowHtml.match(/^<tr\b[^>]*\bclass=["']([^"']*)["']/i)?.[1] ?? '').split(/\s+/).filter(Boolean)

// The table of the work items of `html`: { columns, rows: [{ id, classes, cells }], textAbove }, in the
// order of the page. It is the single table that has a column « Identifiant » (fails otherwise).
// `cells`: visible text by column. A row that does not fill every column (a message) is left out.
// `textAbove`: visible text of its section before the table.
export function workItemsTable(html) {
  const tables = [...html.matchAll(/<table\b[\s\S]*?<\/table>/gi)]
    .map((match) => ({ start: match.index, rowsHtml: match[0].match(/<tr\b[\s\S]*?<\/tr>/gi) ?? [] }))
    .map(({ start, rowsHtml }) => ({ start, columns: headerTitles(rowsHtml[0] ?? ''), bodyRowsHtml: rowsHtml.slice(1) }))
    .filter(({ columns }) => columns.includes('Identifiant'))
  assert.equal(tables.length, 1, `un seul tableau de chantiers attendu, ${tables.length} trouvé(s)`)

  const [{ start, columns, bodyRowsHtml }] = tables
  const rows = bodyRowsHtml
    .map((rowHtml) => ({ classes: classesOf(rowHtml), texts: cellTexts(rowHtml) }))
    .filter(({ texts }) => texts.length === columns.length)
    .map(({ classes, texts }) => ({
      id: texts[columns.indexOf('Identifiant')],
      classes,
      cells: Object.fromEntries(columns.map((column, position) => [column, texts[position]])),
    }))
  const textAbove = visibleText(html.slice(html.lastIndexOf('<section', start), start))

  return { columns, rows, textAbove }
}

// The visible text of the column `column` in the single row of `id` in the table of the work items.
export function workItemCell(html, id, column) {
  const { columns, rows } = workItemsTable(html)
  assert.ok(columns.includes(column), `colonne « ${column} » absente : ${columns.join(' | ')}`)
  const found = rows.filter((row) => row.id === id)
  assert.equal(found.length, 1, `une ligne attendue pour ${id}, ${found.length} trouvée(s)`)
  return found[0].cells[column]
}

// The content of `<script type="application/json" id="atelier-overview">`, as written in the page.
function embeddedModel(html) {
  const tags = html.match(/<script\b[^>]*>/gi) ?? []
  const embedding = tags.filter((tag) => /\bid=["']?atelier-overview\b/.test(tag))
  assert.equal(embedding.length, 1, `un seul <script id="atelier-overview"> attendu : ${tags.join(' ')}`)
  assert.match(embedding[0], /\btype=["']?application\/json["']?/)
  const start = html.indexOf(embedding[0]) + embedding[0].length
  const end = html.indexOf('</script>', start)
  assert.ok(end > start, 'modèle embarqué non refermé')
  return html.slice(start, end)
}

export { decodeEntities, embeddedModel, foldedBlocks, modelOf, readyItemOf, rowText, rowsNaming, unfolded, visibleText, workItemOf }

// The element of `html` whose start tag, `<tag …>`, is at `start`, whole: with those of the same tag inside it.
function wholeElementAt(html, start, tag) {
  let depth = 0
  for (const { index, 0: sameTag } of html.slice(start).matchAll(new RegExp(`</?${tag}\\b[^>]*>`, 'gi'))) {
    depth += sameTag.startsWith('</') ? -1 : 1
    if (depth === 0) {
      return html.slice(start, start + index + sameTag.length)
    }
  }
  assert.fail(`élément <${tag}> non refermé`)
}

// The `<section>` of `html` whose `<h2>` reads `title`, with the sections inside it (fails when there is none or
// more than one).
function sectionTitled(html, title) {
  const starts = [...html.matchAll(/<section\b/gi)].map(({ index }) => index)
  const sections = starts.map((start) => wholeElementAt(html, start, 'section')).filter((section) => {
    const heading = section.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)
    return heading && visibleText(heading[1]) === title
  })
  assert.equal(sections.length, 1, `une section « ${title} » attendue, ${sections.length} trouvée(s)`)
  return sections[0]
}

// The single element of `html` whose start tag has `attribute` (`name="value"`), whole.
export function elementWith(html, attribute) {
  const startTags = [...html.matchAll(/<([a-z][\w-]*)\b[^>]*>/gi)].filter(([startTag]) => startTag.includes(` ${attribute}`))
  assert.equal(startTags.length, 1, `un élément ${attribute} attendu, ${startTags.length} trouvé(s)`)

  const [{ index: start, 1: tag }] = startTags
  return wholeElementAt(html, start, tag)
}

// The `<svg>` elements of `html`, whole.
function svgsOf(html) {
  return html.match(/<svg\b[\s\S]*?<\/svg>/gi) ?? []
}

export { sectionTitled, svgsOf }

// The contents of the executable `<script>` elements of `html` (every script but the embedded JSON model).
function pageScripts(html) {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter((match) => !/\btype=["']?application\/json["']?/i.test(match[1]))
    .map((match) => match[2])
}

export { pageScripts }

// What the page `html` says above its sections, whatever the open tab: empty when it has nothing to say.
export function headerText(html) {
  const main = html.slice(html.search(/<main\b/i))
  const firstSection = main.search(/<section\b/i)
  assert.ok(firstSection >= 0, 'aucune section dans la page')
  return visibleText(main.slice(0, firstSection))
}

// The warning of a page written without the refs of the remote.
export const NOT_FETCHED_WARNING = /Le remote n[’']a pas été récupéré\s: cette page est peut-être incomplète\./
