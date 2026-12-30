// Supervision levels: the values allowed, the level wished for a plan, the level in force of a work item, when it
// may change and its shown name.
// Pure functions: no access to the disk, git or the environment.

import { specStatus } from './common.mjs'
import { isEpicHeader } from './integration.mjs'
import { VOCABULARY } from './vocabulary.mjs'

export const SUPERVISION_LEVELS = ['full', 'light', 'minimal']
export const DEFAULT_SUPERVISION = 'full'

// The strictest of `levels` (SUPERVISION_LEVELS goes from the strictest to the loosest), null without any.
export const strictestLevel = (levels) => SUPERVISION_LEVELS.find((level) => levels.includes(level)) ?? null

const ALLOWED_LEVELS = `valeurs admises : ${SUPERVISION_LEVELS.join(', ')}`

// Problem of the `supervision` key of the configuration file (`configLabel`), or null.
// A declared `null` is an error, not an absence: the key is tested with `hasOwn`.
export function configSupervisionProblem(config, configLabel) {
  if (!config || !Object.hasOwn(config, 'supervision') || config.supervision === '') {
    return null
  }
  if (SUPERVISION_LEVELS.includes(config.supervision)) {
    return null
  }
  return `Configuration : « supervision » vaut ${JSON.stringify(config.supervision)} dans ${configLabel} (${ALLOWED_LEVELS}).`
}

// The supervision in force of a work item, from its spec header: the level the CLI wrote there
// (`slice_supervision`), as { supervision, supervisionProblem }. Both are null while none is written: an
// EPIC has no level because no command writes one to it. Another value gives a problem and never a fallback.
export function supervisionInForce(data) {
  const value = data.slice_supervision
  if (!value) {
    return { supervision: null, supervisionProblem: null }
  }
  if (SUPERVISION_LEVELS.includes(value)) {
    return { supervision: value, supervisionProblem: null }
  }
  return { supervision: null, supervisionProblem: `En-tête : « slice_supervision » vaut « ${value} » (${ALLOWED_LEVELS}). Remplace-la : atelier set-supervision <niveau> [raison].` }
}

// The level wished for the plan of a work item, as { level, source, refusal }: the `argument`, else the
// default of the project, else DEFAULT_SUPERVISION. An EPIC has none. It is written nowhere.
export function wishedSupervision({ argument, config, configLabel, epic }) {
  const wished = (level, source, refusal = null) => ({ level, source, refusal })
  if (epic) {
    return wished(null, null, argument ? `Argument : un EPIC n’a pas de niveau de supervision, retire « ${argument} ».` : null)
  }
  if (argument) {
    return wished(argument, 'argument')
  }
  const problem = configSupervisionProblem(config, configLabel)
  if (problem) {
    return wished(null, null, problem)
  }
  return config?.supervision ? wished(config.supervision, 'project') : wished(DEFAULT_SUPERVISION, 'recommended')
}

// Why the conduct of the slice in progress (TDD or level) cannot change, or null: it changes between the
// acceptance of the plan, which the level in force proves, and the closing.
export function conductChangeRefusal(workItem) {
  const { id, spec } = workItem
  if (isEpicHeader(spec.data)) {
    return `${id} est un EPIC : il n’a pas de tranche, ni TDD ni supervision à changer.`
  }
  const status = specStatus(spec)
  if (status !== 'signed') {
    return status === 'draft' ? `la spec de ${id} n’est pas signée.` : `${id} est clos (statut : ${status}).`
  }
  if (!spec.data.slice_supervision) {
    return `le plan de ${id} n’est pas encore accepté : lance /atelier:plan.`
  }
  return null
}

// The title of the entry of decisions.md for a change of level, from `from` to `to`, in slice `slice`, or at
// the review of the whole work item (`slice` null).
export function supervisionEntryTitle(slice, from, to, vocabulary = VOCABULARY) {
  const { sliceSupervision, reviewSupervision } = vocabulary.decisionEntry
  return `${slice === null ? reviewSupervision : `${sliceSupervision} ${slice}`} : ${from} → ${to}`
}

// Shown names of the supervision levels, and of a level that cannot be resolved: displayed text, the
// same whatever the language of the documents.
export const SUPERVISION_LABELS = Object.freeze({
  full: 'supervision complète',
  light: 'supervision légère',
  minimal: 'supervision minimale',
  invalid: 'supervision invalide',
})

// The shown name of the supervision of a work item summary (`supervision`, `supervisionProblem`), or null:
// an EPIC and a work item without spec have no level to show, and a level that is missing because of a
// problem is shown as invalid.
export function supervisionLabel({ supervision, supervisionProblem }) {
  if (supervision) {
    return SUPERVISION_LABELS[supervision]
  }
  return supervisionProblem ? SUPERVISION_LABELS.invalid : null
}
