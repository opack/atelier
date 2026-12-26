// Work item identifiers: reading them in a text, a commit subject, a branch or a directory name, and
// choosing the next one. Pure functions: no access to the disk, git or the environment.

import { WORK_ITEM_TYPES } from './common.mjs'

const ANY_TYPE = WORK_ITEM_TYPES.join('|')
const ID_IN_TEXT_PATTERN = new RegExp(`\\b(${ANY_TYPE})-(\\d+)\\b`, 'i')
const ID_OPENING_A_NAME_PATTERN = new RegExp(`^(${ANY_TYPE})-(\\d+)(?:-|$)`, 'i')

// Identifier of a pattern match whose groups are the prefix and the number (`feat`, `12` → FEAT-12).
function identifierOf([, prefix, number]) {
  return `${prefix.toUpperCase()}-${number}`
}

export function workItemIdFromText(text) {
  const match = text?.match(ID_IN_TEXT_PATTERN)
  return match ? identifierOf(match) : null
}

// Work item identifier at the start of a work item directory name (`FEAT-12-budget` → FEAT-12).
export function workItemIdFromDirectoryName(name) {
  const match = name.match(ID_OPENING_A_NAME_PATTERN)
  return match ? identifierOf(match) : null
}

// Number of a work item identifier (`FEAT-12` → 12), null when `id` has no identifier form.
export function workItemNumber(id) {
  const match = id?.match(/^[A-Za-z]+-(\d+)$/)
  return match ? Number(match[1]) : null
}

// Comparator of work item identifiers: by number, then by identifier; an identifier without a
// number comes after the others (and those are ordered by identifier).
export function compareWorkItemIds(a, b) {
  const numberA = workItemNumber(a)
  const numberB = workItemNumber(b)
  if (numberA === numberB) {
    return a.localeCompare(b)
  }
  if (numberA === null) {
    return 1
  }
  if (numberB === null) {
    return -1
  }
  return numberA - numberB
}

// The counter is shared by all types: the next number follows the highest one ever used,
// whatever its prefix (including legacy prefixes such as FEA or BUG found in commit messages).
export function highestWorkItemNumber(names) {
  let highest = 0
  for (const name of names) {
    for (const match of name.matchAll(/\b[A-Z]{2,6}-(\d+)\b/g)) {
      highest = Math.max(highest, Number(match[1]))
    }
  }
  return highest
}

// Identifiers a commit subject carries: only bracketed ones (`[FEAT-7]`, `[TEC-15 AC-3]`), so that
// prose tokens such as AC-13, UTF-8 or ISO-8601 never move the counter.
export function commitSubjectIdentifiers(subject) {
  return [...subject.matchAll(/\[([A-Z]{2,6})-(\d+)\b/gi)].map(identifierOf)
}

// Identifiers a branch name carries: only one opening a segment and followed by `-` or the end
// (`fix/BUG-421-x`, `feature/JIRA-123`), so that bot branches such as `renovate/node-20.x` don't count.
export function branchNameIdentifiers(name) {
  return [...name.matchAll(/(?:^|\/)([A-Z]{2,6})-(\d+)(?=-|$)/gi)].map(identifierOf)
}

export function nextWorkItemId(type, usedNames) {
  const normalizedType = type.toUpperCase()
  if (!WORK_ITEM_TYPES.includes(normalizedType)) {
    throw new Error(`Type inconnu : ${type}. Types possibles : ${WORK_ITEM_TYPES.join(', ')}`)
  }
  return `${normalizedType}-${highestWorkItemNumber(usedNames) + 1}`
}
