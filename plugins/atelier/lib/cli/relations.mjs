// Relations read across branches (git cat-file) and shown by status and the session start hook.

import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, posix, resolve } from 'node:path'
import { atelierRootOf, parseFrontMatter, parseTreeEntries, shortRefName, FIXED_NAMES } from '../common.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
import { workItemVocabulary } from '../language.mjs'
import { parseFollowUps } from '../follow-ups.mjs'
import { versionFacts } from '../work-item-facts.mjs'
import { workItemIdFromDirectoryName } from '../identifiers.mjs'
import {
  buildWorkItemIndex,
  workItemTreesOf,
  childrenOf,
  describeRelation,
  hasRelations,
  followUpReferencesOf,
  parseRelations,
} from '../relations.mjs'
import { catFileBatch, gitOutput, gitRaw } from './common.mjs'
import { currentBranch } from './identifiers.mjs'

// ---------- Work item index and relation summary ----------

// The spec of the work item folder `directory`, from the root of the repository of the documents, with
// `/` on every system.
export function specFileOf(config, directory) {
  return posix.join(config.workItemsDir.replaceAll('\\', '/'), directory, FIXED_NAMES.spec)
}

// Same for the plan.md of that folder.
export function planFileOf(config, directory) {
  return posix.join(posix.dirname(specFileOf(config, directory)), FIXED_NAMES.plan)
}

// Work items of the current tree, read from disk (uncommitted changes included): [{ id, directory,
// data (spec header), facts (see versionFacts), path (absolute) }], sorted by directory name.
// Directories without spec.md are ignored.
function workItemsHere(projectRoot, config) {
  const workItemsRoot = resolve(atelierRootOf(projectRoot, config), config.workItemsDir)
  if (!existsSync(workItemsRoot)) {
    return []
  }
  return readdirSync(workItemsRoot).sort().flatMap((name) => {
    const id = workItemIdFromDirectoryName(name)
    const path = join(workItemsRoot, name)
    const specPath = join(path, FIXED_NAMES.spec)
    if (!id || !existsSync(specPath)) {
      return []
    }
    const { data, body } = parseFrontMatter(readFileSync(specPath, 'utf8'))
    const planPath = join(path, FIXED_NAMES.plan)
    const planText = existsSync(planPath) ? readFileSync(planPath, 'utf8') : null
    return [{ id, directory: name, data, path, facts: versionFacts({ data, specBody: body, planText, files: readdirSync(path), specFile: specFileOf(config, name) }) }]
  })
}

// Every work item known in the current tree and in the other branches (local and remote), read
// with a constant number of git calls whatever the number of branches: a repository check, the
// refs (with the date of their last commit), the work items tree of each ref, then, for each
// distinct work item directory (branches mostly share the same ones), its file list, its spec
// and its plan. Only the facts of each
// version are kept (header, slice count, files...), not the texts. A branch entry carries
// `date` (unix time of the last commit) and `local` (a local branch, not a remote-tracking one).
// `readWorkItemIndex` also gives the refs read; the committed tree of HEAD (version of the current
// branch) comes in the same batches. `current` (the current branch) can be passed by a caller that
// already has it. Outside a git repository there is no ref: only the current tree is indexed.
// Inside a repository the refs are read even without a current branch (orphan branch before its
// first commit).
export function workItemIndex(codeRoot, config, current = null) {
  return readWorkItemIndex(codeRoot, config, current).index
}

// { index, refs, fullRefs, branchRefs, symrefs }: the index, the names of the refs it read (the current branch
// excluded), `branchRefs` (every ref with its date and hash, the current branch included, as readBranchRefs) and `fullRefs`, a Map name → full ref (refs/heads/… or refs/remotes/…, the local branch
// first on a clash) and `symrefs` (the symbolic refs, Map full ref → full target). `for-each-ref` sorts by ref name (refs/heads before refs/remotes), the order
// `projectIndex` relies on to take the first version of a name.
export function readWorkItemIndex(codeRoot, config, current = null) {
  // The refs and trees are those of the repository holding the documents.
  const atelierRoot = atelierRootOf(codeRoot, config)
  current ??= currentBranch(atelierRoot)
  const refsOutput = gitOutput(atelierRoot, ['rev-parse', '--git-dir']) === null
    ? ''
    : gitRaw(atelierRoot, REF_LIST_ARGUMENTS)
  const allRefs = parseRefs(refsOutput)
  const refs = allRefs.filter(({ ref }) => current === null || ref !== `refs/heads/${current}`)
  const readHead = refsOutput !== '' && current !== null
  const workItemsTrees = catFileBatch(atelierRoot, [...refs.map(({ ref }) => `${ref}:${config.workItemsDir}`), ...(readHead ? [`HEAD:${config.workItemsDir}`] : [])])
  const treesOf = (tree, version) => (tree?.type === 'tree' ? workItemTreesOf(tree.content, tree.id.length / 2).map((entry) => ({ ...entry, ...version })) : [])
  const directories = refs.flatMap(({ ref, date }, index) => {
    return treesOf(workItemsTrees[index], { branch: shortRefName(ref), date, local: ref.startsWith('refs/heads/') })
  })
  const headDirectories = readHead ? treesOf(workItemsTrees[refs.length], {}) : []
  // The facts name the spec, so they are those of a tree under a directory name.
  const factsKey = ({ directory, tree }) => `${directory}\0${tree}`
  const distinct = [...new Map([...directories, ...headDirectories].map((entry) => [factsKey(entry), entry])).values()]
  const objects = catFileBatch(atelierRoot, distinct.flatMap(({ tree }) => [tree, `${tree}:${FIXED_NAMES.spec}`, `${tree}:${FIXED_NAMES.plan}`]))
  const facts = new Map(distinct.map((entry, index) => {
    const [listing, spec, plan] = objects.slice(index * 3, index * 3 + 3)
    if (!spec) {
      return [factsKey(entry), null]
    }
    const { data, body } = parseFrontMatter(spec.content.toString('utf8'))
    const files = parseTreeEntries(listing.content, listing.id.length / 2).map((entry) => entry.name)
    return [factsKey(entry), versionFacts({ data, specBody: body, planText: plan?.content.toString('utf8') ?? null, files, specFile: specFileOf(config, entry.directory) })]
  }))
  const read = (entries) => entries.flatMap((entry) => {
    const known = facts.get(factsKey(entry))
    return known ? [{ ...entry, data: known.data, facts: known }] : []
  })
  const branchHeaders = read(directories)
    .map(({ id, branch, date, local, directory, data, facts }) => ({ id, branch, date, local, directory, data, facts }))
  const heads = read(headDirectories)
    .map(({ id, directory, data, facts }) => ({ id, directory, data, facts }))
  const fullRefs = new Map()
  for (const { ref } of refs) {
    if (!fullRefs.has(shortRefName(ref))) {
      fullRefs.set(shortRefName(ref), ref)
    }
  }
  return {
    index: buildWorkItemIndex(workItemsHere(codeRoot, config), branchHeaders, heads),
    refs: [...fullRefs.keys()],
    fullRefs,
    branchRefs: allRefs.map(branchRefOf),
    symrefs: parseSymrefs(refsOutput),
  }
}

// The `for-each-ref` call whose output `parseRefs` reads: its fields and their order go together.
const REF_LIST_ARGUMENTS = ['for-each-ref', '--format=%(refname)%00%(symref)%00%(committerdate:unix)%00%(objectname)', 'refs/heads', 'refs/remotes']

// The refs of a `for-each-ref` output (name, symref, unix date, hash), the symbolic ones left out.
function parseRefs(output) {
  return output
    .split('\n')
    .map((line) => line.split('\0'))
    .filter(([ref, symref]) => ref && !symref)
    .map(([ref, , date, commit]) => ({ ref, date: Number(date) || 0, commit }))
}

// The symbolic refs of a `for-each-ref` output: Map full ref → full target (`refs/remotes/origin/HEAD`).
function parseSymrefs(output) {
  return new Map(output.split('\n').map((line) => line.split('\0')).filter(([ref, symref]) => ref && symref).map(([ref, symref]) => [ref, symref]))
}

const branchRefOf = ({ ref, date, commit }) => ({ branch: shortRefName(ref), local: ref.startsWith('refs/heads/'), date, commit })

// The refs of the repository of the project: { branchRefs, symrefs }, `branchRefs` being its branches
// (local and remote, the current one included) with the date and hash of their last commit:
// [{ branch, local, date, commit }]. Empty outside a git repository.
export function readProjectRefs(codeRoot) {
  const output = gitOutput(codeRoot, REF_LIST_ARGUMENTS) ?? ''
  return { branchRefs: parseRefs(output).map(branchRefOf), symrefs: parseSymrefs(output) }
}

export function readBranchRefs(codeRoot) {
  return readProjectRefs(codeRoot).branchRefs
}

// Follow-ups (F<n> ids) of the reports of the work items cited as <ID>/F<n> in rel_origin, read from
// the current tree: Map id → ids; a work item without a readable report is left out.
export function citedFollowUps(index, data) {
  const reports = new Map()
  for (const [id] of followUpReferencesOf({ here: data, branches: [] })) {
    const { here, herePath: path } = index.get(id) ?? {}
    const reportPath = path ? join(path, FIXED_NAMES.report) : null
    if (reportPath && existsSync(reportPath)) {
      reports.set(id, parseFollowUps(readFileSync(reportPath, 'utf8'), workItemVocabulary(here)).map((followUp) => followUp.id))
    }
  }
  return reports
}

export function isEpic(workItem) {
  return (workItem?.spec?.data?.type ?? '').toUpperCase() === 'EPIC'
}

// The index of all work items is only built when the work item needs it.
export function needsIndex(workItem) {
  return isEpic(workItem) || hasRelations(workItem?.spec?.data)
}

// Relations of the work item, with the status of the related work items in the current tree; null
// when it has none and is not an EPIC (the index is then not built). `index` reuses one already built.
export function relationsSummary(projectRoot, config, workItem, index = null) {
  if (!workItem?.spec || !needsIndex(workItem)) {
    return null
  }
  index ??= workItemIndex(projectRoot, config)
  const { parent, dependsOn, origin, replaces } = parseRelations(workItem.spec.data)
  const describe = (ids) => ids.map((id) => describeRelation(index, id))
  return {
    parent: describe(parent),
    dependsOn: describe(dependsOn),
    origin,
    replaces,
    children: isEpic(workItem) ? childrenOf(index, workItem.id).map((entry) => describeRelation(index, entry.id)) : [],
  }
}

function formatRelation({ id, status, branches }) {
  return `${id} (${status ?? (branches.length ? `pas fusionné ici : ${branches.join(' ')}` : 'introuvable')})`
}

export function formatRelations(relations) {
  const lines = [
    ['Parent', relations.parent.map(formatRelation)],
    ['Dépendances', relations.dependsOn.map(formatRelation)],
    ['Origine', relations.origin],
    // Same word as the ADR header field, shared on purpose until the relation labels move to VOCABULARY.
    [VOCABULARY.adr.fields.supersedes, relations.replaces],
    ['Enfants', relations.children.map(formatRelation)],
  ]
  return lines.filter(([, values]) => values.length).map(([label, values]) => `${label} : ${values.join(', ')}`)
}
