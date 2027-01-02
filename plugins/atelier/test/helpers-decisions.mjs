// Shared by the tests of `atelier decisions` (FEAT-82): a work item on its branch, its signature and
// its documents committed on fixed days (see commitOnDay), and the reading of the command.
//
// Contract of `atelier decisions [--json]`, read only, exit code 0 (an empty file of decisions included):
//   { entries: [{ category, reference, reason, commit, problems }], unmarkedCount }
// `category`: 1 blocking points settled otherwise than by a fix, 4 the other decisions of the AI (2 and
//   3, frozen assertions and slices without TDD, are not read by these tests).
//   The contract of categories 2 and 3 heads decisions-frozen-tests.test.mjs and decisions-slices.test.mjs.
//   A point of review.md takes the category of its table: 1 under « Bloquant », 4 under « À discuter ».
//   An RB out of these tables is of category 1; a table title close to one of these two is always shown in
//   category 1, whichever it meant.
// `reference`: the id of a point (`RB2`, `OB3`), or the raw text of its cell when it is not of the form
//   `RB1. Titre`; `AAAA-MM-JJ : title` for an entry of decisions.md, or its raw title (without `## `)
//   when it holds `(Claude)` out of the form `## AAAA-MM-JJ (Claude) : titre`.
//   For what would hide points or entries: the text of a table title close to « Bloquant »; the name of the
//   file (`review.md`, `decisions.md`) whose HTML comment is not closed.
// `reason`: text holding the reason given in the document.
// `commit`: full hash of the commit that wrote the decision in its present form, null when not committed.
//   Also null for a slice no longer in the plan (category 3).
// `problems`: what the reader must know of an entry that cannot be read or attributed, [] when none.
//   Wordings read by the tests: « non marqué Claude », « pas encore commitée », « traitement » (missing or
//   unreadable treatment of a point: RB, RD or OB), « illisible » (point of review.md not of the form
//   `RB1. Titre`), « titre » (title of decisions.md holding `(Claude)` out of its form).
//   Also « non refermé » (HTML comment without its end).
// `unmarkedCount`: `## ` titles of decisions.md without `(Claude)`, whatever their form, written since the
//   signature. A title holding `(Claude)` is an entry of category 4 instead, whenever it was written.
//   `(Claude, tranche 2)` in a title is read as `(Claude)` out of its form; `(Claude Code 2.1.3)` is not a marker.
// `toPresent`: whether the dossier is to be shown to the user, see decisions.test.mjs.
// Each entry also has `contestedBy`: see decisions-contested.test.mjs. In a shallow clone: see decisions-shallow.test.mjs.
// Without `--json`, the same as text, with short hashes.

import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path, { join } from 'node:path'
import { atelierRun, commitOnDay, git, headOf, makeRepository, pointTo, reviewTextOf, slicesSection, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'

const ID = 'FEAT-20'

// Writes documents of the work item, without committing them.
function writeDocuments(directory, documents) {
  for (const [name, content] of Object.entries(documents)) {
    const filePath = join(workItemDirectoryOf(directory, ID), name)
    mkdirSync(path.dirname(filePath), { recursive: true })
    writeFileSync(filePath, content)
  }
}

// Same, committed on `day` of January 2026; returns the commit.
function commitDocuments(directory, day, documents) {
  writeDocuments(directory, documents)
  commitOnDay(directory, day, `docs(work-items): [${ID}] day ${day}`)
  return headOf(directory)
}

// Work item with a single slice in TDD, on its branch: draft committed on day 1 with `drafted` documents, signed on
// day 2 (`signed: false` leaves the draft).
function decisionsRepository({ drafted = {}, signed = true } = {}) {
  const directory = makeRepository('main')
  git(directory, 'switch', '-q', '-c', `feat/${ID}-x`)
  writeWorkItem(directory, { id: ID, status: 'draft', files: drafted })
  pointTo(directory, ID)
  commitOnDay(directory, 1)
  if (signed) {
    const specPath = join(workItemDirectoryOf(directory, ID), 'spec.md')
    const text = readFileSync(specPath, 'utf8')
    writeFileSync(specPath, text.replace('status: draft', 'status: signed\nsigned_by: Test\nsigned_at: 2026-01-02'))
    commitOnDay(directory, 2)
  }
  return directory
}

// The TDD of a slice given to `planOfSlices`: followed, or not, with the reason the plan gives.
const inTdd = { tdd: 'yes' }
const withoutTdd = (reason) => ({ tdd: 'no', reason })

// A plan.md in `language` whose slices, all covering AC-1, are `slices` (see slicesSection), in order.
function planOfSlices(slices, { language } = {}) {
  return `# Plan : ${ID}\n\n${slicesSection(slices.map((slice) => ({ criteria: ['AC-1'], ...slice })), { language })}`
}

// A review.md with one section per item of `reviews`: { blocking, discuss }, rows `[point, treatment]`.
function reviewOf(...reviews) {
  const rows = (points = []) => points.map(([point, treatment]) => [point, '`src/a.mjs`', treatment])
  return reviewTextOf(reviews.map(({ blocking, discuss }, index) => ({
    title: `Revue ${index + 1} : chantier : 2026-01-10`, blocking: rows(blocking), discuss: rows(discuss),
  })))
}

// A decisions.md with the comment of the template, whose example is not an entry.
function journalOf(...entries) {
  const comment = '<!-- Une entrée par décision.\n\n## 2026-01-01 (Claude) : exemple du modèle\n- Écarté : option, parce que raison\n\n## 2026-01-01 : autre exemple\n-->'
  return `# Décisions : ${ID} Essai\n\n${comment}\n\n${entries.join('\n')}`
}

// An entry of decisions.md; `marker: true` for a decision of the AI.
function journalEntry(title, lines, { date = '2026-01-05', marker = false } = {}) {
  return `## ${date}${marker ? ' (Claude)' : ''} : ${title}\n${lines.map((line) => `- ${line}\n`).join('')}`
}

// `atelier decisions --json`, parsed, exit code 0 checked.
function decisionsOf(directory) {
  const run = atelierRun(directory, 'decisions', '--json')
  assert.equal(run.status, 0, run.output)
  return JSON.parse(run.stdout)
}

// The references of a category, sorted: the order inside a category is free.
function referencesOf({ entries }, category) {
  return entries.filter((entry) => entry.category === category).map((entry) => entry.reference).sort()
}

// The only entry with this reference.
function entryOf({ entries }, reference) {
  const found = entries.filter((entry) => entry.reference === reference)
  assert.equal(found.length, 1, `${reference} : ${found.length} entrée(s) dans ${JSON.stringify(entries, null, 2)}`)
  return found[0]
}

export { commitDocuments, decisionsOf, decisionsRepository, entryOf, inTdd, journalEntry, journalOf, planOfSlices, referencesOf, reviewOf, withoutTdd, writeDocuments }
