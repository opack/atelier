import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { EFFORTS, MODELS } from '../lib/agent-settings.mjs'
import { assertLine, atelierRun, makeSlicedRepository, slicesSection, specText, workItemDirectoryOf } from './helpers.mjs'

const specBody = `# FIX-40

## 5. Critères d'acceptation
- [ ] AC-1 : premier critère
- [ ] AC-2 : deuxième critère
- [ ] AC-3 : troisième critère
`

describe('check-plan on the form of the plan', () => {
  // `atelier check-plan` on a signed work item whose spec has AC-1 to AC-3, as a function of the text of its plan.
  function planChecker({ id = 'FIX-40', tdd = 'yes' } = {}) {
    const directory = makeSlicedRepository({ id, tdd })
    const workItemDirectory = workItemDirectoryOf(directory, id)
    writeFileSync(join(workItemDirectory, 'spec.md'), specText({ id, tdd, body: specBody }))
    return (plan) => {
      writeFileSync(join(workItemDirectory, 'plan.md'), plan)
      return atelierRun(directory, 'check-plan')
    }
  }

  // Checks that each plan of `cases` ([label, plan, patterns]) is refused by a line matching all its patterns.
  function assertRefused(cases, checkPlan = planChecker()) {
    for (const [label, plan, patterns] of cases) {
      const { status, output } = checkPlan(plan)
      assert.equal(status, 2, `${label}\n${output}`)
      assertLine(output, patterns, label)
    }
  }

  function assertAccepted(cases, checkPlan = planChecker()) {
    for (const [label, plan] of cases) {
      const { status, output } = checkPlan(plan)
      assert.equal(status, 0, `${label}\n${output}`)
    }
  }

  const coveringSlice = { criteria: ['AC-1', 'AC-2', 'AC-3'] }
  const HEADER = ['| Champ | Valeur | Détail |', '|-------|--------|--------|']
  const TDD_ROW = '| TDD | non | |'

  // Two slices without problems, then a subsection written by hand, line by line.
  const planEndingWith = (...lines) => `${slicesSection([coveringSlice, { tdd: 'no' }])}\n${lines.join('\n')}\n`
  const thirdSliceWith = (...rows) => planEndingWith('### 3. Site', '', ...HEADER, ...rows)
  const reviewWith = (...rows) => planEndingWith('### Revue du chantier', '', ...HEADER, ...rows)

  // One pattern per word; a hyphen belongs to the word, so that `test-reviewer` does not count as `reviewer`.
  const wholeWords = (words) => words.map((word) => new RegExp(`(?<![\\w-])${word}(?![\\w-])`))
  const SETTABLE_AGENTS = ['implementer', 'overfit-checker', 'reviewer', 'test-writer', 'test-reviewer']

  it('refuse un titre qui n’est ni « N. <titre> » ni « Revue du chantier », en le citant [FEAT-134 AC-3]', () => {
    const titles = { 'Tranche 3 : Site': /Tranche 3 : Site/, '3) Site': /3\) Site/, '3.Site': /3\.Site/, Annexe: /Annexe/ }
    assertRefused(Object.entries(titles).map(([title, quoted]) => (
      [title, planEndingWith(`### ${title}`, '', ...HEADER, TDD_ROW), [quoted]]
    )))
  })

  it('refuse une sous-section sans tableau de configuration juste sous son titre, en la nommant [FEAT-134 AC-3]', () => {
    assertRefused([
      ['tranche sans tableau', planEndingWith('### 3. Site', '', 'Texte libre.'), [/tranche 3/i, /tableau/i]],
      ['texte avant le tableau', planEndingWith('### 3. Site', '', 'Texte libre.', '', ...HEADER, TDD_ROW), [/tranche 3/i, /tableau/i]],
      ['revue du chantier sans tableau', planEndingWith('### Revue du chantier', '', 'Texte libre.'), [/Revue du chantier/, /tableau/i]],
    ])
  })

  it('refuse un en-tête de tableau autre que « Champ, Valeur, Détail », en nommant la sous-section [FEAT-134 AC-3]', () => {
    const separator = HEADER[1]
    const headers = {
      'colonne renommée': ['| Champ | Valeur | Commentaire |', separator],
      'colonne absente': ['| Champ | Valeur |', '|-------|--------|'],
      'colonne en trop': ['| Champ | Valeur | Détail | Note |', '|---|---|---|---|'],
      'colonnes dans un autre ordre': ['| Valeur | Champ | Détail |', separator],
      'tableau sans en-tête': [],
    }
    assertRefused(Object.entries(headers).map(([label, header]) => (
      [label, planEndingWith('### 3. Site', '', ...header, TDD_ROW), [/tranche 3/i, /en-tête/i]]
    )))
    assertRefused([[
      'revue du chantier',
      planEndingWith('### Revue du chantier', '', '| Agent | Modèle | Effort |', separator, '| Agent `reviewer` | `opus` | |'),
      [/Revue du chantier/, /en-tête/i],
    ]])
  })

  it('refuse un commentaire HTML ou un bloc de code jamais refermé, où qu’il s’ouvre, en disant lequel et qu’il masque la fin du plan [FEAT-134 AC-3]', () => {
    const plan = `${slicesSection([coveringSlice, { tdd: 'no' }])}\n## Risques\n- aucun\n`
    const nextLines = { 'avant les tranches': '## Tranches', 'dans les tranches': '### 2. Tranche 2', 'après les tranches': '- aucun' }
    const blocks = [
      { opening: '<!-- à préciser', named: /commentaire HTML/i, other: /bloc de code/i },
      { opening: '```markdown', named: /bloc de code/i, other: /commentaire HTML/i },
    ]
    const checkPlan = planChecker()
    for (const { opening, named, other } of blocks) {
      for (const [place, nextLine] of Object.entries(nextLines)) {
        const unclosed = plan.replace(nextLine, `${opening}\n${nextLine}`)
        assertRefused([[`${opening} ${place}`, unclosed, [named, /masque/, /fin du plan/]]], checkPlan)
        assert.doesNotMatch(checkPlan(unclosed).output, other)
      }
    }
  })

  it('refuse une ligne du tableau qui n’a pas trois cellules, en nommant la tranche et le champ [FEAT-134 AC-4]', () => {
    assertRefused([
      ['« | » dans « Détail »', thirdSliceWith('| TDD | non | relu à l’écran | au clavier |'), [/tranche 3/i, /TDD/, /(?:trois|3) cellules/i]],
      ['sans « Détail »', thirdSliceWith('| TDD | non |'), [/tranche 3/i, /TDD/, /(?:trois|3) cellules/i]],
    ])
  })

  it('refuse un champ inconnu, en citant les champs admis, et un champ répété, même écrit autrement [FEAT-134 AC-4]', () => {
    assertRefused([
      ['inconnu', thirdSliceWith(TDD_ROW, '| Priorité | haute | |'), [/tranche 3/i, /Priorité/, /AC couverts/, /TDD/, /Livrable/, /Agent/]],
      ['ligne vide', thirdSliceWith(TDD_ROW, '| | | |'), [/tranche 3/i, /AC couverts/, /Livrable/]],
      [
        'répété',
        thirdSliceWith(TDD_ROW, '| Agent `reviewer` | `opus` | |', '| agent reviewer | `fable` | |'),
        [/tranche 3/i, /agent `?reviewer/i, /répété|en double/i],
      ],
    ])
  })

  it('refuse une valeur vide ou hors domaine, en nommant la tranche, le champ et les valeurs admises [FEAT-134 AC-4]', () => {
    const CRITERIA_LIST = /virgule|AC-\d+, AC-\d+/i
    assertRefused([
      ['AC vides', thirdSliceWith('| AC couverts | | |', TDD_ROW), [/tranche 3/i, /AC couverts/, CRITERIA_LIST]],
      ['suffixe après un AC', thirdSliceWith('| AC couverts | AC-3 (partiel) | |', TDD_ROW), [/tranche 3/i, /AC-3 \(partiel\)/, CRITERIA_LIST]],
      ['intervalle d’AC', thirdSliceWith('| AC couverts | AC-1 à AC-3 | |', TDD_ROW), [/tranche 3/i, /AC-1 à AC-3/, CRITERIA_LIST]],
      ['tiret à la place des AC', thirdSliceWith('| AC couverts | — | |', TDD_ROW), [/tranche 3/i, /AC couverts/, CRITERIA_LIST]],
      ['TDD vide', thirdSliceWith('| TDD | | |'), [/tranche 3/i, /TDD/, /\boui\b/, /\bnon\b/]],
      ['TDD hors domaine', thirdSliceWith('| TDD | partiel | |'), [/tranche 3/i, /TDD/, /partiel/, /\boui\b/, /\bnon\b/]],
      ['livrable vide', thirdSliceWith(TDD_ROW, '| Livrable | | |'), [/tranche 3/i, /Livrable/, /sans code/]],
      ['livrable hors domaine', thirdSliceWith(TDD_ROW, '| Livrable | documents | |'), [/tranche 3/i, /Livrable/, /documents/, /sans code/]],
    ])
  })

  it('refuse un sous-agent inconnu ou non réglable, en citant les cinq réglables [FEAT-134 AC-4]', () => {
    assertRefused(['relecteur', 'planner', 'spec-critic', 'step-runner'].map((agent) => (
      [agent, thirdSliceWith(TDD_ROW, `| Agent \`${agent}\` | \`opus\` | |`), [/tranche 3/i, new RegExp(agent), ...wholeWords(SETTABLE_AGENTS)]]
    )))
  })

  it('refuse un modèle ou un effort vide, inconnu ou en trop, en nommant le sous-agent et les valeurs admises [FEAT-134 AC-4]', () => {
    const choices = {
      '': [...MODELS, ...EFFORTS],
      '`gpt` / `high`': ['gpt', ...MODELS],
      '`fable` / `maximal`': ['maximal', ...EFFORTS],
      '`turbo`': ['turbo', ...MODELS, ...EFFORTS],
      '`opus` / `fable`': [...MODELS, ...EFFORTS],
      '`fable` / `high` / `max`': [...MODELS, ...EFFORTS],
    }
    assertRefused(Object.entries(choices).map(([choice, words]) => (
      [choice || 'vide', thirdSliceWith(TDD_ROW, `| Agent \`reviewer\` | ${choice} | |`), [/tranche 3/i, /reviewer/, ...wholeWords(words)]]
    )))
  })

  it('refuse dans « Revue du chantier » un champ autre que « Agent », et les mêmes fautes que dans une tranche [FEAT-134 AC-4]', () => {
    assertRefused([
      ['TDD', reviewWith(TDD_ROW), [/Revue du chantier/, /TDD/, /Agent/]],
      ['AC couverts', reviewWith('| AC couverts | AC-1 | |'), [/Revue du chantier/, /AC couverts/, /Agent/]],
      ['modèle inconnu', reviewWith('| Agent `reviewer` | `gpt` | |'), [/Revue du chantier/, /reviewer/, ...wholeWords(['gpt', ...MODELS])]],
      ['sans « Détail »', reviewWith('| Agent `reviewer` | `opus` |'), [/Revue du chantier/, /reviewer/, /(?:trois|3) cellules/i]],
      ['sous-agent non réglable', reviewWith('| Agent `planner` | `opus` | |'), [/Revue du chantier/, /planner/, ...wholeWords(SETTABLE_AGENTS)]],
      [
        'sous-agent répété',
        reviewWith('| Agent `reviewer` | `opus` | |', '| Agent `reviewer` | `fable` | |'),
        [/Revue du chantier/, /reviewer/, /répété|en double/i],
      ],
    ])
  })

  it('refuse une « Revue du chantier » dans un plan à une seule tranche [FEAT-134 AC-5]', () => {
    const workItemReview = { reviewer: { model: 'fable' } }
    assertRefused([['une tranche', slicesSection([coveringSlice], { workItemReview }), [/Revue du chantier/, /seule tranche|tranche unique/i]]])
    assertAccepted([['deux tranches', slicesSection([coveringSlice, { tdd: 'no' }], { workItemReview })]])
  })

  it('refuse un champ « Agent » dans le plan d’un SPIKE sans TDD, pas d’un SPIKE en TDD [FEAT-134 AC-5]', () => {
    const agents = { implementer: { model: 'opus' } }
    const slices = [{ ...coveringSlice, tdd: 'no' }, { tdd: 'no' }]
    const configuredSlice = slicesSection([slices[0], { tdd: 'no', agents }])
    const configuredReview = slicesSection(slices, { workItemReview: agents })

    const withoutTdd = planChecker({ id: 'SPIKE-40', tdd: 'no' })
    assertRefused([
      ['choix d’une tranche', configuredSlice, [/tranche 2/i, /Agent/, /SPIKE/]],
      ['choix de la revue du chantier', configuredReview, [/Revue du chantier/, /Agent/, /SPIKE/]],
    ], withoutTdd)
    assertAccepted([['sans choix', slicesSection(slices)]], withoutTdd)

    const withTdd = planChecker({ id: 'SPIKE-40', tdd: 'yes' })
    assertAccepted([['choix d’une tranche', configuredSlice], ['choix de la revue du chantier', configuredReview]], withTdd)
  })

  it('accepte tous les champs et toutes les valeurs admis, quelle que soit leur écriture, et n’importe quel texte libre [FEAT-134 AC-3, AC-4]', () => {
    const agents = {
      implementer: { model: 'fable', effort: 'high', detail: 'cœur de la règle' },
      'overfit-checker': { effort: 'low' },
      reviewer: { model: 'opus' },
      'test-writer': { model: 'sonnet', effort: 'xhigh' },
      'test-reviewer': { model: 'haiku', effort: 'max' },
    }
    const freeText = ['1. une étape', '', '| Mesure | Durée |', '|---|---|', '| avant | 3 s |', '', '```markdown', '### Exemple', '```'].join('\n')
    const plan = slicesSection([
      { ...coveringSlice, agents, text: freeText },
      { tdd: 'no', reason: 'relu à l’écran' },
      { tdd: 'no', noCode: true },
    ], { workItemReview: { reviewer: { model: 'fable', effort: 'medium' } } })

    assertAccepted([
      ['tel quel', plan],
      ['en CRLF', plan.replaceAll('\n', '\r\n')],
      ['sans accents graves', plan.replaceAll(/^\| Agent .*$/gm, (row) => row.replaceAll('`', ''))],
      ['en majuscules', plan.replaceAll(/^\|.*$/gm, (row) => row.toUpperCase())],
      ['en minuscules', plan.replaceAll(/^\|.*$/gm, (row) => row.toLowerCase())],
      ['colonnes serrées', plan.replaceAll(/^\|.*$/gm, (row) => row.replaceAll(/ *\| */g, '|'))],
      ['effort avant le modèle', plan.replace('`fable` / `high`', '`high` / `fable`')],
      ['commentaire entre le titre et le tableau', plan.replace('### 2. Tranche 2\n', '### 2. Tranche 2\n\n<!-- à préciser -->\n')],
      ['bloc de code entre le titre et le tableau', plan.replace('### 2. Tranche 2\n', '### 2. Tranche 2\n\n```\nexemple\n```\n')],
      ['titre de niveau 3 dans la section suivante', `${plan}\n## Risques\n### Annexe\n- aucun\n`],
    ])
  })
})
