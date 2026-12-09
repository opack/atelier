// overview command: the overview of the work items, its model (`--json`) and its page (`--html`, `--open`).

import { shownVersions } from '../list-versions.mjs'
import { mkdirSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { OVERVIEW_USAGE, overviewModel, parseOverviewArguments } from '../overview.mjs'
import { renderOverviewPage } from '../overview-page.mjs'
import { explorerFor } from '../list-open.mjs'
import { launch } from './list-open.mjs'
import { atelierRootOf } from '../common.mjs'
import { findProjectRoot, requireConfig } from './common.mjs'
import { currentBranch } from './identifiers.mjs'
import { readWorkItemIndex, warnDuplicates } from './relations.mjs'
import { readyOfIndex } from './ready.mjs'
import { ensureAtelierDirectory } from './companion.mjs'

// Default page, at the root of the working copy of the project (never in the companion).
const DEFAULT_PAGE = join('.atelier', 'overview.html')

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

export async function commandOverview(argumentList) {
  const parsed = parseOverviewArguments(argumentList)
  if (parsed.error) {
    fail(`${parsed.error}\n${OVERVIEW_USAGE}`)
  }
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const branch = currentBranch(atelierRootOf(projectRoot, config))
  // One construction of the index, shared by all the sections.
  const { index, refs } = readWorkItemIndex(projectRoot, config, branch)
  warnDuplicates(index)
  const { report, referenceBranch } = readyOfIndex(projectRoot, config, branch, index, refs)
  const model = overviewModel({
    index,
    versions: shownVersions(index, branch),
    ready: report,
    referenceBranch,
    currentBranch: branch,
    mode: config.mode === 'companion' ? 'companion' : 'project',
    generatedAt: new Date().toISOString(),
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
  if (parsed.mode === 'html') {
    console.log(target)
    return
  }
  const explorer = explorerFor(process.platform, process.env)
  if (!explorer.command) {
    console.log(`${target}\nLa page n’a pas été ouverte : ${explorer.reason}.`)
    return
  }
  const { error, code } = await launch(explorer.command, target)
  if (error) {
    console.log(`${target}\n${explorer.command} n’a pas pu être lancé : ${error.message}. La page n’a pas été ouverte.`)
  } else if (code && !explorer.ignoreExitCode) {
    console.log(`${target}\n${explorer.command} a échoué (code ${code}) : la page n’a pas été ouverte.`)
  } else {
    console.log(`Page ouverte : ${target}`)
  }
}
