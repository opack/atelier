// title command: the title of the active work item, rendered with the format of the argument or of the option.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { FIXED_NAMES, parseFrontMatter } from '../common.mjs'
import { headerProblem } from '../header.mjs'
import { workItemVocabulary } from '../language.mjs'
import { isOnBranch } from '../pointer.mjs'
import { lotOrderOf } from '../epic-lots.mjs'
import { parseRelations } from '../relations.mjs'
import { sliceState } from '../slices.mjs'
import { epicIdOf, formatError, isOff, renderTitle, titleSummary } from '../title.mjs'
import { findProjectRoot, resolveConfig } from './common.mjs'
import { findWorkItemDirectory } from './identifiers.mjs'
import { activeState } from './next-step.mjs'
import { isEpic } from './relations.mjs'

const OPTION_VARIABLE = 'CLAUDE_PLUGIN_OPTION_SESSION_TITLE_FORMAT'

// The default format is the default of the option: plugin.json is its only home.
function defaultFormat() {
  const manifest = JSON.parse(readFileSync(new URL('../../.claude-plugin/plugin.json', import.meta.url), 'utf8'))
  return manifest.userConfig.session_title_format.default
}

// The format to render: the argument if given (even empty), else the option, else (absent, empty or blank) the default.
export function resolveFormat(argumentList, environment = process.env) {
  if (argumentList.length > 0) return argumentList[0]
  return environment[OPTION_VARIABLE]?.trim() || defaultFormat()
}

// The order of the lot citing the work item in the plan of its parent EPIC, read in the current tree
// (working files included) from the folder of the EPIC, in its language: no index of branches. '' when there
// is none, or when the EPIC is unreadable.
function lotOf(projectRoot, config, id, parents) {
  const epic = epicIdOf(parents)
  const directory = epic && findWorkItemDirectory(projectRoot, config, epic)
  const planPath = directory && join(directory, FIXED_NAMES.plan)
  if (!planPath || !existsSync(planPath)) return ''
  const specPath = join(directory, FIXED_NAMES.spec)
  const data = existsSync(specPath) ? parseFrontMatter(readFileSync(specPath, 'utf8')).data : {}
  return headerProblem(data) ? '' : lotOrderOf(readFileSync(planPath, 'utf8'), id, workItemVocabulary(data))
}

// The summary facts of the active work item, from the light state (the index of all branches only for an
// EPIC); null when there is no usable work item (none, several candidates, no spec, unusable companion).
// `resolved` is the result of `resolveConfig`, passed by a caller that already has it.
export function activeTitleFacts(projectRoot, resolved = resolveConfig(projectRoot)) {
  const { config, roots } = resolved
  if (roots.problem || !config) return null
  const { branch, workItem, next, unreadable } = activeState(projectRoot, config, isEpic)
  if (!workItem?.spec) return null
  const { data } = workItem.spec
  // The slices of an unreadable work item are in a plan that is not read.
  const { slice, sliceCount } = unreadable ? { slice: null, sliceCount: null } : sliceState(workItem)
  const parents = parseRelations(data).parent
  return {
    id: workItem.id,
    title: data.title,
    type: data.type,
    status: data.status ?? 'draft',
    hasPlan: workItem.files.includes(FIXED_NAMES.plan),
    nextCommand: next.command,
    parents,
    lot: lotOf(projectRoot, config, workItem.id, parents),
    slice,
    sliceCount,
    branch: isOnBranch(branch) ? branch : '',
  }
}

export function commandTitle(argumentList) {
  if (argumentList.length > 1) {
    console.error('« atelier title » attend un seul format : mettez le format entre guillemets (par exemple « atelier title "{id} {title}" »).')
    process.exit(1)
  }
  const format = resolveFormat(argumentList)
  if (isOff(format)) return
  // An invalid format is an error even without an active work item.
  const problem = formatError(format)
  if (problem) {
    console.error(problem)
    process.exit(1)
  }
  const facts = activeTitleFacts(findProjectRoot())
  if (!facts) return
  const summary = titleSummary(facts)
  // The format was validated above: rendering cannot fail.
  console.log(renderTitle(format, summary).title)
}
