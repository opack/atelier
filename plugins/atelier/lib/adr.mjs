// ADRs: file names, numbering, header reading and rendering of a new one. Pure functions: the
// disk and git are read by cli/adr.mjs. The old `Statut` line of the first ADRs is never read.

import { FIXED_NAMES } from './common.mjs'

const ADR_FILE_NAME = /^\d{4}-[a-z0-9]+(-[a-z0-9]+)*\.md$/
const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const HEADER_LINE = /^# (\d{4})\. (.+?)\s*$/

export function isAdrFileName(name) {
  return ADR_FILE_NAME.test(name)
}

export function isValidAdrSlug(slug) {
  return SLUG.test(slug)
}

// Number and title read from the `# NNNN. Title` first line, or null.
export function parseAdrHeader(text) {
  const match = HEADER_LINE.exec(text.split('\n', 1)[0].replace(/\r$/, ''))
  return match ? { number: match[1], title: match[2] } : null
}

// Whether a project-relative posix path is an ADR file: under the ADR folder (any depth), or under
// the adr folder of a work item (any depth).
export function isAdrPath(path, config) {
  const name = path.slice(path.lastIndexOf('/') + 1)
  if (!isAdrFileName(name)) {
    return false
  }
  if (path.startsWith(`${config.adrDir}/`)) {
    return true
  }
  const prefix = `${config.workItemsDir}/`
  if (!path.startsWith(prefix)) {
    return false
  }
  const [workItem, folder, ...rest] = path.slice(prefix.length).split('/')
  return Boolean(workItem) && folder === FIXED_NAMES.adr && rest.length > 0
}

// Next ADR number (four digits): the highest of the ADR files among `paths`, plus one.
export function nextAdrNumber(paths, config) {
  const highest = Math.max(0, ...paths.filter((path) => isAdrPath(path, config)).map((path) => Number(path.slice(path.lastIndexOf('/') + 1, path.lastIndexOf('/') + 5))))
  return String(highest + 1).padStart(4, '0')
}

// Text of a new ADR from the template.
export function renderAdr(template, { number, title, workItemId }) {
  const values = { NUMBER: number, TITLE: title, ID: workItemId }
  return template.replace(/\{\{(NUMBER|TITLE|ID)\}\}/g, (_, key) => values[key])
}

// Entries { number, title, path } by increasing number.
export function sortAdrs(entries) {
  return [...entries].sort((a, b) => a.number.localeCompare(b.number) || a.path.localeCompare(b.path))
}

export function formatAdrList(entries) {
  return entries.map(({ number, title, path }) => `${number}  ${title}  (${path})`).join('\n')
}
