// Relations between work items (parent, dependencies, origin, replacement): reading them, the index of
// known work items across branches, the checks before signature and before closing.
// Pure functions: no access to the disk, git or the environment.

import { parseTreeEntries, FIXED_NAMES } from './common.mjs'
import { workItemIdFromDirectoryName } from './identifiers.mjs'

// ---------- Relations between work items ----------

// Relation fields of the spec header. The link is declared by the child only.
export const RELATION_FIELDS = { parent: 'rel_parent', dependsOn: 'rel_depends_on', origin: 'rel_origin', replaces: 'rel_replaces' }

// Any identifier, legacy prefixes included (BUG-421, FEA-26), as accepted by the shared counter.
const RELATION_ID_PATTERN = /^[A-Za-z]{2,6}-\d+$/

// `rel_origin` also accepts a follow-up of the origin's report: <ID>/F<n>, n >= 1 without leading zero.
const FOLLOW_UP_REFERENCE_PATTERN = new RegExp(`^(${RELATION_ID_PATTERN.source.slice(1, -1)})/F([1-9]\\d*)$`, 'i')

// [id, follow-up id] of a reference <ID>/F<n> (upper case), or null.
export function followUpReference(value) {
  const match = FOLLOW_UP_REFERENCE_PATTERN.exec(value)
  return match ? [match[1].toUpperCase(), `F${match[2]}`] : null
}

export const CLOSED_STATUSES = ['done', 'abandoned']

function relationValues(value) {
  return String(value ?? '').split(',').map((part) => part.trim()).filter(Boolean)
}

// { parent, dependsOn, origin, replaces }: identifiers in upper case, without duplicates.
export function parseRelations(data) {
  return Object.fromEntries(Object.entries(RELATION_FIELDS).map(([name, field]) => [
    name,
    [...new Set(relationValues(data?.[field]).map((value) => value.toUpperCase()))],
  ]))
}

export function hasRelations(data) {
  return Object.values(RELATION_FIELDS).some((field) => relationValues(data?.[field]).length)
}

// Work item directories of a raw work items tree: [{ id, directory, tree }], `directory` being the
// directory's name and `tree` its id.
export function workItemTreesOf(content, idLength = 20) {
  return parseTreeEntries(content, idLength)
    .filter((entry) => entry.mode === '40000')
    .map((entry) => ({ id: workItemIdFromDirectoryName(entry.name), directory: entry.name, tree: entry.id }))
    .filter((entry) => entry.id)
}

// Index of the known work items, by identifier: { id, directory (name of its directory, in the
// current tree first, or null), here (header in the current tree, or null), hereFacts and herePath
// (facts and absolute path of its directory in the current tree), hereDirectories (names of its
// directories in the current tree: several when the identifier is duplicated, the last one is
// kept), branches ([{ branch, data, ... }] in the other branches, with whatever else the reader
// recorded: facts, date, local, and `directory`, the name of its directory in that branch) }.
// `here` is [{ id, directory, data, facts, path }], `branchHeaders` [{ branch, id, directory, data,
// ... }] and `heads` [{ id, directory, data, facts }] (committed versions of the current branch);
// `directory` may be missing. The heads create no entry: they are kept apart, in the non-enumerable
// `heads` property of the index (a Map id → { directory, data, facts }), for `projectIndex` and
// `knownLinks`.
export function buildWorkItemIndex(here, branchHeaders, heads = []) {
  const index = new Map()
  const entry = (id) => {
    if (!index.has(id)) {
      index.set(id, { id, directory: null, here: null, hereFacts: null, herePath: null, hereDirectories: [], branches: [] })
    }
    return index.get(id)
  }
  here.forEach(({ id, directory, data, facts, path }) => {
    const known = entry(id)
    Object.assign(known, { here: data, directory: directory ?? null, hereFacts: facts ?? null, herePath: path ?? null })
    if (directory) {
      known.hereDirectories.push(directory)
    }
  })
  branchHeaders.forEach(({ id, directory, ...version }) => {
    const known = entry(id)
    known.branches.push({ ...version, directory: directory ?? null })
    known.directory ??= directory ?? null
  })
  const committed = new Map(heads.map(({ id, directory, data, facts }) => [id, { directory: directory ?? null, data, facts: facts ?? null }]))
  Object.defineProperty(index, 'heads', { value: committed, enumerable: false })
  return index
}

function headsOf(index, caller) {
  if (!index.heads) {
    throw new Error(`index sans versions de HEAD : ${caller} demande un index rendu par buildWorkItemIndex`)
  }
  return index.heads
}

// Projection of the index on a ref (a branch name as listed in the index, or `currentBranch` for its
// committed version): each work item takes as its version « here » its version in the tree of the
// ref (null when absent, and no path). Its other versions stay known among its branches: other
// branches, committed version of the current branch, and version on disk when it differs from the
// committed one or when there is none (under the current branch's name, `uncommitted: true`). The
// raw index is left untouched. The versions added to `branches` (committed and on disk) have no
// `date`: the projected index is not meant for `shownVersions` or `mostRecent`. The projected
// entry's `directory` is the one of the version of the ref (the committed one on the current
// branch), the raw one when the ref has no version. Same version = same header, slice count and refreezing; the list of files
// is not compared (read from the disk on one side, from the tree on the other). In the projected
// index `herePath` is null and `hereDirectories` is emptied.
export function projectIndex(index, { ref, currentBranch }) {
  const signature = ({ data, facts }) => JSON.stringify([data, facts?.sliceCount, facts?.refreezing])
  const sameVersion = (a, b) => signature(a) === signature(b)
  const projected = new Map()
  const heads = headsOf(index, 'projectIndex')
  if (!currentBranch) {
    throw new Error('projectIndex demande une branche courante : une branche sans commit n’a pas de version commitée à projeter')
  }
  const onCurrent = ref === currentBranch
  const raw = new Map(index)
  for (const id of heads.keys()) {
    if (!raw.has(id)) {
      raw.set(id, { id, directory: heads.get(id).directory, here: null, hereFacts: null, herePath: null, hereDirectories: [], branches: [] })
    }
  }
  for (const [id, entry] of raw) {
    const disk = entry.here ? { data: entry.here, facts: entry.hereFacts } : null
    const head = heads.has(id) ? { directory: heads.get(id).directory, data: heads.get(id).data, facts: heads.get(id).facts } : null
    const inRef = onCurrent ? head : entry.branches.find((branch) => branch.branch === ref) ?? null
    const branches = entry.branches.filter((branch) => branch.branch !== ref)
    if (head && !onCurrent) {
      branches.push({ branch: currentBranch, local: true, ...head })
    }
    if (disk && !(head && sameVersion(disk, head))) {
      branches.push({ branch: currentBranch, local: true, ...disk, uncommitted: true })
    }
    projected.set(id, {
      ...entry,
      directory: inRef ? inRef.directory ?? null : entry.directory,
      here: inRef?.data ?? null,
      hereFacts: inRef?.facts ?? null,
      herePath: null,
      hereDirectories: [],
      branches,
    })
  }
  return projected
}

// Header of a work item as the index knows it: in the current tree first, otherwise its first
// version found on another branch; null when unknown.
export function headerOf(entry) {
  return entry?.here ?? entry?.branches[0]?.data ?? null
}

// Why the version headerOf gives cannot be read (see unreadableCause), or null.
export function unreadableOf(entry) {
  const facts = entry?.here ? entry.hereFacts : entry?.branches[0]?.facts
  return facts?.unreadable ?? null
}

// Status in the current tree; null for a work item found only on other branches (not merged).
export function statusHere(entry) {
  return entry?.here ? entry.here.status || 'draft' : null
}

// Closed means closed in the current tree: a work item closed only on its branch is still open.
export function isClosedHere(entry) {
  return CLOSED_STATUSES.includes(statusHere(entry))
}

function versions(entry) {
  return [...(entry.here ? [entry.here] : []), ...entry.branches.map((branch) => branch.data)]
}

function typeOf(entry) {
  return versions(entry).map((data) => (data.type ?? '').toUpperCase()).find(Boolean) ?? ''
}

// Ids an entry is linked to through `relation`: union of its current and other-branch versions,
// without the committed version of the current branch, kept apart in `heads` (unlike `knownLinks`).
function linksOf(entry, relation) {
  return new Set(versions(entry).flatMap((data) => parseRelations(data)[relation]))
}

// Ids a work item is linked to through `relation`, in the union of all its known versions: current
// tree, other branches and committed version of the current branch (ADR 0025).
export function knownLinks(index, id, relation) {
  const entry = index.get(id)
  const head = headsOf(index, 'knownLinks').get(id)
  const datas = [...(entry ? versions(entry) : []), ...(head ? [head.data] : [])]
  return [...new Set(datas.flatMap((data) => parseRelations(data)[relation]))]
}

// Parents of a work item: those of its shown version (`own`), otherwise the first one known in the
// union of its versions (knownLinks), otherwise none. Shared by the ready report and the overview.
export function parentsOf(index, id, own) {
  if (own.length) {
    return own
  }
  const first = knownLinks(index, id, 'parent')[0]
  return first ? [first] : []
}

// Direct children of a work item: those whose header, in any version, names it as parent.
export function childrenOf(index, id) {
  return [...index.values()].filter((entry) => entry.id !== id && linksOf(entry, 'parent').has(id))
}

// A related work item as shown to the user: { id, status (in the current tree, null when absent
// from it), closed, branches (where it lives when it is not in the current tree) }.
export function describeRelation(index, id) {
  const entry = index.get(id)
  return {
    id,
    status: statusHere(entry),
    closed: isClosedHere(entry),
    branches: entry && !entry.here ? [...new Set(entry.branches.map((branch) => branch.branch))] : [],
  }
}

// Follow-up references [<ID>, F<n>] cited in `rel_origin`, in all the known versions of an entry.
export function followUpReferencesOf(entry) {
  return versions(entry).flatMap((data) => parseRelations(data).origin.map(followUpReference).filter(Boolean))
}

// Work items citing at least one follow-up: [{ ...describeRelation(index, id), state, references }].
// `states` (readyAnalysis): id → { state }; a work item it does not know has an undefined `state`.
export function followUpCiters(index, states) {
  return [...index.values()]
    .map((entry) => ({ ...describeRelation(index, entry.id), state: states.get(entry.id)?.state, references: followUpReferencesOf(entry) }))
    .filter((citer) => citer.references.length)
}

// A cycle through `id` following `relation`, as a list of ids starting and ending with `id`, or
// null. `ownLinks` replaces the links of `id` found in the index.
function findCycle(index, id, ownLinks, relation) {
  const next = (current) => (current === id ? ownLinks : index.has(current) ? [...linksOf(index.get(current), relation)] : [])
  const visited = new Set()
  const walk = (current, path) => {
    for (const target of next(current)) {
      if (target === id) {
        return [...path, id]
      }
      if (!visited.has(target)) {
        visited.add(target)
        const cycle = walk(target, [...path, target])
        if (cycle) {
          return cycle
        }
      }
    }
    return null
  }
  return walk(id, [id])
}

// Relation problems of a spec header, which block the signature. `index` comes from
// buildWorkItemIndex. Only `rel_parent` and `rel_depends_on` must name a known work item:
// `rel_origin` and `rel_replaces` are traces, checked on their format only, except the follow-ups
// <ID>/F<n> of `rel_origin`: `reports` (Map id → follow-up ids of the report found in the current
// tree) says which exist.
export function relationProblems(data, index, reports = new Map()) {
  const problems = []
  const id = (data.id ?? '').toUpperCase()
  for (const field of Object.values(RELATION_FIELDS)) {
    for (const value of relationValues(data[field])) {
      const reference = field === RELATION_FIELDS.origin ? followUpReference(value) : null
      if (reference) {
        problems.push(...followUpReferenceProblems(field, id, reference, index, reports))
      } else if (!RELATION_ID_PATTERN.test(value)) {
        const expected = field === RELATION_FIELDS.origin ? 'un identifiant comme FEAT-12, ou une suite comme FEAT-12/F1' : 'un identifiant comme FEAT-12'
        problems.push(`${field} : « ${value} » est mal formé (attendu : ${expected}).`)
      } else if (value.toUpperCase() === id) {
        problems.push(`${field} : ${id} ne peut pas se citer lui-même.`)
      }
    }
  }
  const relations = parseRelations(data)
  const valid = (ids) => ids.filter((value) => RELATION_ID_PATTERN.test(value) && value !== id)
  if (relations.parent.length > 1) {
    problems.push(`rel_parent : un seul parent possible (${relations.parent.join(', ')}).`)
  }
  for (const [field, ids] of [['rel_parent', valid(relations.parent)], ['rel_depends_on', valid(relations.dependsOn)]]) {
    for (const target of ids.filter((value) => !index.has(value))) {
      problems.push(`${field} : ${target} est introuvable dans les branches du projet (faute de frappe ?).`)
    }
  }
  for (const parent of valid(relations.parent).filter((value) => index.has(value))) {
    const entry = index.get(parent)
    if (typeOf(entry) !== 'EPIC') {
      problems.push(`rel_parent : ${parent} n’est pas un EPIC (type : ${typeOf(entry) || '?'}) ; seul un EPIC peut être parent.`)
    } else if (isClosedHere(entry)) {
      problems.push(`rel_parent : l’EPIC ${parent} est clos (statut : ${statusHere(entry)}) ; on ne rattache pas un chantier à un EPIC clos.`)
    }
  }
  for (const [field, relation] of [['rel_parent', 'parent'], ['rel_depends_on', 'dependsOn']]) {
    const cycle = id ? findCycle(index, id, valid(relations[relation]), relation) : null
    if (cycle) {
      problems.push(`${field} : cycle ${cycle.join(' → ')}.`)
    }
  }
  return problems
}

function followUpReferenceProblems(field, id, [target, followUp], index, reports) {
  const reference = `${target}/${followUp}`
  const entry = index.get(target)
  if (target === id) {
    return [`${field} : ${reference} : ${id} ne peut pas citer une de ses propres suites.`]
  }
  if (!entry) {
    return [`${field} : ${reference} : ${target} est introuvable dans les branches du projet (faute de frappe ?).`]
  }
  if (!entry.here) {
    return [`${field} : ${reference} : ${target} n’est pas dans cette branche (présent sur ${entry.branches.map((branch) => branch.branch).join(', ')}) : fusionne d’abord le chantier d’origine.`]
  }
  if (!reports.has(target)) {
    if (entry.branches.length) {
      return [`${field} : ${reference} : ${target} n’a pas de ${FIXED_NAMES.report} dans cette branche mais existe aussi sur ${entry.branches.map((branch) => branch.branch).join(', ')} : fusionne d’abord le chantier d’origine (son bilan y est peut-être).`]
    }
    return [`${field} : ${reference} : ${target} n’a pas de ${FIXED_NAMES.report} dans cette branche.`]
  }
  return reports.get(target).includes(followUp) ? [] : [`${field} : ${reference} : le ${FIXED_NAMES.report} de ${target} ne porte pas la suite ${followUp}.`]
}

// Children of an EPIC that are not closed in the current tree, as described by describeRelation.
export function openChildren(index, id) {
  return childrenOf(index, id).map((entry) => describeRelation(index, entry.id)).filter((child) => !child.closed)
}

// `delivery` says how a closed work item reaches this branch: its base merged into it,
// or, for the children of an EPIC with an integration branch, their own merge into it. `awaited`
// is the state the child must reach before that.
function openChildProblem(child, delivery, awaited) {
  return child.status
    ? `Enfant ${child.id} encore ouvert ici (statut : ${child.status}) : une fois ${awaited}, ${delivery}.`
    : `Enfant ${child.id} pas fusionné dans cette branche (vit sur ${child.branches.join(', ')}) : ${delivery} une fois ${child.id} ${awaited}, ou supprime sa branche s’il est abandonné.`
}

// How to bring into a branch what its base `base` (see workItemBase) has received: never another branch
// (ADR 0086).
function mergeAdvice({ branch, epic, declared, epicError, unreadableSpec }) {
  if (epicError || unreadableSpec || (declared && !branch)) {
    return 'fusionne la base de ce chantier dans celle-ci, une fois disponible'
  }
  if (epic) {
    return `fusionne la branche d’intégration ${branch} dans celle-ci`
  }
  return declared ? `fusionne la base ${branch} dans celle-ci` : 'fusionne la branche par défaut dans celle-ci'
}

// Why the relations prevent closing (`done`) a work item, as a list. `id` is the work item's
// identifier (from its branch and directory), `data` its spec header, `index` comes from
// buildWorkItemIndex. Statuses are judged in the current tree only. `integration` = {
// base (that of the work item, see workItemBase: the branch to merge into it), deliveries (dependencies done only
// in the integration branch of their EPIC: Map id → { branch, epic }), ownBranch (true for an EPIC
// with an integration branch: its children are merged into it) }.
export function relationCloseProblems(id, data, index, { base = {}, deliveries = new Map(), ownBranch = false } = {}) {
  const problems = []
  const mergeHint = mergeAdvice(base)
  for (const dependency of parseRelations(data).dependsOn.map((target) => describeRelation(index, target))) {
    const { status, branches } = dependency
    const dependencyId = dependency.id
    if (status === 'done') {
      continue
    }
    if (status === 'abandoned') {
      problems.push(`Dépendance ${dependencyId} abandonnée (statut : abandoned) : retire la relation (/atelier:amend) ou dépends du chantier qui la remplace.`)
    } else if (status) {
      problems.push(`Dépendance ${dependencyId} pas close (statut : ${status}) : attends sa clôture et sa fusion, puis ${mergeHint}.`)
    } else if (!base.epic && deliveries.has(dependencyId)) {
      const delivery = deliveries.get(dependencyId)
      const merger = base.declared ? '' : ', qui la fusionnera dans la branche par défaut'
      problems.push(`Dépendance ${dependencyId} close seulement dans la branche d’intégration ${delivery.branch} : attends la clôture de ${delivery.epic}${merger}, puis ${mergeHint}.`)
    } else if (branches.length) {
      problems.push(`Dépendance ${dependencyId} pas fusionnée dans cette branche (présente seulement sur ${branches.join(', ')}) : ${mergeHint} une fois ${dependencyId} close et fusionnée.`)
    } else {
      problems.push(`Dépendance ${dependencyId} introuvable dans les branches du projet.`)
    }
  }
  if ((data.type ?? '').toUpperCase() === 'EPIC') {
    const open = openChildren(index, id)
    const delivery = ownBranch ? 'fusionne-le dans cette branche par un commit de fusion' : mergeHint
    const awaited = ownBranch ? 'clos' : 'clos et fusionné'
    problems.push(...open.map((child) => openChildProblem(child, delivery, awaited)))
    const children = childrenOf(index, id)
    if (!open.length && !children.some((entry) => statusHere(entry) === 'done')) {
      problems.push(children.length
        ? `Aucun enfant de ${id} n’est done : la vision n’a pas été réalisée. Abandonne l’EPIC (atelier set-status abandoned).`
        : `Aucun enfant rattaché à ${id} (rel_parent: ${id}) : rien n’a été réalisé. Ouvre les chantiers du plan, ou abandonne l’EPIC (atelier set-status abandoned).`)
    }
  }
  return problems
}
