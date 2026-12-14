import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { unclosedBlockProblems, visibleLines } from '../lib/common.mjs'

const siteRoot = join(fileURLToPath(new URL('..', import.meta.url)), '..', '..', 'site')
const MINIMUM_PAGES = 34

// Pages (paths relative to `site/`) not yet rewritten in the style of ADR 0049. The list empties slice by slice
// as pages are rewritten and disappears with the last slice of TEC-71.
const PAGES_NOT_YET_REWRITTEN = [
  'agent/collaborer.md',
  'agent/modes.md',
  'agent/responsabilites.md',
  'agent/revue.md',
  'agent/sessions.md',
  'cycle/amendement.md',
  'cycle/cloture.md',
  'cycle/conception.md',
  'cycle/correction.md',
  'cycle/debrayage.md',
  'cycle/implementation.md',
  'cycle/intention.md',
  'cycle/revue.md',
  'cycle/signature.md',
  'cycle/tests.md',
  'fondations/chantier.md',
  'fondations/principes.md',
  'fondations/supervision.md',
  'fondations/trace.md',
  'fondations/types.md',
  'guide/commande-reduite.md',
  'guide/demarrage-rapide.md',
  'guide/pourquoi.md',
  'guide/vue-ensemble.md',
  'index.md',
  'projet/compagnon.md',
  'projet/installation.md',
  'projet/pret-pour-ia.md',
  'reference/commandes.md',
  'reference/configuration.md',
  'reference/glossaire.md',
  'reference/limites.md',
  'reference/nomenclature.md',
  'reference/templates.md',
]

const skippedDirectories = new Set(['node_modules', 'dist', 'cache'])
const EZ_EXCEPTIONS = new Set(['chez', 'assez', 'nez', 'rez'])
const FORBIDDEN_WORDS = ['vous', 'votre', 'vos', 'vôtre', 'vôtres']
const WORD = '[\\p{L}\\p{N}_]'

// The visible lines of a text (as `visibleLines` sees them: code blocks and HTML comment blocks blanked, NFC, line
// numbers kept) with inline code blanked. Raw HTML is not masked: the visible text of an SVG is checked like any other text.
function maskCode(text) {
  return visibleLines(text).map((line) => line.replace(/(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)/g, (code) => ' '.repeat(code.length)))
}

// Whether the displayed text of a heading ends with a question mark, whatever closes its source
// (emphasis, link, `{#anchor}`).
function isQuestionTitle(title) {
  const displayed = title.replace(/\s*\{#[^}\s]+\}\s*$/, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[\s*_]+$/, '')
  return displayed.endsWith('?')
}

// The markers of a text: { line, marker }, in the order of the lines.
function styleMarkers(text) {
  const markers = []
  const forbidden = new RegExp(`(?<!${WORD})(${FORBIDDEN_WORDS.join('|')})(?!${WORD})`, 'giu')
  const imperative = new RegExp(`(?<!${WORD})(\\p{L}+ez)(?!${WORD})`, 'giu')
  maskCode(text).forEach((line, index) => {
    for (const match of line.matchAll(forbidden)) markers.push({ line: index + 1, marker: match[1] })
    for (const match of line.matchAll(imperative)) {
      if (!EZ_EXCEPTIONS.has(match[1].toLowerCase())) markers.push({ line: index + 1, marker: match[1] })
    }
    const title = /^ {0,3}#{1,6}[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/.exec(line)?.[1]
    if (title !== undefined && isQuestionTitle(title)) markers.push({ line: index + 1, marker: 'title ending with ?' })
  })
  return markers
}

function pagesUnder(directory) {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name)
    if (statSync(path).isDirectory()) return skippedDirectories.has(name) ? [] : pagesUnder(path)
    return path.endsWith('.md') ? [path] : []
  })
}

const pages = pagesUnder(siteRoot).map((path) => ({ page: relative(siteRoot, path).split(sep).join('/'), path })).sort((a, b) => a.page.localeCompare(b.page))
const markersOf = (page) => styleMarkers(readFileSync(join(siteRoot, page), 'utf8'))

describe('docs style detectors', () => {
  test('flags the forbidden words, whole words only, case ignored [TEC-71 AC-4]', () => {
    const found = styleMarkers('Vous lancez\nl’ouvrir votre page, VOS notes, vôtre, vôtres.\nrevous vousoyer')
    assert.deepEqual(found.filter((m) => !/ez$/i.test(m.marker)).map((m) => [m.line, m.marker.toLowerCase()]),
      [[1, 'vous'], [2, 'votre'], [2, 'vos'], [2, 'vôtre'], [2, 'vôtres']])
  })

  test('flags a word ending with ez, apostrophe included [TEC-71 AC-4]', () => {
    assert.deepEqual(styleMarkers('Lancez le test.\nIl l’ouvrez, ECRIVEZ.'), [
      { line: 1, marker: 'Lancez' }, { line: 2, marker: 'ouvrez' }, { line: 2, marker: 'ECRIVEZ' }])
  })

  test('does not flag chez, assez, nez, rez, whatever the case [TEC-71 AC-4]', () => {
    assert.deepEqual(styleMarkers('Chez eux, ASSEZ, nez, Rez.'), [])
  })

  test('ignores inline code and fenced blocks of 3 and 4 backticks or tildes [TEC-71 AC-4]', () => {
    const text = ['`vous` et ``lancez `x` vous``', '```', 'vous', '```', '````markdown', '```', 'votre', '```', 'vos', '````', '~~~', 'lancez', '~~~', 'fin'].join('\n')
    assert.deepEqual(styleMarkers(text), [])
  })

  test('flags a decomposed (NFD) word and ignores an HTML comment block [TEC-71 AC-4]', () => {
    assert.deepEqual(styleMarkers('v\u006f\u0302tre\n<!-- vous -->\nvous'), [
      { line: 1, marker: 'v\u00f4tre' }, { line: 3, marker: 'vous' }])
  })

  test('keeps the line numbers after a masked block [TEC-71 AC-4]', () => {
    assert.deepEqual(styleMarkers('```\nvous\n```\nvous'), [{ line: 4, marker: 'vous' }])
  })

  test('flags a heading ending with a question mark, trailing spaces and anchor included [TEC-71 AC-4]', () => {
    const found = styleMarkers('## Pourquoi signer ?\n# Titre ?  \n### Autre ? {#autre}\n###### Fin ?')
    assert.deepEqual(found.map((m) => m.line), [1, 2, 3, 4])
  })

  test('flags a heading whose displayed text ends with a question mark despite markup [TEC-71 AC-4]', () => {
    const found = styleMarkers('## **Pourquoi signer ?**\n## *Pourquoi ?*\n## [Pourquoi ?](./x)\n## __Quoi ?__ {#a}\n## Quoi ? ##')
    assert.deepEqual(found.map((m) => m.line), [1, 2, 3, 4, 5])
  })

  test('does not flag a heading or a sentence that is not a question title [TEC-71 AC-4]', () => {
    assert.deepEqual(styleMarkers('## Étapes suivantes\n## Titre\n## Titre {#a}\nUne phrase ?\n#hashtag ?\n    # code ?'), [])
  })
})

describe('docs style of the site', () => {
  test('lists the pages of the site with no marker, except the pages not yet rewritten [TEC-71 AC-4]', () => {
    assert.ok(pages.length >= MINIMUM_PAGES, `${pages.length} pages found under site/, at least ${MINIMUM_PAGES} expected`)
    const found = pages
      .filter(({ page }) => !PAGES_NOT_YET_REWRITTEN.includes(page))
      .flatMap(({ page }) => markersOf(page).map(({ line, marker }) => `${page}:${line}:${marker}`))
    assert.deepEqual(found, [])
  })

  test('no page has a code block or an HTML comment left unclosed, which would hide the end of the page [TEC-71 AC-4]', () => {
    const found = pages.flatMap(({ page }) => unclosedBlockProblems(readFileSync(join(siteRoot, page), 'utf8'), 'la fin de la page').map((problem) => `${page}: ${problem}`))
    assert.deepEqual(found, [])
  })

  test('the list of pages not yet rewritten cites no page that no longer exists [TEC-71 AC-4]', () => {
    const existing = new Set(pages.map(({ page }) => page))
    assert.deepEqual(PAGES_NOT_YET_REWRITTEN.filter((page) => !existing.has(page)), [])
  })
})
