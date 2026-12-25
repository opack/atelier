import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { isAdrFileName, nextAdrNumber } from '../lib/adr.mjs'
import { assertLine, atelierOk, atelierRun, commitFiles, makeRepository, makeSlicedRepository } from './helpers.mjs'

// Reading of the ADRs: file names, next number from an inventory of paths, `atelier adr list`, and
// the ADRs 0001 to 0013 of this repository read as they are (FEAT-53).

const config = DEFAULT_CONFIG

// The ADRs 0001 to 0013 of this repository, wherever they are now in docs/adr (superseded/ included):
// [{ name, text }].
const repositoryAdrDirectory = fileURLToPath(new URL('../../../docs/adr/', import.meta.url))
function firstAdrs(directory = repositoryAdrDirectory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.isDirectory()) return firstAdrs(join(directory, entry.name))
    const number = Number(entry.name.slice(0, 4))
    return /^\d{4}-/.test(entry.name) && number >= 1 && number <= 13 ? [{ name: entry.name, text: readFileSync(join(directory, entry.name), 'utf8') }] : []
  })
}

const adr = (number, title, extra = '') => `# ${number}. ${title}\n\n- Date : 2026-12-01\n- Chantiers d'origine : FEAT-9\n${extra}\n## Contexte\nTexte.\n\n## Décision\n- On doit.\n\n## Alternatives rejetées\n- Rien.\n\n## Conséquences\n- Coût.\n`

describe("fichier d'ADR", () => {
  it('reconnaît un nom NNNN-<slug>.md et refuse les autres fichiers des dossiers [FEAT-53 AC-1]', () => {
    for (const name of ['0001-statut-juge-dans-l-arbre-courant.md', '0014-a.md', '0100-un-2-trois.md']) {
      assert.equal(isAdrFileName(name), true, name)
    }
    for (const name of ['.gitkeep', 'README.md', '001-court.md', '00014-long.md', '0014.md', '0014-.md', '0014-Majuscule.md', '0014-a--b.md', '0014-a-.md', '0014-a_b.md', '0014-a.txt', 'x0014-a.md']) {
      assert.equal(isAdrFileName(name), false, name)
    }
  })
})

describe("numéro d'un nouvel ADR", () => {
  it('sans aucun ADR, le numéro est 0001 [FEAT-53 AC-1]', () => {
    assert.equal(nextAdrNumber([], config), '0001')
    assert.equal(nextAdrNumber(['docs/adr/.gitkeep', 'docs/work-items/FEAT-9-x/adr/.gitkeep', 'src/0042-x.md'], config), '0001')
  })

  it('prend le plus grand numéro du dossier des ADR et des dossiers adr/ des chantiers, sous-dossiers compris, plus un [FEAT-53 AC-1]', () => {
    const accepted = ['docs/adr/0001-a.md', 'docs/adr/0003-c.md']
    assert.equal(nextAdrNumber(accepted, config), '0004', 'jamais un trou comblé')
    assert.equal(nextAdrNumber([...accepted, 'docs/adr/superseded/0009-i.md'], config), '0010', 'superseded/ compris')
    assert.equal(nextAdrNumber([...accepted, 'docs/work-items/FEAT-9-x/adr/0011-k.md'], config), '0012', 'ADR proposé')
    assert.equal(nextAdrNumber([...accepted, 'docs/work-items/FEAT-9-x/adr/rejected/0012-l.md'], config), '0013', 'ADR rejeté')
  })

  it("ignore les fichiers hors de ces dossiers et ceux qui ne sont pas des ADR [FEAT-53 AC-1]", () => {
    const paths = ['docs/adr/0002-b.md', 'docs/0050-x.md', 'docs/work-items/FEAT-9-x/0051-x.md', 'docs/work-items/FEAT-9-x/notes/0052-x.md', 'docs/adr/0053-X.md', 'docs/adr/0054.md', 'src/adr/0055-x.md']
    assert.equal(nextAdrNumber(paths, config), '0003')
  })

  it('suit les dossiers de la configuration [FEAT-53 AC-1]', () => {
    const custom = { ...config, adrDir: 'architecture/decisions', workItemsDir: 'chantiers' }
    assert.equal(nextAdrNumber(['docs/adr/0040-x.md', 'docs/work-items/FEAT-9-x/adr/0041-x.md', 'architecture/decisions/0005-e.md', 'chantiers/FEAT-9-x/adr/0006-f.md'], custom), '0007')
  })
})

// A repository with the given files committed on main.
function repositoryWith(files) {
  const directory = makeRepository('main')
  commitFiles(directory, files, 'docs: adr')
  return directory
}

describe('atelier adr list', () => {
  const files = {
    'docs/adr/0010-dix.md': adr('0010', 'Dixième règle'),
    'docs/adr/0002-deux.md': adr('0002', 'Deuxième règle'),
    'docs/adr/.gitkeep': '',
    'docs/adr/superseded/0001-un.md': adr('0001', 'Règle remplacée', '- Remplacée par : 0010\n'),
    'docs/work-items/FEAT-9-x/adr/0011-proposee.md': adr('0011', 'Règle proposée'),
    'docs/work-items/FEAT-9-x/adr/rejected/0012-rejetee.md': adr('0012', 'Règle rejetée'),
  }

  it('--json : numéro, titre et chemin des ADR en vigueur, par numéro croissant, sans superseded/ ni ADR de chantier [FEAT-53 AC-12]', () => {
    assert.deepEqual(JSON.parse(atelierOk(repositoryWith(files), 'adr', 'list', '--json')), [
      { number: '0002', title: 'Deuxième règle', path: 'docs/adr/0002-deux.md' },
      { number: '0010', title: 'Dixième règle', path: 'docs/adr/0010-dix.md' },
    ])
  })

  it('sortie texte : une ligne par ADR en vigueur avec numéro, titre et chemin [FEAT-53 AC-12]', () => {
    const output = atelierOk(repositoryWith(files), 'adr', 'list')
    assertLine(output, [/0002/, /Deuxième règle/, /docs\/adr\/0002-deux\.md/])
    assertLine(output, [/0010/, /Dixième règle/, /docs\/adr\/0010-dix\.md/])
    assert.ok(output.indexOf('0002') < output.indexOf('0010'), output)
    for (const hidden of ['Règle remplacée', 'Règle proposée', 'Règle rejetée', '.gitkeep']) assert.doesNotMatch(output, new RegExp(hidden), output)
  })

  it('un dossier des ADR vide ou absent donne une liste vide [FEAT-53 AC-12]', () => {
    assert.deepEqual(JSON.parse(atelierOk(makeRepository('main'), 'adr', 'list', '--json')), [])
    assert.deepEqual(JSON.parse(atelierOk(repositoryWith({ 'docs/adr/.gitkeep': '' }), 'adr', 'list', '--json')), [])
    assert.equal(atelierRun(makeRepository('main'), 'adr', 'list').status, 0)
  })

  it('lit le dossier des ADR de la configuration [FEAT-53 AC-12]', () => {
    const directory = repositoryWith({
      '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', adrDir: 'architecture/decisions' }),
      'architecture/decisions/0003-trois.md': adr('0003', 'Troisième règle'),
      'docs/adr/0004-quatre.md': adr('0004', 'Hors configuration'),
    })
    assert.deepEqual(JSON.parse(atelierOk(directory, 'adr', 'list', '--json')), [{ number: '0003', title: 'Troisième règle', path: 'architecture/decisions/0003-trois.md' }])
  })
})

describe('ADR 0001 à 0013 de ce dépôt', () => {
  const adrs = firstAdrs()
  const files = Object.fromEntries(adrs.map(({ name, text }) => [`docs/adr/${name}`, text]))

  it('sont lus tels quels par adr list, sans refus ni signalement, titre tiré de leur en-tête [FEAT-53 AC-11]', () => {
    assert.equal(adrs.length, 13)
    const output = atelierOk(repositoryWith(files), 'adr', 'list', '--json')
    const listed = JSON.parse(output)
    assert.deepEqual(listed.map((entry) => entry.number), adrs.map(({ name }) => name.slice(0, 4)).sort())
    const first = listed.find((entry) => entry.number === '0001')
    assert.equal(first.title, "Le statut d'un chantier se juge dans l'arbre courant, ses liens dans toutes les branches")
    assert.match(first.path, /^docs\/adr\/0001-statut-juge-dans-l-arbre-courant\.md$/)
  })

  it('donnent 0014 au nouvel ADR, malgré leur ligne Statut et des noms de fichiers qui ne reprennent pas le titre [FEAT-53 AC-11]', () => {
    const directory = makeSlicedRepository()
    commitFiles(directory, files, 'docs: adr')
    const output = atelierOk(directory, 'adr', 'new', 'essai', 'Essai')
    assert.match(output, /docs\/work-items\/FEAT-20-x\/adr\/0014-essai\.md/)
  })
})

describe('atelier adr list : en-tête illisible (OD4)', () => {
  it("avertit en nommant le fichier dont l'en-tête ne se lit pas, et liste les autres [FEAT-53 AC-12]", () => {
    const directory = repositoryWith({ 'docs/adr/0002-deux.md': adr('0002', 'Deuxième règle'), 'docs/adr/0003-illisible.md': 'Titre sans numéro\n\n## Contexte\nTexte.\n' })
    const result = atelierRun(directory, 'adr', 'list')
    assert.equal(result.status, 0, result.output)
    assertLine(result.output, [/docs\/adr\/0003-illisible\.md/, /en-tête/i])
    assertLine(result.output, [/0002/, /Deuxième règle/])
  })
})
