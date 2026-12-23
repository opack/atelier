import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelierOk } from './helpers.mjs'
import { commitDocuments, decisionsOf, decisionsRepository, entryOf, journalEntry, journalOf, referencesOf, reviewOf } from './helpers-decisions.mjs'

// What `atelier decisions` reads in review.md and decisions.md (FEAT-82): which points and entries are
// decisions, who took them, and the problem shown for what cannot be read or attributed, never left out.
// Contract of the JSON: see helpers-decisions.mjs.

const UNMARKED = /non marqué Claude/

function decisionsWith(documents, drafted = {}) {
  const directory = decisionsRepository({ drafted })
  commitDocuments(directory, 3, documents)
  return { directory, decisions: decisionsOf(directory) }
}

describe('atelier decisions: the points of review.md', () => {
  it('un traitement sans « Claude » en tête de sa parenthèse est signalé, marqué il ne l’est pas [FEAT-82 AC-5]', () => {
    const cases = [
      ['écarté (Claude, doublon)', false],
      ['Écarté (Claude, doublon)', false],
      ['exception acceptée (Claude, cas sans usage)', false],
      ['reporté (Claude, tranche 3, dépend du site)', false],
      ['écarté (doublon)', true],
      ['écarté', true],
      ['écarté (doublon, Claude)', true],
      ['écarté (Claude Code 2.1.3 ne le permet pas)', true],
      ['exception acceptée (utilisateur, cas sans usage)', true],
      ['reporté (tranche 3)', true],
      ['spec amendée (aaa1111)', true],
      ['sans objet (code retiré)', true],
    ]
    const rows = (prefix) => cases.map(([treatment], index) => [`${prefix}${index + 1}. Point`, treatment])
    const { directory, decisions } = decisionsWith({ 'review.md': reviewOf({ blocking: rows('RB'), discuss: rows('RD') }) })
    for (const [index, [treatment, flagged]] of cases.entries()) {
      for (const [prefix, category] of [['RB', 1], ['RD', 4]]) {
        const entry = entryOf(decisions, `${prefix}${index + 1}`)
        assert.equal(entry.category, category, treatment)
        if (flagged) assert.match(entry.problems.join('\n'), UNMARKED, treatment)
        else assert.deepEqual(entry.problems, [], treatment)
      }
    }
    assert.match(atelierOk(directory, 'decisions'), UNMARKED)
  })

  it('un point dont le traitement est un mot inconnu figure dans sa catégorie, signalé [FEAT-82 AC-5]', () => {
    const treatment = 'abandonné (Claude, sans suite)'
    const { decisions } = decisionsWith({ 'review.md': reviewOf({ blocking: [['RB1. Fuite', treatment]], discuss: [['RD1. Nom', treatment]] }) })
    assert.deepEqual(decisions.entries.map((entry) => [entry.category, entry.reference]), [[1, 'RB1'], [4, 'RD1']])
    for (const entry of decisions.entries) assert.match(entry.problems.join('\n'), /traitement/i, entry.reference)
  })

  it('une ligne sans traitement, ou dont le point est illisible, figure dans la catégorie de son tableau, signalée [FEAT-82 AC-5]', () => {
    const { decisions } = decisionsWith({
      'review.md': reviewOf({
        blocking: [['RB1. Fuite', ''], ['Panne au démarrage', 'écarté (Claude, faux positif)']],
        discuss: [['RD1. Nom', ''], ['Doublon à fusionner', 'écarté (Claude, voulu)']],
      }),
    })
    assert.deepEqual(decisions.entries.map((entry) => entry.category), [1, 1, 4, 4])
    assert.deepEqual(referencesOf(decisions, 1), ['Panne au démarrage', 'RB1'])
    assert.deepEqual(referencesOf(decisions, 4), ['Doublon à fusionner', 'RD1'])
    for (const reference of ['RB1', 'RD1']) assert.match(entryOf(decisions, reference).problems.join('\n'), /traitement/i, reference)
    for (const reference of ['Panne au démarrage', 'Doublon à fusionner']) assert.match(entryOf(decisions, reference).problems.join('\n'), /illisible/i, reference)
  })

  it('un bloquant requalifié figure parmi les bloquants, même quand le point qui le reprend est corrigé [FEAT-82 AC-5]', () => {
    const { decisions } = decisionsWith({
      'review.md': reviewOf({ blocking: [['RB1. Fuite', 'requalifié (RD1)']], discuss: [['RD1 (ex-RB1). Fuite', 'corrigé (aaa1111)']] }),
    })
    assert.deepEqual(decisions.entries.map((entry) => [entry.category, entry.reference]), [[1, 'RB1']])
  })

  it('seule la dernière occurrence d’un point compte [FEAT-82 AC-4]', () => {
    const { decisions } = decisionsWith({
      'review.md': reviewOf(
        { blocking: [['RB1. Fuite', 'écarté (Claude, faux positif)']], discuss: [['RD1. Nom', 'écarté (Claude, lisible)'], ['RD2. Doublon', 'corrigé (aaa1111)'], ['RD3. Borne', 'écarté (Claude, sans usage)']] },
        { blocking: [['RB1 (repris). Fuite', 'corrigé (bbb2222)']], discuss: [['RD1 (repris). Nom', 'test ajouté (ccc3333)'], ['RD2 (repris). Doublon', 'écarté (Claude, correction défaite)'], ['RD3 (repris). Borne', 'Corrigé (aaa1111)']] },
      ),
    })
    assert.deepEqual(decisions.entries.map((entry) => entry.reference), ['RD2'])
    assert.ok(decisions.entries[0].reason.includes('correction défaite'), decisions.entries[0].reason)
  })
})

describe('atelier decisions: the entries of decisions.md', () => {
  it('une entrée dont « (Claude) » est dans le corps et pas dans le titre figure, signalée [FEAT-82 AC-5]', () => {
    const { decisions } = decisionsWith({
      'decisions.md': journalOf(journalEntry('ordre des colonnes', ['Contexte : choix de l’IA (Claude)', 'Écarté : alphabétique, parce que moins lisible'])),
    })
    const entry = entryOf(decisions, '2026-01-05 : ordre des colonnes')
    assert.equal(entry.category, 4)
    assert.match(entry.problems.join('\n'), /Claude/)
  })

  it('les entrées sans marqueur sont seulement comptées, depuis la signature ; marquée, une entrée figure même écrite avant ; « Claude Code » n’est pas un marqueur [FEAT-82 AC-4]', () => {
    const before = ['Écarté : full, parce que plus long']
    const markedBefore = journalEntry('commande à part', ['Écarté : une option, parce que moins visible'], { date: '2026-01-01', marker: true })
    const { decisions } = decisionsWith({
      'decisions.md': journalOf(
        // Written before the signature, completed since.
        journalEntry('chantier en minimal', [...before, 'Conséquence : dossier à présenter'], { date: '2026-01-01' }),
        markedBefore,
        journalEntry('Claude Code 2.1.3 requis', ['Contexte : option absente avant (Claude Code 2.1.3)']),
        journalEntry('format de sortie', ['Écarté : XML, parce que verbeux']),
        journalEntry('cache en mémoire', ['Écarté : un fichier, parce que trop lent'], { marker: true }),
      ),
    }, { 'decisions.md': journalOf(journalEntry('chantier en minimal', before, { date: '2026-01-01' }), markedBefore) })
    assert.deepEqual(decisions.entries.map((entry) => entry.category), [4, 4])
    assert.deepEqual(referencesOf(decisions, 4), ['2026-01-01 : commande à part', '2026-01-05 : cache en mémoire'])
    assert.equal(decisions.unmarkedCount, 2)
  })

  it('un titre qui contient « (Claude) » hors de sa forme figure, signalé ; sans marqueur, un titre est compté quel que soit son séparateur [FEAT-82 AC-5]', () => {
    const titled = (title) => `## ${title}\n- Écarté : une autre voie, parce que plus longue\n`
    const misplaced = ['2026-01-05 (Claude) - cache en mémoire', '2026-01-05 : (Claude) nom de la commande', '2026-01-05 : ordre des colonnes (Claude)']
    const { decisions } = decisionsWith({
      'decisions.md': journalOf(...misplaced.map(titled), titled('2026-01-05 - format de sortie'), titled('Langue des messages')),
    })
    assert.deepEqual(decisions.entries.map((entry) => entry.category), [4, 4, 4])
    assert.deepEqual(referencesOf(decisions, 4), misplaced)
    for (const entry of decisions.entries) assert.match(entry.problems.join('\n'), /titre/i, entry.reference)
    assert.equal(decisions.unmarkedCount, 2)
  })
})

describe('atelier decisions: the OB points of decisions.md', () => {
  // Unmarked entries: only their OB points can appear.
  const decisionsIn = (...entries) => decisionsWith({ 'decisions.md': journalOf(...entries) }).decisions

  it('un OB écarté ou requalifié figure parmi les bloquants, en sous-liste aussi ; corrigé ou couvert par un test ajouté, il n’y figure pas [FEAT-82 AC-5]', () => {
    const decisions = decisionsIn(journalEntry('points du contrôleur', [
      'OB1 : écarté (Claude, faux positif)', 'OB2 : requalifié (OD4)', 'OB3 : corrigé (aaa1111)', 'OB4 : test ajouté (bbb2222)', 'OB5 : écarté (faux positif)',
      'Second passage :\n  - OB6 : écarté (Claude, voulu)',
    ]))
    assert.deepEqual(decisions.entries.map((entry) => entry.category), [1, 1, 1, 1])
    assert.deepEqual(referencesOf(decisions, 1), ['OB1', 'OB2', 'OB5', 'OB6'])
    assert.ok(entryOf(decisions, 'OB1').reason.includes('faux positif'))
    for (const reference of ['OB1', 'OB6']) assert.deepEqual(entryOf(decisions, reference).problems, [], reference)
    assert.match(entryOf(decisions, 'OB5').problems.join('\n'), UNMARKED)
  })

  it('la dernière ligne d’un OB décide, même dans une autre entrée ; ses citations en prose ne comptent pas [FEAT-82 AC-4]', () => {
    const decisions = decisionsIn(
      journalEntry('points du contrôleur', ['OB1 : écarté (Claude, faux positif)', 'OB2 : corrigé (aaa1111)', 'OB3 : corrigé (bbb2222)']),
      journalEntry('second passage du contrôleur', ['OB1 : corrigé (ccc3333)', 'OB2 : écarté (Claude, correction défaite)', 'Conséquence : OB2 et OB3 à revoir au bilan']),
    )
    assert.deepEqual(decisions.entries.map((entry) => entry.reference), ['OB2'])
    assert.ok(decisions.entries[0].reason.includes('correction défaite'), decisions.entries[0].reason)
    assert.deepEqual(decisions.entries[0].problems, [])
  })

  it('un OB sans traitement lisible figure une fois parmi les bloquants, signalé : mot inconnu, forme proche, prose, titre [FEAT-82 AC-5]', () => {
    const decisions = decisionsIn(
      journalEntry('points du contrôleur', [
        'OB1 : abandonné (Claude, sans suite)', 'OB2 corrigé : borne revue', 'Contexte : OB3 vise la borne basse', 'Conséquence : OB3 attend le lot suivant',
      ]),
      journalEntry('OB4, borne basse', ['Contexte : la valeur zéro n’est pas couverte']),
    )
    assert.deepEqual(decisions.entries.map((entry) => entry.category), [1, 1, 1, 1])
    assert.deepEqual(referencesOf(decisions, 1), ['OB1', 'OB2', 'OB3', 'OB4'])
    for (const entry of decisions.entries) assert.match(entry.problems.join('\n'), /traitement/i, entry.reference)
    assert.ok(entryOf(decisions, 'OB3').reason.includes('attend le lot suivant'), entryOf(decisions, 'OB3').reason)
  })
})
