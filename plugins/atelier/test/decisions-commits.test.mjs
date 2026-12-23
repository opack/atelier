import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelierOk, git } from './helpers.mjs'
import { commitDocuments, decisionsOf, decisionsRepository, entryOf, journalEntry, journalOf, reviewOf, writeDocuments } from './helpers-decisions.mjs'

// The commit `atelier decisions` gives for each decision (FEAT-82): the one that wrote it in its present
// form, whatever changed around it. Contract of the JSON: see helpers-decisions.mjs.

const commitOf = (directory, reference) => entryOf(decisionsOf(directory), reference).commit

describe('atelier decisions: the commit of a point of review.md', () => {
  it('une ligne réécrite cite le commit de sa forme actuelle ; une ligne déplacée par ses voisines garde le sien [FEAT-82 AC-8]', () => {
    const directory = decisionsRepository()
    const kept = ['RD1. Nom', 'écarté (Claude, lisible)']
    const added = ['RD3. Borne', 'écarté (Claude, sans usage)']
    const first = commitDocuments(directory, 3, { 'review.md': reviewOf({ discuss: [kept, ['RD2. Doublon', 'écarté (Claude, voulu)']] }) })
    const rewritten = ['RD2. Doublon', 'écarté (Claude, imposé par le format)']
    const second = commitDocuments(directory, 4, { 'review.md': reviewOf({ discuss: [kept, rewritten] }) })
    commitDocuments(directory, 5, { 'review.md': reviewOf({ discuss: [added, kept, rewritten] }) })
    assert.equal(commitOf(directory, 'RD1'), first)
    assert.equal(commitOf(directory, 'RD2'), second)
  })

  it('un point repris cite le commit de sa dernière occurrence [FEAT-82 AC-8]', () => {
    const directory = decisionsRepository()
    const firstReview = { discuss: [['RD1. Nom', 'écarté (Claude, lisible)']] }
    commitDocuments(directory, 3, { 'review.md': reviewOf(firstReview) })
    const resumed = commitDocuments(directory, 4, { 'review.md': reviewOf(firstReview, { discuss: [['RD1 (repris). Nom', 'écarté (Claude, lisible)']] }) })
    assert.equal(commitOf(directory, 'RD1'), resumed)
  })

  it('un fichier de commits à ignorer, réglé dans git et absent du dépôt, n’empêche pas la lecture [FEAT-82 AC-8]', () => {
    const directory = decisionsRepository()
    const written = commitDocuments(directory, 3, { 'review.md': reviewOf({ discuss: [['RD1. Nom', 'écarté (Claude, lisible)']] }) })
    git(directory, 'config', 'blame.ignoreRevsFile', '.git-blame-ignore-revs')
    assert.equal(commitOf(directory, 'RD1'), written)
  })
})

describe('atelier decisions: the commit of an entry of decisions.md', () => {
  const entry = (title, ...lines) => journalEntry(title, lines, { marker: true })
  const cache = entry('cache en mémoire', 'Écarté : un fichier, parce que trop lent')

  it('une entrée réécrite, en son milieu ou par son seul titre, cite le commit de sa forme actuelle ; une entrée suivie d’une nouvelle garde le sien [FEAT-82 AC-8]', () => {
    const directory = decisionsRepository()
    const columns = (title, reason) => entry(title, 'Contexte : sortie en texte', `Écarté : alphabétique, parce que ${reason}`, 'Conséquence : ordre fixe')
    const first = commitDocuments(directory, 3, { 'decisions.md': journalOf(cache) })
    commitDocuments(directory, 4, { 'decisions.md': journalOf(cache, columns('ordre des colonnes', 'long')) })
    const rewritten = commitDocuments(directory, 5, { 'decisions.md': journalOf(cache, columns('ordre des colonnes', 'moins lisible')) })
    assert.equal(commitOf(directory, '2026-01-05 : cache en mémoire'), first)
    assert.equal(commitOf(directory, '2026-01-05 : ordre des colonnes'), rewritten)
    const retitled = commitDocuments(directory, 6, { 'decisions.md': journalOf(cache, columns('ordre des colonnes du texte', 'moins lisible')) })
    assert.equal(commitOf(directory, '2026-01-05 : cache en mémoire'), first)
    assert.equal(commitOf(directory, '2026-01-05 : ordre des colonnes du texte'), retitled)
  })

  it('un OB cite le commit de sa ligne, pas celui d’un autre point de la même entrée [FEAT-82 AC-8]', () => {
    const directory = decisionsRepository()
    const points = (reason) => ({ 'decisions.md': journalOf(entry('points du contrôleur', 'OB1 : écarté (Claude, faux positif)', `OB2 : écarté (Claude, ${reason})`)) })
    const first = commitDocuments(directory, 3, points('voulu'))
    const second = commitDocuments(directory, 4, points('imposé par le format'))
    assert.equal(commitOf(directory, 'OB1'), first)
    assert.equal(commitOf(directory, 'OB2'), second)
  })
})

describe('atelier decisions: a decision not committed yet', () => {
  const NOT_COMMITTED = /pas encore commitée/
  const documents = (reason) => ({
    'review.md': reviewOf({ discuss: [['RD1. Nom', 'écarté (Claude, lisible)'], ['RD2. Doublon', `écarté (Claude, ${reason})`]] }),
    'decisions.md': journalOf(
      journalEntry('cache en mémoire', ['Écarté : un fichier, parce que trop lent'], { marker: true }),
      journalEntry('ordre des colonnes', [`Écarté : alphabétique, parce que ${reason}`], { marker: true }),
    ),
  })

  function assertNotCommitted(directory, references) {
    const decisions = decisionsOf(directory)
    for (const reference of references) {
      const entry = entryOf(decisions, reference)
      assert.equal(entry.commit, null, reference)
      assert.match(entry.problems.join('\n'), NOT_COMMITTED, reference)
    }
    assert.match(atelierOk(directory, 'decisions'), NOT_COMMITTED)
    return decisions
  }

  it('une décision modifiée sans commit est signalée, ses voisines gardent leur commit [FEAT-82 AC-5]', () => {
    const directory = decisionsRepository()
    const committed = commitDocuments(directory, 3, documents('voulu'))
    writeDocuments(directory, documents('imposé par le format'))
    const decisions = assertNotCommitted(directory, ['RD2', '2026-01-05 : ordre des colonnes'])
    for (const reference of ['RD1', '2026-01-05 : cache en mémoire']) {
      assert.equal(entryOf(decisions, reference).commit, committed, reference)
      assert.deepEqual(entryOf(decisions, reference).problems, [], reference)
    }
  })

  it('les décisions d’un document jamais commité sont signalées [FEAT-82 AC-5]', () => {
    const directory = decisionsRepository()
    writeDocuments(directory, documents('voulu'))
    assertNotCommitted(directory, ['RD1', 'RD2', '2026-01-05 : cache en mémoire', '2026-01-05 : ordre des colonnes'])
  })
})
