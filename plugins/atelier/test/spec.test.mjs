import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { appendAmendmentEntry, checkSpec, parseAmendments } from '../lib/spec.mjs'
import { parseFrontMatter } from '../lib/common.mjs'
import { refreezeTestsEntry, reopenTestsEntry } from '../lib/tdd.mjs'
import { template, temporaryDirectory, makeRepository, atelier, completeBodies, specText, writeWorkItem, makeWorkItemsRepository, atelierRun, specData, assertLine } from './helpers.mjs'
import { REQUIRED_SECTIONS } from '../lib/spec.mjs'

describe('spec completeness', () => {
  it('reports every required section of an untouched template as empty', () => {
    const problems = checkSpec(template('spec-feat'))
    assert.ok(problems.some((problem) => problem.includes('Contexte')))
    assert.ok(problems.some((problem) => problem.includes("Critères d'acceptation")))
    assert.ok(problems.some((problem) => problem.includes('Non-fonctionnel')))
  })

  it('finds every required section of the untouched template of each type [TEC-80 AC-1]', () => {
    for (const [type, titles] of Object.entries(REQUIRED_SECTIONS)) {
      const problems = checkSpec(template(`spec-${type.toLowerCase()}`))
      for (const title of titles) {
        assert.ok(problems.includes(`Section « ${title} » vide.`), `${type} : section « ${title} » non trouvée (ou non vide) dans le template`)
      }
    }
  })

  it('accepts a complete spec', () => {
    const spec = template('spec-feat')
      .replace('## 2. Description', 'Les utilisateurs perdent du temps.\n\n## 2. Description')
      .replace('## 3. Points', 'Afficher le total.\n\n## 3. Points')
      .replace('## 6. Non-fonctionnel', '- [ ] AC-1 : Étant donné un budget, quand je l’ouvre, alors je vois le total.\n\n## 6. Non-fonctionnel')
      .replace('- Sécurité / autorisation :', '- Sécurité / autorisation : lecture réservée au propriétaire')
    assert.ok(checkSpec(spec).some((problem) => problem.includes('« tdd »')), 'the TDD decision is mandatory')
    assert.deepEqual(checkSpec(spec.replace(/^tdd:.*$/m, 'tdd: no')), [])
  })

  it('requires numbered criteria and flags unfinished text', () => {
    const spec = template('spec-fix')
      .replace('- Observé :', '- Observé : crash au démarrage')
      .replace('## 3. Cause probable', 'Ouvrir l’app.\n\n## 3. Cause probable')
      .replace('## 4. Solution proposée', 'Listener non nettoyé (trace Sentry).\n\n## 4. Solution proposée')
      .replace('## 5. Critère de non-régression', 'Nettoyer le listener.\n\n## 5. Critère de non-régression')
      .replace('## 6. Notes', 'Le crash ne revient pas, quand …\n\n## 6. Notes')
    const problems = checkSpec(spec)
    assert.ok(problems.some((problem) => problem.includes('aucun critère numéroté')))
    assert.ok(problems.some((problem) => problem.includes('à compléter')))
  })

  it('rejects an unknown type', () => {
    assert.ok(checkSpec('---\nid: X-1\ntype: CHORE\ntitle: t\ntdd: no\n---\n').some((problem) => /type « CHORE » inconnu/.test(problem)))
  })
})

describe('amendments section', () => {
  const spec = '---\nid: FEAT-12\n---\n# T\n\n## 1. Contexte\nTexte.\n\n## Amendements\n<!-- Après signature : une entrée datée. -->\n- 2026-11-01 : critère ajouté\n  suite indentée\n\n## Annexe\nFin.\n'

  it('reads dated entries with their continuation lines, comments ignored', () => {
    const { sectionCount, entries, rest } = parseAmendments(spec)
    assert.equal(sectionCount, 1)
    assert.deepEqual(entries, ['- 2026-11-01 : critère ajouté\n  suite indentée'])
    assert.equal(rest, '---\nid: FEAT-12\n---\n# T\n\n## 1. Contexte\nTexte.\n\n## Amendements\n## Annexe\nFin.\n')
  })

  it('counts undated lines of the section as body, and tells duplicate or absent sections apart', () => {
    const undated = parseAmendments('## Amendements\n- hier : oubli\n- 2026-11-01 : ok\n')
    assert.deepEqual(undated.entries, ['- 2026-11-01 : ok'])
    assert.match(undated.rest, /- hier : oubli/)
    assert.equal(parseAmendments('## Amendements\n\n## Amendements\n').sectionCount, 2)
    assert.equal(parseAmendments('## Amendement\n- 2026-11-01 : x\n').sectionCount, 0)
  })

  it('adds an entry at the end of the section, even in the middle of the file', () => {
    const updated = appendAmendmentEntry(spec, '2026-11-20 : tests regelés : abc1234')
    assert.equal(updated, spec.replace('  suite indentée\n', '  suite indentée\n- 2026-11-20 : tests regelés : abc1234\n'))
    assert.equal(
      appendAmendmentEntry('# T\r\n\r\n## Amendements\r\n<!-- x -->\r\n', '2026-11-20 : y'),
      '# T\r\n\r\n## Amendements\r\n<!-- x -->\r\n- 2026-11-20 : y\r\n',
      'line endings kept',
    )
  })

  it('creates the section when it is missing', () => {
    assert.equal(appendAmendmentEntry('# T\n\n## 1. Quoi\nX.\n\n', '2026-11-20 : y'), '# T\n\n## 1. Quoi\nX.\n\n## Amendements\n- 2026-11-20 : y\n')
  })

  it('writes entries with fixed labels', () => {
    assert.equal(reopenTestsEntry('2026-11-20', 'abc1234', 'cas oublié'), '2026-11-20 : tests rouverts (gel quitté : abc1234) : cas oublié')
    assert.equal(refreezeTestsEntry('2026-11-20', 'def5678'), '2026-11-20 : tests regelés : def5678')
  })
})

describe('relations checked before signature', () => {
  // main: EPIC-5 (open), EPIC-15 (done), EPIC-34 (child of EPIC-33), TEC-32 (depends on TEC-31);
  // FEAT-7 only on its branch.
  const directory = makeWorkItemsRepository({
    main: [
      { id: 'EPIC-5' },
      { id: 'EPIC-15', status: 'done' },
      { id: 'EPIC-34', relations: { rel_parent: 'EPIC-33' } },
      { id: 'TEC-32', relations: { rel_depends_on: 'TEC-31' } },
    ],
    branches: { 'feat/FEAT-7-x': [{ id: 'FEAT-7' }] },
  })
  const check = (spec) => atelierRun(directory, 'check-spec', writeWorkItem(directory, { status: 'draft', ...spec }))

  it('accepte des relations valides, une dépendance présente seulement sur une branche et une origine historique [FEAT-4 AC-5]', () => {
    const { status, output } = check({ id: 'TEC-30', relations: { rel_parent: 'EPIC-5', rel_depends_on: 'FEAT-7', rel_origin: 'BUG-421', rel_replaces: 'FEA-26' } })
    assert.equal(status, 0, output)
  })

  it('signale un parent ou une dépendance introuvable dans toutes les branches [FEAT-4 AC-5]', () => {
    const { status, output } = check({ id: 'TEC-30', relations: { rel_parent: 'EPIC-98', rel_depends_on: 'FEAT-99' } })
    assert.equal(status, 2)
    assertLine(output, [/EPIC-98/, /introuvable/])
    assertLine(output, [/FEAT-99/, /introuvable/])
  })

  it('signale un identifiant mal formé dans n’importe quel champ rel_* [FEAT-4 AC-5]', () => {
    const { status, output } = check({ id: 'TEC-30', relations: { rel_origin: 'ticket 12', rel_replaces: 'FEAT-' } })
    assert.equal(status, 2)
    assertLine(output, [/ticket 12/, /mal formé/])
    assertLine(output, [/FEAT-/, /mal formé/])
  })

  it('signale plusieurs parents, un parent qui n’est pas un EPIC, un EPIC clos [FEAT-4 AC-5]', () => {
    assertLine(check({ id: 'TEC-30', relations: { rel_parent: 'EPIC-5, EPIC-34' } }).output, [/rel_parent/, /plusieurs|un seul|une seule/])
    assertLine(check({ id: 'TEC-30', relations: { rel_parent: 'FEAT-7' } }).output, [/FEAT-7/, /EPIC/])
    assertLine(check({ id: 'TEC-30', relations: { rel_parent: 'EPIC-15' } }).output, [/EPIC-15/, /clos/])
  })

  it('signale une auto-référence et un cycle sur rel_depends_on comme sur rel_parent [FEAT-4 AC-5]', () => {
    assertLine(check({ id: 'TEC-30', relations: { rel_depends_on: 'TEC-30' } }).output, [/TEC-30/, /lui-même|auto-référence/])
    assertLine(check({ id: 'TEC-31', relations: { rel_depends_on: 'TEC-32' } }).output, [/cycle/, /TEC-31/, /TEC-32/])
    assertLine(check({ id: 'EPIC-33', relations: { rel_parent: 'EPIC-34' } }).output, [/cycle/, /EPIC-33/, /EPIC-34/])
  })

  it('ces manques bloquent la signature [FEAT-4 AC-5]', () => {
    const signDirectory = makeWorkItemsRepository({
      branches: { 'tec/TEC-40-x': [{ id: 'TEC-40', status: 'draft', relations: { rel_depends_on: 'FEAT-99', spec_reviewed_at: '2026-12-10' } }] },
      checkout: 'tec/TEC-40-x',
    })
    const { status, output } = atelierRun(signDirectory, 'sign')
    assert.notEqual(status, 0)
    assertLine(output, [/FEAT-99/, /introuvable/])
    assert.equal(specData(signDirectory, 'TEC-40').status, 'draft')
  })

  it('décision : sans .claude/atelier.json, check-spec ne vérifie pas les relations et le dit', () => {
    const bare = temporaryDirectory('atelier-feat4-noconfig-')
    const path = join(bare, 'spec.md')
    writeFileSync(path, specText({ id: 'TEC-30', status: 'draft', relations: { rel_depends_on: 'FEAT-99' } }))
    const { status, output } = atelierRun(bare, 'check-spec', path)
    assert.equal(status, 0, output)
    assert.match(output, /relations/i)
  })
})

describe('EPIC spec and templates', () => {
  it('le template spec-epic porte tdd: no et les sections exigées avant signature [FEAT-4 AC-7]', () => {
    const epicTemplate = template('spec-epic')
    assert.equal(parseFrontMatter(epicTemplate).data.tdd, 'no')
    const sections = ['Vision', 'Pourquoi', "Critères d'acceptation globaux", 'Cadre', 'Hors périmètre']
    const problems = checkSpec(epicTemplate)
    for (const section of sections) {
      assert.match(epicTemplate, new RegExp(`^## (\\d+\\. )?${section}`, 'm'), section)
      assert.ok(problems.some((problem) => problem.includes(section)), `section vide signalée : ${section}`)
    }
    assert.deepEqual(checkSpec(specText({ id: 'EPIC-5', status: 'draft' })), [])
    const withoutFrame = specText({ id: 'EPIC-5', status: 'draft', body: completeBodies.EPIC.replace(/## 4\. Cadre\n.*\n\n/, '') })
    assert.ok(checkSpec(withoutFrame).some((problem) => problem.includes('Cadre')))
  })

  it('check-spec signale un EPIC en tdd: yes [FEAT-4 AC-7]', () => {
    assert.ok(checkSpec(specText({ id: 'EPIC-5', status: 'draft', tdd: 'yes' })).some((problem) => /tdd/.test(problem) && /EPIC/.test(problem)))
  })

  it('le template plan-epic décrit le découpage [FEAT-4 AC-7]', () => {
    const directory = makeRepository('main')
    const plan = atelier(directory, 'template', 'plan-epic')
    for (const word of [/lot/i, /type/i, /ordre/i, /dépendance/i]) {
      assert.match(plan, word)
    }
  })

  it('set-tdd yes est refusé sur un EPIC [FEAT-4 AC-7]', () => {
    const directory = makeWorkItemsRepository({ branches: { 'epic/EPIC-5-x': [{ id: 'EPIC-5' }] }, checkout: 'epic/EPIC-5-x' })
    const { status, output } = atelierRun(directory, 'set-tdd', 'yes', 'essai')
    assert.notEqual(status, 0)
    assert.match(output, /EPIC/, 'refusé parce que c’est un EPIC')
    assert.equal(specData(directory, 'EPIC-5').tdd, 'no')
  })
})

describe('numbered criteria required for TEC, REF and EPIC', () => {
  // Complete bodies whose criteria section holds `criteria`: only that section can raise a problem.
  const bodies = {
    TEC: (criteria) => `## 1. Quoi\nFaire X.\n\n## 2. Pourquoi\nParce que.\n\n## 3. Vérification\n${criteria}\n`,
    REF: (criteria) =>
      '## 1. Périmètre\nLe module X.\n\n## 2. Pourquoi maintenant\nIl grossit.\n\n## 3. État actuel\nUn seul fichier.\n\n' +
      '## 4. Preuve de non-régression\nLes tests existants.\n\n## 5. Stratégie\nScinder par domaine.\n\n' +
      `## 6. Critère de fin\n${criteria}\n`,
    EPIC: (criteria) =>
      `## 1. Vision\nUn module de gestion client.\n\n## 2. Pourquoi\nLes clients sont gérés à la main.\n\n## 3. Critères d'acceptation globaux\n${criteria}\n\n` +
      '## 4. Cadre\nAPI REST commune.\n\n## 5. Hors périmètre\nFacturation.\n',
  }
  const checkCriteria = (id, criteria) => {
    const directory = temporaryDirectory('atelier-fix42-criteria-')
    const path = join(directory, 'spec.md')
    writeFileSync(path, specText({ id, status: 'draft', body: bodies[id.split('-')[0]](criteria) }))
    return atelierRun(directory, 'check-spec', path)
  }
  const assertCriteriaRequired = (id, section, without) => {
    const problem = new RegExp(`^- Section « ${section} » : aucun critère numéroté`, 'm')
    const refused = checkCriteria(id, without)
    assert.equal(refused.status, 2, refused.output)
    assert.match(refused.output, problem)
    const accepted = checkCriteria(id, '- AC-1 : le résultat attendu est observé.')
    assert.doesNotMatch(accepted.output, problem)
    assert.equal(accepted.status, 0, accepted.output)
  }

  it('une spec TEC sans critère numéroté dans « Vérification » est refusée, acceptée avec un critère [FIX-42 AC-1]', () => {
    assertCriteriaRequired('TEC-30', 'Vérification', '- Lancer les tests.')
  })

  it('une spec REF sans critère numéroté dans « Critère de fin » est refusée, acceptée avec un critère [FIX-42 AC-2]', () => {
    assertCriteriaRequired('REF-30', 'Critère de fin', '- Les tests passent, sans changement de comportement.')
  })

  it('une spec EPIC sans critère numéroté dans « Critères d’acceptation globaux » est refusée, acceptée avec un critère [FIX-42 AC-3]', () => {
    assertCriteriaRequired('EPIC-30', "Critères d'acceptation globaux", '- Un client se crée et se contacte.')
  })
})

describe('template of a SPIKE', () => {
  it('le template spec-spike porte tdd: no dans son en-tête [FIX-54 AC-11]', () => {
    const directory = makeRepository('main')
    const header = atelier(directory, 'template', 'spec-spike').split(/^---$/m)[1]
    assert.match(header, /^tdd:\s*no\b/m)
  })
})

// ---------- FEAT-108: a child of an EPIC missing from the « Chantier » column of its plan ----------

// An EPIC plan whose « Lots » table has one row per entry of `cells` (its « Chantier » cell).
function lotsPlan(cells) {
  const rows = cells.map((cell, index) => `| ${index + 1} | ${cell} | lot ${index + 1} | TEC | — | AC-${index + 1} |`)
  const table = ['| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |', '|---|---|---|---|---|---|', ...rows]
  return ['# Plan : EPIC-41 Titre', '', '## Approche', 'Texte.', '', '## Lots', ...table, ''].join('\n')
}

// `atelier check-spec` on the spec of TEC-12, child of EPIC-41 (in `directory`), written with `spec`.
function checkChild(directory, spec = {}) {
  return atelierRun(directory, 'check-spec', writeWorkItem(directory, { id: 'TEC-12', status: 'draft', relations: { rel_parent: 'EPIC-41' }, ...spec }))
}

const assertNoLotWarning = ({ status, output }, label) => {
  assert.equal(status, 0, `${label}\n${output}`)
  assert.doesNotMatch(output, /EPIC-41|epic-lot/, label)
}

describe('check-spec and the plan of the parent EPIC', () => {
  it('avertit d’un enfant absent de la colonne « Chantier », en nommant l’EPIC et en proposant atelier epic-lot, sans changer le code de sortie [FEAT-108 AC-13]', () => {
    const directory = makeWorkItemsRepository({ main: [{ id: 'EPIC-41', files: { 'plan.md': lotsPlan(['TEC-80', '']) } }, { id: 'TEC-80', relations: { rel_parent: 'EPIC-41' } }] })
    const complete = checkChild(directory)
    assert.equal(complete.status, 0, complete.output)
    assertLine(complete.output, [/EPIC-41/, /atelier epic-lot/])
    assert.match(complete.output, /Spec complète\./)

    // An incomplete spec keeps its code 2, the warning comes along.
    const incomplete = checkChild(directory, { body: '' })
    assert.equal(incomplete.status, 2, incomplete.output)
    assertLine(incomplete.output, [/EPIC-41/, /atelier epic-lot/])
  })

  it('sur un plan d’EPIC qui a des problèmes pour check-plan, dit seulement que le plan est à corriger [FEAT-108 AC-13]', () => {
    // No « Chantier » column: the plan is refused by check-plan.
    const invalid = lotsPlan(['']).replace('| Ordre | Chantier |', '| Ordre | Qui |')
    const directory = makeWorkItemsRepository({ main: [{ id: 'EPIC-41', files: { 'plan.md': invalid } }] })
    const run = checkChild(directory)
    assert.equal(run.status, 0, run.output)
    assertLine(run.output, [/EPIC-41/, /corrig/])
    assert.doesNotMatch(run.output, /epic-lot/)
  })

  it('n’avertit pas d’un enfant déjà cité, seul ou parmi d’autres [FEAT-108 AC-13]', () => {
    for (const cells of [['TEC-12', ''], ['TEC-80', 'TEC-81, TEC-12, TEC-82']]) {
      const directory = makeWorkItemsRepository({ main: [{ id: 'EPIC-41', files: { 'plan.md': lotsPlan(cells) } }] })
      assertNoLotWarning(checkChild(directory), JSON.stringify(cells))
    }
  })

  it('n’avertit pas sans plan d’EPIC dans l’arbre courant, même si une autre branche en a un [FEAT-108 AC-13]', () => {
    const directory = makeWorkItemsRepository({
      main: [{ id: 'EPIC-41' }],
      branches: { 'epic/EPIC-41-x': [{ id: 'EPIC-41', files: { 'plan.md': lotsPlan(['']) } }] },
    })
    assertNoLotWarning(checkChild(directory), 'plan seulement sur epic/EPIC-41-x')
  })
})
