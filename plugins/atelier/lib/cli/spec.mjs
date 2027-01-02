// Spec commands: check-spec, sign, and the writes of the spec header and amendments.

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, parseFrontMatter, setFrontMatterValues, FIXED_NAMES } from '../common.mjs'
import { hasRelations, relationProblems } from '../relations.mjs'
import { reducedCommandProblems } from '../checks.mjs'
import { signTraceRefusal } from '../review-traces.mjs'
import { appendAmendmentEntry, branchBaseProblems, checkSpecInHeaderLanguage } from '../spec.mjs'
import { headerDeclaredBase } from '../integration.mjs'
import { workItemVocabulary } from '../language.mjs'
import { requireReadableSpec, shownDocumentFile } from './language.mjs'
import { findProjectRoot, loadConfigOrFail, requireConfig, today } from './common.mjs'
import { currentBranch, requireActiveWorkItem } from './identifiers.mjs'
import { baseProblemOf } from './integration.mjs'
import { lotWarningFor } from './epic-lots.mjs'
import { citedFollowUps, readWorkItemIndex } from './relations.mjs'
import { requireUserName } from './user.mjs'

// ---------- Spec commands ----------

export function writeSpecHeader(specPath, values) {
  writeFileSync(specPath, setFrontMatterValues(readFileSync(specPath, 'utf8'), values))
}

export function updateSpec(projectRoot, config, values) {
  const workItem = requireActiveWorkItem(projectRoot, config)
  const specPath = join(workItem.directory, FIXED_NAMES.spec)
  // Before the first write: the amendment that may follow needs the language of the spec.
  requireReadableSpec(workItem.spec.data, shownDocumentFile(projectRoot, config, specPath))
  writeSpecHeader(specPath, values)
  return { workItem, specPath }
}

export function appendAmendment(specPath, entry) {
  const text = readFileSync(specPath, 'utf8')
  writeFileSync(specPath, appendAmendmentEntry(text, entry, workItemVocabulary(parseFrontMatter(text).data)))
}

// Spec problems, relations and declared base included when atelier is installed: { problems, notes }.
function specProblems(projectRoot, config, text, tree = null) {
  const problems = checkSpecInHeaderLanguage(text)
  const { data } = parseFrontMatter(text)
  const declared = headerDeclaredBase(data)
  if (!hasRelations(data) && !declared) {
    return { problems, notes: [] }
  }
  if (!config) {
    const notes = hasRelations(data) ? ['Relations (rel_*) non vérifiées : atelier n’est pas installé dans ce projet (pas de .claude/atelier.json).'] : []
    return { problems, notes }
  }
  const { index } = tree ?? readTree(projectRoot, config)
  const relationGaps = relationProblems(data, index, citedFollowUps(index, data))
  const baseGaps = branchBaseProblems(data, index, baseProblemOf(projectRoot, config, { declared }))
  return { problems: [...problems, ...relationGaps, ...baseGaps], notes: [] }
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
  requireReadableSpec(data, path)
  // Read once for the relations check and the warning below; the parent may be declared by
  // another version only, so a spec without rel_* is looked up too.
  const tree = config && (hasRelations(data) || data.id) ? readTree(projectRoot, config) : null
  const { problems, notes } = specProblems(projectRoot, config, text, tree)
  notes.forEach((note) => console.log(note))
  // A warning only: the exit code does not change.
  const warning = tree ? lotWarningFor(data, tree) : null
  if (warning) console.log(`Avertissement : ${warning}`)
  if (config) {
    reducedCommandProblems(config).forEach((note) => console.log(note))
  }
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
  const signer = requireUserName()
  const status = workItem.spec.data.status || 'draft'
  if (status !== 'draft') {
    console.error(`Signature refusée : la spec de ${workItem.id} est déjà « ${status} ». Seule une spec en brouillon se signe.`)
    process.exit(2)
  }
  const specFile = join(workItem.directory, FIXED_NAMES.spec)
  requireReadableSpec(workItem.spec.data, shownDocumentFile(projectRoot, config, specFile))
  const text = readFileSync(specFile, 'utf8')
  const { problems } = specProblems(projectRoot, config, text)
  if (problems.length) {
    console.error(`Spec incomplète, signature refusée :\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
    process.exit(2)
  }
  // Checked once the content is complete: the review is of no use on a spec that cannot be signed anyway.
  const traceRefusal = signTraceRefusal(workItem)
  if (traceRefusal) {
    console.error(traceRefusal)
    process.exit(2)
  }
  const { specPath } = updateSpec(projectRoot, config, { status: 'signed', signed_by: signer, signed_at: today() })
  console.log(shownDocumentFile(projectRoot, config, specPath))
}
