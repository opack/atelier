import assert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, commitFiles, commitSpec, headOf, setHeader, workItemDirectoryOf } from './helpers.mjs'
import { commitDocuments, decisionsOf, decisionsRepository, entryOf, journalEntry, journalOf, reviewOf } from './helpers-decisions.mjs'

// The entries of `atelier decisions` the user contests (FEAT-82): a point of review.md whose title is
// `Contestation de <reference> : …`, the reference being that of the entry as the command gives it. The contested
// entry stays as it was, its line is not rewritten.
// Contract of the JSON: see helpers-decisions.mjs, and for every entry:
//   `contestedBy`: ids of the points that contest it, in the order of review.md, each once; [] when none. Not a problem.
//   A slice without TDD that lost a test line has two entries of the same reference (categories 2 and 3): both are contested.
// As text, under the entry: « contestée, voir RD20 ».

const ID = 'FEAT-20'
const REOPENED = 'gel quitté : 0123456'

// One entry per form of reference, and two for slice 2, which changes code and loses a test line. RB10 is not contested.
function repositoryWithEntries() {
  const directory = decisionsRepository({
    signed: false,
    drafted: { 'plan.md': `# Plan : ${ID}\n\n## Tranches\n1. Un — AC couverts : AC-1 — TDD : oui\n2. Deux — AC couverts : AC-1 — TDD : non (script)\n` },
  })
  setHeader(directory, ID, { status: 'signed', signed_by: 'Test', signed_at: '2026-01-02', slice_tdd: 'yes' })
  // A freeze out of the history: the reopening is always shown.
  appendFileSync(join(workItemDirectoryOf(directory, ID), 'spec.md'), `\n## Amendements\n- 2026-01-03 : tests rouverts (${REOPENED}) (Claude) : le calcul attendu était faux\n`)
  commitSpec(directory)
  commitFiles(directory, { 'test/one.test.mjs': 'ligne a\nligne b\n' }, 'test: one')
  setHeader(directory, ID, { slice: '2', slice_base: headOf(directory), slice_tdd: 'no' })
  commitFiles(directory, { 'src/two.mjs': 'export const two = 2\n', 'test/one.test.mjs': 'ligne a\n' }, 'feat: two')
  commitDocuments(directory, 5, {
    'decisions.md': journalOf(
      journalEntry('points du contrôleur', ['OB3 : écarté (Claude, voulu)']),
      journalEntry('cache en mémoire', ['Écarté : un fichier, parce que trop lent'], { marker: true }),
    ),
  })
  return directory
}

const BLOCKING = [['RB1. Fuite', 'écarté (Claude, faux positif)'], ['RB10. Panne', 'écarté (Claude, sans usage)']]
const DISCUSS = [['RD1. Nom', 'écarté (Claude, lisible)']]

describe('atelier decisions: a contested entry', () => {
  it('chaque entrée contestée reste au dossier, inchangée, et cite le point qui la conteste, quelle que soit la forme de sa référence ; une tranche présente dans deux catégories l’est dans les deux [FEAT-82 AC-13]', () => {
    const directory = repositoryWithEntries()
    commitDocuments(directory, 6, { 'review.md': reviewOf({ blocking: BLOCKING, discuss: DISCUSS }) })
    const before = decisionsOf(directory).entries
    const contested = ['RB1', 'OB3', REOPENED, 'tranche 2', 'RD1', '2026-01-05 : cache en mémoire']
    assert.deepEqual(before.map((entry) => entry.reference).sort(), [...contested, 'tranche 2', 'RB10'].sort())
    assert.deepEqual(before.filter((entry) => entry.reference === 'tranche 2').map((entry) => entry.category), [2, 3])
    const points = contested.map((reference, index) => [`RD${index + 20}. Contestation de ${reference} : à refaire`, 'corrigé (aaa1111)'])
    commitDocuments(directory, 7, { 'review.md': reviewOf({ blocking: BLOCKING, discuss: [...DISCUSS, ...points, ['RD30. Message de RB10 à revoir', 'corrigé (aaa1111)']] }) })

    const pointsOf = (reference) => (contested.includes(reference) ? [`RD${contested.indexOf(reference) + 20}`] : [])
    const { entries } = decisionsOf(directory)
    assert.deepEqual(entries, before.map((entry) => ({ ...entry, contestedBy: pointsOf(entry.reference) })))

    const output = atelierOk(directory, 'decisions')
    const starts = []
    for (const { reference } of entries) {
      starts.push(output.indexOf(`${reference} (`, (starts.at(-1) ?? -1) + 1))
    }
    for (const [index, { reference }] of entries.entries()) {
      const shown = output.slice(starts[index], starts[index + 1])
      assert.deepEqual(/contestée, voir (RD\d+)/i.exec(shown)?.slice(1) ?? [], pointsOf(reference), `${reference} dans\n${output}`)
    }
  })

  it('la revue du chantier et les tranches groupées d’un chantier signé sans TDD se contestent aussi par leur référence [FEAT-82 AC-13]', () => {
    const directory = decisionsRepository({
      signed: false,
      drafted: { 'plan.md': `# Plan : ${ID}\n\n## Tranches\n1. Un — AC couverts : AC-1 — TDD : non\n2. Deux — AC couverts : AC-1 — TDD : non\n` },
    })
    setHeader(directory, ID, { status: 'signed', signed_by: 'Test', signed_at: '2026-01-02', tdd: 'no', slice_tdd: 'no' })
    commitFiles(directory, { 'src/one.mjs': 'export const one = 1\n', 'test/one.test.mjs': 'ligne a\nligne b\n' }, 'feat: one')
    setHeader(directory, ID, { slice: '2', slice_base: headOf(directory), slice_tdd: 'no' })
    commitFiles(directory, { 'src/two.mjs': 'export const two = 2\n' }, 'feat: two')
    setHeader(directory, ID, { slice: 'work-item', last_slice: '2', slice_base: headOf(directory), slice_tdd: '' })
    commitFiles(directory, { 'test/one.test.mjs': 'ligne a\n' }, 'fix: review')
    const references = ['revue du chantier', 'TDD écarté à la signature : tranches 1, 2']
    assert.deepEqual(decisionsOf(directory).entries.map((entry) => entry.reference), references)
    commitDocuments(directory, 5, { 'review.md': reviewOf({ discuss: references.map((reference, index) => [`RD${index + 1}. Contestation de ${reference} : à refaire`, 'corrigé (aaa1111)']) }) })
    assert.deepEqual(decisionsOf(directory).entries.map((entry) => [entry.reference, entry.contestedBy]), [[references[0], ['RD1']], [references[1], ['RD2']]])
  })

  it('une contestation compte dès qu’elle est écrite, avant son traitement ; reprise, elle n’est citée qu’une fois, et une seconde s’y ajoute [FEAT-82 AC-13]', () => {
    const directory = decisionsRepository()
    const blocking = [['RB1. Fuite', 'écarté (Claude, faux positif)']]
    commitDocuments(directory, 3, { 'review.md': reviewOf({ blocking, discuss: [['RD1. Contestation de RB1 : la fuite existe', '']] }) })
    const open = decisionsOf(directory)
    assert.deepEqual(open.entries.map((entry) => entry.reference), ['RB1', 'RD1'])
    assert.deepEqual(entryOf(open, 'RB1').contestedBy, ['RD1'])
    commitDocuments(directory, 4, {
      'review.md': reviewOf(
        { blocking, discuss: [['RD1. Contestation de RB1 : la fuite existe', 'corrigé (aaa1111)']] },
        { discuss: [['RD1 (repris). Contestation de RB1 : la fuite existe', 'corrigé (bbb2222)'], ['RD2. Contestation de RB1 : la fuite reste sous Windows', 'corrigé (ccc3333)']] },
      ),
    })
    const settled = decisionsOf(directory)
    assert.deepEqual(settled.entries.map((entry) => entry.reference), ['RB1'])
    assert.deepEqual(entryOf(settled, 'RB1').contestedBy, ['RD1', 'RD2'])
    // The only entry: its passage runs to the end of the output.
    const output = atelierOk(directory, 'decisions')
    const shown = output.slice(output.indexOf('RB1 ('))
    for (const expected of [/contestée, voir/i, /\bRD1\b/, /\bRD2\b/]) assert.match(shown, expected, output)
  })

  it('contester une entrée ne touche pas celle dont la référence en est le début [FEAT-82 AC-13]', () => {
    const directory = decisionsRepository()
    commitDocuments(directory, 3, { 'review.md': reviewOf({ blocking: BLOCKING, discuss: [['RD1. Contestation de RB10 : la panne existe', 'corrigé (aaa1111)']] }) })
    const decisions = decisionsOf(directory)
    assert.deepEqual(entryOf(decisions, 'RB1').contestedBy, [])
    assert.deepEqual(entryOf(decisions, 'RB10').contestedBy, ['RD1'])
  })
})
