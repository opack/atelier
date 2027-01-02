// Documentation commands: templates of the plugin and the process section of CLAUDE.md.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkProcessProblems, renderCompanionProcessSection, renderProcessSection } from '../docs.mjs'
import { configFile } from '../companion.mjs'
import { FIXED_NAMES, WORK_ITEM_TYPES } from '../common.mjs'
import { resolveTemplate } from '../conventions.mjs'
import { LANGUAGES, languageMessage, projectLanguage, workItemLanguage } from '../language.mjs'
import { VOCABULARIES } from '../vocabulary.mjs'
import { findProjectRoot, loadConfigOrFail, readTemplate } from './common.mjs'
import { activeWorkItem } from './identifiers.mjs'
import { configLanguageProblem, requireProjectLanguage, requireWorkItemVocabulary } from './language.mjs'

// ---------- Templates and process section ----------

// The process section rendered from a configuration, in the language of the project, as { text } or, for an
// unknown language or a refused convention, { error } (never exits). In a companion the work items folder and
// the configuration are the absolute ones of the companion, with the line on the commits.
export function renderProcessResult(projectRoot, config) {
  const problem = config ? configLanguageProblem(projectRoot, config) : null
  if (problem) return { error: problem }
  const language = projectLanguage(config ?? {})
  const text = readTemplate(PROCESS_TEMPLATE, language)
  if (!config) return { text }
  const vocabulary = VOCABULARIES[language]
  const conventions = {}
  for (const key of ['branchFormat', 'commitFormat']) {
    const resolved = resolveTemplate(config, key)
    if (resolved.error) return { error: resolved.error }
    conventions[key] = resolved.template
  }
  if (config.mode === 'companion') {
    return { text: renderCompanionProcessSection(text, { workItemsDir: join(config.atelierRoot, config.workItemsDir), adrDir: join(config.atelierRoot, config.adrDir), configFile: configFile(config.atelierRoot), ...conventions }, vocabulary) }
  }
  return { text: renderProcessSection(text, { workItemsDir: config.workItemsDir, adrDir: config.adrDir, ...conventions }, vocabulary) }
}

// The process section rendered from a configuration, an unknown language of the project or a refused
// convention ending the command.
function renderedProcess(projectRoot, config) {
  const { text, error } = renderProcessResult(projectRoot, config)
  if (error) {
    console.error(error)
    process.exit(1)
  }
  return text
}

// Lines of the « Process (atelier) » section missing from the project's CLAUDE.md.
export function commandCheckProcess() {
  const projectRoot = findProjectRoot()
  const config = loadConfigOrFail(projectRoot)
  if (config?.mode === 'companion') {
    console.error('Ce projet utilise un compagnon : la section Process lui est injectée au démarrage de la session, il n’y a pas de CLAUDE.md à vérifier.')
    process.exit(1)
  }
  const claudePath = join(projectRoot, 'CLAUDE.md')
  const missing = checkProcessProblems(
    renderedProcess(projectRoot, config),
    existsSync(claudePath) ? readFileSync(claudePath, 'utf8') : null,
  )
  if (missing.length === 0) {
    console.log('Section « Process (atelier) » du CLAUDE.md à jour.')
    return
  }
  console.log(`Lignes de la section « Process (atelier) » absentes du CLAUDE.md :\n${missing.join('\n')}`)
  process.exitCode = 2
}

// The templates `atelier template` renders, by file name. A spec opens a new work item, in the language of
// the project unless `--language` names another one; the other documents belong to the active work item.
const SPEC_TEMPLATES = WORK_ITEM_TYPES.map((type) => `spec-${type.toLowerCase()}.md`)
const DOCUMENT_TEMPLATES = [FIXED_NAMES.plan, 'plan-epic.md', FIXED_NAMES.decisions, FIXED_NAMES.review, FIXED_NAMES.report, `${FIXED_NAMES.adr}.md`]
const PROCESS_TEMPLATE = 'process.md'
const LANGUAGE_OPTION = '--language'
const TEMPLATE_USAGE = `Usage : atelier template <nom> [${LANGUAGE_OPTION} <${LANGUAGES.join('|')}>]  (${LANGUAGE_OPTION} : une spec seulement)`

function refuseTemplate(message) {
  console.error(message)
  process.exit(1)
}

// The language asked by the arguments that follow the template name, or null. Any other argument is refused.
function requestedLanguage(file, options) {
  if (!options.length) return null
  const [option, value, ...others] = options
  if (option !== LANGUAGE_OPTION) refuseTemplate(`Argument inconnu : ${option}\n${TEMPLATE_USAGE}`)
  if (others.length) refuseTemplate(`Argument inconnu : ${others[0]}\n${TEMPLATE_USAGE}`)
  if (!SPEC_TEMPLATES.includes(file)) refuseTemplate(`L’option ${LANGUAGE_OPTION} n’est admise que pour une spec (spec-<type>).`)
  if (value === undefined) refuseTemplate(`L’option ${LANGUAGE_OPTION} attend une langue (valeurs admises : ${LANGUAGES.join(', ')}).`)
  if (!LANGUAGES.includes(value)) refuseTemplate(languageMessage(`Option ${LANGUAGE_OPTION}`, value))
  return value
}

// The language of a document template: that of the active work item, else that of the project.
function documentLanguage(projectRoot, config) {
  const workItem = config ? activeWorkItem(projectRoot, config).workItem : null
  if (!workItem?.spec) return requireProjectLanguage(projectRoot, config)
  requireWorkItemVocabulary(projectRoot, config, workItem)
  return workItemLanguage(workItem.spec.data)
}

export function commandTemplate([name, ...options]) {
  if (name === undefined) refuseTemplate(TEMPLATE_USAGE)
  const file = `${name}.md`
  if (![...SPEC_TEMPLATES, ...DOCUMENT_TEMPLATES, PROCESS_TEMPLATE].includes(file)) refuseTemplate(`Template inconnu : ${name}\n${TEMPLATE_USAGE}`)
  const requested = requestedLanguage(file, options)
  // The configuration is read only when the language or the content depends on it.
  if (requested) {
    process.stdout.write(readTemplate(file, requested))
    return
  }
  const projectRoot = findProjectRoot()
  const config = loadConfigOrFail(projectRoot)
  if (file === PROCESS_TEMPLATE) {
    process.stdout.write(renderedProcess(projectRoot, config))
    return
  }
  const language = SPEC_TEMPLATES.includes(file) ? requireProjectLanguage(projectRoot, config) : documentLanguage(projectRoot, config)
  process.stdout.write(readTemplate(file, language))
}
