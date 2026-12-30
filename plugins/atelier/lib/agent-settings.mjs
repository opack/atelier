// Model and effort of the atelier subagents: resolved from the command argument, then the choice of
// the plan, then the user's plugin option, then the default. Pure logic, no I/O.

import { isUnsetOption } from './common.mjs'

export const MODELS = ['sonnet', 'opus', 'haiku', 'fable']
export const EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max']

export const AGENT_DEFAULTS = {
  implementer: { model: 'sonnet', effort: 'medium' },
  'overfit-checker': { model: 'opus', effort: 'medium' },
  planner: { model: 'opus', effort: 'high' },
  reviewer: { model: 'opus', effort: 'high' },
  'spec-critic': { model: 'opus', effort: 'high' },
  'step-runner': { model: 'opus', effort: 'high' },
  'test-reviewer': { model: 'opus', effort: 'high' },
  'test-writer': { model: 'opus', effort: 'high' },
}

// Agents whose model and effort a plan may set, for a slice or for the review of the work item.
export const PLAN_AGENTS = ['implementer', 'overfit-checker', 'reviewer', 'test-writer', 'test-reviewer']

// What the planner is given to choose from. It compares with the recommended values, not with the
// options of the user: the plan is committed and applies to everyone.
export const PLAN_CHOICES = {
  recommended: Object.fromEntries(PLAN_AGENTS.map((agent) => [agent, AGENT_DEFAULTS[agent]])),
  models: MODELS,
  efforts: EFFORTS,
}

// Agents whose command takes other arguments (the slice of a SPIKE for build).
const AGENTS_WITH_REST = new Set(['implementer'])

const SOURCE = { argument: 'argument', plan: 'plan', user: 'user', default: 'recommended' }

// Besides an unset option, "recommandé (…)" follows the recommended value, whatever is in the parentheses.
function isUnset(value) {
  return isUnsetOption(value) || /^recommandé\s*\(.*\)$/i.test(String(value).trim())
}

function optionName(agent, kind) {
  return `${agent.replaceAll('-', '_')}_${kind}`
}

function userValue(agent, kind, value, allowed, warnings) {
  if (isUnset(value)) return null
  const normalized = String(value).trim().toLowerCase()
  if (allowed.includes(normalized)) return normalized
  warnings.push(`Option ${optionName(agent, kind)} : valeur « ${String(value).trim()} » inconnue, ignorée (valeurs possibles : ${allowed.join(', ')}).`)
  return null
}

// Whoever takes over a work item is told that their own preference does not apply.
function setAsideWarning(agent, kind, optionValue, planValue) {
  return `Option ${optionName(agent, kind)} : valeur « ${optionValue} » écartée, le plan choisit « ${planValue} ».`
}

function parseArgument(args) {
  const found = { model: [], effort: [] }
  const rest = []
  for (const word of String(args ?? '').split(/\s+/).filter(Boolean)) {
    const lower = word.toLowerCase()
    if (MODELS.includes(lower)) found.model.push(lower)
    else if (EFFORTS.includes(lower)) found.effort.push(lower)
    else rest.push(word)
  }
  return { found, rest: rest.join(' ') }
}

function argumentRefusal(kind, values) {
  const distinct = [...new Set(values)]
  if (distinct.length < 2) return null
  const label = kind === 'model' ? 'modèles' : 'efforts'
  return `Argument : plusieurs ${label} différents (${distinct.join(', ')}). Indique-en un seul.`
}

// `planChoice`: { model, effort } chosen by the plan for this subagent, null for the one not chosen.
export function resolveAgentSettings(agent, { userModel, userEffort, args, planChoice } = {}) {
  const defaults = Object.hasOwn(AGENT_DEFAULTS, agent) ? AGENT_DEFAULTS[agent] : null
  if (!defaults) {
    return { model: null, effort: null, sources: { model: null, effort: null }, rest: '', warnings: [], refusal: `Sous-agent inconnu : ${agent} (connus : ${Object.keys(AGENT_DEFAULTS).join(', ')}).` }
  }
  const warnings = []
  const { found, rest } = parseArgument(args)
  const refusal = argumentRefusal('model', found.model) ?? argumentRefusal('effort', found.effort)
  if (refusal) {
    return { model: null, effort: null, sources: { model: null, effort: null }, rest, warnings, refusal }
  }
  const user = {
    model: userValue(agent, 'model', userModel, MODELS, warnings),
    effort: userValue(agent, 'effort', userEffort, EFFORTS, warnings),
  }
  const result = { sources: {} }
  for (const kind of ['model', 'effort']) {
    if (found[kind].length) {
      result[kind] = found[kind][0]
      result.sources[kind] = SOURCE.argument
    } else if (planChoice?.[kind]) {
      result[kind] = planChoice[kind]
      result.sources[kind] = SOURCE.plan
      if (user[kind] && user[kind] !== planChoice[kind]) {
        warnings.push(setAsideWarning(agent, kind, user[kind], planChoice[kind]))
      }
    } else if (user[kind]) {
      result[kind] = user[kind]
      result.sources[kind] = SOURCE.user
    } else {
      result[kind] = defaults[kind]
      result.sources[kind] = SOURCE.default
    }
  }
  if (rest && !AGENTS_WITH_REST.has(agent)) {
    warnings.push(`Argument « ${rest} » ignoré : seuls un modèle (${MODELS.join(', ')}) et un effort (${EFFORTS.join(', ')}) sont attendus.`)
  }
  return { model: result.model, effort: result.effort, sources: result.sources, rest, warnings, refusal: null }
}
