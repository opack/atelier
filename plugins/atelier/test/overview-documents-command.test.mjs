import assert from 'node:assert/strict'
import { readFileSync, realpathSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { git, makeRepository, temporaryDirectory, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'
import { commitAll, overviewOf, run } from './helpers-overview.mjs'
import { documentOf, shownText } from './helpers-overview-dom.mjs'
import { tableReader } from './helpers-overview-table.mjs'

// The review and the report of each work item in `atelier overview`: their paths in the model, and the links of the
// column « Documents » of the page, which lead to the files from wherever the page is written.

const REVIEW = { 'review.md': '# Revue\n' }

// Writes the work item `id` with the documents `files` alone: writeWorkItem adds a report to every work item.
function writeWithDocuments(directory, id, files) {
  writeWorkItem(directory, { id, files })
  if (!('report.md' in files)) {
    rmSync(join(workItemDirectoryOf(directory, id), 'report.md'))
  }
}

// FEAT-1 has a review and a report, FEAT-2 a review alone, FEAT-3 none.
function writeWorkItems(directory) {
  writeWithDocuments(directory, 'FEAT-1', { ...REVIEW, 'report.md': '# Bilan\n' })
  writeWithDocuments(directory, 'FEAT-2', REVIEW)
  writeWithDocuments(directory, 'FEAT-3', {})
}

// A repository on main with these work items, and two with a review and a report on their own branches: FEAT-4, absent
// from main, and FEAT-5, which has a review alone there. Its directory has a name that an address must escape.
function documentedRepository() {
  const directory = join(temporaryDirectory('atelier-documents-'), "projet #1 & l'été 100%")
  renameSync(makeRepository('main'), directory)
  writeWorkItems(directory)
  writeWithDocuments(directory, 'FEAT-5', REVIEW)
  commitAll(directory)

  git(directory, 'switch', '-q', '-c', 'feat/FEAT-4-x')
  writeWithDocuments(directory, 'FEAT-4', { ...REVIEW, 'report.md': '# Bilan\n' })
  commitAll(directory)
  git(directory, 'switch', '-q', 'main')

  git(directory, 'switch', '-q', '-c', 'feat/FEAT-5-x')
  writeWithDocuments(directory, 'FEAT-5', { ...REVIEW, 'report.md': '# Bilan\n' })
  commitAll(directory)
  git(directory, 'switch', '-q', 'main')
  return directory
}

const fileOf = (directory, id, name) => realpathSync(join(workItemDirectoryOf(directory, id), name))

// The links of the column « Documents » of the page at `pagePath`, by work item: [text, file that the link leads to].
function documentLinksOf(pagePath) {
  const table = tableReader(documentOf(readFileSync(pagePath, 'utf8')), 'Identifiant')
  const linksOf = (id) => [...table.cell(id, 'Documents').querySelectorAll('a')]

  return Object.fromEntries(table.shownIds().map((id) => [id, linksOf(id).map((link) => {
    const target = new URL(link.getAttribute('href'), pathToFileURL(pagePath))
    assert.equal(link.getAttribute('target'), '_blank', `${id} : lien ouvert à la place de la page`)
    return [shownText(link), realpathSync(fileURLToPath(target))]
  })]))
}

// The links expected for the work items of writeWorkItems, written in `directory`.
const linksTo = (directory) => ({
  'FEAT-1': [['Revue', fileOf(directory, 'FEAT-1', 'review.md')], ['Bilan', fileOf(directory, 'FEAT-1', 'report.md')]],
  'FEAT-2': [['Revue', fileOf(directory, 'FEAT-2', 'review.md')]],
  'FEAT-3': [],
})

describe('atelier overview: documents of the work items', () => {
  it('--json : le chemin de la revue et celui du bilan depuis la racine du dépôt, null sans le fichier dans l’arbre courant [FEAT-151 AC-40]', () => {
    const { model } = overviewOf(documentedRepository())
    const documentsById = Object.fromEntries(model.workItems.map(({ id, documents }) => [id, documents]))

    // Shown from its branch, FEAT-5 still has the documents of the current tree alone.
    assert.equal(model.workItems.find(({ id }) => id === 'FEAT-5').location, 'feat/FEAT-5-x')
    assert.deepEqual(documentsById, {
      'FEAT-1': { review: 'docs/work-items/FEAT-1-x/review.md', report: 'docs/work-items/FEAT-1-x/report.md' },
      'FEAT-2': { review: 'docs/work-items/FEAT-2-x/review.md', report: null },
      'FEAT-3': { review: null, report: null },
      'FEAT-4': { review: null, report: null },
      'FEAT-5': { review: 'docs/work-items/FEAT-5-x/review.md', report: null },
    })
  })

  it('--html : « Revue » et « Bilan » mènent aux fichiers, dans un nouvel onglet, que la page soit à son emplacement par défaut ou ailleurs ; aucun lien vers un fichier absent de l’arbre courant [FEAT-151 AC-40]', () => {
    const directory = documentedRepository()
    const elsewhere = join(temporaryDirectory('atelier-page-'), 'vue', 'page.html')
    const expectedLinks = {
      ...linksTo(directory),
      'FEAT-4': [],
      'FEAT-5': [['Revue', fileOf(directory, 'FEAT-5', 'review.md')]],
    }
    const EXAMPLES = [
      { path: [], page: join(directory, '.atelier', 'overview.html') },
      { path: ['page.html'], page: join(directory, 'page.html') },
      { path: [elsewhere], page: elsewhere },
    ]

    for (const { path, page } of EXAMPLES) {
      const result = run(directory, 'overview', '--html', ...path)
      assert.equal(result.status, 0, result.output)
      assert.deepEqual(documentLinksOf(page), expectedLinks, page)
    }
  })

  it('dans un compagnon, les liens mènent aux fichiers du compagnon, dont le modèle donne les chemins [FEAT-151 AC-40]', () => {
    const companion = companionRepository([], { branchFormat: null })
    writeWorkItems(companion)
    commitAll(companion)
    const project = clientWithDecoys()
    const configDir = configDirectory()
    writeRegistry(configDir, { 'github.com/client/app': companion })

    const html = inClient(project, configDir, 'overview', '--html')
    assert.equal(html.status, 0, html.output)
    assert.deepEqual(documentLinksOf(join(project, '.atelier', 'overview.html')), linksTo(companion))

    const { workItems } = JSON.parse(inClient(project, configDir, 'overview', '--json').stdout)
    assert.equal(workItems.find(({ id }) => id === 'FEAT-1').documents.review, 'docs/work-items/FEAT-1-x/review.md')
  })
})
