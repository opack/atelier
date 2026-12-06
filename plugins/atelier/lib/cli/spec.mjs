// Spec commands: check-spec, sign, and the writes of the spec header and amendments.

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierRootOf, parseFrontMatter, setFrontMatterValues, toProjectRelativePath, FIXED_NAMES } from '../common.mjs'
import { hasRelations, relationProblems } from '../relations.mjs'
import { configFile } from '../companion.mjs'
import { appendAmendmentEntry, checkSpec, resolveSupervision } from '../spec.mjs'
import { findProjectRoot, gitUserName, loadConfigOrFail, requireConfig, today } from './common.mjs'
import { requireActiveWorkItem } from './identifiers.mjs'
import { citedFollowUps, workItemIndex } from './relations.mjs'

// ---------- Spec commands ----------

export function updateSpec(projectRoot, config, values) {
  const workItem = requireActiveWorkItem(projectRoot, config)
  const specPath = join(workItem.directory, FIXED_NAMES.spec)
  writeFileSync(specPath, setFrontMatterValues(readFileSync(specPath, 'utf8'), values))
  return { workItem, specPath }
}

// The path of the spec as the commands show it: relative to the atelier root, absolute in a companion
// (the documents are outside the project, where the agent works).
export function shownSpecPath(projectRoot, config, specPath) {
  return config.mode === 'companion' ? specPath : toProjectRelativePath(atelierRootOf(projectRoot, config), specPath)
}

export function appendAmendment(specPath, entry) {
  writeFileSync(specPath, appendAmendmentEntry(readFileSync(specPath, 'utf8'), entry))
}

// Spec problems, relations included when atelier is installed: { problems, notes }.
function specProblems(projectRoot, config, text) {
  const problems = checkSpec(text, config ?? undefined)
  const { data } = parseFrontMatter(text)
  if (!hasRelations(data)) {
    return { problems, notes: [] }
  }
  if (!config) {
    return { problems, notes: ['Relations (rel_*) non vérifiées : atelier n’est pas installé dans ce projet (pas de .claude/atelier.json).'] }
  }
  const index = workItemIndex(projectRoot, config)
  return { problems: [...problems, ...relationProblems(data, index, citedFollowUps(index, data))], notes: [] }
}

export function commandCheckSpec([path]) {
  const projectRoot = findProjectRoot()
  const { problems, notes } = specProblems(projectRoot, loadConfigOrFail(projectRoot), readFileSync(path, 'utf8'))
  notes.forEach((note) => console.log(note))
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
  const text = readFileSync(join(workItem.directory, FIXED_NAMES.spec), 'utf8')
  const { problems } = specProblems(projectRoot, config, text)
  if (problems.length) {
    console.error(`Spec incomplète, signature refusée :\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
    process.exit(2)
  }
  const { data } = parseFrontMatter(text)
  const { supervision } = resolveSupervision(data, config, configFile(atelierRootOf(projectRoot, config)))
  const { specPath } = updateSpec(projectRoot, config, {
    // The level is fixed at signature: written in an empty or absent field, a declared one stays.
    ...(supervision && !data.supervision ? { supervision } : {}),
    status: 'signed',
    signed_by: gitUserName(projectRoot),
    signed_at: today(),
  })
  console.log(shownSpecPath(projectRoot, config, specPath))
}
