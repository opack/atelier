import assert from 'node:assert/strict'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { reportCloseProblems } from '../lib/follow-ups.mjs'
import { assertLine, atelierRun, commitFiles, headOf, makeSlicedRepository, makeWorkItemsRepository, setHeader, specData, threeSlices, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'

// Checks of the follow-ups: the « Suites » section of a report at close (close-check), and the
// references <ID>/Fn of rel_origin before signature (check-spec).

const report = (suites, { debt = '- une limite assumée.' } = {}) => `# Bilan : FIX-22 Essai

## 6. Dette assumée
${debt}

## 7. Suites
${suites}

## 8. Verdict de revue
- Accepté par Opack le 2026-11-30.
`

// The problems of a report at close, one of which must match every pattern.
const refused = (text, patterns, label = text) => {
  const problems = reportCloseProblems(text)
  assert.ok(problems.some((problem) => patterns.every((pattern) => pattern.test(problem))), `${label}\n→ ${JSON.stringify(problems)}`)
}

describe('section « Suites » contrôlée à la clôture', () => {
  it('accepte des suites numérotées sans trou, avec sous-éléments et fermetures, ou « Aucune. » seul [FEAT-45 AC-7]', () => {
    assert.deepEqual(reportCloseProblems(report('- F1 : texte un\n  - détail\n  - faite le 2026-12-01 : vérifié\n- F2 : texte deux')), [])
    assert.deepEqual(reportCloseProblems(report('Aucune.')), [])
    assert.deepEqual(reportCloseProblems(report('<!-- Format : - F1 : … -->\nAucune.')), [])
    assert.deepEqual(reportCloseProblems(report('Aucune.').replace('## 7. Suites', '## Suites')), [])
  })

  it('accepte les autres formes de liste : un espace de retrait, `+`, liste numérotée [FEAT-45 AC-7]', () => {
    assert.deepEqual(reportCloseProblems(report(' - F1 : texte un\n+ F2 : texte deux')), [])
    assert.deepEqual(reportCloseProblems(report('1. F1 : texte un\n2. F2 : texte deux')), [])
  })

  it('refuse un bilan absent, une section « Suites » absente [FEAT-45 AC-7]', () => {
    refused(null, [/report\.md|bilan/i, /absent/i], 'bilan absent')
    refused('# Bilan : FIX-22\n\n## 6. Dette assumée\n- une limite.\n', [/Suites/, /absente/i])
  })

  it('refuse une section « Dette et suites » encore présente, en demandant de la répartir [FEAT-45 AC-7]', () => {
    refused(report('Aucune.').replace('## 6. Dette assumée', '## 6. Dette et suites'), [/Dette et suites/, /répart/i])
    refused('# Bilan : FIX-22\n\n## 6. Dette et suites\n- une puce.\n', [/Dette et suites/, /répart/i])
  })

  it('refuse un élément de « Suites » sans identifiant Fn en tête, quel que soit son marqueur [FEAT-45 AC-7]', () => {
    for (const line of ['- une puce sans identifiant', ' - une puce sans identifiant', '* une puce sans identifiant', '+ une puce sans identifiant', '1. une puce sans identifiant', '1) une puce sans identifiant']) {
      refused(report(`- F1 : texte un\n${line}`), [/une puce sans identifiant/], line)
    }
  })

  it('refuse un identifiant en double et un trou de numérotation [FEAT-45 AC-7]', () => {
    refused(report('- F1 : texte un\n- F1 : texte deux'), [/F1/, /double/i])
    refused(report('- F1 : texte un\n- F3 : texte trois'), [/numérot/i])
    refused(report('- F2 : texte deux'), [/numérot/i], 'sans F1')
  })

  it('refuse F0 et un identifiant à zéro en tête [FEAT-45 AC-7]', () => {
    refused(report('- F0 : texte zéro\n- F1 : texte un'), [/F0\b/])
    refused(report('- F01 : texte un'), [/F01/])
  })

  it('refuse une suite au texte vide [FEAT-45 AC-7]', () => {
    for (const line of ['- F1 :', '- F1 :   ', '- F1 :\n  - un détail']) {
      refused(report(line), [/F1/, /texte/i], line)
    }
  })

  it('refuse un commentaire HTML non refermé, dans la section ou avant elle [FEAT-45 AC-7]', () => {
    refused(report('- F1 : texte un\n<!-- oublié'), [/commentaire/i], 'dans la section')
    refused(report('- F1 : texte un', { debt: '- une limite.\n<!-- oublié' }), [/commentaire/i], 'avant la section, qu’il masque')
  })

  it('refuse « Aucune. » à côté de suites, et une section vide [FEAT-45 AC-7]', () => {
    refused(report('Aucune.\n- F1 : texte un'), [/Aucune\./])
    refused(report('- F1 : texte un\n\nAucune.'), [/Aucune\./])
    refused(report(''), [/Aucune\./], 'section vide')
  })
})

describe('close-check lit le bilan', () => {
  // Sliced work item at the review of the whole work item, code committed and reviewed: closable.
  function closable() {
    const directory = makeSlicedRepository({ plan: threeSlices, tdd: 'no' })
    commitFiles(directory, { 'src/a.mjs': 'code\n' }, 'feat: a')
    setHeader(directory, 'FEAT-20', { slice: 'work-item', last_slice: '3', reviewed_commit: headOf(directory) })
    return { directory, reportPath: join(workItemDirectoryOf(directory, 'FEAT-20'), 'report.md') }
  }

  it('refuse la clôture sans bilan, ou avec une section « Suites » fautive, set-status done compris [FEAT-45 AC-7]', () => {
    const { directory, reportPath } = closable()
    assert.equal(atelierRun(directory, 'close-check').status, 0, 'bilan conforme')
    rmSync(reportPath)
    const absent = atelierRun(directory, 'close-check')
    assert.notEqual(absent.status, 0, absent.output)
    assertLine(absent.output, [/report\.md|bilan/i, /absent/i])
    writeFileSync(reportPath, report('- F1 : texte un\n- F1 : texte deux'))
    const duplicate = atelierRun(directory, 'set-status', 'done')
    assert.notEqual(duplicate.status, 0, duplicate.output)
    assertLine(duplicate.output, [/F1/, /double/i])
    assert.equal(specData(directory, 'FEAT-20').status, 'signed')
  })

  it('lit la copie de travail du bilan, pas sa version commitée [FEAT-45 AC-7]', () => {
    const { directory, reportPath } = closable()
    writeFileSync(reportPath, report('- F1 : texte un\n- F3 : texte trois'))
    commitFiles(directory, {}, 'docs(work-items): [FEAT-20] report')
    assert.notEqual(atelierRun(directory, 'close-check').status, 0, 'version commitée fautive')
    writeFileSync(reportPath, report('- F1 : texte un\n- F2 : texte deux'))
    const fixed = atelierRun(directory, 'close-check')
    assert.equal(fixed.status, 0, fixed.output)
  })
})

describe('références de suites dans rel_origin, vérifiées avant signature', () => {
  // main: FIX-22 done with F1 and F2, TEC-24 signed without report; FIX-25 done only on its branch.
  const directory = makeWorkItemsRepository({
    main: [
      { id: 'FIX-22', status: 'done', files: { 'report.md': report('- F1 : texte un\n- F2 : texte deux') } },
      { id: 'TEC-24' },
    ],
    branches: { 'fix/FIX-25-x': [{ id: 'FIX-25', status: 'done', files: { 'report.md': report('- F1 : texte un') } }] },
  })
  rmSync(join(workItemDirectoryOf(directory, 'TEC-24'), 'report.md'))
  const check = (spec) => atelierRun(directory, 'check-spec', writeWorkItem(directory, { status: 'draft', ...spec }))
  const origin = (value, id = 'TEC-30') => check({ id, relations: { rel_origin: value } })

  it('accepte une suite qui existe dans le bilan de l’arbre courant, en toute casse, mêlée à des identifiants [FEAT-45 AC-6]', () => {
    for (const value of ['FIX-22/F1', 'fix-22/f1', 'FIX-22, FIX-22/F1', 'FIX-22/F1, FIX-22/F2, BUG-421']) {
      const { status, output } = origin(value)
      assert.equal(status, 0, `${value}\n${output}`)
    }
  })

  it('signale une suite absente du bilan, un chantier sans bilan ici ou inconnu [FEAT-45 AC-6]', () => {
    for (const value of ['FIX-22/F3', 'TEC-24/F1', 'FEAT-99/F1']) {
      const { status, output } = origin(value)
      assert.equal(status, 2, `${value}\n${output}`)
      assertLine(output, [new RegExp(value.replace('/', '\\/'))], value)
      assert.doesNotMatch(output, /mal formé/, value)
    }
  })

  it('un bilan présent seulement sur une autre branche : dit de fusionner d’abord le chantier d’origine [FEAT-45 AC-6]', () => {
    const { status, output } = origin('FIX-25/F1')
    assert.equal(status, 2, output)
    assertLine(output, [/FIX-25/, /fusionn/i])
  })

  it('signale une référence mal formée, et une référence de suite hors de rel_origin [FEAT-45 AC-6]', () => {
    for (const value of ['FIX-22/1', 'FIX-22/F', 'FIX-22/F0', 'FIX-22/F01']) {
      const { status, output } = origin(value)
      assert.equal(status, 2, `${value}\n${output}`)
      assertLine(output, [new RegExp(value.replace('/', '\\/')), /mal formé/], value)
    }
    assertLine(check({ id: 'TEC-30', relations: { rel_depends_on: 'FIX-22/F1' } }).output, [/rel_depends_on/, /FIX-22\/F1/, /mal formé/])
  })

  it('refuse qu’un chantier cite une de ses propres suites [FEAT-45 AC-6]', () => {
    const { status, output } = origin('TEC-31/F1', 'TEC-31')
    assert.equal(status, 2, output)
    assertLine(output, [/TEC-31\/F1/, /lui-même|propres?/])
  })
})

describe('section « Suites » : texte hors liste et fermetures, à la clôture', () => {
  it('refuse une ligne de texte libre dans la section, à côté de « Aucune. » ou après la liste [FEAT-45 AC-7]', () => {
    for (const suites of ['Aucune.\nF1 : vérifier X au prochain déploiement', '- F1 : texte un\n\nF2 : texte deux', 'Aucune.\n  - F1 : caché', '  - F1 : sous-élément sans élément\n- F1 : texte un']) {
      assert.notDeepEqual(reportCloseProblems(report(suites)), [], suites)
    }
  })

  it('accepte la suite d’une ligne d’élément ou de sous-élément (continuation) [FEAT-45 AC-7]', () => {
    assert.deepEqual(reportCloseProblems(report('- F1 : texte un\n  qui continue\n  - détail\n    qui continue aussi\n- F2 : texte deux')), [])
  })

  it('refuse une ligne de fermeture mal formée, en nommant sa suite [FEAT-45 AC-7]', () => {
    for (const line of ['  - faite le 2026-13-01 : vérifié', '  - écartée : pas utile', '  - faite le 2026-12-01 :']) {
      refused(report(`- F1 : texte un\n${line}`), [/F1/, /fermeture/i], line)
    }
  })
})

describe('close-check lit le bilan, quel que soit le type', () => {
  it('refuse la clôture d’un FIX et d’un SPIKE sans TDD sans bilan [FEAT-45 AC-7]', () => {
    for (const id of ['FIX-20', 'SPIKE-20']) {
      const directory = makeSlicedRepository({ id, tdd: 'no' })
      commitFiles(directory, { 'src/a.mjs': 'code\n' }, `fix: [${id}] a`)
      if (id.startsWith('SPIKE')) commitFiles(directory, { 'src/a.mjs': null }, 'chore: remove exploration code') // FIX-54: a SPIKE delivers only its documents
      setHeader(directory, id, { slice: 'work-item', last_slice: '3', reviewed_commit: headOf(directory) })
      assert.equal(atelierRun(directory, 'close-check').status, 0, `${id} : bilan conforme`)
      rmSync(join(workItemDirectoryOf(directory, id), 'report.md'))
      const absent = atelierRun(directory, 'close-check')
      assert.notEqual(absent.status, 0, `${id}\n${absent.output}`)
      assertLine(absent.output, [/report\.md|bilan/i, /absent/i], id)
    }
  })
})

describe('référence de suite vers un chantier présent ici sans bilan', () => {
  it('dit de fusionner d’abord quand le chantier d’origine existe aussi sur une autre branche [FEAT-45 AC-6]', () => {
    const directory = makeWorkItemsRepository({
      main: [{ id: 'TEC-26' }],
      branches: { 'tec/TEC-26-x': [{ id: 'TEC-26', status: 'done', files: { 'report.md': report('- F1 : texte un') } }] },
    })
    rmSync(join(workItemDirectoryOf(directory, 'TEC-26'), 'report.md'))
    const { status, output } = atelierRun(directory, 'check-spec', writeWorkItem(directory, { id: 'TEC-30', status: 'draft', relations: { rel_origin: 'TEC-26/F1' } }))
    assert.equal(status, 2, output)
    assertLine(output, [/TEC-26\/F1/, /tec\/TEC-26-x/, /fusionn/i])
  })
})

describe('section « Suites » : lignes qui ne peuvent pas continuer une suite', () => {
  it('refuse une suite ou une fermeture écrite sans marqueur sous une suite [FEAT-45 AC-7]', () => {
    refused(report('- F1 : texte un\nF2 : texte deux'), [/F2 : texte deux/])
    refused(report('- F1 : texte un\n  F2 : texte deux'), [/F2 : texte deux/], 'en retrait')
    refused(report('- F1 : texte un\n  faite le 2026-12-01 : vérifié'), [/faite le 2026-12-01/])
  })

  it('refuse un bloc de code non refermé, qui masque la suite du bilan [FEAT-45 AC-7]', () => {
    refused(report('- F1 : texte un\n```\n- F3 : caché'), [/code/i])
    refused(report('- F1 : texte un', { debt: '- une limite.\n```' }), [/code/i], 'avant la section')
  })
})

describe('message de close-check quand seul le bilan est fautif', () => {
  it('renvoie vers la correction du bilan et close-check, pas vers une revue ; le succès cite le bilan [FEAT-45 AC-7]', () => {
    const directory = makeSlicedRepository({ plan: threeSlices, tdd: 'no' })
    commitFiles(directory, { 'src/a.mjs': 'code\n' }, 'feat: a')
    setHeader(directory, 'FEAT-20', { slice: 'work-item', last_slice: '3', reviewed_commit: headOf(directory) })
    const accepted = atelierRun(directory, 'close-check')
    assert.equal(accepted.status, 0, accepted.output)
    assert.match(accepted.output, /bilan/i)
    writeFileSync(join(workItemDirectoryOf(directory, 'FEAT-20'), 'report.md'), report('- F1 : texte un\n- F1 : texte deux'))
    const refusedClose = atelierRun(directory, 'close-check')
    assert.notEqual(refusedClose.status, 0, refusedClose.output)
    assert.match(refusedClose.output, /close-check/)
    assert.doesNotMatch(refusedClose.output, /atelier:review/)
  })
})

describe('message d’une ligne sans marqueur dans « Suites »', () => {
  it('une phrase qui commence par un mot-clé de fermeture est refusée avec la forme attendue [FEAT-45 AC-7]', () => {
    refused(report('- F1 : migrer X, une partie\n  faite par REF-29'), [/faite par REF-29/, /- F\d+ : /, /faite le AAAA-MM-JJ/])
    refused(report('- F1 : texte un\nF2 : texte deux'), [/F2 : texte deux/, /- F\d+ : /], 'suite sans marqueur')
  })
})
