// Subagent settings command: agent-settings.

import { AGENT_DEFAULTS, PLAN_AGENTS, PLAN_CHOICES, resolveAgentSettings } from '../agent-settings.mjs'
import { planChoiceOf } from '../slices.mjs'
import { findProjectRoot, loadConfigOrFail } from './common.mjs'
import { activeWorkItem } from './identifiers.mjs'
import { requireReadablePlan, requireWorkItemVocabulary } from './language.mjs'

// ---------- Model and effort of a subagent ----------

const OPTION_FLAGS = { '--user-model': 'userModel', '--user-effort': 'userEffort', '--args': 'args' }

function usage(message) {
  console.error(`${message}\nUsage : atelier agent-settings <${Object.keys(AGENT_DEFAULTS).join(' | ')}> [--user-model <modèle>] [--user-effort <effort>] [--args <arguments>]`)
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
  const result = resolveAgentSettings(agent, { ...values, planChoice: activePlanChoice(agent) })
  if (result.refusal) {
    console.error(`atelier : ${result.refusal}`)
    process.exit(2)
  }
  const { model, effort, sources, rest: remaining, warnings } = result
  const planChoices = agent === 'planner' ? PLAN_CHOICES : undefined
  console.log(JSON.stringify({ agent, model, effort, sources, rest: remaining, warnings, planChoices }, null, 2))
}
