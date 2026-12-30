// overview command: the overview of the work items, its model (`--json`) and its page (`--html`, `--open`).

import { shownVersions } from '../list-versions.mjs'
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { OVERVIEW_USAGE, followUpReports, overviewModel, parseOverviewArguments } from '../overview.mjs'
import { renderOverviewPage } from '../overview-page.mjs'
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
import { readyOfIndex } from './ready.mjs'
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
  const { report, states, referenceBranch, integrationOf } = readyOfIndex(projectRoot, config, branch, index, refs)
  const versions = shownVersions(index, branch)
  // In a companion, the index reads the refs of the companion: those of the project, and its own default
  // branch, attach the bypasses of the history.
  const project = config.mode === 'companion' ? readProjectRefs(projectRoot) : null
  const projectBranches = project
    ? { refs: project.branchRefs, referenceBranch: referenceFromRefs(projectRoot, project.branchRefs, project.symrefs) }
    : { refs: branchRefs, referenceBranch }
  // In a companion, git is asked whether the code of the done work items reached the reference branch. The
  // remote is asked for the commits that the clone lacks only when the fetch above reached it.
  const proofs = project
    ? deliveryProofs(projectRoot, versions, {
      referenceRef: fullRefOf(project.branchRefs, projectBranches.referenceBranch),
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
    fetch: fetched,
    reports: readReports(projectRoot, config, index, { referenceBranch, branch, fullRefs }),
    currentBranch: branch,
    mode: config.mode === 'companion' ? 'companion' : 'project',
    generatedAt,
    historyInput: historyInputs(projectRoot, config, generatedAt, index, referenceRevision({ referenceBranch, branch, fullRefs }), { ...projectBranches, versions }),
    problemsInput: problemsInputs(projectRoot, config, branchRefs, symrefs, { branch, refs, referenceBranch, integrationOf, projectRefs: project?.branchRefs }),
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
  writePage(target, renderOverviewPage(model))
  const outcome = parsed.mode === 'html' ? target : await openPage(target)
  console.log([outcome, ...deliveryLines(proofs)].join('\n'))
}
