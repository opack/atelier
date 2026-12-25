import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { adrCloseProblems } from '../lib/adr.mjs'
import { closeProblems } from '../lib/close.mjs'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { atelierRun, commitFiles, signedTec } from './helpers.mjs'
import { adrRepository, adrText, firstAdrsOf } from './helpers-adr.mjs'
import { assertAdrRecipe } from './helpers-adr.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { atelierOk, headOf, makeSlicedRepository, reviewTextOf, setHeader, workItemDirectoryOf } from './helpers.mjs'

// Closing a work item with ADRs (FEAT-53): a proposed ADR left in its adr/ folder, a scope line of its
// decisions.md citing no ADR or one neither accepted nor rejected, two ADR files of the same number.

const folder = 'docs/work-items/FEAT-20-x/adr'
const entry = (title, ...lines) => `## ${title}\n${lines.join('\n')}\n`
const decisions = (...entries) => `# Décisions : FEAT-20 Essai\n\n${entries.join('\n')}`
const problemsOf = ({ paths = [], decisionsText = null, config = DEFAULT_CONFIG, adrFolder = folder } = {}) => adrCloseProblems({ folder: adrFolder, decisionsText, paths, config })

// Asserts that one problem at least names each of `names`, and that each problem names one of them.
function assertNamed(problems, names, label) {
  assert.ok(problems.length, `${label} : aucun problème`)
  for (const name of names) assert.ok(problems.some((problem) => problem.includes(name)), `${label} : ${name} non nommé dans ${problems.join(' | ')}`)
}

describe('ADR à la clôture : ADR proposé', () => {
  it("refuse tant que le dossier adr/ du chantier contient un ADR proposé, en le nommant [FEAT-53 AC-10]", () => {
    assertNamed(problemsOf({ paths: [`${folder}/0014-regle.md`, 'docs/adr/0001-un.md'] }), [`${folder}/0014-regle.md`], 'proposé')
  })

  it("accepte un dossier adr/ qui ne contient que des ADR rejetés ou des fichiers qui ne sont pas des ADR [FEAT-53 AC-10]", () => {
    assert.deepEqual(problemsOf({ paths: [`${folder}/rejected/0014-regle.md`, `${folder}/.gitkeep`, `${folder}/rejected/.gitkeep`, 'docs/adr/0001-un.md'] }), [])
  })

  it("ignore les ADR proposés d'un autre chantier [FEAT-53 AC-10]", () => {
    assert.deepEqual(problemsOf({ paths: ['docs/work-items/FEAT-9-x/adr/0014-abandonnee.md'] }), [])
  })

  it("accepte un chantier sans ADR ni decisions.md [FEAT-53 AC-10]", () => {
    assert.deepEqual(problemsOf(), [])
    assert.deepEqual(problemsOf({ decisionsText: decisions(entry('2026-12-01 : une décision', '- Un choix local.')) }), [])
  })
})

describe('ADR à la clôture : ligne de portée de decisions.md', () => {
  const accepted = ['docs/adr/0001-un.md', 'docs/adr/superseded/0002-deux.md', 'docs/work-items/FEAT-9-x/adr/rejected/0003-trois.md']

  it("refuse une entrée de portée projet sans numéro d'ADR, en nommant l'entrée [FEAT-53 AC-10]", () => {
    const decisionsText = decisions(entry('2026-12-01 : la règle des noms', '- Portée : projet'), entry('2026-12-02 : autre', '- Un choix.'))
    const problems = problemsOf({ paths: accepted, decisionsText })
    assertNamed(problems, ['2026-12-01 : la règle des noms'], 'sans numéro')
    assert.ok(problems.every((problem) => !problem.includes('2026-12-02 : autre')), problems.join(' | '))
  })

  it("refuse une entrée qui cite un ADR absent, seulement proposé ou proposé dans un autre chantier, en nommant l'entrée et le numéro [FEAT-53 AC-10]", () => {
    for (const [number, paths] of [
      ['0099', accepted],
      ['0014', [...accepted, `${folder}/0014-proposee.md`]],
      ['0015', [...accepted, 'docs/work-items/FEAT-9-x/adr/0015-ailleurs.md']],
    ]) {
      const problems = problemsOf({ paths, decisionsText: decisions(entry('2026-12-01 : une règle', `- Portée : projet, ADR ${number}`)) })
      assertNamed(problems, ['2026-12-01 : une règle', number], `ADR ${number}`)
    }
  })

  it("accepte une entrée qui cite un ADR accepté, remplacé ou rejeté (l'utilisateur a décidé) [FEAT-53 AC-10]", () => {
    const decisionsText = decisions(
      entry('2026-12-01 : accepté', '- Portée : projet, ADR 0001'),
      entry('2026-12-02 : remplacé', '- Portée : projet, ADR 0002'),
      entry('2026-12-03 : rejeté', '- Portée : projet, ADR 0003'),
      entry('2026-12-04 : rejeté dans ce chantier', '- Portée : projet, ADR 0016'),
    )
    assert.deepEqual(problemsOf({ paths: [...accepted, `${folder}/rejected/0016-rejetee.md`], decisionsText }), [])
  })

  it('ignore une ligne de portée dans un commentaire et une portée qui n’est pas « projet » [FEAT-53 AC-10]', () => {
    const decisionsText = decisions(entry('2026-12-01 : exemple', '<!-- Exemple :', '- Portée : projet, ADR NNNN', '-->', '- Portée : chantier'))
    assert.deepEqual(problemsOf({ paths: accepted, decisionsText }), [])
  })

  it("nomme chaque entrée fautive quand il y en a plusieurs [FEAT-53 AC-10]", () => {
    const decisionsText = decisions(entry('2026-12-01 : première', '- Portée : projet'), entry('2026-12-02 : seconde', '- Portée : projet, ADR 0098'))
    assertNamed(problemsOf({ paths: accepted, decisionsText }), ['2026-12-01 : première', '2026-12-02 : seconde', '0098'], 'deux entrées')
  })
})

describe('ADR à la clôture : numéros en double', () => {
  it("refuse deux fichiers du même numéro dans le dossier des ADR et les dossiers adr/ de l'arbre courant, sous-dossiers compris, en les nommant [FEAT-53 AC-10]", () => {
    for (const pair of [
      ['docs/adr/0005-a.md', 'docs/work-items/FEAT-9-x/adr/0005-b.md'],
      ['docs/adr/0003-a.md', 'docs/adr/superseded/0003-b.md'],
      ['docs/adr/archives/0004-a.md', 'docs/work-items/FEAT-9-x/adr/rejected/0004-b.md'],
      [`${folder}/rejected/0016-a.md`, 'docs/work-items/FEAT-9-x/adr/rejected/0016-b.md'],
    ]) {
      assertNamed(problemsOf({ paths: ['docs/adr/0001-un.md', ...pair] }), pair, pair.join(' et '))
    }
  })

  it("ne compte pas les fichiers qui ne sont pas des ADR ni ceux hors de ces dossiers [FEAT-53 AC-10]", () => {
    assert.deepEqual(problemsOf({ paths: ['docs/adr/0005-a.md', 'docs/adr/0005-notes.txt', 'docs/notes/0005-b.md', 'docs/work-items/FEAT-9-x/0005-c.md'] }), [])
  })

  it('suit les dossiers de la configuration [FEAT-53 AC-10]', () => {
    const config = { ...DEFAULT_CONFIG, adrDir: 'architecture/decisions', workItemsDir: 'suivi/items' }
    const adrFolder = 'suivi/items/FEAT-20-x/adr'
    assertNamed(problemsOf({ config, adrFolder, paths: ['architecture/decisions/0005-a.md', 'suivi/items/FEAT-9-x/adr/0005-b.md'] }), ['architecture/decisions/0005-a.md', 'suivi/items/FEAT-9-x/adr/0005-b.md'], 'doublon')
    assertNamed(problemsOf({ config, adrFolder, paths: [`${adrFolder}/0014-x.md`] }), [`${adrFolder}/0014-x.md`], 'proposé')
    const decisionsText = decisions(entry('2026-12-01 : règle', '- Portée : projet, ADR 0005'))
    assert.deepEqual(problemsOf({ config, adrFolder, paths: ['architecture/decisions/0005-a.md'], decisionsText }), [])
    assertNamed(problemsOf({ config, adrFolder, paths: ['docs/adr/0005-a.md'], decisionsText }), ['2026-12-01 : règle'], 'docs/adr hors configuration')
  })
})

describe('ADR à la clôture : renvoi à la recette de création', () => {
  it("donne la recette pour créer l'ADR d'une entrée de portée projet sans numéro, en gardant l'entrée, la ligne de portée, /atelier:adr et le retrait de la portée [FIX-118 AC-2]", () => {
    const decisionsText = decisions(entry('2026-12-01 : la règle des noms', '- Portée : projet'))
    const problems = problemsOf({ paths: ['docs/adr/0001-un.md'], decisionsText })
    assert.equal(problems.length, 1, problems.join(' | '))
    const [problem] = problems
    assertAdrRecipe(problem, 'portée sans numéro')
    for (const name of ['2026-12-01 : la règle des noms', 'ligne de portée', 'ADR NNNN', '/atelier:adr', 'retire la portée']) {
      assert.ok(problem.includes(name), `${name} absent de : ${problem}`)
    }
  })
})

describe('ADR à la clôture : closeProblems', () => {
  const reviewed = { reviewedCommit: 'a'.repeat(40), found: true, isAncestor: true, codeFilesSince: [], amendmentsChanged: false }
  const nominal = { workItem: signedTec, reviewFacts: reviewed, uncommittedCode: [], checksFailure: null }

  it('ajoute les problèmes des ADR à ceux de la clôture [FEAT-53 AC-10]', () => {
    const adrFacts = { folder: 'docs/work-items/TEC-3-x/adr', decisionsText: null, paths: ['docs/work-items/TEC-3-x/adr/0014-x.md'], config: DEFAULT_CONFIG }
    const problems = closeProblems({ ...nominal, adrFacts })
    assert.ok(problems.some((problem) => problem.includes('docs/work-items/TEC-3-x/adr/0014-x.md')), problems.join(' | '))
    assert.deepEqual(closeProblems({ ...nominal, adrFacts: { ...adrFacts, paths: [] } }), [])
    assert.deepEqual(closeProblems(nominal), [])
  })
})

describe('atelier close-check : ADR', () => {
  it("refuse la clôture en nommant l'ADR proposé, l'entrée fautive et les fichiers en double, fichiers non commités compris [FEAT-53 AC-10]", () => {
    const directory = adrRepository({
      main: { 'docs/adr/0003-a.md': adrText('0003'), 'docs/work-items/FEAT-9-x/adr/0003-b.md': adrText('0003') },
      proposed: { '0014-proposee.md': adrText('0014') },
    })
    commitFiles(directory, { 'docs/work-items/FEAT-20-x/decisions.md': decisions(entry('2026-12-01 : la règle oubliée', '- Portée : projet, ADR 0097')) }, 'docs: decisions')
    const { status, output } = atelierRun(directory, 'close-check')
    assert.equal(status, 2, output)
    for (const name of [`${folder}/0014-proposee.md`, '2026-12-01 : la règle oubliée', '0097', 'docs/adr/0003-a.md', 'docs/work-items/FEAT-9-x/adr/0003-b.md']) {
      assert.ok(output.includes(name), `${name} absent de :\n${output}`)
    }
  })
})

describe('ADR 0001 à 0013 de ce dépôt à la clôture', () => {
  const adrDirectory = fileURLToPath(new URL('../../../docs/adr/', import.meta.url))
  const files = Object.fromEntries(Object.entries(firstAdrsOf(adrDirectory)).map(([name, text]) => [`docs/adr/${name}`, text]))

  it('ne sont jamais signalés, cités ou non, malgré leur ligne Statut [FEAT-53 AC-11]', () => {
    const cited = Object.keys(files).map((path) => path.slice('docs/adr/'.length, 'docs/adr/'.length + 4))
    assert.equal(cited.length, 13)
    const decisionsText = decisions(...cited.map((number) => entry(`2026-12-01 : règle ${number}`, `- Portée : projet, ADR ${number}`)))
    assert.deepEqual(problemsOf({ paths: Object.keys(files), decisionsText }), [])
  })

  it('ne font refuser aucune clôture par close-check [FEAT-53 AC-11]', () => {
    const directory = adrRepository({ main: files })
    commitFiles(directory, { 'docs/work-items/FEAT-20-x/decisions.md': decisions(entry('2026-12-01 : rattrapage', '- Portée : projet, ADR 0005'), entry('2026-12-02 : remplacement', '- Portée : projet, ADR 0010')) }, 'docs: decisions')
    const { output } = atelierRun(directory, 'close-check')
    assert.ok(!output.includes('docs/adr/'), output)
    assert.doesNotMatch(output, /ADR|rattrapage|remplacement/, output)
  })
})

describe('ADR à la clôture : cas limites (OD25 à OD28)', () => {
  it('renvoie à /atelier:adr pour un ADR proposé ou une entrée fautive [FEAT-53 AC-10]', () => {
    const decisionsText = decisions(entry('2026-12-01 : sans numéro', '- Portée : projet'), entry('2026-12-02 : absent', '- Portée : projet, ADR 0099'))
    const problems = problemsOf({ paths: [`${folder}/0014-x.md`], decisionsText })
    assert.equal(problems.length, 3, problems.join(' | '))
    for (const problem of problems) assert.match(problem, /\/atelier:adr/, problem)
  })

  it("refuse un fichier à la racine du dossier adr/ du chantier qui commence par un numéro sans être un nom d'ADR valide [FEAT-53 AC-10]", () => {
    for (const name of ['0014-Regle.md', '0014_regle.md', '0014-règle.md', '0014-regle.MD', '0014.md']) {
      assertNamed(problemsOf({ paths: [`${folder}/${name}`] }), [`${folder}/${name}`], name)
    }
    assert.deepEqual(problemsOf({ paths: [`${folder}/notes.md`, `${folder}/.gitkeep`, `${folder}/rejected/0014_regle.md`, 'docs/work-items/FEAT-9-x/adr/0014-Regle.md'] }), [])
  })

  it('contrôle chaque numéro cité par une ligne de portée, borné à quatre chiffres [FEAT-53 AC-10]', () => {
    const paths = ['docs/adr/0001-un.md', 'docs/adr/0014-x.md']
    assertNamed(problemsOf({ paths, decisionsText: decisions(entry('2026-12-01 : deux règles', '- Portée : projet, ADR 0001, ADR 0099')) }), ['2026-12-01 : deux règles', '0099'], 'second numéro')
    assert.deepEqual(problemsOf({ paths, decisionsText: decisions(entry('2026-12-01 : deux règles', '- Portée : projet, ADR 0001, ADR 0014')) }), [])
    assertNamed(problemsOf({ paths, decisionsText: decisions(entry('2026-12-01 : cinq chiffres', '- Portée : projet, ADR 00145')) }), ['2026-12-01 : cinq chiffres'], 'ADR 00145 lu comme 0014')
  })

  it('contrôle une portée « Projet » en majuscule et une ligne de portée placée avant toute entrée [FEAT-53 AC-10]', () => {
    assertNamed(problemsOf({ decisionsText: decisions(entry('2026-12-01 : majuscule', '- Portée : Projet, ADR 0099')) }), ['2026-12-01 : majuscule', '0099'], 'majuscule')
    assertNamed(problemsOf({ decisionsText: '# Décisions : FEAT-20 Essai\n\n- Portée : projet, ADR 0098\n' }), ['0098'], 'avant toute entrée')
  })

  it("s'applique à un EPIC comme à tout chantier [FEAT-53 AC-10]", () => {
    const epic = { ...signedTec, id: 'EPIC-7', spec: { data: { status: 'signed', type: 'EPIC' } } }
    const adrFacts = { folder: 'docs/work-items/EPIC-7-x/adr', decisionsText: null, paths: ['docs/work-items/EPIC-7-x/adr/0014-x.md'], config: DEFAULT_CONFIG }
    const problems = closeProblems({ workItem: epic, reviewFacts: { reviewedCommit: null }, uncommittedCode: [], checksFailure: null, adrFacts })
    assert.ok(problems.some((problem) => problem.includes('docs/work-items/EPIC-7-x/adr/0014-x.md')), problems.join(' | '))
  })
})

describe('atelier close-check : conclusion sur les seuls ADR (OD24)', () => {
  // FEAT-20 reviewed and ready to close, then `files` written in its adr/ folder, uncommitted.
  function closableRepository(files) {
    const directory = makeSlicedRepository({ tdd: 'no' })
    const workItemDirectory = workItemDirectoryOf(directory, 'FEAT-20')
    const review = reviewTextOf([{ title: 'Revue : chantier : 2026-11-23', blocking: [['RB1. Point', '`src/a.mjs`', 'corrigé (abc1234)']] }])
    commitFiles(directory, { 'src/a.mjs': 'code\n', [join(workItemDirectory, 'review.md').slice(directory.length + 1).replace(/\\/g, '/')]: review }, 'feat: a')
    setHeader(directory, 'FEAT-20', { slice: 'work-item', last_slice: '3', reviewed_commit: headOf(directory) })
    mkdirSync(join(workItemDirectory, 'adr'), { recursive: true })
    for (const [name, text] of Object.entries(files)) writeFileSync(join(workItemDirectory, 'adr', name), text)
    return directory
  }

  it("renvoie à /atelier:adr puis à close-check, pas à une nouvelle revue, quand seuls des ADR bloquent [FEAT-53 AC-10]", () => {
    const directory = closableRepository({ '0014-proposee.md': adrText('0014') })
    const { status, output } = atelierRun(directory, 'close-check')
    assert.equal(status, 2, output)
    assert.match(output, /\/atelier:adr/, output)
    assert.match(output, /atelier close-check/, output)
    assert.doesNotMatch(output, /\/atelier:review/, output)
    atelierOk(directory, 'adr', 'reject', '0014')
    atelierOk(directory, 'close-check')
  })

  it('renvoie à la revue quand un autre problème que les ADR bloque [FEAT-53 AC-10]', () => {
    const directory = closableRepository({ '0014-proposee.md': adrText('0014') })
    writeFileSync(join(directory, 'src/a.mjs'), 'code modifié\n')
    const { status, output } = atelierRun(directory, 'close-check')
    assert.equal(status, 2, output)
    assert.match(output, /\/atelier:review/, output)
    assert.ok(output.includes('0014-proposee.md'), output)
  })
})

describe('atelier close-check : ADR en double, renvoi à la recette', () => {
  it("donne la recette pour recréer l'ADR proposé au numéro en double et renvoie à la renumérotation de /atelier:close, quand seuls des ADR bloquent [FIX-118 AC-1]", () => {
    const directory = makeSlicedRepository({ tdd: 'no' })
    const workItemDirectory = workItemDirectoryOf(directory, 'FEAT-20')
    const review = reviewTextOf([{ title: 'Revue : chantier : 2026-11-23', blocking: [['RB1. Point', '`src/a.mjs`', 'corrigé (abc1234)']] }])
    commitFiles(directory, { 'src/a.mjs': 'code\n', 'docs/adr/0014-prise.md': adrText('0014'), [join(workItemDirectory, 'review.md').slice(directory.length + 1).replace(/\\/g, '/')]: review }, 'feat: a')
    setHeader(directory, 'FEAT-20', { slice: 'work-item', last_slice: '3', reviewed_commit: headOf(directory) })
    mkdirSync(join(workItemDirectory, 'adr'), { recursive: true })
    writeFileSync(join(workItemDirectory, 'adr', '0014-proposee.md'), adrText('0014'))
    const { status, output } = atelierRun(directory, 'close-check')
    assert.equal(status, 2, output)
    assert.match(output, /0014 en double/, output)
    assert.doesNotMatch(output, /\/atelier:review/, output)
    const conclusion = output.trim().split('\n').at(-1)
    assertAdrRecipe(conclusion, 'conclusion de close-check')
    assert.match(conclusion, /renumérot\w*[^.;]*\/atelier:close|\/atelier:close[^.;]*renumérot/, conclusion)
    assert.match(conclusion, /\/atelier:adr/, conclusion)
    assert.match(conclusion, /atelier close-check/, conclusion)
  })
})
