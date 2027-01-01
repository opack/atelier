// Listing of the work items: the arguments, the selection (filters), the sort, the step of each
// one (computed from the shown version alone) and the output of the list.
// Pure functions: no access to the disk, git or the environment.

import { WORK_ITEM_TYPES, specStatus } from './common.mjs'
import { isKnownField } from './spec-fields.mjs'
import { compareWorkItemIds } from './identifiers.mjs'
import { normalize } from './overview-rows-script.mjs'
import { CLOSED_STATUSES, parseRelations } from './relations.mjs'
import { needsPlan, sliceLabel, sliceState, WORK_ITEM_REVIEW } from './slices.mjs'
import { testDrivenPhase } from './tdd.mjs'

// Re-exported because the frozen tests of slice 1 import it from here; defined in
// work-item-facts.mjs, shared with the index.
export { versionFacts } from './work-item-facts.mjs'

// ---------- Step ----------

// Labels of the steps of a work item not started (single source, also used by the ready report).
export const NOT_STARTED_LABELS = { draft: 'brouillon', plan: 'à planifier' }

// The step of every version, as Map id -> { step, stepLabel }. `versions` are { id, ...facts }
// of all the known work items: the children of an EPIC are searched among them.
export function workItemSteps(versions) {
  const steps = new Map()
  for (const version of versions) {
    steps.set(version.id, stepOf(version, versions))
  }
  return steps
}

// First case of the table that applies (same order as nextStep).
function stepOf(version, versions) {
  const { data, files } = version
  const status = data.status ?? 'draft'
  const type = (data.type ?? '').toUpperCase()
  if (version.unreadable) {
    const { key, value } = version.unreadable
    const cause = isKnownField(key) ? `${key} : ${JSON.stringify(value)}` : `clé inconnue : ${key}`
    return { step: 'unreadable', stepLabel: `illisible (${cause})` }
  }
  if (status === 'abandoned') {
    return { step: 'abandoned', stepLabel: 'abandonné' }
  }
  if (status === 'done') {
    return { step: 'done', stepLabel: 'clos' }
  }
  if (status !== 'signed') {
    return { step: 'draft', stepLabel: NOT_STARTED_LABELS.draft }
  }
  const facts = { sliceCount: version.sliceCount, refreezing: version.refreezing }
  const workItem = { id: version.id, spec: { data }, files, facts }
  if (needsPlan(workItem)) {
    return { step: 'plan', stepLabel: NOT_STARTED_LABELS.plan }
  }
  // Only an accepted plan stops a work item: before, it is still to be written.
  if (version.planUnreadable) {
    return { step: 'plan-unreadable', stepLabel: 'plan illisible' }
  }
  if (type === 'EPIC') {
    return epicStep(version, versions)
  }
  const { model, slice, sliceCount } = sliceState(workItem)
  const prefix = model === 'sliced' && slice !== WORK_ITEM_REVIEW ? `${sliceLabel(slice, sliceCount)} : ` : ''
  if (testDrivenPhase(workItem) === 'writing-tests') {
    return { step: 'tests', stepLabel: `${prefix}tests d’abord` }
  }
  if (slice === WORK_ITEM_REVIEW && !data.reviewed_commit) {
    return { step: 'work-item-review', stepLabel: 'revue du chantier' }
  }
  if (data.reviewed_commit) {
    return { step: 'reviewed', stepLabel: `${prefix}revue enregistrée` }
  }
  return { step: 'build', stepLabel: `${prefix}implémentation` }
}

// Step of a signed EPIC with a plan, from its children: the versions whose `rel_parent` is its
// identifier, read as the relations read it (parseRelations: case ignored, several values).
function epicStep(version, versions) {
  const id = version.id.toUpperCase()
  const children = versions.filter((other) => other.id !== version.id && parseRelations(other.data).parent.includes(id))
  const open = children.filter((child) => !CLOSED_STATUSES.includes(child.data.status))
  if (!children.length) {
    return { step: 'epic-children', stepLabel: 'aucun enfant' }
  }
  if (open.length) {
    return { step: 'epic-children', stepLabel: `${open.length} enfant(s) ouvert(s)` }
  }
  if (children.some((child) => child.data.status === 'done')) {
    return { step: 'epic-close', stepLabel: 'enfants clos : à clôturer' }
  }
  return { step: 'epic-abandon', stepLabel: 'enfants tous abandonnés : à abandonner' }
}

// ---------- Arguments ----------

const LIST_STATUSES = ['draft', 'signed', 'done', 'abandoned']
const LIST_SORTS = ['id', 'status', 'type']
const VALUE_OPTIONS = ['--status', '--type', '--parent', '--sort']
const FLAG_OPTIONS = ['--all', '--json', '--ready', '--problems']
const USAGE = 'Usage : atelier list [texte…] [--status <s,…>] [--type <T,…>] [--parent <ID>] [--all] [--sort id|status|type] [--json]\n        atelier list --ready [--json]\n        atelier list --problems [--json]'

function refused(message) {
  return { error: `${message}\n${USAGE}` }
}

function listValues(text) {
  return text.split(',').map((value) => value.trim()).filter(Boolean)
}

function unknownValues(option, values, admitted) {
  const unknown = values.filter((value) => !admitted.includes(value))
  return unknown.length
    ? refused(`Valeur inconnue pour ${option} : ${unknown.join(', ')}. Valeurs admises : ${admitted.join(', ')}.`)
    : null
}

// Parses the arguments of `atelier list` into { words, statuses, types, parent, all, sort, json, ready, problems },
// or { error } (French message naming the faulty argument and, for a value, the admitted ones).
export function parseListArguments(argumentList) {
  const seen = new Set()
  const values = {}
  const words = []
  for (let index = 0; index < argumentList.length; index++) {
    const argument = argumentList[index]
    if (!argument.startsWith('--')) {
      words.push(...argument.split(/\s+/).filter(Boolean))
      continue
    }
    if (![...VALUE_OPTIONS, ...FLAG_OPTIONS].includes(argument)) {
      return refused(`Option inconnue : ${argument}.`)
    }
    if (seen.has(argument)) {
      return refused(`Option répétée : ${argument}.`)
    }
    seen.add(argument)
    if (VALUE_OPTIONS.includes(argument)) {
      const value = argumentList[index + 1]
      if (value === undefined || value.startsWith('--') || !listValues(value).length) {
        return refused(`L’option ${argument} attend une valeur.`)
      }
      values[argument] = value
      index++
    }
  }
  if (seen.has('--problems')) {
    const conflict = words.length ? `« ${words[0]} »` : [...seen].find((option) => option !== '--problems' && option !== '--json')
    if (conflict) {
      return refused(`--problems ne se combine qu’avec --json : ${conflict} est refusé.`)
    }
  }
  if (seen.has('--ready')) {
    const conflict = words.length ? `« ${words[0]} »` : [...seen].find((option) => option !== '--ready' && option !== '--json')
    if (conflict) {
      return refused(`--ready ne se combine qu’avec --json : ${conflict} est refusé.`)
    }
  }
  const statuses = listValues(values['--status'] ?? '').map((value) => value.toLowerCase())
  const types = listValues(values['--type'] ?? '').map((value) => value.toUpperCase())
  const sort = values['--sort'] ?? 'id'
  const parent = values['--parent']?.trim().toUpperCase() ?? null
  const problem = unknownValues('--status', statuses, LIST_STATUSES)
    ?? unknownValues('--type', types, WORK_ITEM_TYPES)
    ?? unknownValues('--sort', [sort], LIST_SORTS)
  if (problem) {
    return problem
  }
  return { words, statuses, types, parent, all: seen.has('--all'), sort, json: seen.has('--json'), ready: seen.has('--ready'), problems: seen.has('--problems') }
}

// ---------- Selection and sort ----------

// Type of a work item: its header in upper case when it is a known type, else the prefix of its identifier.
function workItemType(id, data) {
  const declared = (data?.type || '').toUpperCase()
  return WORK_ITEM_TYPES.includes(declared) ? declared : id.split('-')[0].toUpperCase()
}

// Header of the shown version: type normalized (workItemType), absent status read as draft.
export function shownHeader(id, data) {
  return { ...data, type: workItemType(id, data), status: specStatus({ data }) }
}

// Entries { id, type, title, status, parent, ... } of the known work items, from `{ id, data }`
// where `data` is a header already passed through shownHeader.
export function listEntry({ id, data }) {
  return {
    id,
    type: data.type,
    title: data.title ?? '',
    status: data.status,
    parent: parseRelations(data).parent,
  }
}

function matches(entry, { words, statuses, types, parent }, openOnly) {
  if (statuses.length ? !statuses.includes(entry.status) : openOnly && CLOSED_STATUSES.includes(entry.status)) {
    return false
  }
  if (types.length && !types.includes(entry.type)) {
    return false
  }
  if (parent && !entry.parent.includes(parent)) {
    return false
  }
  const haystack = normalize(`${entry.id} ${entry.title}`)
  return words.every((word) => haystack.includes(normalize(word)))
}

// Comparator of entries { id }: by number, then by identifier.
export const byNumber = (a, b) => compareWorkItemIds(a.id, b.id)

function compare(sort) {
  const rank = (entry) => (sort === 'status' ? LIST_STATUSES.indexOf(entry.status) : WORK_ITEM_TYPES.indexOf(entry.type))
  return (a, b) => (sort === 'id' ? 0 : rank(a) - rank(b)) || byNumber(a, b)
}

// Selected entries, sorted, and whether the default « open » filter dropped closed work items that
// would otherwise match (`hiddenClosed`).
export function selectWorkItems(entries, options) {
  const openOnly = !options.all
  const selected = entries.filter((entry) => matches(entry, options, openOnly)).sort(compare(options.sort))
  const hiddenClosed = openOnly && !options.statuses.length && entries.some((entry) => matches(entry, options, false) && CLOSED_STATUSES.includes(entry.status))
  return { selected, hiddenClosed }
}

// ---------- Output ----------

// JSON object of a listed work item; `location` is null for the current tree, `path` absolute.
export function listItem(entry, { step, stepLabel }, { location = null, path = null, unreadable = null } = {}) {
  return {
    id: entry.id,
    type: entry.type,
    title: entry.title,
    status: entry.status,
    step,
    stepLabel,
    ...(unreadable && { unreadable }),
    location,
    path,
    parent: entry.parent.join(', ') || null,
  }
}

// One line per work item, columns aligned; or the empty-list message.
export function formatList(items, { hiddenClosed = false } = {}) {
  if (!items.length) {
    return `Aucun chantier ne correspond${hiddenClosed ? ' (les chantiers clos sont masqués : ajoute --all)' : ''}.`
  }
  const rows = items.map((item) => [item.id, item.type, item.title, item.status, item.stepLabel, item.location ?? 'ici', item.parent ? `parent ${item.parent}` : ''])
  const widths = rows[0].map((_, column) => Math.max(...rows.map((row) => row[column].length)))
  return rows.map((row) => row.map((cell, column) => cell.padEnd(widths[column])).join('  ').trimEnd()).join('\n')
}
