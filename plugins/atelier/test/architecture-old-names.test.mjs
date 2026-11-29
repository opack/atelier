import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

// Former French names (TEC-39): once renamed, `revue.md`, `bilan.md`, `docs/chantiers`, `chantiersDir` and
// the commit scope `docs(chantiers)` are written nowhere in the plugin nor in the README, comments
// and texts included. CLAUDE.md and .claude/atelier.json were checked once, at the migration commit:
// a test that tracks retired names in every file would keep the history alive (RD15 discarded).

const pluginDirectory = join(dirname(fileURLToPath(import.meta.url)), '..')
const repositoryDirectory = join(pluginDirectory, '..', '..')
const OLD_NAMES = ['revue.md', 'bilan.md', 'docs/chantiers', 'chantiersDir', 'docs(chantiers)', 'template revue', 'template bilan', 'chantierSource']
const SEARCHED = ['lib', 'bin', 'hooks', 'skills', 'agents', 'templates']

function filesUnder(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    return entry.isDirectory() ? filesUnder(path) : [path]
  })
}

// text → the former names it contains.
function oldNamesIn(text) {
  return OLD_NAMES.filter((name) => text.includes(name))
}

describe('anciens noms français des fichiers de chantier', () => {
  it('repère chacun des anciens noms dans un texte [TEC-39 AC-5]', () => {
    assert.deepEqual(oldNamesIn('lis revue.md puis bilan.md'), ['revue.md', 'bilan.md'])
    assert.deepEqual(oldNamesIn('"chantiersDir": "docs/chantiers"'), ['docs/chantiers', 'chantiersDir'])
    assert.deepEqual(oldNamesIn('docs(chantiers): [X-1] spec, puis atelier template revue et atelier template bilan'), ['docs(chantiers)', 'template revue', 'template bilan'])
    assert.deepEqual(oldNamesIn('review.md, report.md, docs/work-items, workItemsDir, docs(work-items), la revue du chantier, site/cycle/revue'), [])
  })

  it('n’en trouve aucun dans lib/, bin/, hooks/, skills/, agents/, templates/ du plugin ni dans README.md [TEC-39 AC-5]', () => {
    const files = [...SEARCHED.flatMap((folder) => filesUnder(join(pluginDirectory, folder))), join(repositoryDirectory, 'README.md')]
    const found = files.flatMap((path) => {
      const name = relative(repositoryDirectory, path).split(sep).join('/')
      return oldNamesIn(readFileSync(path, 'utf8')).map((oldName) => `${name} : ${oldName}`)
    })
    assert.deepEqual(found, [], 'remplacer ces anciens noms par review.md, report.md, docs/work-items, workItemsDir, docs(work-items)')
  })
})
