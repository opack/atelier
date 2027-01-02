// The lines of frozen tests changed or removed, second category of the dossier of decisions: the
// reopenings of the spec and the records of what was lost outside a slice without TDD (see
// decisions-slices.mjs for those). Pure functions: git is read by cli/decisions.mjs.

import { FIXED_NAMES, visibleLines } from './common.mjs'
import { CATEGORY } from './decisions-entries.mjs'
import { ENTRY_START_OPTIONAL_DASH, parseAmendments } from './spec.mjs'
import { leftFreezeOf } from './tdd.mjs'
import { VOCABULARY } from './vocabulary.mjs'

// The part of a reason naming the test files that lost a line, as { file, unattached? }, with the
// lines lost beside a removed one-off proof without belonging to it (see lostBesideProofs).
export const lostFilesReason = (lost) => [
  `fichiers : ${lost.map(({ file }) => file).join(', ')}`,
  ...lost.filter(({ unattached }) => unattached).flatMap(({ unattached: { proofs, lines } }) => [
    `retiré avec la preuve ${proofs.join(', ')}, non rattaché :`,
    ...lines.map((line) => line.trim()),
  ]),
].join('\n')

// The reopenings of a spec, in order: the freeze it left (`leftFreeze`, hash as written), the one of
// the next « tests regelés » (`refrozen`, null while pending), whether the AI marked it, its text
// and the `lines` (from 1) that hold it.
export function reopeningsOf(specText, vocabulary = VOCABULARY) {
  const { reopened, refrozen, aiMarker } = vocabulary.amendmentEntries
  const lines = visibleLines(specText ?? '').map((line) => line.trimEnd())
  const reopenings = []
  let cursor = 0
  for (const entry of parseAmendments(specText ?? '', vocabulary).entries) {
    const label = entry.replace(ENTRY_START_OPTIONAL_DASH, '')
    const written = entry.split('\n')
    if (label.startsWith(reopened)) {
      const found = leftFreezeOf(vocabulary).exec(label)
      const after = found ? label.slice(found.index + found[0].length) : ''
      const index = lines.indexOf(written[0], cursor)
      cursor = index + 1
      reopenings.push({
        leftFreeze: found?.[1].trim() ?? '',
        refrozen: null,
        marked: after.startsWith(`) (${aiMarker})`),
        text: entry.replace(/^- /, ''),
        lines: index < 0 ? [] : written.map((_, offset) => index + 1 + offset),
      })
    } else if (label.startsWith(refrozen) && reopenings.length) {
      reopenings.at(-1).refrozen ??= label.slice(refrozen.length).replace(/^\s*:/, '').trim()
    }
  }
  return reopenings
}

const record = (reference, reason, problems, lines) => ({ category: CATEGORY.frozenTests, reference, reason, problems, file: FIXED_NAMES.spec, lines })

// The records of the reopenings (see reopeningsOf), each with the test files that lost a line
// (`lost`), or `unknown` when one of its commits is not in the history: it is then always shown.
export function reopeningRecords(reopenings, vocabulary = VOCABULARY) {
  const { leftFreeze: freezeLabel, aiMarker } = vocabulary.amendmentEntries
  return reopenings.filter(({ lost, unknown }) => unknown || lost.length).map(({ leftFreeze, marked, text, lines, lost, unknown }) => {
    const problems = marked ? [] : [`réouverture sans marqueur « (${aiMarker}) » : décision de l’utilisateur ou marqueur oublié`]
    if (unknown) {
      problems.push('commit de la réouverture ou du regel introuvable, lignes de test perdues inconnues')
    }
    const reason = unknown ? text : `${text}\n${lostFilesReason(lost)}`
    return { ...record(`${freezeLabel} : ${leftFreeze}`, reason, problems, lines), forUser: marked || unknown }
  })
}

// The record of the test files that lost a line during the review of the work item, outside any
// reopening: no line of a document holds it, so it has no commit.
export function workItemReviewRecords(lost, vocabulary = VOCABULARY) {
  const { heading, ofWorkItem } = vocabulary.review
  return lost.length ? [record(`${heading.toLowerCase()} ${ofWorkItem}`, lostFilesReason(lost), [], [])] : []
}
