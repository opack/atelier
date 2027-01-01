// Model of the overview (`atelier overview --json`, contract in types/overview.d.ts, ADR 0024): the
// work items (with their state and lot), their relations, the ready section, the follow-ups not closed
// (judged in the reference branch), the inconsistencies and the history, as data in codes (no
// displayed text).
// Pure functions: no access to the disk, git or the environment.

import { deliveryOf, isDelivered } from './delivery.mjs'
import { followUpJson, openFollowUps } from './follow-ups.mjs'
import { historySection } from './history.mjs'
import { workItemVocabulary } from './language.mjs'
import { FIXED_NAMES } from './common.mjs'
import { byNumber, listEntry, workItemSteps } from './list.mjs'
import { CLOSED_STATUSES, followUpCiters, followUpReference, knownLinks, parentsOf, projectIndex, statusHere } from './relations.mjs'
import { problemsSection, staleDaysOf } from './problems.mjs'
import { deliveryJudge, projectionsOf } from './ready.mjs'
import { epicPlanRefs, factsAt } from './problems-epic-plans.mjs'
import { sliceState } from './slices.mjs'

export const SCHEMA_VERSION = 7

// Relations of the model, in the order of the output.
const RELATION_KINDS = [['parent', 'parent'], ['dependsOn', 'depends-on'], ['origin', 'origin'], ['replaces', 'replaces']]

// { current, count } for a signed work item on a numbered slice of a sliced plan, null otherwise (and for
// an unreadable one or one with an unreadable plan, whose slices are not known).
function sliceOf(version) {
  if (version.data.status !== 'signed' || version.unreadable || version.planUnreadable) {
    return null
  }
  const { model, slice, sliceCount } = sliceState({ id: version.id, spec: { data: version.data }, facts: { sliceCount: version.sliceCount, refreezing: version.refreezing } })
  return model === 'sliced' && typeof slice === 'number' ? { current: slice, count: sliceCount } : null
}

// Order of the lot citing the work item `id` in the plan of an EPIC, `facts` being those of one of
// its versions; null without a valid plan citing it.
function lotCiting(facts, id) {
  if (facts?.lots?.kind !== 'ok') {
    return null
  }
  return facts.lots.lots.find((lot) => lot.workItems.includes(id))?.order ?? null
}

// The function giving the lot of a work item (its shown version) in the plan of its parent `epic`:
// read in the branch of that version first, then where `planRefOf` reads the plan of the EPIC.
function lotFinder(index, { currentBranch, planRefOf }) {
  return ({ id, location }, epic) => {
    if (!epic) {
      return null
    }

    const ownFacts = location ? factsAt(index, epic, location, currentBranch) : index.get(epic)?.hereFacts
    const ownLot = lotCiting(ownFacts, id)
    if (ownLot !== null) {
      return ownLot
    }

    const ref = planRefOf(epic)
    return ref ? lotCiting(factsAt(index, epic, ref, currentBranch), id) : null
  }
}

// A work item of the model, from its shown version. `states` (readyAnalysis) gives its `state` and
// `causes`, `lotOf` (lotFinder) its `lot`. Links: union of all the known versions (the
// index), `origin` normalized as parseRelations does; `parent` as the ready report reads it. Closed:
// status of the shown version (ADR 0025). Awaiting delivery: done there and, in a project, not done in the
// branch where it is delivered (`isDeliveredThere`, see deliveryJudge: null when unknown or gone) or, in a
// companion, its delivery not established, a gone base excepted. In a companion, deliveryOf gives the
// `delivery` of a done work item (`deliveryProofs`: id → answer of git); once established, its state is `delivered`.
function workItemEntry(version, step, { index, isDeliveredThere, states, lotOf, companion, deliveryProofs, documents }) {
  const { id, type, title, status, parent: own } = listEntry(version)
  const union = (relation) => knownLinks(index, id, relation)
  const parent = parentsOf(index, id, own)
  const done = status === 'done'
  const delivery = companion && done ? deliveryOf(version.data, deliveryProofs.get(id)) : null
  const delivered = isDelivered(delivery)
  return {
    id,
    type,
    title,
    status,
    step,
    ...states.get(id),
    ...(delivered && states.has(id) && { state: 'delivered' }),
    lot: lotOf(version, parent[0]),
    ...(version.unreadable && { unreadable: version.unreadable }),
    slice: sliceOf(version),
    branch: version.data.branch || null,
    location: version.location ?? null,
    closed: CLOSED_STATUSES.includes(status),
    awaitingDelivery: done && (companion
      ? !delivered && delivery?.cause !== 'base-not-found'
      : isDeliveredThere({ id, parent: parent[0] ?? null, header: version.data }) === false),
    delivery,
    parent,
    dependsOn: union('dependsOn'),
    origin: union('origin'),
    replaces: union('replaces'),
    createdAt: version.data.created_at || null,
    documents: documents.get(id) ?? NO_DOCUMENTS,
  }
}

// The work items of the model: the shown versions, in the default order of `atelier list`.
function workItemsOf(versions, context) {
  const steps = workItemSteps(versions)
  return versions
    .map((version) => workItemEntry(version, steps.get(version.id).step, context))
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

// The documents of the work items that the overview links to, by their key in the model.
const LINKED_DOCUMENTS = [['review', FIXED_NAMES.review], ['report', FIXED_NAMES.report]]
const NO_DOCUMENTS = { review: null, report: null }

// The files where the documents of the work items of the current tree may be: [{ id, key, path }], `path`
// being from the root of the repository of the documents.
export function documentCandidates(index, workItemsDir) {
  const inCurrentTree = [...index.values()].filter((entry) => entry.here)

  return inCurrentTree.flatMap(({ id, directory }) => LINKED_DOCUMENTS.map(([key, file]) => ({ id, key, path: `${workItemsDir}/${directory}/${file}` })))
}

// The `documents` of the model, by identifier, from the `candidates` whose file exists.
export function documentsOf(candidates) {
  const documents = new Map()
  for (const { id, key, path } of candidates) {
    documents.set(id, { ...NO_DOCUMENTS, ...documents.get(id), [key]: path })
  }
  return documents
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

// Follow-ups not closed, judged in the index projected on the reference branch as `atelier follow-ups`
// judges them in the current tree. `reports`: id → text of the report; `states` (readyAnalysis).
function followUpsOf(reference, reports, states) {
  const origins = [...reference.values()]
    .filter((entry) => statusHere(entry) === 'done' && reports.has(entry.id) && !entry.hereFacts?.unreadable)
    .map((entry) => ({ id: entry.id, doneAt: String(entry.here.done_at ?? ''), reportText: reports.get(entry.id), vocabulary: workItemVocabulary(entry.here) }))
  return openFollowUps(origins, followUpCiters(reference, states)).map(followUpJson)
}

// The model: `index` (buildWorkItemIndex), `versions` (shownVersions of it), `ready` (the ready report)
// and `states` (both from readyAnalysis; without `states`, no work item has a `state` nor `causes`),
// `referenceBranch` (null when unknown), `deliveryRefOf` (see deliveryJudge; without it, `referenceBranch` for all
// work items), `fetch` (the fetch of the remote made before the reads, of which only `outcome` is kept),
// `currentBranch`, `mode`, `generatedAt` (ISO 8601) and
// `reports` (id → report text, read in the reference branch), `deliveryProofs` (in a companion, id →
// { code: 'proven' | 'not-proven' } or { code: 'unverifiable', cause }, for the work items whose proof was
// sought), `historyInput` ({ repositories, mergesUnavailable }, see
// historySection) and `problemsInput` ({ refs, worktrees, staleDays, warnings, referenceBranch,
// integrationRefOf, projectDeclared, declaredRefOf }, see problemsSection; `referenceBranch` must be repeated there, otherwise the plans of
// the EPICs are not checked and a `no-reference-branch` warning is added; its `integrationRefOf` also
// says where the lots are read) are given by the caller. `documents` (documentsOf): those of the current tree.
// The `warnings` of `historyInput` join those of the problems. One line per section.
export function overviewModel({ index, versions, ready, states = new Map(), referenceBranch, deliveryRefOf = () => referenceBranch, fetch = { outcome: 'no-remote' }, currentBranch, mode, generatedAt, reports = new Map(), documents = new Map(), problemsInput = { refs: [], ...staleDaysOf({}) }, historyInput = { repositories: [] }, deliveryProofs = new Map() }) {
  const projectedOn = projectionsOf(index, currentBranch)
  const reference = referenceBranch ? projectedOn(referenceBranch) : null
  const companion = mode === 'companion'
  const { warnings: historyWarnings = [], ...history } = historyInput
  const warnings = [...(problemsInput.warnings ?? []), ...historyWarnings]
  const planRefOf = epicPlanRefs(index, { ...problemsInput, currentBranch, companion, referenceBranch })
  const lotOf = lotFinder(index, { currentBranch, planRefOf })
  const isDeliveredThere = deliveryJudge(projectedOn, deliveryRefOf)
  const workItems = workItemsOf(versions, { index, isDeliveredThere, states, lotOf, companion, deliveryProofs, documents })
  return {
    schemaVersion: SCHEMA_VERSION,
    generatedAt,
    mode,
    referenceBranch,
    fetch: { outcome: fetch.outcome },
    workItems,
    relations: relationsOf(workItems, index),
    ready,
    followUps: reference ? followUpsOf(reference, reports, states) : [],
    problems: problemsSection(index, { currentBranch, companion, generatedAt, ...problemsInput, warnings }),
    history: historySection({ generatedAt, knownIds: index, ...history }),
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
