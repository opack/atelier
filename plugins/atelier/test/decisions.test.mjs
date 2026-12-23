import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, commitFiles, git, headOf, makeRepository, makeSlicedRepository } from './helpers.mjs'
import { commitDocuments, decisionsOf, decisionsRepository, entryOf, journalEntry, journalOf, referencesOf, reviewOf } from './helpers-decisions.mjs'

// `atelier decisions [--json]` (FEAT-82): what the AI decided in the user's place, with its order, its
// text, its empty state and its refusals (exit code 1 without an active work item, 2 for an EPIC or an
// unsigned spec). Contract of the JSON: see helpers-decisions.mjs.

const PROOF = 'preuve ponctuelle `test/old.test.mjs › ancien nom absent`'

// Decisions of the first and fourth categories; the document of the fourth is committed last.
function repositoryWithDecisions() {
  const directory = decisionsRepository({
    drafted: { 'plan.md': `# Plan : FEAT-20\n\n## Tranches\n1. Tout — AC couverts : AC-1 — TDD : oui\n\n## Preuves ponctuelles\n- L’ancien nom a disparu : \`test/old.test.mjs › ancien nom absent\` — écrite en tranche 1, retirée en tranche 1\n` },
  })
  const review = commitDocuments(directory, 3, {
    'review.md': reviewOf({
      blocking: [['RB1. Fuite', 'écarté (Claude, faux positif)'], ['RB2. Panne', 'corrigé (aaa1111)']],
      discuss: [['RD1. Doublon', 'écarté (Claude, lisible ainsi)'], ['RD2. Nom', 'corrigé (bbb2222)'], ['RD3. Cas limite', 'test ajouté (ccc3333)']],
    }),
  })
  const journal = commitDocuments(directory, 4, {
    'decisions.md': journalOf(
      journalEntry('cache en mémoire', ['Contexte : lenteur', 'Écarté : un fichier, parce que trop lent'], { marker: true }),
      journalEntry(PROOF, ['Écarté : la garder, parce que propre au chantier'], { marker: true }),
      journalEntry('points du contrôleur', ['OB1 : exception acceptée (Claude, cas sans usage)']),
      journalEntry('format de sortie', ['Écarté : XML, parce que verbeux']),
    ),
  })
  return { directory, review, journal }
}

describe('atelier decisions: the decisions of the AI', () => {
  it('les bloquants non corrigés sortent avant le reste, chacun avec sa raison et son commit ; un point corrigé ou couvert par un test ajouté n’y figure pas [FEAT-82 AC-4]', () => {
    const { directory, review, journal } = repositoryWithDecisions()
    const decisions = decisionsOf(directory)
    assert.deepEqual(decisions.entries.map((entry) => entry.category), [1, 1, 4, 4, 4])
    assert.deepEqual(referencesOf(decisions, 1), ['OB1', 'RB1'])
    assert.deepEqual(referencesOf(decisions, 4), ['2026-01-05 : cache en mémoire', `2026-01-05 : ${PROOF}`, 'RD1'].sort())
    for (const [reference, reason, commit] of [
      ['RB1', 'faux positif', review],
      ['OB1', 'cas sans usage', journal],
      ['RD1', 'lisible ainsi', review],
      ['2026-01-05 : cache en mémoire', 'parce que trop lent', journal],
      [`2026-01-05 : ${PROOF}`, 'parce que propre au chantier', journal],
    ]) {
      const entry = entryOf(decisions, reference)
      assert.ok(entry.reason.includes(reason), `${reference} : ${entry.reason}`)
      assert.equal(entry.commit, commit, reference)
      assert.deepEqual(entry.problems, [], reference)
    }
  })

  it('en texte, les mêmes décisions dans le même ordre, avec leur raison et leur commit ; la dernière ligne compte les entrées sans marqueur [FEAT-82 AC-4]', () => {
    const { directory, review, journal } = repositoryWithDecisions()
    const output = atelierOk(directory, 'decisions')
    for (const text of ['faux positif', 'cas sans usage', 'lisible ainsi', 'parce que trop lent', 'parce que propre au chantier', review.slice(0, 7), journal.slice(0, 7)]) {
      assert.ok(output.includes(text), `« ${text} » absent de\n${output}`)
    }
    const position = (reference) => {
      const index = output.search(new RegExp(`\\b${reference}\\b`))
      assert.notEqual(index, -1, `${reference} absent de\n${output}`)
      return index
    }
    const blocking = ['RB1', 'OB1'].map(position)
    const others = ['RD1', 'cache en mémoire', 'ancien nom absent'].map(position)
    assert.ok(Math.max(...blocking) < Math.min(...others), output)
    assert.doesNotMatch(output, /\b(?:RB2|RD2|RD3)\b|format de sortie|\bvide\b/)
    assert.match(output.trimEnd().split(/\r?\n/).at(-1), /\b2\b.*accord humain présumé/)
  })

  it('aucun fichier n’est écrit, en texte comme en --json [FEAT-82 AC-4]', () => {
    const { directory } = repositoryWithDecisions()
    const state = () => [headOf(directory), git(directory, 'status', '--porcelain', '--ignored', '--untracked-files=all')]
    const before = state()
    atelierOk(directory, 'decisions')
    decisionsOf(directory)
    assert.deepEqual(state(), before)
  })
})

describe('atelier decisions without a decision of the AI', () => {
  it('à tous les niveaux, dit que le dossier est vide, même avec des points corrigés et des entrées sans marqueur [FEAT-82 AC-9]', () => {
    for (const supervision of [null, 'full', 'light', 'minimal']) {
      const directory = decisionsRepository({ supervision })
      commitDocuments(directory, 3, {
        'review.md': reviewOf({ blocking: [['RB1. Panne', 'corrigé (aaa1111)']] }),
        'decisions.md': journalOf(journalEntry('format de sortie', ['Écarté : XML, parce que verbeux'])),
      })
      const label = String(supervision)
      assert.deepEqual(decisionsOf(directory).entries, [], label)
      assert.equal(decisionsOf(directory).unmarkedCount, 1, label)
      const output = atelierOk(directory, 'decisions')
      assert.match(output, /\bvide\b/, label)
      assert.match(output.trimEnd().split(/\r?\n/).at(-1), /\b1\b.*accord humain présumé/, label)
    }
  })

  it('sans review.md ni decisions.md, dit que le dossier est vide [FEAT-82 AC-9]', () => {
    const directory = decisionsRepository()
    const decisions = decisionsOf(directory)
    assert.deepEqual(decisions.entries, [])
    assert.equal(decisions.unmarkedCount, 0)
    assert.match(atelierOk(directory, 'decisions'), /\bvide\b/)
  })
})

describe('atelier decisions refusals', () => {
  const refused = (directory, status, message) => {
    for (const options of [[], ['--json']]) {
      const run = atelierRun(directory, 'decisions', ...options)
      assert.equal(run.status, status, run.output)
      assert.match(run.stderr, message)
      assert.equal(run.stdout, '')
    }
  }

  it('sans chantier actif, refuse en le disant [FEAT-82 AC-9]', () => {
    refused(makeRepository('main'), 1, /aucun chantier actif/i)
  })

  it('sur un EPIC, refuse en le disant [FEAT-82 AC-9]', () => {
    const directory = makeSlicedRepository({ id: 'EPIC-20', plan: null })
    commitFiles(directory, { 'docs/work-items/EPIC-20-x/decisions.md': journalOf(journalEntry('découpage', ['Écarté : un lot, parce que trop gros'], { marker: true })) })
    refused(directory, 2, /EPIC/)
  })

  it('sur une spec non signée, refuse en le disant [FEAT-82 AC-9]', () => {
    refused(decisionsRepository({ signed: false }), 2, /(?:pas|non) signée/i)
  })
})
