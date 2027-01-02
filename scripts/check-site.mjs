// Checks the built site: template includes resolved and plugin version shown.
// Run by `postbuild` in site/, so every path is computed from this file.
import { readFileSync, realpathSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const DIST = 'site/.vitepress/dist'
const MANIFEST = 'plugins/atelier/.claude-plugin/plugin.json'
const PAGES = {
  home: 'index.html',
  installation: 'projet/installation.html',
  templates: 'reference/templates.html',
}

// The text a reader sees: the version also sits in the site data JSON of every page.
function displayedText(html) {
  return html
    .replace(/<!--[\s\S]*?-->|<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<[^>]*>/g, ' ')
}

/** Problems of the built pages ({ home, installation, templates }: HTML, or null when absent). */
export function siteProblems(pages, version) {
  const problems = Object.entries(PAGES)
    .filter(([key]) => pages[key] === null)
    .map(([, path]) => `${path} : page absente du site construit`)
  // Bounds so that a longer version (0.40.21, 10.40.2) does not count.
  const number = `${version.replaceAll('.', '\\.')}(?!\\.?\\d)`
  if (pages.home !== null && !new RegExp(`v${number}`).test(displayedText(pages.home))) {
    problems.push(`${PAGES.home} : version v${version} absente du texte affiché`)
  }
  // Without the "v" of the navigation, which is on every page.
  if (pages.installation !== null && !new RegExp(`(?<![v\\d.])${number}`).test(displayedText(pages.installation))) {
    problems.push(`${PAGES.installation} : version ${version} absente du texte affiché`)
  }
  if (pages.templates !== null && pages.templates.includes('@include')) {
    problems.push(`${PAGES.templates} : inclusion de template non résolue (@include)`)
  }
  return problems
}

function readPage(path) {
  try {
    return readFileSync(path, 'utf8')
  } catch (error) {
    if (error.code === 'ENOENT') return null
    throw error
  }
}

function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
  const { version } = JSON.parse(readFileSync(resolve(root, MANIFEST), 'utf8'))
  const pages = Object.fromEntries(Object.entries(PAGES).map(([key, path]) => [key, readPage(resolve(root, DIST, path))]))
  const problems = siteProblems(pages, version)
  for (const problem of problems) console.error(problem)
  if (problems.length > 0) process.exitCode = 1
}

// Compare real paths so that a symbolic link or junction still runs the script.
// argv[1] is not always a file path (e.g. under --eval): then this is not a direct run.
function isMain() {
  try {
    return Boolean(process.argv[1]) && realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)
  } catch {
    return false
  }
}

if (isMain()) main()
