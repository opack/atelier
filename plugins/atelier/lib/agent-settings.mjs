// Model and effort of the atelier subagents: resolved from the command argument, then the choice of
// the plan, then the user's plugin option, then the default. The planner also gets the supervision
// level wished for the plan. Pure logic, no I/O.

import { SUPERVISION_LEVELS, wishedSupervision } from './supervision.mjs'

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

// Agents whose skill handles the leftover words itself: build stops on a mistyped model or effort.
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

function parseArgument(args, levels) {
  const found = { model: [], effort: [], level: [] }
  const rest = []
  for (const word of String(args ?? '').split(/\s+/).filter(Boolean)) {
    const lower = word.toLowerCase()
    if (MODELS.includes(lower)) {
      found.model.push(lower)
    } else if (EFFORTS.includes(lower)) {
      found.effort.push(lower)
    } else if (levels.includes(lower)) {
      found.level.push(lower)
    } else {
      rest.push(word)
    }
  }
  return { found, rest: rest.join(' ') }
}

function argumentRefusal(kind, values) {
  const distinct = [...new Set(values)]
  if (distinct.length < 2) return null
  const label = { model: 'modèles', effort: 'efforts', level: 'niveaux' }[kind]
  return `Argument : plusieurs ${label} différents (${distinct.join(', ')}). Indique-en un seul.`
}

function refusedSettings(refusal, { rest = '', warnings = [] } = {}) {
  return { model: null, effort: null, sources: { model: null, effort: null }, rest, warnings, refusal }
}

// The model and the effort, each with its source: the argument, else the choice of the plan, else the
// user option, else the recommended value. A user option the plan sets aside is warned of.
function chosenSettings(agent, { found, planChoice, user, recommended, warnings }) {
  const settings = { sources: {} }
  for (const kind of ['model', 'effort']) {
    if (found[kind].length) {
      settings[kind] = found[kind][0]
      settings.sources[kind] = SOURCE.argument
    } else if (planChoice?.[kind]) {
      settings[kind] = planChoice[kind]
      settings.sources[kind] = SOURCE.plan
      if (user[kind] && user[kind] !== planChoice[kind]) {
        warnings.push(setAsideWarning(agent, kind, user[kind], planChoice[kind]))
      }
    } else if (user[kind]) {
      settings[kind] = user[kind]
      settings.sources[kind] = SOURCE.user
    } else {
      settings[kind] = recommended[kind]
      settings.sources[kind] = SOURCE.default
    }
  }
  return settings
}

// `planChoice`: { model, effort } chosen by the plan for this subagent, null for the one not chosen.
// `recommendedEffort` replaces the default effort of the agent. `epic`, `config` and `configLabel` (the
// work item and the project of the plan) only matter to the planner.
export function resolveAgentSettings(agent, { userModel, userEffort, args, planChoice, recommendedEffort, epic, config, configLabel } = {}) {
  const defaults = Object.hasOwn(AGENT_DEFAULTS, agent) ? AGENT_DEFAULTS[agent] : null
  if (!defaults) {
    return refusedSettings(`Sous-agent inconnu : ${agent} (connus : ${Object.keys(AGENT_DEFAULTS).join(', ')}).`)
  }
  const warnings = []
  const isPlanner = agent === 'planner'
  const levels = isPlanner ? SUPERVISION_LEVELS : []
  const { found, rest } = parseArgument(args, levels)
  const refusal = argumentRefusal('model', found.model) ?? argumentRefusal('effort', found.effort) ?? argumentRefusal('level', found.level)
  if (refusal) {
    return refusedSettings(refusal, { rest, warnings })
  }
  const wished = isPlanner ? wishedSupervision({ argument: found.level[0], config, configLabel, epic }) : null
  if (wished?.refusal) {
    return refusedSettings(wished.refusal, { rest, warnings })
  }
  const user = {
    model: userValue(agent, 'model', userModel, MODELS, warnings),
    effort: userValue(agent, 'effort', userEffort, EFFORTS, warnings),
  }
  const recommended = { model: defaults.model, effort: recommendedEffort ?? defaults.effort }
  const settings = chosenSettings(agent, { found, planChoice, user, recommended, warnings })
  if (rest && !AGENTS_WITH_REST.has(agent)) {
    const level = isPlanner ? `un niveau (${levels.join(', ')}), ` : ''
    warnings.push(`Argument « ${rest} » ignoré : seuls ${level}un modèle (${MODELS.join(', ')}) et un effort (${EFFORTS.join(', ')}) sont attendus.`)
  }
  const supervision = wished && { supervision: { level: wished.level, source: wished.source } }
  return { ...settings, ...supervision, rest, warnings, refusal: null }
}
