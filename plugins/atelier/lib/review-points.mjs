// Review points of review.md: reading the point tables, checking their treatments, next identifiers.
// Pure functions: no access to the disk, git or the environment.

import { escapeRegExp, visibleLines } from './common.mjs'
import { normalize } from './overview-table-script.mjs'
import { VOCABULARIES, VOCABULARY, perVocabulary } from './vocabulary.mjs'

// ---------- Review points ----------

// What is read with a vocabulary in a review.md:
// - `tables`: the titles of the two point tables; `columns`: their column names;
// - `nearPrefixes`: what a near-miss table title starts with, normalized (case, accents ignored); in
//   another language than French, the French titles too, so that such a table is refused even empty;
// - `pointPattern`: the point cell, `RB2. Title`, `RB2 (repris). Title`, `RB4 (ex-RD3). Title`;
// - `reviewedCommitLine`: `- Commit revu : <hash>[ …]`, the commit a review section says it reviewed
//   (hash first, backticks tolerated, any text after it); a value that does not start with a hash
//   (`HEAD`, a branch) is not read. The space before the colon is optional;
// - `postponedToSlice`: « reporté (tranche 2) », and its loose spellings (« reporté en tranche 3 »,
//   « reporté (tranche 2, avec AC-6) »): at close, a point taken for a postponement to another work
//   item would slip through. No `\b` around a term, which may start or end with any character;
// - `foreignPostponement`: in another language than French, a postponement that kept the French
//   word for the slice (« postponed (tranche 3) »), which `postponedToSlice` would take for a
//   postponement to another work item; null in French.
const termsOf = perVocabulary((vocabulary) => {
  const { review } = vocabulary
  const tables = [review.tables.blocking, review.tables.discuss]
  const foreign = vocabulary === VOCABULARIES.fr ? null : VOCABULARIES.fr.review
  const foreignTables = foreign ? Object.values(foreign.tables) : []
  const sliceNamed = (word) => new RegExp(`^${escapeRegExp(review.treatments.postponed)}\\p{L}*[^)]*?(?<![\\p{L}\\p{N}_])${escapeRegExp(word)}\\s+(\\d+)`, 'iu')
  const { resumed, formerly } = review.markers
  const requalified = escapeRegExp(review.treatments.requalified)
  return {
    tables,
    nearPrefixes: [...tables, ...foreignTables].map(normalize),
    columns: [review.columns.point, review.columns.file, review.columns.treatment],
    treatments: Object.values(review.treatments),
    pointPattern: new RegExp(`^(RB|RD)(\\d+)( \\(${escapeRegExp(resumed)}\\)| \\(${escapeRegExp(formerly)}(R[BD]\\d+)\\))?\\. (.+)$`),
    emptyPointPattern: new RegExp(`^${escapeRegExp(review.empty)}\\.?$`, 'i'),
    reviewedCommitLine: new RegExp(`^\\s*[-*]\\s*${escapeRegExp(review.reviewedCommit)}\\s*:\\s*\`?([0-9a-f]{4,40})\\b`, 'iu'),
    postponedToSlice: sliceNamed(review.postponedSlice),
    foreignPostponement: foreign ? sliceNamed(foreign.postponedSlice) : null,
    requalified: new RegExp(`^${requalified}`, 'iu'),
    requalifiedTarget: new RegExp(`^${requalified}\\p{L}*\\s*\\(\\s*(R[BD]\\d+)\\b`, 'iu'),
  }
})

// Cells of a Markdown table row; `\|` is a literal `|`, not a column separator.
function tableCells(line) {
  return line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.replace(/\\\|/g, '|').trim())
}

// Analyses the point cell of a row (see `pointPattern`). A cell of another form gives a null id
// (the row is then reported by the review checks).
function parsePointCell(cell, vocabulary) {
  const { resumed, formerly } = vocabulary.review.markers
  const match = termsOf(vocabulary).pointPattern.exec(cell)
  if (!match) {
    return { id: null, marker: null, title: null }
  }
  const marker = match[3] ? (match[4] ? `${formerly}${match[4]}` : resumed) : null
  return { id: `${match[1]}${match[2]}`, marker, title: match[5] }
}

const isDelimiterRow = (line) => line.trim().startsWith('|') && tableCells(line).every((cell) => /^:?-+:?$/.test(cell))

// Reads the points of a review.md: one section per `## ` heading, the point tables being those under
// `### Bloquant` and `### À discuter`. As in CommonMark, a table header is decided by its position:
// a row that opens a table (the line before is not a row), followed by a delimiter row; its cells
// must also be column names only (Point and any of Fichier, Traitement), so that no point can be
// taken for a header. Any other row is a point, malformed or not. A table without a
// header is read with the template columns (Point, Fichier, Traitement). Every `|` row up to the
// next heading is read, even after free text: a row read in excess is reported by the review
// checks, a row skipped would be lost. `Aucun` rows are skipped.
// Each section also lists what would make points vanish unseen: `nearTables`, the `###` titles
// close to a point table title (`### Bloquants`), and `strays`, the rows outside a point table
// whose first cell starts with a point id. It also carries `commit`, the hash of its first
// `- Commit revu :` line whose value starts with a hash (null when none).
export function parseReviewPoints(text, vocabulary = VOCABULARY) {
  const { columns } = vocabulary.review
  const { tables, columns: columnNames, emptyPointPattern, reviewedCommitLine } = termsOf(vocabulary)
  const sections = []
  let section = null
  let table = null
  let nearTable = false
  let header = null
  const lines = visibleLines(text)
  lines.forEach((line, index) => {
    const heading = /^ {0,3}(#{2,3})\s+(.*?)\s*$/.exec(line)
    if (heading) {
      header = null
      table = null
      nearTable = false
      if (heading[1] === '##') {
        section = { title: heading[2], commit: null, rows: [], nearTables: [], strays: [] }
        sections.push(section)
      } else if (tables.includes(heading[2])) {
        table = heading[2]
      } else if (section && isNearPointTableTitle(heading[2], vocabulary)) {
        nearTable = true
        section.nearTables.push({ title: heading[2], line: index + 1 })
      }
      return
    }
    if (section && section.commit === null) {
      const commit = reviewedCommitLine.exec(line)
      if (commit) {
        section.commit = commit[1]
      }
    }
    if (!section || !line.trim().startsWith('|') || isDelimiterRow(line)) {
      return
    }
    const cells = tableCells(line)
    if (!table) {
      // Rows under a near-miss title are covered by the problem on the title.
      if (!nearTable && /^(RB|RD)\d+/.test(cells[0] ?? '')) {
        section.strays.push({ point: cells[0], line: index + 1 })
      }
      return
    }
    const opensTable = !(lines[index - 1] ?? '').trim().startsWith('|')
    const isHeader = opensTable && cells.includes(columns.point) && cells.every((cell) => columnNames.includes(cell))
    if (isHeader && isDelimiterRow(lines[index + 1] ?? '')) {
      header = cells
      return
    }
    const column = (name, fallback) => {
      const position = header ? header.indexOf(name) : -1
      return cells[position >= 0 ? position : fallback] ?? ''
    }
    const point = column(columns.point, 0)
    // `Aucun` alone on its row means no point; with other cells filled, it is a malformed point.
    if (emptyPointPattern.test(point) && cells.every((cell) => cell === point || cell === '')) {
      return
    }
    section.rows.push({
      ...parsePointCell(point, vocabulary),
      point,
      file: column(columns.file, 1),
      treatment: column(columns.treatment, 2),
      // A `|` left unescaped in a cell shifts the columns: reported by the review checks.
      cellCountMismatch: cells.length !== (header ?? columnNames).length,
      // Opens a table and is followed by a delimiter row: a header the parser did not recognise.
      headerLike: opensTable && isDelimiterRow(lines[index + 1] ?? ''),
      table,
      line: index + 1,
    })
  })
  return { sections }
}

// A `###` title that reads like a point table title without being one: case, accents and `*`
// ignored, it starts with one of the `nearPrefixes` (`### Bloquants`, `### A discuter`).
function isNearPointTableTitle(title, vocabulary) {
  const { tables, nearPrefixes } = termsOf(vocabulary)
  const plain = normalize(title.replace(/\*/g, ''))
  return !tables.includes(title) && nearPrefixes.some((prefix) => plain.startsWith(prefix))
}

// A treatment cell starts with one of the treatment keywords, case ignored.
export function isTreatment(cell, vocabulary = VOCABULARY) {
  const text = String(cell ?? '').normalize('NFC').trim().toLowerCase()
  return termsOf(vocabulary).treatments.some((keyword) => text.startsWith(keyword))
}

// A postponement to a slice of this work item (see `postponedToSlice`): the slice a treatment
// postpones its point to, or null.
function targetedSlice(treatment, vocabulary) {
  const match = termsOf(vocabulary).postponedToSlice.exec(treatment.normalize('NFC').trim())
  return match ? Number(match[1]) : null
}

export const isPostponedToSlice = (treatment, vocabulary = VOCABULARY) => targetedSlice(treatment, vocabulary) !== null

// The postponed points the review under way has to take up again, from a parsed review.md (see
// parseReviewPoints): those whose last occurrence is postponed to a slice, as
// { id, title, section, slice }, in file order. `scope` is the scope under review as written in the
// titles of review.md (see currentReviewScope): a slice review takes up the postponements to its
// slice or an earlier one, any other review all of them, since no slice review will follow.
export function postponedPoints(parsed, scope, vocabulary = VOCABULARY) {
  const sliceScope = `${vocabulary.review.scopes.slice} `
  const limit = scope.startsWith(sliceScope) ? Number(scope.slice(sliceScope.length)) : Infinity
  const lastOccurrence = new Map()
  for (const section of parsed.sections) {
    for (const row of section.rows.filter((candidate) => candidate.id)) {
      lastOccurrence.set(row.id, { ...row, section: section.title })
    }
  }
  return [...lastOccurrence.values()]
    .map((row) => ({ ...row, slice: targetedSlice(row.treatment, vocabulary) }))
    .filter((row) => row.slice !== null && row.slice <= limit)
    .sort((a, b) => a.line - b.line)
    .map(({ id, title, section, slice }) => ({ id, title, section, slice }))
}

// The id a « requalifié (RB4) » treatment points to; null for a « requalifié » without one,
// undefined for another treatment.
function requalifiedTarget(treatment, vocabulary) {
  const { requalified, requalifiedTarget: target } = termsOf(vocabulary)
  const text = treatment.normalize('NFC').trim()
  // Same prefix rule as isTreatment: « Requalifiée (RB4) » is a treatment, so it is checked too.
  if (!requalified.test(text)) {
    return undefined
  }
  return target.exec(text)?.[1].toUpperCase() ?? null
}

// The problems of the points of a parsed review.md (see parseReviewPoints), as messages: a point
// whose last occurrence has no treatment, an id presented as new twice, a point in the wrong
// table, a malformed row, a near-miss table title, a point row outside a point table, a
// `(repris)` or `(ex-<ID>)` with nothing above to refer to, a `requalifié (<ID>)` that no
// `<ID> (ex-…)` takes up further down, a postponement that names the slice in French in a review
// of another language. With `atClose`, a point whose last occurrence is
// « reporté (tranche N) » is a problem too.
export function reviewPointProblems(parsed, { atClose = false } = {}, vocabulary = VOCABULARY) {
  const { review } = vocabulary
  const { columns: columnNames, treatments, foreignPostponement } = termsOf(vocabulary)
  const { resumed, formerly } = review.markers
  const problems = []
  const lastOccurrence = new Map()
  const newOccurrences = new Map()
  // Every row with an id and its section: what `(repris)`, `(ex-…)` and `requalifié (…)` refer to.
  // « Above » is an earlier section or the same one, « further down » the same section or a later
  // one: within a section the Bloquant table comes first, so row order there means nothing.
  const occurrences = parsed.sections.flatMap((section, sectionIndex) =>
    section.rows.filter((row) => row.id).map((row) => ({ row, sectionIndex })))
  const occursAbove = (id, sectionIndex, except) =>
    occurrences.some((other) => other.row !== except && other.row.id === id && other.sectionIndex <= sectionIndex)
  for (const [sectionIndex, section] of parsed.sections.entries()) {
    const where = (line) => `section « ${section.title} », ligne ${line}`
    // Twice in one section, whatever the marker: the last one would hide the other.
    const inSection = new Map()
    for (const { title, line } of section.nearTables) {
      problems.push(`Titre « ### ${title} » (${where(line)}) : ni « ${review.tables.blocking} » ni « ${review.tables.discuss} », ses points ne sont pas lus. Corriger le titre.`)
    }
    for (const { point, line } of section.strays) {
      problems.push(`${point} (${where(line)}) : point hors d’un tableau « ### ${review.tables.blocking} » ou « ### ${review.tables.discuss} », il n’est pas lu.`)
    }
    for (const row of section.rows) {
      if (!row.id) {
        const hint = row.headerLike ? ` ; si c’est l’en-tête du tableau, il n’est pas reconnu : colonnes attendues ${columnNames.join(', ')}` : ''
        const forms = ['RB1. Intitulé', `RB1 (${resumed}). Intitulé`, `RB2 (${formerly}RD1). Intitulé`].map((form) => `« ${form} »`).join(', ')
        problems.push(`« ${row.point} » (${where(row.line)}) : la cellule ${review.columns.point} n’a aucune des formes admises : ${forms}, ou « ${review.empty} » seul pour un tableau vide${hint}.`)
        continue
      }
      if (row.cellCountMismatch) {
        problems.push(`${row.id} (${where(row.line)}) : nombre de cellules différent de l’en-tête ; un | dans une cellule s’écrit \\|.`)
      }
      const expectedTable = row.id.startsWith('RB') ? review.tables.blocking : review.tables.discuss
      if (row.table !== expectedTable) {
        problems.push(`${row.id} (${where(row.line)}) : rangé dans « ${row.table} », il va dans « ${expectedTable} ».`)
      }
      if (row.marker === resumed && !occursAbove(row.id, sectionIndex, row)) {
        problems.push(`${row.id} (${resumed}) (${where(row.line)}) : aucune occurrence de ${row.id} plus haut ; un nouveau point s’écrit sans « (${resumed}) ».`)
      }
      const formerId = row.marker?.startsWith(formerly) ? row.marker.slice(formerly.length) : null
      if (formerId && !occursAbove(formerId, sectionIndex, row)) {
        problems.push(`${row.id} (${formerly}${formerId}) (${where(row.line)}) : aucune occurrence de ${formerId} plus haut.`)
      }
      lastOccurrence.set(row.id, { ...row, section: section.title, sectionIndex })
      inSection.set(row.id, [...(inSection.get(row.id) ?? []), row.line])
      if (row.marker !== resumed) {
        newOccurrences.set(row.id, [...(newOccurrences.get(row.id) ?? []), { section: section.title, sectionIndex, line: row.line }])
      }
    }
    for (const [id, lines] of inSection) {
      if (lines.length > 1) {
        problems.push(`${id} présent ${lines.length} fois dans la section « ${section.title} » (lignes ${lines.join(', ')}) : un point n’apparaît qu’une fois par revue.`)
      }
    }
  }
  for (const [id, places] of newOccurrences) {
    if (new Set(places.map((place) => place.sectionIndex)).size > 1) {
      const listed = places.map((place) => `section « ${place.section} », ligne ${place.line}`).join(' ; ')
      problems.push(`${id} présenté comme nouveau dans plusieurs sections (${listed}) : un point repris s’écrit « ${id} (${resumed}). … », un nouveau point prend le numéro suivant.`)
    }
  }
  for (const [id, row] of lastOccurrence) {
    const where = `section « ${row.section} », ligne ${row.line}`
    const target = requalifiedTarget(row.treatment, vocabulary)
    if (!isTreatment(row.treatment, vocabulary)) {
      const found = row.treatment.trim() ? `traitement « ${row.treatment.trim()} » non reconnu` : 'pas de traitement'
      problems.push(`${id}. ${row.title} (${where}) : ${found} ; la colonne ${review.columns.treatment} commence par l’un de ces mots : ${treatments.join(', ')}.`)
    } else if (target !== undefined) {
      const takenUp = target && occurrences.some((later) =>
        later.sectionIndex >= row.sectionIndex && later.row.id === target && later.row.marker === `${formerly}${id}`)
      if (!takenUp) {
        problems.push(target
          ? `${id}. ${row.title} (${where}) : requalifié, mais aucun point « ${target} (${formerly}${id}). … » plus loin ; le point disparaîtrait.`
          : `${id}. ${row.title} (${where}) : requalifié sans identifiant ; écrire « ${review.treatments.requalified} (<ID>) » et reprendre le point en « <ID> (${formerly}${id}). … ».`)
      }
    } else if (foreignPostponement?.test(row.treatment.normalize('NFC').trim())) {
      problems.push(`${id}. ${row.title} (${where}) : report écrit avec « ${VOCABULARIES.fr.review.postponedSlice} » ; écrire « ${review.treatments.postponed} (${review.postponedSlice} N) ».`)
    } else if (atClose && isPostponedToSlice(row.treatment, vocabulary)) {
      problems.push(`${id}. ${row.title} (${where}) : reporté à une tranche et jamais repris ; le traiter avant de clore.`)
    }
  }
  return problems
}

// The review pass limit of the configuration file (`configLabel` names it), as
// { maxReviewPasses, maxReviewPassesProblem }: one of them is null. An invalid value never falls back
// to the default.
export function resolveMaxReviewPasses(config, configLabel) {
  const value = config.maxReviewPasses
  if (Number.isInteger(value) && value >= 1) {
    return { maxReviewPasses: value, maxReviewPassesProblem: null }
  }
  return {
    maxReviewPasses: null,
    maxReviewPassesProblem: `Configuration : « maxReviewPasses » vaut ${JSON.stringify(value)} dans ${configLabel} (valeurs admises : un entier d’au moins 1).`,
  }
}

const REVIEW_ID_PREFIXES = ['RB', 'RD', 'SB', 'SD', 'OB', 'OD', 'AB', 'AD']

const REVIEW_ID = new RegExp(`^(?:${REVIEW_ID_PREFIXES.join('|')})\\d+$`)

const REVIEW_IDS_USAGE = 'Usage : atelier review-ids [--json] [--after <ID>[,<ID>…]]'

// The arguments of `atelier review-ids`: { json, after } (`after`: the identifiers given in the
// session and not written yet), or { error } naming what is refused. Nothing is ignored.
export function parseReviewIdsArguments(argumentList) {
  const refuse = (reason) => ({ error: `${reason}\n${REVIEW_IDS_USAGE}` })
  let json = false
  let after = null
  for (let index = 0; index < argumentList.length; index += 1) {
    const argument = argumentList[index]
    if (argument === '--json') {
      if (json) return refuse('--json répété.')
      json = true
    } else if (argument === '--after') {
      if (after) return refuse('--after répété : une seule liste, séparée par des virgules.')
      const value = argumentList[index + 1]
      if (value === undefined || value.startsWith('--')) return refuse('--after sans valeur.')
      after = value.split(',')
      if (after.includes('')) return refuse(`--after « ${value} » : élément vide.`)
      const unknown = after.filter((id) => !REVIEW_ID.test(id))
      if (unknown.length) {
        return refuse(`--after : « ${unknown.join(' », « ')} » n’est pas un identifiant de point (séries ${REVIEW_ID_PREFIXES.join(', ')}, suivies d’un numéro).`)
      }
      index += 1
    } else {
      return refuse(`Argument refusé : « ${argument} ».`)
    }
  }
  return { json, after: after ?? [] }
}

// The next number of each review point prefix and the open review points of a work item, from the
// texts of its review.md, spec.md and decisions.md (null when absent). RB/RD come from the table
// rows of review.md, `ex-` references included, so that a number is never reused; SB/SD/OB/OD/AB/AD,
// which have no file of their own, from any mention in spec.md and decisions.md; `after` adds
// identifiers given but written nowhere yet. A point is open when its last occurrence has no
// recognised treatment; open points are in file order.
export function nextReviewIds({ reviewText, spec, decisions, after = [] }, vocabulary = VOCABULARY) {
  const highest = Object.fromEntries(REVIEW_ID_PREFIXES.map((prefix) => [prefix, 0]))
  const record = (id) => {
    const [, prefix, number] = /^([A-Z]{2})(\d+)$/.exec(id)
    highest[prefix] = Math.max(highest[prefix], Number(number))
  }
  // Every RB/RD on a table row counts, malformed rows, rows under a near-miss title and
  // `requalifié (<ID>)` targets included: a gap costs nothing, a reused number breaks the trace.
  for (const line of visibleLines(reviewText).filter((candidate) => candidate.trim().startsWith('|'))) {
    for (const [id] of line.matchAll(/\b(?:RB|RD)\d+\b/g)) {
      record(id)
    }
  }
  const lastOccurrence = new Map()
  for (const section of parseReviewPoints(reviewText, vocabulary).sections) {
    for (const row of section.rows.filter((candidate) => candidate.id)) {
      lastOccurrence.set(row.id, { ...row, section: section.title })
    }
  }
  for (const [, id] of `${spec ?? ''}\n${decisions ?? ''}`.matchAll(/\b((?:SB|SD|OB|OD|AB|AD)\d+)\b/g)) {
    record(id)
  }
  after.forEach(record)
  const open = [...lastOccurrence.values()]
    .filter((row) => !isTreatment(row.treatment, vocabulary))
    .sort((a, b) => a.line - b.line)
    .map(({ id, title, section }) => ({ id, title, section }))
  return { next: Object.fromEntries(REVIEW_ID_PREFIXES.map((prefix) => [prefix, highest[prefix] + 1])), open }
}
