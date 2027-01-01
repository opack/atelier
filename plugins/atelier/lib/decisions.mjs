// The dossier of decisions of a work item (`atelier decisions`): what the AI decided in the user's
// place, read in review.md and decisions.md, with the commit that wrote each decision, and its text.
// Pure functions: the disk and git are read by cli/decisions.mjs.

import { FIXED_NAMES, unclosedBlockProblems } from './common.mjs'
import { CATEGORY, journalRecords, rawLines, treatmentProblems, unmarkedProblem } from './decisions-entries.mjs'
import { uncitedProofRecords } from './decisions-proofs.mjs'
import { parseReviewPoints } from './review-points.mjs'
import { VOCABULARY } from './vocabulary.mjs'

const HEADINGS = {
  [CATEGORY.blocking]: 'Points bloquants réglés autrement que par une correction',
  [CATEGORY.frozenTests]: 'Assertions figées modifiées ou retirées',
  [CATEGORY.slices]: 'Tranches sans TDD qui modifient du code',
  [CATEGORY.other]: 'Autres décisions',
}

// ---------- Points of review.md ----------

// Only the last occurrence of a point counts; a row without a readable id cannot be followed, so it
// is always shown, as is what would hide points from the reading.
function reviewRecords(text, vocabulary = VOCABULARY) {
  const { columns, tables } = vocabulary.review
  const rows = []
  const last = new Map()
  const unread = []
  const tableCategory = (blocking) => (blocking ? CATEGORY.blocking : CATEGORY.other)
  for (const section of parseReviewPoints(text ?? '', vocabulary).sections) {
    for (const row of section.rows) {
      if (row.id) {
        last.set(row.id, row)
      } else {
        rows.push(row)
      }
    }
    for (const { title, line } of section.nearTables) {
      // Which table an unreadable title meant is unknown: it is shown with the blocking points.
      unread.push({ category: CATEGORY.blocking, reference: title, reason: section.title, problems: ['titre de tableau illisible : ses points ne sont pas lus'], lines: [line] })
    }
    for (const { point, line } of section.strays) {
      unread.push({ category: tableCategory(point.startsWith('RB')), reference: point, reason: section.title, problems: ['point illisible : hors des tableaux de la revue'], lines: [line] })
    }
  }
  const records = [...rows, ...last.values()].sort((a, b) => a.line - b.line).flatMap((row) => {
    const treatment = treatmentProblems(row.treatment, vocabulary)
    if (row.id && !treatment) {
      return []
    }
    const problems = row.id ? treatment : [`point illisible : la cellule ${columns.point} n’a pas la forme « RB1. Titre »`, ...(treatment ?? [])]
    return [{
      category: tableCategory(row.table === tables.blocking),
      reference: row.id ?? row.point,
      reason: row.id ? `${row.title} : ${row.treatment}` : row.treatment,
      problems,
      lines: [row.line],
    }]
  })
  return [...records, ...unread]
}

// A title or a reference, without the optional space before its colons.
const unspaced = (text) => text.normalize('NFC').replace(/\s*:/g, ':')

// Ids of the points of review.md that contest the entry `reference`, in order, each once. The
// reference may hold « : » itself: the title is matched from it, not split.
function contestsOf(reviewText, vocabulary = VOCABULARY) {
  const rows = parseReviewPoints(reviewText ?? '', vocabulary).sections.flatMap((section) => section.rows.filter((row) => row.id))
  return (reference) => {
    const head = unspaced(`${vocabulary.review.contestation} ${reference}:`)
    return [...new Set(rows.filter(({ title }) => unspaced(title).startsWith(head)).map((row) => row.id))]
  }
}

// ---------- Dossier ----------

// An HTML comment or a code block never closed hides what may be decisions. In plan.md, it makes the
// plan unreadable, which is refused before any dossier.
function hiddenRecords(name, text) {
  const problems = unclosedBlockProblems(text ?? '', `la fin de ${name}`)
  const last = rawLines(text).findLastIndex((line) => line.trim()) + 1
  return problems.length ? [{ category: CATEGORY.blocking, reference: name, reason: '', problems, lines: [last] }] : []
}

// The decisions of a work item, in the order of the dossier, and the count of the unmarked entries of
// decisions.md since the signature. Each record has the `file` and `lines` that hold it, `forUser`
// (see isToPresent) and the points that contest it (`contestedBy`).
// Texts are null for an absent document; `signedDecisionsText` is decisions.md at the signature;
// `frozenTests` and `slices` are the records of the lost test lines and of the slices without TDD
// (see reopeningRecords and sliceRecords); `proofs`, the one-off proofs (see oneOffProofs).
export function decisionRecords({ reviewText, decisionsText, signedDecisionsText, frozenTests, slices, proofs }, vocabulary = VOCABULARY) {
  const journal = journalRecords(decisionsText, signedDecisionsText, vocabulary)
  const unmarked = unmarkedProblem(vocabulary)
  // A record whose only fault is to lack the marker is taken for a decision of the user.
  const onlyLacksMarker = ({ problems }) => problems.length === 1 && problems[0] === unmarked
  const of = (file, records) => records.map((record) => ({ ...record, file, forUser: !onlyLacksMarker(record) }))
  const records = [
    ...of(FIXED_NAMES.review, [...hiddenRecords(FIXED_NAMES.review, reviewText), ...reviewRecords(reviewText, vocabulary)]),
    ...of(FIXED_NAMES.decisions, [...hiddenRecords(FIXED_NAMES.decisions, decisionsText), ...journal.records]),
    ...frozenTests,
    ...slices,
    ...of(proofs.file, uncitedProofRecords(proofs, decisionsText, vocabulary)),
  ]
  const contestedBy = contestsOf(reviewText, vocabulary)
  return {
    records: records.sort((a, b) => a.category - b.category).map((record) => ({ ...record, contestedBy: contestedBy(record.reference) })),
    unmarkedCount: journal.unmarkedCount,
  }
}

// Whether the user is shown the dossier at the review that ends the work item, supervised at `level`. Slices
// without TDD and lost test lines alone do not require it, unless the changed code of such a slice is
// unknown.
export const isToPresent = (level, records) => level === 'minimal' || records.some(({ forUser }) => forUser)

// ---------- Commits ----------

// Commit of each line of `git blame --porcelain`, in order; null for a line not committed.
export function parseBlame(output) {
  const commits = []
  for (const line of output.split('\n')) {
    const header = /^([0-9a-f]{40,64}) \d+ (\d+)/.exec(line)
    if (header) {
      commits[Number(header[2]) - 1] = /^0+$/.test(header[1]) ? null : header[1]
    }
  }
  return commits
}

// The entry shown for a record. `commits`: the commit of each line of its file (empty when the file
// is in no commit); `rank`: position of a commit in the history, the most recent first. The decision
// is in its present form since the most recent commit among its lines. No line holds it any more for
// a slice removed from the plan: no commit to give, and nothing left to commit. `shallow`: the
// commits where the history of a shallow clone stops, to which git gives every older line.
export function datedEntry({ category, reference, reason, problems, lines, contestedBy }, commits, rank, shallow) {
  const dated = (commit, ...more) => ({ category, reference, reason, commit, problems: [...problems, ...more], contestedBy })
  if (!lines.length) {
    return dated(null)
  }
  const found = lines.map((line) => commits[line - 1] ?? null)
  if (found.includes(null)) {
    return dated(null, 'décision pas encore commitée')
  }
  const commit = found.reduce((latest, other) => (rank.get(other) < rank.get(latest) ? other : latest))
  return shallow.has(commit) ? dated(null, 'commit inconnu : écrit avant la limite du clone superficiel') : dated(commit)
}

// ---------- Shallow clone ----------

// Warning of a dossier read from a history cut short, undefined when it is complete. Without the common
// ancestor of a merge of the default branch, git gives to the work item what that branch changed.
// `companion`: the documents and the code live in two repositories, and the warning names those that
// are shallow.
export function shallowWarning({ companion, projectShallow, companionShallow }) {
  const names = [projectShallow && 'le projet', companionShallow && 'le dépôt compagnon'].filter(Boolean)
  if (!names.length) {
    return undefined
  }
  const where = companion ? ` dans ${names.join(' et dans ')}` : ''
  return `clone superficiel${where}, historique tronqué : des fichiers cités peuvent venir d’une fusion et non du chantier, et des pertes peuvent manquer. Lance « git fetch --unshallow »${where}, puis relance la commande.`
}

// ---------- Text ----------

export function decisionsReport(id, { warning, entries, unmarkedCount, signatureInHistory }) {
  const text = [entries.length ? `Dossier de décisions de ${id}` : `Dossier de décisions de ${id} : vide.`]
  if (warning) {
    text.push('', `Avertissement : ${warning}`)
  }
  let category = null
  for (const entry of entries) {
    if (entry.category !== category) {
      category = entry.category
      text.push('', `${HEADINGS[category]} :`)
    }
    text.push(`- ${entry.reference} (${entry.commit ? entry.commit.slice(0, 7) : 'sans commit'})`)
    text.push(...entry.reason.split('\n').filter(Boolean).map((line) => `  ${line}`))
    text.push(...entry.problems.map((problem) => `  Défaut : ${problem}`))
    if (entry.contestedBy.length) {
      text.push(`  contestée, voir ${entry.contestedBy.join(', ')}`)
    }
  }
  // Without the signature in the history, the entries written before it cannot be told apart.
  const counted = signatureInHistory
    ? `sans marqueur depuis la signature : ${unmarkedCount}`
    : `sans marqueur, toutes comptées (signature antérieure à la limite du clone superficiel) : ${unmarkedCount}`
  text.push('', `Entrées de ${FIXED_NAMES.decisions} ${counted}, accord humain présumé.`)
  return text.join('\n')
}
