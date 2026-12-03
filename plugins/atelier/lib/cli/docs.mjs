// Documentation commands: templates of the plugin and the process section of CLAUDE.md.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { checkProcessProblems, renderProcessSection } from '../docs.mjs'
import { resolveTemplate } from '../conventions.mjs'
import { findProjectRoot, loadConfig, pluginRoot } from './common.mjs'

// ---------- Templates and process section ----------

// The process section rendered from the project's configuration; a refused convention ends the command.
function renderedProcess(projectRoot) {
  const text = readFileSync(join(pluginRoot, 'templates', 'process.md'), 'utf8')
  const config = loadConfig(projectRoot)
  if (!config) return text
  const conventions = {}
  for (const key of ['branchFormat', 'commitFormat']) {
    const resolved = resolveTemplate(config, key)
    if (resolved.error) {
      console.error(resolved.error)
      process.exit(1)
    }
    conventions[key] = resolved.template
  }
  return renderProcessSection(text, { workItemsDir: config.workItemsDir, adrDir: config.adrDir, ...conventions })
}

// Lines of the « Process (atelier) » section missing from the project's CLAUDE.md.
export function commandCheckProcess() {
  const projectRoot = findProjectRoot()
  const claudePath = join(projectRoot, 'CLAUDE.md')
  const missing = checkProcessProblems(
    renderedProcess(projectRoot),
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
  process.stdout.write(name === 'process' ? renderedProcess(findProjectRoot()) : readFileSync(path, 'utf8'))
}
