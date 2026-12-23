// Documentation commands: templates of the plugin and the process section of CLAUDE.md.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkProcessProblems, renderCompanionProcessSection, renderProcessSection } from '../docs.mjs'
import { configFile } from '../companion.mjs'
import { resolveTemplate } from '../conventions.mjs'
import { findProjectRoot, loadConfigOrFail, pluginRoot } from './common.mjs'

// ---------- Templates and process section ----------

// The process section rendered from a configuration, as { text } or, for a refused convention,
// { error } (never exits). In a companion the work items folder and the configuration are the
// absolute ones of the companion, with the line on the commits.
export function renderProcessResult(config) {
  const text = readFileSync(join(pluginRoot, 'templates', 'process.md'), 'utf8')
  if (!config) return { text }
  const conventions = {}
  for (const key of ['branchFormat', 'commitFormat']) {
    const resolved = resolveTemplate(config, key)
    if (resolved.error) return { error: resolved.error }
    conventions[key] = resolved.template
  }
  if (config.mode === 'companion') {
    return { text: renderCompanionProcessSection(text, { workItemsDir: join(config.atelierRoot, config.workItemsDir), adrDir: join(config.atelierRoot, config.adrDir), configFile: configFile(config.atelierRoot), ...conventions }) }
  }
  return { text: renderProcessSection(text, { workItemsDir: config.workItemsDir, adrDir: config.adrDir, ...conventions }) }
}

// The process section rendered from a configuration, a refused convention ending the command.
function renderedProcess(config) {
  const { text, error } = renderProcessResult(config)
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
    renderedProcess(config),
    existsSync(claudePath) ? readFileSync(claudePath, 'utf8') : null,
  )
  if (missing.length === 0) {
    console.log('Section « Process (atelier) » du CLAUDE.md à jour.')
    return
  }
  console.log(`Lignes de la section « Process (atelier) » absentes du CLAUDE.md :\n${missing.join('\n')}`)
  process.exitCode = 2
}

export function commandTemplate([name]) {
  const path = join(pluginRoot, 'templates', `${name}.md`)
  if (!existsSync(path)) {
    console.error(`Template inconnu : ${name}`)
    process.exit(1)
  }
  process.stdout.write(name === 'process' ? renderedProcess(loadConfigOrFail(findProjectRoot())) : readFileSync(path, 'utf8'))
}
