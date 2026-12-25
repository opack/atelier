// Model of the overview (`atelier overview --json`, contract in types/overview.d.ts, ADR 0024): the
// work items, their relations, the ready section, the open follow-ups (judged in the reference
// branch), the inconsistencies and the history, as data in codes (no displayed text).
// Pure functions: no access to the disk, git or the environment.

import { followUpJson, openFollowUps } from './follow-ups.mjs'
import { historySection } from './history.mjs'
import { workItemVocabulary } from './language.mjs'
import { byNumber, listEntry, workItemSteps } from './list.mjs'
import { CLOSED_STATUSES, followUpCiters, followUpReference, knownLinks, parentsOf, projectIndex, statusHere } from './relations.mjs'
import { problemsSection, staleDaysOf } from './problems.mjs'
import { sliceState } from './slices.mjs'

export const SCHEMA_VERSION = 2

// Relations of the model, in the order of the output.
const RELATION_KINDS = [['parent', 'parent'], ['dependsOn', 'depends-on'], ['origin', 'origin'], ['replaces', 'replaces']]

// { current, count } for a signed work item on a numbered slice of a sliced plan, null otherwise (and for
// an unreadable one, whose plan is not read).
function sliceOf(version) {
  if (version.data.status !== 'signed' || version.unreadable) {
    return null
  }
  const { model, slice, sliceCount } = sliceState({ id: version.id, spec: { data: version.data }, facts: { sliceCount: version.sliceCount, refreezing: version.refreezing } })
  return model === 'sliced' && typeof slice === 'number' ? { current: slice, count: sliceCount } : null
}

// A work item of the model, from its shown version. Links: union of all the known versions (the
// index), `origin` normalized as parseRelations does; `parent` as the ready report reads it. Closed:
// status of the shown version (ADR 0025); awaiting delivery: done there, not done in `reference`
// (the index projected on the reference branch, null when unknown).
function workItemEntry(version, step, index, reference) {
  const { id, type, title, status, parent: own } = listEntry(version)
  const union = (relation) => knownLinks(index, id, relation)
  return {
    id,
    type,
    title,
    status,
    step,
    ...(version.unreadable && { unreadable: version.unreadable }),
    slice: sliceOf(version),
    branch: version.data.branch || null,
    location: version.location ?? null,
    closed: CLOSED_STATUSES.includes(status),
    awaitingDelivery: status === 'done' && reference !== null && statusHere(reference.get(id)) !== 'done',
    parent: parentsOf(index, id, own),
    dependsOn: union('dependsOn'),
    origin: union('origin'),
    replaces: union('replaces'),
    createdAt: version.data.created_at || null,
  }
}

// The work items of the model: the shown versions, in the default order of `atelier list`.
function workItemsOf(versions, index, reference) {
  const steps = workItemSteps(versions)
  return versions
    .map((version) => workItemEntry(version, steps.get(version.id).step, index, reference))
    .sort(byNumber)
}

const followUpNumber = (followUp) => (followUp ? Number(followUp.slice(1)) : 0)

// One entry per distinct link, deduced from the fields of the work items of the model only: by source
// (order of the work items), relation, target (by number), cited follow-up.
function relationsOf(workItems, index) {
  const links = workItems.flatMap((workItem, position) => RELATION_KINDS.flatMap(([field, relation], kind) => workItem[field].map((value) => {
    const [target, followUp] = relation === 'origin' ? (followUpReference(value) ?? [value, null]) : [value, null]
    return { position, kind, source: workItem.id, relation, target, followUp, targetKnown: index.has(target) }
  })))
  const unique = new Map(links.map((link) => [`${link.source}\0${link.relation}\0${link.target}\0${link.followUp ?? ''}`, link]))
  return [...unique.values()]
    .sort((a, b) => a.position - b.position || a.kind - b.kind || byNumber({ id: a.target }, { id: b.target }) || followUpNumber(a.followUp) - followUpNumber(b.followUp))
    .map(({ source, relation, target, followUp, targetKnown }) => ({ source, relation, target, ...(followUp && { followUp }), targetKnown }))
}

// The done work items of the index projected on the reference branch, whose reports the caller reads
// there: [{ id, directory }], `directory` being the one of their version in that branch. Empty
// without a reference branch.
export function followUpReports(index, { referenceBranch, currentBranch }) {
  if (!referenceBranch) {
    return []
  }
  return [...projectIndex(index, { ref: referenceBranch, currentBranch }).values()]
    .filter((entry) => statusHere(entry) === 'done')
    .map(({ id, directory }) => ({ id, directory }))
}

// Open and in-progress follow-ups, judged in the index projected on the reference branch as
// `atelier follow-ups` judges them in the current tree. `reports`: id → text of the report.
function followUpsOf(reference, reports) {
  const origins = [...reference.values()]
    .filter((entry) => statusHere(entry) === 'done' && reports.has(entry.id) && !entry.hereFacts?.unreadable)
    .map((entry) => ({ id: entry.id, doneAt: String(entry.here.done_at ?? ''), reportText: reports.get(entry.id), vocabulary: workItemVocabulary(entry.here) }))
  return openFollowUps(origins, followUpCiters(reference)).map(followUpJson)
}

// The model: `index` (buildWorkItemIndex), `versions` (shownVersions of it), `ready` (the ready report),
// `referenceBranch` (null when unknown), `fetch` (the fetch of the remote made before the reads,
// of which only `outcome` is kept), `currentBranch`, `mode`, `generatedAt` (ISO 8601) and
// `reports` (id → report text, read in the reference branch), `historyInput` ({ repositories, mergesUnavailable }, see
// historySection) and `problemsInput` ({ refs, worktrees, staleDays, warnings, referenceBranch,
// integrationRefOf }, see problemsSection; `referenceBranch` must be repeated there, otherwise the plans of
// the EPICs are not checked and a `no-reference-branch` warning is added) are given by the caller. One line per section.
export function overviewModel({ index, versions, ready, referenceBranch, fetch = { outcome: 'no-remote' }, currentBranch, mode, generatedAt, reports = new Map(), problemsInput = { refs: [], ...staleDaysOf({}) }, historyInput = { repositories: [] } }) {
  const reference = referenceBranch ? projectIndex(index, { ref: referenceBranch, currentBranch }) : null
  const workItems = workItemsOf(versions, index, reference)
  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt,
    mode,
    referenceBranch,
    fetch: { outcome: fetch.outcome },
    workItems,
    relations: relationsOf(workItems, index),
    ready,
    followUps: reference ? followUpsOf(reference, reports) : [],
    problems: problemsSection(index, { currentBranch, companion: mode === 'companion', generatedAt, ...problemsInput }),
    history: historySection({ generatedAt, knownIds: index, ...historyInput }),
    unavailable: reference ? [] : [{ section: 'followUps', reason: 'no-reference-branch' }],
  }
}

export const OVERVIEW_USAGE = 'Usage : atelier overview --json | --html [chemin] | --open [chemin]'

const OVERVIEW_OPTIONS = ['--json', '--html', '--open']

// The mode and the optional path of `atelier overview` arguments: { mode, path } (path: null when
// not given), or { error } naming the cause. A value starting with `--` is never a path.
export function parseOverviewArguments(argumentList) {
  if (argumentList.length === 0) {
    return { error: 'Option manquante : une des options --json, --html ou --open est requise.' }
  }
  const [first, ...rest] = argumentList
  if (!OVERVIEW_OPTIONS.includes(first)) {
    return { error: first.startsWith('--') ? `Option inconnue : ${first}.` : `Argument refusé : ${first}.` }
  }
  const [second, ...others] = rest
  if (second !== undefined && second.startsWith('--')) {
    return {
      error: OVERVIEW_OPTIONS.includes(second)
        ? second === first
          ? `Option répétée : ${second}.`
          : `Options incompatibles : ${first} et ${second}.`
        : `Option inconnue : ${second}.`,
    }
  }
  if (second !== undefined && first === '--json') {
    return { error: `Argument refusé : ${second} (--json n’accepte pas de chemin).` }
  }
  if (others.length > 0) {
    const [extra] = others
    if (extra.startsWith('--') && OVERVIEW_OPTIONS.includes(extra)) {
      return { error: extra === first ? `Option répétée : ${extra}.` : `Options incompatibles : ${first} et ${extra}.` }
    }
    return { error: extra.startsWith('--') ? `Option inconnue : ${extra}.` : `Argument refusé : ${extra}.` }
  }
  return { mode: first.slice(2), path: second ?? null }
}
