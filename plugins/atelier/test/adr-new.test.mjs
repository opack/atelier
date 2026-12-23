import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, commitFiles, git, makeRepository, makeSlicedRepository, setHeader, workItemDirectoryOf } from './helpers.mjs'

// `atelier adr new <slug> <title>`: a proposed ADR in the adr/ folder of the active work item, numbered
// after every ADR of the current tree and of every known branch (FEAT-53).

const adr = (number, title) => `# ${number}. ${title}\n\n- Date : 2026-12-01\n- Chantiers d'origine : FEAT-9\n\n## Contexte\nTexte.\n\n## Décision\n- On doit.\n\n## Alternatives rejetées\n- Rien.\n\n## Conséquences\n- Coût.\n`

// 0001 to 0013 in docs/adr, 0016 in docs/adr/superseded/, all on main.
const mainAdrs = {
  ...Object.fromEntries(Array.from({ length: 13 }, (_, index) => {
    const number = String(index + 1).padStart(4, '0')
    return [`docs/adr/${number}-regle-${index + 1}.md`, adr(number, `Règle ${index + 1}`)]
  })),
  'docs/adr/superseded/0016-remplacee.md': adr('0016', 'Règle remplacée'),
}

// FEAT-20 active on feat/FEAT-20-x, the ADRs of main merged; `branches`: { name: files } committed on
// branches created from main, left as local branches.
function repository({ branches = {} } = {}) {
  const directory = makeSlicedRepository()
  git(directory, 'switch', '-q', 'main')
  commitFiles(directory, mainAdrs, 'docs: adr')
  for (const [branch, files] of Object.entries(branches)) {
    git(directory, 'switch', '-q', '-c', branch, 'main')
    commitFiles(directory, files, 'docs: adr de branche')
  }
  git(directory, 'switch', '-q', 'feat/FEAT-20-x')
  git(directory, 'merge', '-q', '--no-edit', 'main')
  return directory
}

const adrFolder = (directory) => join(workItemDirectoryOf(directory, 'FEAT-20'), 'adr')
const status = (directory) => git(directory, 'status', '--porcelain', '--untracked-files=all')

describe('atelier adr new', () => {
  it("crée NNNN-<slug>.md depuis le template dans le dossier adr/ du chantier actif, numéroté après l'arbre courant, superseded/ et les autres branches [FEAT-53 AC-1]", () => {
    const directory = repository({ branches: { 'feat/FEAT-60-x': { 'docs/work-items/FEAT-60-x/adr/0014-autre-branche.md': adr('0014', 'Sur une autre branche') } } })
    const output = atelierOk(directory, 'adr', 'new', 'etat-par-emplacement', "L'état d'un ADR vit dans son emplacement")
    const path = 'docs/work-items/FEAT-20-x/adr/0017-etat-par-emplacement.md'
    assert.match(output, new RegExp(path.replaceAll('.', '\\.')))
    assert.deepEqual(readdirSync(adrFolder(directory)), ['0017-etat-par-emplacement.md'])
    const text = readFileSync(join(directory, path), 'utf8')
    assert.match(text, /^# 0017\. L'état d'un ADR vit dans son emplacement\n/)
    assert.match(text, /^- Date :[ \t]*$/m, 'Date vide')
    assert.match(text, /^- Chantiers d'origine : FEAT-20[ \t]*$/m)
    assert.doesNotMatch(text, /Statut/)
    assert.doesNotMatch(text, /\{\{/, 'aucune variable du template laissée')
    for (const section of ['Contexte', 'Décision', 'Alternatives rejetées', 'Conséquences']) assert.match(text, new RegExp(`^## ${section}$`, 'm'), section)
  })

  it("compte une branche distante seule et les dossiers adr/rejected/ des chantiers [FEAT-53 AC-1]", () => {
    const directory = repository({ branches: { 'feat/FEAT-61-x': { 'docs/work-items/FEAT-61-x/adr/rejected/0020-rejetee.md': adr('0020', 'Rejetée ailleurs') } } })
    git(directory, 'update-ref', 'refs/remotes/origin/feat/FEAT-61-x', 'feat/FEAT-61-x')
    git(directory, 'branch', '-q', '-D', 'feat/FEAT-61-x')
    atelierOk(directory, 'adr', 'new', 'apres-distante', 'Après la branche distante')
    assert.ok(existsSync(join(adrFolder(directory), '0021-apres-distante.md')), readdirSync(adrFolder(directory)).join(', '))
  })

  it("compte un ADR proposé non commité de l'arbre courant [FEAT-53 AC-1]", () => {
    const directory = repository()
    mkdirSync(adrFolder(directory), { recursive: true })
    writeFileSync(join(adrFolder(directory), '0030-en-cours.md'), adr('0030', 'En cours'))
    atelierOk(directory, 'adr', 'new', 'suivant', 'Le suivant')
    assert.ok(existsSync(join(adrFolder(directory), '0031-suivant.md')), readdirSync(adrFolder(directory)).join(', '))
  })

  it('sans aucun ADR nulle part, crée 0001 [FEAT-53 AC-1]', () => {
    const directory = makeSlicedRepository()
    atelierOk(directory, 'adr', 'new', 'premier', 'Premier ADR')
    assert.deepEqual(readdirSync(adrFolder(directory)), ['0001-premier.md'])
  })
})

describe('atelier adr new : refus sans rien écrire', () => {
  it('refuse un slug hors ^[a-z0-9]+(-[a-z0-9]+)*$ [FEAT-53 AC-2]', () => {
    const directory = makeSlicedRepository()
    for (const slug of ['Majuscule', 'a--b', '-a', 'a-', 'a_b', 'é-accent', 'a b', '']) {
      const result = atelierRun(directory, 'adr', 'new', slug, 'Titre')
      assert.notEqual(result.status, 0, `slug « ${slug} » accepté : ${result.output}`)
      assert.match(result.output, /slug/i, result.output)
    }
    assert.equal(existsSync(adrFolder(directory)), false)
    assert.equal(status(directory), '')
  })

  it("refuse sans chantier actif [FEAT-53 AC-2]", () => {
    const directory = makeRepository('main')
    const result = atelierRun(directory, 'adr', 'new', 'sans-chantier', 'Sans chantier')
    assert.notEqual(result.status, 0, result.output)
    assert.match(result.output, /chantier/i, result.output)
    assert.equal(status(directory), '')
  })

  for (const closed of ['done', 'abandoned']) {
    it(`refuse un chantier actif ${closed} [FEAT-53 AC-2]`, () => {
      const directory = makeSlicedRepository()
      setHeader(directory, 'FEAT-20', { status: closed })
      const result = atelierRun(directory, 'adr', 'new', 'trop-tard', 'Trop tard')
      assert.notEqual(result.status, 0, result.output)
      assert.match(result.output, /FEAT-20/, result.output)
      assert.equal(existsSync(adrFolder(directory)), false)
      assert.equal(status(directory), '')
    })
  }
})
