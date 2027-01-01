// Language of the documents as the commands meet it: the refusal of an unknown one, the unreadable work items
// (header or plan) and the unknown language of the configuration, with the files named as they are shown.

import { basename, join } from 'node:path'
import { atelierRootOf, specStatus, toProjectRelativePath, FIXED_NAMES } from '../common.mjs'
import { configFile } from '../companion.mjs'
import { languageInstruction, languageMessage, languageProblem, projectLanguage, workItemVocabulary } from '../language.mjs'
import { headerProblemMessage, headerProblemMessages } from '../header.mjs'
import { byNumber } from '../list.mjs'
import { needsPlan } from '../slices.mjs'
import { unreadableCause, unreadablePlanCause } from '../work-item-facts.mjs'
import { planFileOf, specFileOf } from './relations.mjs'

// The path of a document of the work item as the commands show it: relative to the atelier root, absolute
// in a companion (the documents are outside the project, where the agent works).
export function shownDocumentFile(projectRoot, config, documentPath) {
  return config.mode === 'companion' ? documentPath : toProjectRelativePath(atelierRootOf(projectRoot, config), documentPath)
}

// The vocabulary of the documents of the work item, for a command about to read them: an unreadable
// one (see headerProblem) is refused first, with the spec named.
export function requireWorkItemVocabulary(projectRoot, config, workItem) {
  const data = workItem.spec?.data ?? {}
  requireReadableSpec(data, shownDocumentFile(projectRoot, config, join(workItem.directory, FIXED_NAMES.spec)))
  return workItemVocabulary(data)
}

// Why the active work item cannot be read, or null: an unreadable spec (see unreadableCause) or, once its
// plan is accepted (see needsPlan), an unreadable plan (see unreadablePlanCause): before, the plan is still to
// be written. A closed work item is shown as before.
export function activeUnreadable(config, workItem) {
  if (!workItem?.spec) {
    return null
  }
  const headerCause = unreadableCause(workItem.spec.data, specFileOf(config, basename(workItem.directory)))
  if (headerCause) {
    return headerCause
  }
  const planAccepted = specStatus(workItem.spec) === 'signed' && !needsPlan(workItem)
  return planAccepted ? activePlanCause(config, workItem) : null
}

function activePlanCause(config, workItem) {
  return unreadablePlanCause(workItem.spec.data, workItem.plan, planFileOf(config, basename(workItem.directory)))
}

// What a message says of an unreadable work item: its spec or its plan, named as shownDocumentFile does, to
// be corrected by hand. On one line, for the status band.
export function unreadableText(projectRoot, config, id, { file, problems, ...headerValue }) {
  const shownPath = shownDocumentFile(projectRoot, config, join(atelierRootOf(projectRoot, config), file))
  return problems
    ? `${id} est illisible, plan à corriger à la main puis à vérifier par atelier check-plan : ${shownPath} : ${problems.join(' ')}`
    : `${id} est illisible, spec à corriger à la main : ${headerProblemMessage(shownPath, headerValue)}`
}

// Refuses a command which depends on the slices when the plan cannot be read, closed work items
// included; a draft has no slices yet. Apart from requireWorkItemVocabulary, to be called after it:
// check-plan, commit-docs and adr stay usable, to correct the plan.
export function requireReadablePlan(projectRoot, config, workItem) {
  const cause = specStatus(workItem.spec) === 'draft' ? null : activePlanCause(config, workItem)
  if (cause) {
    console.error(unreadableText(projectRoot, config, workItem.id, cause))
    process.exit(2)
  }
}

// Reports the unreadable work items among `versions` (see shownVersions) on the standard error.
export function warnUnreadable(projectRoot, config, versions) {
  for (const { id, unreadable } of [...versions].sort(byNumber)) {
    if (unreadable) console.error(`Attention : ${unreadableText(projectRoot, config, id, unreadable)}`)
  }
}

// The unknown language of the configuration, as status reports it without failing, or null.
export function configLanguageProblem(projectRoot, config) {
  const problem = languageProblem(config)
  return problem ? languageMessage(configFileLabel(projectRoot, config), problem.value) : null
}

// The language instruction: of the active work item, of the project without one (or without its spec).
export function activeLanguageInstruction(config, workItem) {
  return languageInstruction(workItem?.spec?.data ?? config)
}

// The language of the project, for a command about to use it: an unknown one is refused first, with the
// configuration file named. Without atelier here (`config` null), the default language.
export function requireProjectLanguage(projectRoot, config) {
  const problem = config ? configLanguageProblem(projectRoot, config) : null
  if (problem) {
    console.error(problem)
    process.exit(1)
  }
  return projectLanguage(config ?? {})
}

// A spec with a header key or value atelier does not know cannot be read: refused, with the file named.
export function requireReadableSpec(data, shownPath) {
  const messages = headerProblemMessages(shownPath, data)
  if (messages.length) {
    console.error(messages.join('\n'))
    process.exit(2)
  }
}

// How the configuration file is named in the configuration problems (supervision, language) shown by
// status: relative to the project, absolute in a companion (see shownDocumentFile).
export function configFileLabel(projectRoot, config) {
  const file = configFile(atelierRootOf(projectRoot, config))
  return config.mode === 'companion' ? file : toProjectRelativePath(atelierRootOf(projectRoot, config), file)
}
