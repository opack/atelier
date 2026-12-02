// Relations read across branches (git cat-file) and shown by status and the session start hook.

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseCatFileBatch, parseFrontMatter, parseTreeEntries, shortRefName, FIXED_NAMES } from '../common.mjs'
import { VOCABULARY } from '../vocabulary.mjs'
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
import { gitOutput, gitRaw } from './common.mjs'
import { currentBranch } from './identifiers.mjs'

// ---------- Work item index and relation summary ----------

// Work items of the current tree, read from disk (uncommitted changes included): [{ id, directory,
// data (spec header), facts (see versionFacts), path (absolute) }], sorted by directory name.
// Directories without spec.md are ignored.
function workItemsHere(projectRoot, config) {
  const workItemsRoot = resolve(projectRoot, config.workItemsDir)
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
    return [{ id, directory: name, data, path, facts: versionFacts({ data, specBody: body, planText, files: readdirSync(path) }) }]
  })
}

// Objects requested through `git cat-file --batch` (requests on stdin, so no command line limit).
function catFileBatch(projectRoot, requests) {
  if (!requests.length) {
    return []
  }
  const result = spawnSync('git', ['cat-file', '--batch'], { cwd: projectRoot, input: `${requests.join('\n')}\n`, maxBuffer: 256 * 1024 * 1024 })
  if (result.status !== 0) {
    throw new Error(result.error?.message || result.stderr?.toString().trim() || 'git cat-file')
  }
  return parseCatFileBatch(result.stdout)
}

// Every work item known in the current tree and in the other branches (local and remote), read
// with a constant number of git calls whatever the number of branches: a repository check, the
// refs (with the date of their last commit), the work items tree of each ref, then, for each
// distinct work item directory (branches mostly share the same ones), its file list, its spec
// and its plan. Only the facts of each
// version are kept (header, slice count, files...), not the texts. A branch entry carries
// `date` (unix time of the last commit) and `local` (a local branch, not a remote-tracking one).
// `current` (the current branch) can be passed by a caller that already has it. Outside a git
// repository there is no ref: only the current tree is indexed. Inside a repository the refs are
// read even without a current branch (orphan branch before its first commit).
export function workItemIndex(projectRoot, config, current = null) {
  current ??= currentBranch(projectRoot)
  const refsOutput = gitOutput(projectRoot, ['rev-parse', '--git-dir']) === null
    ? ''
    : gitRaw(projectRoot, ['for-each-ref', '--format=%(refname)%00%(symref)%00%(committerdate:unix)', 'refs/heads', 'refs/remotes'])
  const refs = refsOutput
    .split('\n')
    .map((line) => line.split('\0'))
    .filter(([ref, symref]) => ref && !symref && (current === null || ref !== `refs/heads/${current}`))
    .map(([ref, , date]) => ({ ref, date: Number(date) || 0 }))
  const workItemsTrees = catFileBatch(projectRoot, refs.map(({ ref }) => `${ref}:${config.workItemsDir}`))
  const directories = refs.flatMap(({ ref, date }, index) => {
    const tree = workItemsTrees[index]
    const version = { branch: shortRefName(ref), date, local: ref.startsWith('refs/heads/') }
    return tree?.type === 'tree' ? workItemTreesOf(tree.content, tree.id.length / 2).map((entry) => ({ ...entry, ...version })) : []
  })
  const distinctTrees = [...new Set(directories.map((directory) => directory.tree))]
  const objects = catFileBatch(projectRoot, distinctTrees.flatMap((tree) => [tree, `${tree}:${FIXED_NAMES.spec}`, `${tree}:${FIXED_NAMES.plan}`]))
  const facts = new Map(distinctTrees.map((tree, index) => {
    const [listing, spec, plan] = objects.slice(index * 3, index * 3 + 3)
    if (!spec) {
      return [tree, null]
    }
    const { data, body } = parseFrontMatter(spec.content.toString('utf8'))
    const files = parseTreeEntries(listing.content, listing.id.length / 2).map((entry) => entry.name)
    return [tree, versionFacts({ data, specBody: body, planText: plan?.content.toString('utf8') ?? null, files })]
  }))
  const branchHeaders = directories
    .filter((directory) => facts.get(directory.tree))
    .map(({ id, branch, date, local, directory, tree }) => ({ id, branch, date, local, directory, data: facts.get(tree).data, facts: facts.get(tree) }))
  return buildWorkItemIndex(workItemsHere(projectRoot, config), branchHeaders)
}

// Follow-ups (F<n> ids) of the reports of the work items cited as <ID>/F<n> in rel_origin, read from
// the current tree: Map id → ids; a work item without a readable report is left out.
export function citedFollowUps(index, data) {
  const reports = new Map()
  for (const [id] of followUpReferencesOf({ here: data, branches: [] })) {
    const path = index.get(id)?.herePath
    const reportPath = path ? join(path, FIXED_NAMES.report) : null
    if (reportPath && existsSync(reportPath)) {
      reports.set(id, parseFollowUps(readFileSync(reportPath, 'utf8')).map((followUp) => followUp.id))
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
