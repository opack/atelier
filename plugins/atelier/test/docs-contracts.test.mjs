import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { commands } from '../lib/cli.mjs'

const pluginRoot = fileURLToPath(new URL('..', import.meta.url))
const repositoryRoot = join(pluginRoot, '..', '..')
const userConfig = JSON.parse(readFileSync(join(pluginRoot, '.claude-plugin', 'plugin.json'), 'utf8')).userConfig

const skippedDirectories = new Set(['node_modules', join(repositoryRoot, 'site', '.vitepress', 'dist'), join(repositoryRoot, 'site', '.vitepress', 'cache')])

function filesUnder(directory, accept) {
  const found = []
  for (const name of readdirSync(directory)) {
    const path = join(directory, name)
    if (statSync(path).isDirectory()) {
      if (!skippedDirectories.has(name) && !skippedDirectories.has(path)) found.push(...filesUnder(path, accept))
    } else if (accept(path)) {
      found.push(path)
    }
  }
  return found
}

// Texts that cite the CLI: skills, agents, templates, the site and the README.
function citingFiles() {
  const inPlugin = ['skills', 'agents', 'templates'].flatMap((name) => filesUnder(join(pluginRoot, name), () => true))
  const inSite = filesUnder(join(repositoryRoot, 'site'), (path) => path.endsWith('.md'))
  return [...inPlugin, ...inSite, join(repositoryRoot, 'README.md')]
}

// The `atelier <name>` citations at the start of an inline code or of a line of a code block.
function commandCitations(text) {
  const citations = []
  let fence = null
  text.split(/\r?\n/).forEach((line, index) => {
    const candidates = []
    // CommonMark fences: closed only by the same character, at least as long, nothing but spaces after.
    const marker = /^\s*(`{3,}|~{3,})/.exec(line)?.[1]
    if (fence) {
      if (marker && marker[0] === fence[0] && marker.length >= fence.length && !line.trim().slice(marker.length).trim()) fence = null
      else candidates.push(line)
    } else if (marker) {
      fence = marker
    } else {
      line.split('`').forEach((segment, position) => position % 2 === 1 && candidates.push(segment))
    }
    for (const candidate of candidates) {
      const match = /^\s*atelier ([a-z][a-z-]*)/.exec(candidate)
      if (match) citations.push({ line: index + 1, name: match[1] })
    }
  })
  return citations
}

function variableCitations(text) {
  return text.split(/\r?\n/).flatMap((line, index) =>
    [...line.matchAll(/\$\{user_config\.([A-Za-z0-9_]+)\}/g)].map((match) => ({ line: index + 1, name: match[1] })))
}

describe('contracts between texts and the CLI', () => {
  test('the extractor reads commands in code only, with CommonMark fences [TEC-76 AC-1]', () => {
    const lines = [
      'Lancer `atelier status` pour voir.',
      '```sh',
      '  atelier checks',
      '```',
      'Un `atelier <ID>` et un `atelier · x`.',
      'atelier ne fait rien ici.',
      '````md',
      '```',
      'atelier review',
      '````',
      'atelier propose autre chose.',
      '   - sous-point :',
      '     ```bash',
      '     atelier close',
      '     ```',
      'atelier termine ici.'
    ]
    const text = lines.join('\r\n')
    assert.deepEqual(commandCitations(text), [
      { line: 1, name: 'status' },
      { line: 3, name: 'checks' },
      { line: 9, name: 'review' },
      { line: 14, name: 'close' }
    ])
  })

  test('every cited atelier command and ${user_config.x} variable exists [TEC-76 AC-1]', () => {
    let commandCount = 0
    let variableCount = 0
    const problems = []
    for (const file of citingFiles()) {
      const text = readFileSync(file, 'utf8')
      const where = relative(repositoryRoot, file).split(sep).join('/')
      for (const { line, name } of commandCitations(text)) {
        commandCount++
        if (!Object.hasOwn(commands, name)) problems.push(`${where}:${line}: command "atelier ${name}" is not in the CLI table`)
      }
      for (const { line, name } of variableCitations(text)) {
        variableCount++
        if (!Object.hasOwn(userConfig, name)) problems.push(`${where}:${line}: variable "\${user_config.${name}}" is not in userConfig of plugin.json`)
      }
    }
    assert.ok(commandCount > 0 && variableCount > 0, 'the extractor read no command or no variable')
    assert.deepEqual(problems, [])
  })

  test('every option of userConfig and of DEFAULT_CONFIG is documented in configuration.md [TEC-76 AC-3]', () => {
    const page = readFileSync(join(repositoryRoot, 'site', 'reference', 'configuration.md'), 'utf8')
    const keys = [...Object.keys(userConfig), ...Object.keys(DEFAULT_CONFIG)]
    assert.ok(keys.length > 0)
    const missing = keys.filter((key) => !page.includes(`\`${key}\``))
    assert.deepEqual(missing, [], `options missing from site/reference/configuration.md: ${missing.join(', ')}`)
  })
})
