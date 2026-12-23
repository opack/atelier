// Spec commands: check-spec, sign, and the writes of the spec header and amendments.

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, parseFrontMatter, setFrontMatterValues, toProjectRelativePath, FIXED_NAMES } from '../common.mjs'
import { hasRelations, relationProblems } from '../relations.mjs'
import { configFile } from '../companion.mjs'
import { reducedCommandProblems } from '../checks.mjs'
import { signTraceRefusal } from '../review-traces.mjs'
import { appendAmendmentEntry, checkSpecParts, resolveSupervision } from '../spec.mjs'
import { workItemLanguage, workItemVocabulary } from '../language.mjs'
import { findProjectRoot, gitUserName, loadConfigOrFail, requireConfig, today } from './common.mjs'
import { currentBranch, requireActiveWorkItem } from './identifiers.mjs'
import { lotWarningFor } from './epic-lots.mjs'
import { citedFollowUps, readWorkItemIndex } from './relations.mjs'

// ---------- Spec commands ----------

export function updateSpec(projectRoot, config, values) {
  const workItem = requireActiveWorkItem(projectRoot, config)
  const specPath = join(workItem.directory, FIXED_NAMES.spec)
  // Before the first write: the amendment that may follow needs the language of the spec.
  requireSpecLanguage(workItem.spec.data, shownSpecPath(projectRoot, config, specPath))
  writeFileSync(specPath, setFrontMatterValues(readFileSync(specPath, 'utf8'), values))
  return { workItem, specPath }
}

// The path of the spec as the commands show it: relative to the atelier root, absolute in a companion
// (the documents are outside the project, where the agent works).
export function shownSpecPath(projectRoot, config, specPath) {
  return config.mode === 'companion' ? specPath : toProjectRelativePath(atelierRootOf(projectRoot, config), specPath)
}

export function appendAmendment(specPath, entry) {
  const text = readFileSync(specPath, 'utf8')
  writeFileSync(specPath, appendAmendmentEntry(text, entry, workItemVocabulary(parseFrontMatter(text).data)))
}

// The vocabulary of the documents of the work item, for a command about to read them: an unknown
// language is refused first, with the spec named.
export function requireWorkItemVocabulary(projectRoot, config, workItem) {
  const data = workItem.spec?.data ?? {}
  requireSpecLanguage(data, shownSpecPath(projectRoot, config, join(workItem.directory, FIXED_NAMES.spec)))
  return workItemVocabulary(data)
}

// A spec in an unknown language cannot be read: refused, with the file named.
function requireSpecLanguage(data, shownPath) {
  try {
    workItemLanguage(data, shownPath)
  } catch (error) {
    console.error(error.message)
    process.exit(2)
  }
}

// Spec problems, relations included when atelier is installed, and the configuration problem apart:
// { problems, configProblem, notes }.
function specProblems(projectRoot, config, text, tree = null) {
  const { problems, configProblem } = checkSpecParts(text, config ?? undefined, config ? configFileLabel(projectRoot, config) : undefined)
  const { data } = parseFrontMatter(text)
  if (!hasRelations(data)) {
    return { problems, configProblem, notes: [] }
  }
  if (!config) {
    return { problems, configProblem, notes: ['Relations (rel_*) non vérifiées : atelier n’est pas installé dans ce projet (pas de .claude/atelier.json).'] }
  }
  const { index } = tree ?? readTree(projectRoot, config)
  return { problems: [...problems, ...relationProblems(data, index, citedFollowUps(index, data))], configProblem, notes: [] }
}

// The current branch and the index of the work items, read once.
function readTree(projectRoot, config) {
  const branch = currentBranch(atelierRootOf(projectRoot, config))
  return { branch, index: readWorkItemIndex(projectRoot, config, branch).index }
}

export function commandCheckSpec([path]) {
  const projectRoot = findProjectRoot()
  const config = loadConfigOrFail(projectRoot)
  const text = readFileSync(path, 'utf8')
  const data = parseFrontMatter(text).data
  requireSpecLanguage(data, path)
  // Read once for the relations check and the warning below; the parent may be declared by
  // another version only, so a spec without rel_* is looked up too.
  const tree = config && (hasRelations(data) || data.id) ? readTree(projectRoot, config) : null
  const { problems: gaps, configProblem, notes } = specProblems(projectRoot, config, text, tree)
  notes.forEach((note) => console.log(note))
  // A warning only: the exit code does not change.
  const warning = tree ? lotWarningFor(data, tree) : null
  if (warning) console.log(`Avertissement : ${warning}`)
  if (config) {
    reducedCommandProblems(config).forEach((note) => console.log(note))
  }
  const problems = configProblem ? [...gaps, configProblem] : gaps
  if (problems.length === 0) {
    console.log('Spec complète.')
    return
  }
  console.log(problems.map((problem) => `- ${problem}`).join('\n'))
  process.exitCode = 2
}

export function commandSign() {
  const projectRoot = findProjectRoot()
  const config = requireConfig(projectRoot)
  const workItem = requireActiveWorkItem(projectRoot, config)
  const status = workItem.spec.data.status || 'draft'
  if (status !== 'draft') {
    console.error(`Signature refusée : la spec de ${workItem.id} est déjà « ${status} ». Seule une spec en brouillon se signe.`)
    process.exit(2)
  }
  const specFile = join(workItem.directory, FIXED_NAMES.spec)
  requireSpecLanguage(workItem.spec.data, shownSpecPath(projectRoot, config, specFile))
  const text = readFileSync(specFile, 'utf8')
  // A configuration problem is not a gap of the spec: reported apart, the signature is refused all the same.
  const { problems: gaps, configProblem } = specProblems(projectRoot, config, text)
  if (gaps.length || configProblem) {
    const messages = []
    if (gaps.length) messages.push(`Spec incomplète, signature refusée :\n${gaps.map((problem) => `- ${problem}`).join('\n')}`)
    if (configProblem) messages.push(`Configuration invalide, signature refusée : ${configProblem}`)
    console.error(messages.join('\n'))
    process.exit(2)
  }
  // Checked once the content is complete: the review is of no use on a spec that cannot be signed anyway.
  const traceRefusal = signTraceRefusal(workItem)
  if (traceRefusal) {
    console.error(traceRefusal)
    process.exit(2)
  }
  const { data } = workItem.spec
  const { supervision } = resolveSupervision(data, config)
  const { specPath } = updateSpec(projectRoot, config, {
    // The level is fixed at signature: written in an empty or absent field, a declared one stays.
    ...(supervision && !data.supervision ? { supervision } : {}),
    status: 'signed',
    signed_by: gitUserName(projectRoot),
    signed_at: today(),
  })
  console.log(shownSpecPath(projectRoot, config, specPath))
}

// How the configuration file is named in the supervision problems shown by status: relative to the
// project, absolute in a companion (see shownSpecPath).
export function configFileLabel(projectRoot, config) {
  const file = configFile(atelierRootOf(projectRoot, config))
  return config.mode === 'companion' ? file : toProjectRelativePath(atelierRootOf(projectRoot, config), file)
}
