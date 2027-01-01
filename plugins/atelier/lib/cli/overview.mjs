// overview command: the overview of the work items, its model (`--json`) and its page (`--html`, `--open`).

import { shownVersions } from '../list-versions.mjs'
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { OVERVIEW_USAGE, documentCandidates, documentsOf, followUpReports, overviewModel, parseOverviewArguments } from '../overview.mjs'
import { renderOverviewPage } from '../overview-page.mjs'
import { urlPathOf } from '../overview-page-links.mjs'
import { explorerFor } from '../list-open.mjs'
import { fetchWarning } from '../pointer-fetch.mjs'
import { launch } from './list-open.mjs'
import { deliveryLines, unverifiableWarnings } from '../delivery.mjs'
import { deliveryProofs } from './delivery.mjs'
import { atelierRootOf, FIXED_NAMES } from '../common.mjs'
import { catFileBatch, findProjectRoot, requireConfig } from './common.mjs'
import { clearBaseRefCache, currentBranch } from './identifiers.mjs'
import { defaultBranchRemote, fetchRemote } from './remote.mjs'
import { readProjectRefs, readWorkItemIndex } from './relations.mjs'
import { declaredResolver, deliveryRefs, readyOfIndex } from './ready.mjs'
import { baseProblemOf, projectDeclaredBase } from './integration.mjs'
import { parentsOf, parseRelations } from '../relations.mjs'
import { problemsInputs, referenceFromRefs } from './problems.mjs'
import { historyInputs } from './history.mjs'
import { ensureAtelierDirectory } from './companion.mjs'

// Default page, at the root of the working copy of the project (never in the companion).
const DEFAULT_PAGE = join('.atelier', 'overview.html')

// Revision of the committed tree of the reference branch: its full ref, or HEAD when it is the current
// branch; undefined when the reference branch is unknown.
const referenceRevision = ({ referenceBranch, branch, fullRefs }) => (referenceBranch === branch ? 'HEAD' : fullRefs.get(referenceBranch))

// Full ref of the branch `name` among the refs read (`branchRefs`), or undefined.
function fullRefOf(branchRefs, name) {
  const found = branchRefs.find(({ branch }) => branch === name)
  return found && `refs/${found.local ? 'heads' : 'remotes'}/${found.branch}`
}

// The whole overview depends on the base that the configuration declares: when it cannot be read in the project,
// it is said even without a work item to judge.
function warnProjectBase(projectRoot, config) {
  const declared = projectDeclaredBase(config)
  const problem = declared && baseProblemOf(projectRoot, config, { declared })
  if (problem) {
    console.error(`Attention : ${problem}`)
  }
}

// The branches of the project of a companion: its refs, its reference branch, which is the one that `branchBase`
// declares (null when gone, never replaced), else the default branch (ADR 0083), and `declaredNameOf` (see
// declaredResolver).
function companionProjectBranches(projectRoot, config) {
  const { branchRefs, symrefs } = readProjectRefs(projectRoot)
  const declaredNameOf = declaredResolver(projectRoot, new Set(branchRefs.map(({ branch }) => branch)), null)
  const declared = projectDeclaredBase(config)
  const referenceBranch = declared ? declaredNameOf(declared) : referenceFromRefs(projectRoot, branchRefs, symrefs)
  return { refs: branchRefs, referenceBranch, declaredNameOf }
}

// Where the code of a work item of a companion is proven delivered: the full ref, in the project, of the branch
// where it is delivered (see deliveryRefs), null when that base is gone.
function proofRefs(config, index, { refs, referenceBranch, declaredNameOf }) {
  const deliveryRefOf = deliveryRefs(index, {
    projectDeclared: projectDeclaredBase(config),
    defaultRef: fullRefOf(refs, referenceBranch),
    declaredRefOf: (declared) => fullRefOf(refs, declaredNameOf(declared)) ?? null,
  })
  return ({ id, data }) => deliveryRefOf({ parent: parentsOf(index, id, parseRelations(data).parent)[0] ?? null, header: data })
}

// Reports of the work items done in the reference branch: Map id → text, read in one batch in the
// repository holding the documents. An object missing from the tree has no entry.
function readReports(projectRoot, config, index, { referenceBranch, branch, fullRefs }) {
  const wanted = followUpReports(index, { referenceBranch, currentBranch: branch })
  const ref = referenceRevision({ referenceBranch, branch, fullRefs })
  if (!wanted.length || !ref) {
    return new Map()
  }
  const objects = catFileBatch(atelierRootOf(projectRoot, config), wanted.map(({ directory }) => `${ref}:${config.workItemsDir}/${directory}/${FIXED_NAMES.report}`))
  return new Map(wanted.flatMap(({ id }, position) => objects[position]?.type === 'blob' ? [[id, objects[position].content.toString('utf8')]] : []))
}

// Documents of the work items in the current tree of the repository that holds them.
function readDocuments(projectRoot, config, index) {
  const root = atelierRootOf(projectRoot, config)
  const isFile = ({ path }) => statSync(join(root, path), { throwIfNoEntry: false })?.isFile()

  return documentsOf(documentCandidates(index, config.workItemsDir).filter(isFile))
}

// Address of the root of the repository of the documents, seen from the page written at `target`: relative,
// except on another volume of Windows, where no relative path leads.
function documentsBaseOf(target, documentsRoot) {
  const path = relative(dirname(target), documentsRoot)
  if (isAbsolute(path)) {
    return `${pathToFileURL(path).href}/`
  }
  return path === '' ? '' : `${urlPathOf(path)}/`
}

function fail(message) {
  console.error(message)
  process.exit(1)
}

// Writes the page at `target` (directories created, existing page replaced); exits on failure.
function writePage(target, html) {
  try {
    if (statSync(target, { throwIfNoEntry: false })?.isDirectory()) {
      fail(`Le chemin ${target} est un dossier : indiquer un fichier.`)
    }
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, html)
  } catch (error) {
    fail(`La page n’a pas pu être écrite dans ${target} : ${error.message}`)
  }
}

// Opens the page at `target`; returns what to say of it, its path included.
async function openPage(target) {
  const explorer = explorerFor(process.platform, process.env)
  if (!explorer.command) {
    return `${target}\nLa page n’a pas été ouverte : ${explorer.reason}.`
  }
  const { error, code } = await launch(explorer.command, target)
  if (error) {
    return `${target}\n${explorer.command} n’a pas pu être lancé : ${error.message}. La page n’a pas été ouverte.`
  }
  if (code && !explorer.ignoreExitCode) {
    return `${target}\n${explorer.command} a échoué (code ${code}) : la page n’a pas été ouverte.`
  }
  return `Page ouverte : ${target}`
}

export async function commandOverview(argumentList) {
  const parsed = parseOverviewArguments(argumentList)
  if (parsed.error) {
    fail(`${parsed.error}\n${OVERVIEW_USAGE}`)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  // Fetched once, before any read of a ref, never pruned; in a companion, the project only (ADR 0018).
  // A fetch that is not done never stops the command: its cause goes to the error output.
  const fetched = fetchRemote(projectRoot, null)
  clearBaseRefCache()
  const warning = fetchWarning(fetched)
  if (warning) console.error(warning)
  // Read once, before the reads: the end of the window of the history.
  const generatedAt = new Date().toISOString()
  const branch = currentBranch(atelierRootOf(projectRoot, config))
  // One construction of the index, shared by all the sections.
  const { index, refs, fullRefs, branchRefs, symrefs } = readWorkItemIndex(projectRoot, config, branch)
  const { report, states, referenceBranch, deliveryRefOf, integrationOf, saidProjectBase } = readyOfIndex(projectRoot, config, branch, index, refs)
  if (!saidProjectBase) {
    warnProjectBase(projectRoot, config)
  }
  const versions = shownVersions(index, branch)
  // In a companion, the index reads the refs of the companion: those of the project, and its own reference
  // branch, attach the bypasses of the history.
  const project = config.mode === 'companion' ? companionProjectBranches(projectRoot, config) : null
  const projectBranches = project ?? { refs: branchRefs, referenceBranch }
  // In a companion, git is asked whether the code of the done work items reached the branch where each is
  // delivered. The remote is asked for the commits that the clone lacks only when the fetch above reached it.
  const proofs = project
    ? deliveryProofs(projectRoot, versions, {
      referenceRefOf: proofRefs(config, index, project),
      remote: fetched.outcome === 'done' ? defaultBranchRemote(projectRoot).remote : null,
    })
    : new Map()
  for (const line of unverifiableWarnings(proofs)) {
    console.error(line)
  }
  const model = overviewModel({
    index,
    versions,
    ready: report,
    states,
    referenceBranch,
    deliveryRefOf,
    fetch: fetched,
    reports: readReports(projectRoot, config, index, { referenceBranch, branch, fullRefs }),
    documents: readDocuments(projectRoot, config, index),
    currentBranch: branch,
    mode: config.mode === 'companion' ? 'companion' : 'project',
    generatedAt,
    historyInput: historyInputs(projectRoot, config, generatedAt, index, referenceRevision({ referenceBranch, branch, fullRefs }), { ...projectBranches, versions }),
    problemsInput: problemsInputs(projectRoot, config, branchRefs, symrefs, { branch, refs, referenceBranch, integrationOf, projectRefs: project?.refs }),
    deliveryProofs: proofs,
  })
  if (parsed.mode === 'json') {
    console.log(JSON.stringify(model, null, 2))
    return
  }
  const target = parsed.path === null ? join(projectRoot, DEFAULT_PAGE) : resolve(process.cwd(), parsed.path)
  if (parsed.path === null) {
    ensureAtelierDirectory(projectRoot, config)
  }
  writePage(target, renderOverviewPage(model, { documentsBase: documentsBaseOf(target, atelierRootOf(projectRoot, config)) }))
  const outcome = parsed.mode === 'html' ? target : await openPage(target)
  console.log([outcome, ...deliveryLines(proofs)].join('\n'))
}
