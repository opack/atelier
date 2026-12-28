// Supervision levels: the values allowed, the level in force of a work item and its shown name.
// Pure functions: no access to the disk, git or the environment.

import { isEpicHeader } from './integration.mjs'

// ---------- Supervision level ----------

export const SUPERVISION_LEVELS = ['full', 'light', 'minimal']
export const DEFAULT_SUPERVISION = 'full'

// The strictest of `levels` (SUPERVISION_LEVELS goes from the strictest to the loosest), null without any.
export const strictestLevel = (levels) => SUPERVISION_LEVELS.find((level) => levels.includes(level)) ?? null

const ALLOWED_LEVELS = `valeurs admises : ${SUPERVISION_LEVELS.join(', ')}`

// An empty or absent value means "not declared".
export const declared = (value) => value !== undefined && value !== ''

// Problem of the `supervision` field of the spec header, or null.
export function specSupervisionProblem(value) {
  if (!declared(value) || SUPERVISION_LEVELS.includes(value)) {
    return null
  }
  return `En-tête : « supervision » vaut « ${value} » (${ALLOWED_LEVELS}). Corrige la valeur (par amendement si la spec est signée) ; en brouillon, un champ vide prend le défaut du projet.`
}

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
// (`slice_supervision`), as { supervision, supervisionProblem }. Both are null while none is written and
// for an EPIC, which has none; another value gives a problem and never a fallback.
export function supervisionInForce(data) {
  const value = String(data.slice_supervision ?? '').trim()
  if (!value || isEpicHeader(data)) {
    return { supervision: null, supervisionProblem: null }
  }
  if (SUPERVISION_LEVELS.includes(value)) {
    return { supervision: value, supervisionProblem: null }
  }
  return { supervision: null, supervisionProblem: `En-tête : « slice_supervision » vaut « ${value} » (${ALLOWED_LEVELS}). Remplace-la : atelier set-supervision <niveau> <raison>.` }
}

// Shown names of the supervision levels, and of a level that cannot be resolved: displayed text, the
// same whatever the language of the documents.
export const SUPERVISION_LABELS = Object.freeze({
  full: 'supervision complète',
  light: 'supervision légère',
  minimal: 'supervision minimale',
  invalid: 'supervision invalide',
})

// The shown name of the supervision of a work item summary (`supervision`, `supervisionProblem`, `type`),
// or null: an EPIC and a work item without spec have no level to show, and a level that is missing
// because of a problem is shown as invalid.
export function supervisionLabel({ supervision, supervisionProblem, type }) {
  if (supervision) {
    return SUPERVISION_LABELS[supervision] ?? null
  }
  return supervisionProblem && !isEpicHeader({ type }) ? SUPERVISION_LABELS.invalid : null
}
