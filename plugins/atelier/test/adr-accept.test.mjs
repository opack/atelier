import assert from 'node:assert/strict'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { atelierOk, atelierRun, commitFiles, git, setHeader } from './helpers.mjs'
import { reviewedAdrRepository as adrRepository, adrRoot, adrText, changedPaths, proposedFolder, today } from './helpers-adr.mjs'
import { commitPaths, firstAdrsOf } from './helpers-adr.mjs'

// `atelier adr accept NNNN` and `atelier adr reject NNNN`: moves, replacement, trace entry in
// decisions.md, touched paths in JSON (FEAT-53).

const decisionsPath = 'docs/work-items/FEAT-20-x/decisions.md'
const read = (directory, path) => readFileSync(join(directory, path), 'utf8')
const sorted = (paths) => [...paths].sort()

describe('atelier adr accept', () => {
  it("écrit la Date du jour, déplace l'ADR dans le dossier des ADR et trace l'acceptation dans decisions.md [FEAT-53 AC-3]", () => {
    const directory = adrRepository({ main: { 'docs/adr/0001-un.md': adrText('0001') }, proposed: { '0014-nouvelle.md': adrText('0014') } })
    commitFiles(directory, { [decisionsPath]: '# Décisions : FEAT-20 Essai\n\n## 2026-12-01 : une décision\n- Portée : projet, ADR 0014\n' }, 'docs: decisions')
    atelierOk(directory, 'adr', 'accept', '0014')
    assert.equal(existsSync(join(directory, proposedFolder, '0014-nouvelle.md')), false)
    const text = read(directory, `${adrRoot}/0014-nouvelle.md`)
    assert.match(text, new RegExp(`^- Date : ${today()}[ \\t]*$`, 'm'))
    assert.match(text, /^# 0014\. Règle 0014\n/)
    assert.match(text, /^## Conséquences\n- Un coût accepté\.$/m, 'contenu conservé')
    const decisions = read(directory, decisionsPath)
    assert.ok(decisions.startsWith('# Décisions : FEAT-20 Essai\n\n## 2026-12-01 : une décision\n- Portée : projet, ADR 0014\n'), 'journal conservé')
    assert.match(decisions, new RegExp(`^## ${today()} : ADR 0014 acceptée par Opack$`, 'm'))
  })

  it('rend en JSON exactement les chemins touchés, que le skill commite [FEAT-53 AC-3]', () => {
    const directory = adrRepository({ proposed: { '0014-nouvelle.md': adrText('0014') } })
    commitFiles(directory, { [`${proposedFolder}/0014-nouvelle.md`]: adrText('0014'), [decisionsPath]: '# Décisions\n' }, 'docs: adr proposé')
    const paths = JSON.parse(atelierOk(directory, 'adr', 'accept', '0014'))
    assert.deepEqual(sorted(paths), sorted([`${proposedFolder}/0014-nouvelle.md`, `${adrRoot}/0014-nouvelle.md`, decisionsPath]))
    assert.deepEqual(changedPaths(directory), sorted(paths), 'aucun autre fichier touché')
    commitPaths(directory, paths)
    assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=all'), '', 'le commit des chemins rendus laisse un arbre propre')
  })

  it("rend des chemins commitables tels quels pour un ADR jamais commité et un decisions.md nouveau (RD4) [FEAT-53 AC-3]", () => {
    const directory = adrRepository({ main: { 'docs/adr/0003-ancienne.md': adrText('0003') }, proposed: { '0014-nouvelle.md': adrText('0014', { fields: ['- Date :', "- Chantiers d'origine : FEAT-20", '- Remplace : 0003'] }) } })
    const paths = JSON.parse(atelierOk(directory, 'adr', 'accept', '0014'))
    commitPaths(directory, paths)
    assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=all'), '', 'le commit des chemins rendus laisse un arbre propre')
    const committed = git(directory, 'show', '--name-status', '--no-renames', '--format=', 'HEAD').split('\n').filter(Boolean).sort()
    assert.deepEqual(committed, [`A\t${adrRoot}/0014-nouvelle.md`, `A\t${adrRoot}/superseded/0003-ancienne.md`, `A\t${decisionsPath}`, `D\t${adrRoot}/0003-ancienne.md`].sort())
  })

  it("crée decisions.md depuis le template s'il manque [FEAT-53 AC-3]", () => {
    const directory = adrRepository({ proposed: { '0001-premiere.md': adrText('0001') } })
    const paths = JSON.parse(atelierOk(directory, 'adr', 'accept', '0001'))
    assert.ok(paths.includes(decisionsPath), paths.join(', '))
    const decisions = read(directory, decisionsPath)
    assert.match(decisions, /^# Décisions : FEAT-20 /)
    assert.match(decisions, new RegExp(`^## ${today()} : ADR 0001 acceptée par Opack$`, 'm'))
    assert.ok(existsSync(join(directory, adrRoot, '0001-premiere.md')))
  })

  it('accepte un ADR créé par adr new dont les commentaires du template sont restés, sans remplacement (RD3) [FEAT-53 AC-3, AC-5]', () => {
    const directory = adrRepository({ main: { 'docs/adr/0001-un.md': adrText('0001') } })
    const path = atelierOk(directory, 'adr', 'new', 'avec-commentaires', 'Une règle avec les commentaires du template').trim().split('\n').pop()
    const filled = read(directory, path)
      .replace('## Contexte\n', '## Contexte\nCe qui impose la décision.\n')
      .replace('## Décision\n', '## Décision\n- On doit faire ainsi.\n')
      .replace('## Alternatives rejetées\n', '## Alternatives rejetées\n- Statu quo : coûte.\n- Autre : coûte aussi.\n')
      .replace('## Conséquences\n', '## Conséquences\n- Un coût accepté.\n')
    writeFileSync(join(directory, path), filled)
    atelierOk(directory, 'record-review', 'spec-critic', '--adr', '0002')
    const paths = JSON.parse(atelierOk(directory, 'adr', 'accept', '0002'))
    assert.ok(existsSync(join(directory, adrRoot, '0002-avec-commentaires.md')))
    assert.ok(existsSync(join(directory, adrRoot, '0001-un.md')), "l'ADR 0001 reste en vigueur")
    assert.equal(existsSync(join(directory, adrRoot, 'superseded')), false)
    assert.equal(paths.some((touched) => touched.includes('superseded')), false, paths.join(', '))
  })
})

describe('atelier adr accept : remplacement', () => {
  it("déplace l'ADR remplacé dans superseded/ avec « Remplacée par » et sans sa ligne Statut, dans la même opération [FEAT-53 AC-5]", () => {
    const replaced = adrText('0003', { fields: ['- Date : 2026-11-01', '- Statut : acceptée', "- Chantiers d'origine : FEAT-9"] })
    const replacing = adrText('0014', { fields: ['- Date :', "- Chantiers d'origine : FEAT-20", '- Remplace : 0003'] })
    const directory = adrRepository({ main: { 'docs/adr/0003-ancienne.md': replaced, 'docs/adr/0004-autre.md': adrText('0004') }, proposed: { '0014-nouvelle.md': replacing } })
    const paths = JSON.parse(atelierOk(directory, 'adr', 'accept', '0014'))
    assert.equal(existsSync(join(directory, adrRoot, '0003-ancienne.md')), false)
    const moved = read(directory, `${adrRoot}/superseded/0003-ancienne.md`)
    assert.match(moved, /^- Remplacée par : 0014[ \t]*$/m)
    assert.doesNotMatch(moved, /Statut/)
    assert.match(moved, /^# 0003\. Règle 0003\n/)
    assert.match(moved, /^- Date : 2026-11-01$/m, 'date conservée')
    assert.match(moved, /^## Décision\n- On doit faire ainsi\.$/m, 'contenu conservé')
    assert.ok(existsSync(join(directory, adrRoot, '0014-nouvelle.md')))
    assert.ok(existsSync(join(directory, adrRoot, '0004-autre.md')))
    assert.deepEqual(sorted(paths), sorted([`${proposedFolder}/0014-nouvelle.md`, `${adrRoot}/0014-nouvelle.md`, `${adrRoot}/0003-ancienne.md`, `${adrRoot}/superseded/0003-ancienne.md`, decisionsPath]))
    assert.deepEqual(changedPaths(directory), sorted(paths))
  })

  it("remplace l'ADR 0010 de ce dépôt, lu tel quel (en-tête avec Décision prise le et Statut) [FEAT-53 AC-5, AC-11]", () => {
    const adrDirectory = fileURLToPath(new URL('../../../docs/adr/', import.meta.url))
    const files = Object.fromEntries(Object.entries(firstAdrsOf(adrDirectory)).map(([name, text]) => [`docs/adr/${name}`, text]))
    const name = Object.keys(files).find((path) => path.includes('/0010-')).split('/').pop()
    const directory = adrRepository({ main: files, proposed: { '0015-noms-fixes.md': adrText('0015', { fields: ['- Date :', "- Chantiers d'origine : FEAT-20", '- Remplace : 0010'] }) } })
    atelierOk(directory, 'adr', 'accept', '0015')
    const moved = read(directory, `${adrRoot}/superseded/${name}`)
    assert.match(moved, /^- Remplacée par : 0015[ \t]*$/m)
    assert.doesNotMatch(moved, /^- Statut/m)
    assert.match(moved, /^- Décision prise le : 2026-11-28$/m)
    assert.equal(JSON.parse(atelierOk(directory, 'adr', 'list', '--json')).length, 13, '0001 à 0009, 0011 à 0013 et 0015')
  })

  it("refuse un « Remplace » vers un numéro absent du dossier des ADR ou déjà dans superseded/, sans rien écrire [FEAT-53 AC-5]", () => {
    for (const target of ['0007', '0002']) {
      const directory = adrRepository({
        main: { 'docs/adr/0001-un.md': adrText('0001'), 'docs/adr/superseded/0002-deux.md': adrText('0002'), 'docs/work-items/FEAT-9-x/adr/0007-proposee-ailleurs.md': adrText('0007') },
        proposed: { '0014-nouvelle.md': adrText('0014', { fields: ['- Date :', "- Chantiers d'origine : FEAT-20", `- Remplace : ${target}`] }) },
      })
      const before = changedPaths(directory)
      const result = atelierRun(directory, 'adr', 'accept', '0014')
      assert.notEqual(result.status, 0, result.output)
      assert.match(result.output, new RegExp(target), result.output)
      assert.deepEqual(changedPaths(directory), before, 'rien écrit')
    }
  })
})

describe('atelier adr reject', () => {
  it("déplace l'ADR dans adr/rejected/ et trace le rejet, sans contrôle de forme ni de « Remplace » [FEAT-53 AC-6]", () => {
    const malformed = '# Pas de numéro\n\n- Statut : proposée\n- Remplace : 0099\n\nUn brouillon.\n'
    const directory = adrRepository({ main: { 'docs/adr/0001-un.md': adrText('0001') }, proposed: { '0014-brouillon.md': malformed } })
    const paths = JSON.parse(atelierOk(directory, 'adr', 'reject', '0014'))
    assert.equal(existsSync(join(directory, proposedFolder, '0014-brouillon.md')), false)
    assert.equal(read(directory, `${proposedFolder}/rejected/0014-brouillon.md`), malformed, 'contenu inchangé')
    assert.match(read(directory, decisionsPath), new RegExp(`^## ${today()} : ADR 0014 rejetée par Opack$`, 'm'))
    assert.ok(existsSync(join(directory, adrRoot, '0001-un.md')))
    assert.equal(existsSync(join(directory, adrRoot, '0014-brouillon.md')), false)
    assert.deepEqual(sorted(paths), sorted([`${proposedFolder}/0014-brouillon.md`, `${proposedFolder}/rejected/0014-brouillon.md`, decisionsPath]))
    assert.deepEqual(changedPaths(directory), sorted(paths))
  })

  it("rend des chemins commitables tels quels pour un ADR jamais commité (RD4) [FEAT-53 AC-6]", () => {
    const directory = adrRepository({ proposed: { '0014-brouillon.md': adrText('0014') } })
    commitPaths(directory, JSON.parse(atelierOk(directory, 'adr', 'reject', '0014')))
    assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=all'), '')
    const committed = git(directory, 'show', '--name-status', '--format=', 'HEAD').split('\n').filter(Boolean).sort()
    assert.deepEqual(committed, [`A\t${proposedFolder}/rejected/0014-brouillon.md`, `A\t${decisionsPath}`].sort())
  })

  it("refuse un numéro absent du dossier adr/ du chantier actif, sans rien écrire [FEAT-53 AC-6]", () => {
    const directory = adrRepository({ main: { 'docs/adr/0001-un.md': adrText('0001') } })
    const result = atelierRun(directory, 'adr', 'reject', '0001')
    assert.notEqual(result.status, 0, result.output)
    assert.match(result.output, /0001/, result.output)
    assert.deepEqual(changedPaths(directory), [])
  })

  it('refuse sur un chantier actif clos [FEAT-53 AC-6]', () => {
    const directory = adrRepository({ proposed: { '0014-tardive.md': adrText('0014') } })
    setHeader(directory, 'FEAT-20', { status: 'done' })
    const result = atelierRun(directory, 'adr', 'reject', '0014')
    assert.notEqual(result.status, 0, result.output)
    assert.match(result.output, /FEAT-20/, result.output)
    assert.ok(existsSync(join(directory, proposedFolder, '0014-tardive.md')))
  })
})

describe('atelier adr accept et reject : cas limites (OD17)', () => {
  it('remplace une Date déjà remplie par la date du jour, sans ajouter de seconde ligne [FEAT-53 AC-3]', () => {
    const directory = adrRepository({ proposed: { '0014-datee.md': adrText('0014', { fields: ['- Date : 2020-01-01', "- Chantiers d'origine : FEAT-20"] }) } })
    atelierOk(directory, 'adr', 'accept', '0014')
    const text = read(directory, `${adrRoot}/0014-datee.md`)
    assert.match(text, new RegExp(`^- Date : ${today()}[ \\t]*$`, 'm'))
    assert.doesNotMatch(text, /2020-01-01/)
    assert.equal(text.match(/^- Date\b/gm).length, 1, text)
  })

  it('accepte un ADR aux fins de ligne CRLF, en les gardant, et remplace un ADR CRLF [FEAT-53 AC-3, AC-5]', () => {
    const crlf = (text) => text.replace(/\n/g, '\r\n')
    const replaced = crlf(adrText('0003', { fields: ['- Date : 2026-11-01', '- Statut : acceptée', "- Chantiers d'origine : FEAT-9"] }))
    const replacing = crlf(adrText('0014', { fields: ['- Date :', "- Chantiers d'origine : FEAT-20", '- Remplace : 0003'] }))
    const directory = adrRepository({ main: { 'docs/adr/0003-ancienne.md': replaced }, proposed: { '0014-crlf.md': replacing } })
    atelierOk(directory, 'adr', 'accept', '0014')
    const accepted = read(directory, `${adrRoot}/0014-crlf.md`)
    assert.ok(accepted.includes(`\r\n- Date : ${today()}\r\n`), JSON.stringify(accepted.slice(0, 120)))
    assert.doesNotMatch(accepted.replace(/\r\n/g, ''), /\n/, 'aucune fin de ligne LF seule')
    const superseded = read(directory, `${adrRoot}/superseded/0003-ancienne.md`)
    assert.ok(superseded.includes('\r\n- Remplacée par : 0014\r\n'), JSON.stringify(superseded.slice(0, 160)))
    assert.doesNotMatch(superseded, /Statut/)
    assert.doesNotMatch(superseded.replace(/\r\n/g, ''), /\n/, 'aucune fin de ligne LF seule')
  })

  it('refuse sans rien écrire quand la destination dans superseded/ existe déjà [FEAT-53 AC-5]', () => {
    const replacing = adrText('0014', { fields: ['- Date :', "- Chantiers d'origine : FEAT-20", '- Remplace : 0003'] })
    const directory = adrRepository({ main: { 'docs/adr/0003-ancienne.md': adrText('0003'), 'docs/adr/superseded/0003-ancienne.md': adrText('0003', { title: 'Copie' }) }, proposed: { '0014-nouvelle.md': replacing } })
    const before = changedPaths(directory)
    const result = atelierRun(directory, 'adr', 'accept', '0014')
    assert.notEqual(result.status, 0, result.output)
    assert.ok(result.output.includes(`${adrRoot}/superseded/0003-ancienne.md`), result.output)
    assert.deepEqual(changedPaths(directory), before, 'rien écrit')
    assert.match(read(directory, `${adrRoot}/superseded/0003-ancienne.md`), /^# 0003\. Copie\n/, 'jamais écrasé')
  })

  it('refuse le rejet sans rien écrire quand la destination dans adr/rejected/ existe déjà [FEAT-53 AC-6]', () => {
    const directory = adrRepository({ proposed: { '0014-doublon.md': adrText('0014') } })
    commitFiles(directory, { [`${proposedFolder}/rejected/0014-doublon.md`]: adrText('0014', { title: 'Déjà rejeté' }) }, 'docs: adr rejeté')
    const before = changedPaths(directory)
    const result = atelierRun(directory, 'adr', 'reject', '0014')
    assert.notEqual(result.status, 0, result.output)
    assert.ok(result.output.includes(`${proposedFolder}/rejected/0014-doublon.md`), result.output)
    assert.deepEqual(changedPaths(directory), before, 'rien écrit')
    assert.match(read(directory, `${proposedFolder}/rejected/0014-doublon.md`), /^# 0014\. Déjà rejeté\n/, 'jamais écrasé')
  })
})

describe('atelier adr accept then atelier commit-docs', () => {
  it("commite par commit-docs les chemins rendus pour un ADR jamais commité, sans laisser d'index chargé [FEAT-53 AC-20]", () => {
    const directory = adrRepository({ main: { 'docs/adr/0003-ancienne.md': adrText('0003') }, proposed: { '0014-nouvelle.md': adrText('0014', { fields: ['- Date :', "- Chantiers d'origine : FEAT-20", '- Remplace : 0003'] }) } })
    const paths = JSON.parse(atelierOk(directory, 'adr', 'accept', '0014'))
    const committed = atelierRun(directory, 'commit-docs', 'FEAT-20', 'accept ADR 0014', ...paths)
    assert.equal(committed.status, 0, committed.output)
    assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=all'), '', 'arbre et index propres après le commit')
    const files = git(directory, 'show', '--name-status', '--no-renames', '--format=', 'HEAD').split('\n').filter(Boolean).sort()
    assert.deepEqual(files, [`A\t${adrRoot}/0014-nouvelle.md`, `A\t${adrRoot}/superseded/0003-ancienne.md`, `A\t${decisionsPath}`, `D\t${adrRoot}/0003-ancienne.md`].sort())
  })

  it("commite par commit-docs les chemins rendus d'un rejet d'ADR jamais commité [FEAT-53 AC-20]", () => {
    const directory = adrRepository({ proposed: { '0014-refusee.md': adrText('0014') } })
    const paths = JSON.parse(atelierOk(directory, 'adr', 'reject', '0014'))
    const committed = atelierRun(directory, 'commit-docs', 'FEAT-20', 'reject ADR 0014', ...paths)
    assert.equal(committed.status, 0, committed.output)
    assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=all'), '', 'arbre et index propres après le commit')
    const files = git(directory, 'show', '--name-only', '--no-renames', '--format=', 'HEAD').split('\n').filter(Boolean).sort()
    assert.deepEqual(files, [`${proposedFolder}/rejected/0014-refusee.md`, decisionsPath].sort())
  })
})

describe('atelier adr accept then atelier commit-docs : ADR proposé déjà commité (OD40)', () => {
  it("commite par commit-docs la suppression de l'emplacement proposé, l'ADR accepté et decisions.md [FEAT-53 AC-20]", () => {
    const directory = adrRepository({ proposed: { '0014-nouvelle.md': adrText('0014') } })
    commitFiles(directory, {}, 'docs: adr proposé')
    const paths = JSON.parse(atelierOk(directory, 'adr', 'accept', '0014'))
    const committed = atelierRun(directory, 'commit-docs', 'FEAT-20', 'accept ADR 0014', ...paths)
    assert.equal(committed.status, 0, committed.output)
    assert.equal(git(directory, 'status', '--porcelain', '--untracked-files=all'), '', 'arbre et index propres après le commit')
    const files = git(directory, 'show', '--name-status', '--no-renames', '--format=', 'HEAD').split('\n').filter(Boolean).sort()
    assert.deepEqual(files, [`A\t${adrRoot}/0014-nouvelle.md`, `A\t${decisionsPath}`, `D\t${proposedFolder}/0014-nouvelle.md`].sort())
  })
})
