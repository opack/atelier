import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, posix, relative, sep } from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { DEFAULT_CONFIG, visibleLines } from '../lib/common.mjs'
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

// VitePress 1.6 `slugify` (@mdit-vue/shared), (the suffix `-1`, `-2`… of a title already seen is added by `anchorsOf`).
function slugify(title) {
  return title
    .normalize('NFKD')
    .replace(/[\u0300-\u036F]/g, '')
    .replace(/[\u0000-\u001f]/g, '')
    .replace(/[\s~`!@#$%^&*()\-_+=[\]{}|\\;:"'“”‘’<>,.?/]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/^(\d)/, '_$1')
    .toLowerCase()
}

// The anchors of a page: one per heading outside code blocks and HTML comments.
function anchorsOf(text) {
  const used = new Set()
  const anchors = []
  for (const line of visibleLines(text.replace(/^---\r?\n[\s\S]*?\r?\n---(\r?\n|$)/, ''))) {
    const match = /^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/.exec(line)
    if (!match) continue
    const explicit = /\s*\{#([^}\s]+)\}$/.exec(match[1])
    let id
    if (explicit) {
      id = explicit[1]
    } else {
      const base = slugify(match[1].replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, ''))
      id = base
      for (let n = 1; used.has(id); n++) id = `${base}-${n}`
    }
    used.add(id)
    anchors.push(id)
  }
  return anchors
}

const siteRoot = join(repositoryRoot, 'site')
const toPosix = (path) => path.split(sep).join('/')

// The page (path relative to the site, with `.md`) a link target designates; each segment is looked up in the listing of its parent folder (case included).
function findPage(route) {
  const exists = (candidate) => {
    let directory = siteRoot
    for (const segment of candidate.split('/').filter((name) => name && name !== '.')) {
      if (segment !== '..') {
        try {
          if (!readdirSync(directory).includes(segment)) return false
        } catch {
          return false
        }
      }
      directory = join(directory, segment)
    }
    return true
  }
  const bare = route.replace(/\.md$/, '').replace(/\/$/, '')
  const candidates = route.endsWith('/') ? [`${bare}/index.md`] : [`${bare}.md`, `${bare}/index.md`]
  return candidates.find(exists)
}

// The internal links of the site: [{ source, target }], source being a page path relative to the site.
function siteLinks() {
  const links = []
  for (const file of filesUnder(siteRoot, (path) => path.endsWith('.md'))) {
    const source = toPosix(relative(siteRoot, file))
    const text = readFileSync(file, 'utf8')
    const body = visibleLines(text).join('\n').replace(/`[^`\n]*`/g, '')
    for (const match of body.matchAll(/\]\(([^)\s]+)/g)) links.push({ source, target: match[1] })
    if (source === 'index.md') {
      const frontMatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? ''
      for (const match of frontMatter.matchAll(/^\s*link:\s*(\S+)\s*$/gm)) links.push({ source, target: match[1] })
    }
  }
  const config = readFileSync(join(siteRoot, '.vitepress', 'config.mjs'), 'utf8')
  for (const match of config.matchAll(/\blink:\s*'([^']*)'/g)) links.push({ source: '.vitepress/config.mjs', target: match[1] })
  return links
}

// The problem of a link, if any: a missing page or a missing anchor.
function linkProblem({ source, target }, anchorsByPage) {
  if (/^[a-z][a-z0-9+.-]*:/i.test(target)) return null
  const [path, fragment] = target.split('#')
  let page = source
  if (path) {
    const route = path.startsWith('/') ? posix.normalize(path.slice(1)) : posix.join(posix.dirname(source), path)
    page = findPage(route)
    if (!page) return `${source}: link "${target}" leads to no page`
  }
  if (fragment === undefined || fragment === '') return null
  const anchors = anchorsByPage(page)
  let heading = fragment
  try {
    heading = decodeURIComponent(fragment)
  } catch {
    // Badly encoded fragment: the raw text is looked up, and the link reported if it matches nothing.
  }
  return anchors.includes(heading) ? null : `${source}: link "${target}" leads to no heading of ${page}`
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

  test('anchors follow the VitePress rule: accents, quotes, code, digits, duplicates, explicit id [TEC-76 AC-2]', () => {
    const text = [
      '---',
      'title: x',
      '---',
      // Real titles of the site: cycle/intention, cycle/tests, projet/pret-pour-ia, cycle/cloture.
      '## Écrire de bons critères d’acceptation',
      '## Pourquoi les tests d’abord ?',
      '## Les règles par dossier : `.claude/rules/`',
      '## 1. Préalable : une revue à jour',
      '## Doublon',
      '## Doublon',
      '## Doublon',
      '## Un titre {#mon-id}',
      '## mon-id',
      '## C:\\x y',
      '```md',
      '## Dans un bloc',
      '```',
      '<!--',
      '## Dans un commentaire',
      '-->',
      '## Voir [le glossaire](./glossaire) et **fort**'
    ].join('\r\n')
    assert.deepEqual(anchorsOf(text), [
      'ecrire-de-bons-criteres-d-acceptation',
      'pourquoi-les-tests-d-abord',
      'les-regles-par-dossier-claude-rules',
      '_1-prealable-une-revue-a-jour',
      'doublon',
      'doublon-1',
      'doublon-2',
      'mon-id',
      'mon-id-1',
      'c-x-y',
      'voir-le-glossaire-et-fort'
    ])
  })

  test('links are resolved to pages and headings, case and bad encoding included [TEC-76 AC-2]', () => {
    const anchorsByPage = (page) => (page === 'cycle/revue.md' ? ['avec-atelier'] : ['x'])
    const problem = (target) => linkProblem({ source: 'cycle/tests.md', target }, anchorsByPage)
    for (const target of ['./revue', '../cycle/revue', 'revue.md', '/cycle/revue', '/cycle/revue.md#avec-atelier', '#x', 'https://exemple.fr/a#b', '/cycle/revue#avec%2Datelier']) {
      assert.equal(problem(target), null, target)
    }
    assert.equal(findPage('cycle/revue'), 'cycle/revue.md')
    assert.equal(slugify('C:\\x y'), 'c-x-y')
    assert.match(problem('./absente'), /leads to no page/)
    assert.match(problem('/cycle/'), /leads to no page/)
    assert.match(problem('../Cycle/revue'), /leads to no page/)
    assert.match(problem('./Revue'), /leads to no page/)
    assert.match(problem('/cycle/revue#absente'), /leads to no heading of cycle\/revue\.md/)
    assert.match(problem('#y'), /leads to no heading of cycle\/tests\.md/)
    assert.match(problem('#%E9'), /leads to no heading/)
  })

  test('every internal link of the site leads to an existing page and heading [TEC-76 AC-2]', () => {
    const cache = new Map()
    const anchorsByPage = (page) => {
      if (!cache.has(page)) cache.set(page, anchorsOf(readFileSync(join(siteRoot, page), 'utf8')))
      return cache.get(page)
    }
    const links = siteLinks()
    const count = (accept) => links.filter(accept).length
    assert.ok(count(({ source }) => source === '.vitepress/config.mjs') > 0, 'no link read from config.mjs')
    assert.ok(count(({ source, target }) => source === 'index.md' && target.startsWith('/')) > 0, 'no link read from the frontmatter of index.md')
    assert.ok(count(({ target }) => target.includes('#')) > 5, 'too few anchor links read')
    assert.ok(links.length > 50, 'the extractor read too few links')
    const problems = links.map((link) => linkProblem(link, anchorsByPage)).filter(Boolean)
    assert.deepEqual(problems, [])
  })
})

// The values a text gives to `slice` other than a number: `slice: x`, `slice: "x"`, or a quoted code (`"x"`) after `slice`.
const sliceValues = (text) => text.split(/\r?\n/).filter((line) => /\bslice\b/.test(line)).flatMap((line) =>
  [...line.matchAll(/`(?:slice: "?|")([a-z-]+)"?`/g)].map((match) => match[1]))

describe('header value of the review of the whole work item', () => {
  test('les skills ne citent pour `slice` que la valeur work-item, écrite et rendue par la CLI [FEAT-62 AC-14]', () => {
    assert.deepEqual(sliceValues('`slice: a` ou `slice: "b"` ; `workItem.slice` vaut `"c"`, `slice` vaut `null`'), ['a', 'b', 'c'])
    const cited = filesUnder(join(pluginRoot, 'skills'), (path) => path.endsWith('SKILL.md'))
      .map((file) => [posix.basename(toPosix(relative(pluginRoot, join(file, '..')))), sliceValues(readFileSync(file, 'utf8'))])
      .filter(([, values]) => values.length > 0)
    assert.deepEqual(cited.map(([name, values]) => [name, [...new Set(values)]]).sort(), ['build', 'close', 'review', 'write-tests'].map((name) => [name, ['work-item']]))
  })
})
