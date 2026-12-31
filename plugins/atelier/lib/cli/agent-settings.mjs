// Subagent settings command: agent-settings.

import { AGENT_DEFAULTS, EFFORTS, PLAN_AGENTS, PLAN_CHOICES, resolveAgentSettings } from '../agent-settings.mjs'
import { isEpicHeader } from '../integration.mjs'
import { planChoiceOf } from '../slices.mjs'
import { findProjectRoot, loadConfigOrFail } from './common.mjs'
import { activeWorkItem } from './identifiers.mjs'
import { configFileLabel, requireReadablePlan, requireWorkItemVocabulary } from './language.mjs'

// ---------- Model and effort of a subagent ----------

const OPTION_FLAGS = { '--user-model': 'userModel', '--user-effort': 'userEffort', '--recommended-effort': 'recommendedEffort', '--args': 'args' }

function usage(message) {
  console.error(`${message}\nUsage : atelier agent-settings <${Object.keys(AGENT_DEFAULTS).join(' | ')}> [--user-model <modèle>] [--user-effort <effort>] [--recommended-effort <effort>] [--args <arguments>]`)
  process.exit(1)
}

// What the plan of the active work item chooses for `agent`; null for a subagent no plan may set, without
// atelier here and without an active work item. An unreadable spec or plan ends the command: no other value
// stands in for the choice that cannot be read.
function activePlanChoice(agent) {
  if (!PLAN_AGENTS.includes(agent)) {
    return null
  }
  const projectRoot = findProjectRoot()
  const config = loadConfigOrFail(projectRoot)
  if (!config) {
    return null
  }
  const { workItem } = activeWorkItem(projectRoot, config)
  if (!workItem?.spec) {
    return null
  }
  requireWorkItemVocabulary(projectRoot, config, workItem)
  requireReadablePlan(projectRoot, config, workItem)
  return planChoiceOf(workItem, agent)
}

// What the level wished for a plan depends on: the project default and whether the active work item is an EPIC.
function planContext() {
  const projectRoot = findProjectRoot()
  const config = loadConfigOrFail(projectRoot)
  if (!config) {
    return {}
  }
  const epic = isEpicHeader(activeWorkItem(projectRoot, config).workItem?.spec?.data ?? {})
  return { config, configLabel: configFileLabel(projectRoot, config), epic }
}

export function commandAgentSettings([agent, ...rest]) {
  if (!agent || agent.startsWith('--')) usage('Sous-agent manquant.')
  const values = {}
  for (let index = 0; index < rest.length; index += 2) {
    const key = OPTION_FLAGS[rest[index]]
    if (!key) usage(`Option inconnue : ${rest[index]}.`)
    if (Object.hasOwn(values, key)) usage(`Option répétée : ${rest[index]}.`)
    if (index + 1 >= rest.length) usage(`Valeur manquante pour ${rest[index]}.`)
    values[key] = rest[index + 1]
  }
  if (Object.hasOwn(values, 'recommendedEffort') && !EFFORTS.includes(values.recommendedEffort)) {
    usage(`Effort recommandé inconnu : ${values.recommendedEffort}.`)
  }
  const context = agent === 'planner' ? planContext() : {}
  const result = resolveAgentSettings(agent, { ...values, ...context, planChoice: activePlanChoice(agent) })
  if (result.refusal) {
    console.error(`atelier : ${result.refusal}`)
    process.exit(2)
  }
  const { model, effort, sources, supervision, rest: remaining, warnings } = result
  const planChoices = agent === 'planner' ? PLAN_CHOICES : undefined
  console.log(JSON.stringify({ agent, model, effort, sources, supervision, rest: remaining, warnings, planChoices }, null, 2))
}
