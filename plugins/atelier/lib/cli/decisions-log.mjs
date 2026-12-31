// Writing decisions.md of a work item: the entries added by the atelier commands.

import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { appendEntry, renderDecisionsLog } from '../adr.mjs'
import { FIXED_NAMES } from '../common.mjs'
import { conductEntry } from '../decisions-entries.mjs'
import { workItemLanguage } from '../language.mjs'
import { readTemplate } from './common.mjs'

// Writes decisions.md of the work item in `directory` (created from the template of its language when
// missing) with what `add` makes of its text; returns its path.
export function writeDecisionsLog(directory, id, data, add) {
  const path = join(directory, FIXED_NAMES.decisions)
  const current = existsSync(path)
    ? readFileSync(path, 'utf8')
    : renderDecisionsLog(readTemplate(FIXED_NAMES.decisions, workItemLanguage(data)), { id, title: data?.title ?? '' })
  writeFileSync(path, add(current))
  return path
}

// Appends the entry of a change made by `set-tdd` or `set-supervision` (see conductEntry).
export function addConductEntry({ directory, id, spec }, entry, vocabulary) {
  writeDecisionsLog(directory, id, spec.data, (text) => appendEntry(text, conductEntry(entry, vocabulary)))
}
