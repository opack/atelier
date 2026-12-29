import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, commitFiles, git, headOf, makeRepository, makeSlicedRepository, setHeader, specFileText } from './helpers.mjs'
import { commitDocuments, decisionsOf, decisionsRepository, entryOf, journalEntry, journalOf, referencesOf, reviewOf } from './helpers-decisions.mjs'

// `atelier decisions [--json]` (FEAT-82): what the AI decided in the user's place, with its order, its
// text, its empty state and its refusals (exit code 1 without an active work item, 2 for an EPIC or an
// unsigned spec). Contract of the JSON: see helpers-decisions.mjs.

const ID = 'FEAT-20'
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

// `toPresent` of the JSON: whether the dossier is to be shown to the user at the review of the work item, or at the only
// review of a single slice. True when this review is in `minimal` (`slice_supervision`), when an entry is attributed to
// Claude, or when an entry cannot be read; an entry that is only not marked `(Claude)` does not count.
describe('atelier decisions: whether the dossier is to be presented', () => {
  const SINGLE = {}
  const WHOLE = { slice: 'work-item', last_slice: '2' }
  const TEST = 'test/one.test.mjs'

  // A signed work item at its review (`review`: SINGLE or WHOLE), whose level in force is `level`.
  function atReview(level, { review = SINGLE, documents = {}, ...options } = {}) {
    const directory = decisionsRepository(options)
    setHeader(directory, ID, { slice_tdd: review === WHOLE ? '' : 'yes', slice_supervision: level, ...review })
    if (Object.keys(documents).length) commitDocuments(directory, 3, documents)
    return directory
  }

  // Amends the spec with a reopening whose left freeze is `hash` (by default, that of a test that then loses a line).
  function reopenTests(directory, marker, hash = null) {
    commitFiles(directory, { [TEST]: 'ligne a\nligne b\n' }, 'test: one')
    const frozen = hash ?? headOf(directory).slice(0, 7)
    const spec = `${specFileText(directory, ID)}\n## Amendements\n- 2026-01-04 : tests rouverts (gel quitté : ${frozen})${marker} : calcul faux\n`
    commitFiles(directory, { [`docs/work-items/${ID}-x/spec.md`]: spec, [TEST]: 'ligne a\n' }, 'test: change')
  }

  it('sans aucune décision, à présenter en minimal seulement, d’après le niveau en vigueur de la revue du chantier ou de la revue unique [FEAT-147 AC-12]', () => {
    for (const review of [SINGLE, WHOLE]) {
      for (const [level, expected] of [['minimal', true], ['light', false], ['full', false]]) {
        // Another level in the `supervision` field of the spec, which is not read.
        const directory = atReview(level, { review, supervision: expected ? 'full' : 'minimal' })
        const { entries, toPresent } = decisionsOf(directory)
        assert.deepEqual({ entries, toPresent }, { entries: [], toPresent: expected }, `${level}, ${JSON.stringify(review)}`)
      }
    }
  })

  it('en light comme en full, à présenter dès qu’une entrée est attribuée à Claude, où qu’elle soit écrite [FEAT-147 AC-12]', () => {
    const cases = {
      'point de revue': { 'review.md': reviewOf({ discuss: [['RD1. Nom', 'écarté (Claude, lisible ainsi)']] }) },
      'entrée de decisions.md': { 'decisions.md': journalOf(journalEntry('cache en mémoire', ['Écarté : un fichier'], { marker: true })) },
      'point de surapprentissage': { 'decisions.md': journalOf(journalEntry('contrôleur', ['OB1 : écarté (Claude, voulu)'])) },
      'à côté d’entrées non marquées': { 'review.md': reviewOf({ discuss: [['RD1. Nom', 'écarté (lisible ainsi)'], ['RD2. Cas', 'écarté (Claude, sans usage)']] }) },
    }
    for (const level of ['light', 'full']) {
      for (const [label, documents] of Object.entries(cases)) {
        assert.equal(decisionsOf(atReview(level, { documents })).toPresent, true, `${label}, ${level}`)
      }
    }
    const reopened = atReview('full', { review: WHOLE })
    reopenTests(reopened, ' (Claude)')
    assert.equal(decisionsOf(reopened).toPresent, true, 'réouverture des tests')
  })

  it('en full, à présenter dès qu’une entrée est illisible [FEAT-147 AC-12]', () => {
    const cases = {
      'point sans identifiant': { 'review.md': reviewOf({ discuss: [['Nom ambigu', 'écarté (lisible ainsi)']] }) },
      'traitement non reconnu': { 'review.md': reviewOf({ discuss: [['RD1. Nom', 'on verra']] }) },
      'titre hors de sa forme': { 'decisions.md': journalOf('## cache en mémoire (Claude)\n- Écarté : un fichier\n') },
      'marqueur dans le corps seulement': { 'decisions.md': journalOf(journalEntry('cache en mémoire', ['Écarté (Claude) : un fichier'])) },
      'commentaire non refermé': { 'decisions.md': `${journalOf(journalEntry('format', ['Écarté : XML']))}\n<!-- à suivre\n` },
    }
    for (const [label, documents] of Object.entries(cases)) {
      assert.equal(decisionsOf(atReview('full', { documents })).toPresent, true, label)
    }
    const reopened = atReview('full', { review: WHOLE })
    reopenTests(reopened, '', '0123456')
    assert.equal(decisionsOf(reopened).toPresent, true, 'gel quitté introuvable')
  })

  it('en light comme en full, pas à présenter quand des entrées sont seulement signalées « non marqué Claude » [FEAT-147 AC-12]', () => {
    for (const level of ['light', 'full']) {
      const directory = atReview(level, {
        review: WHOLE,
        documents: {
          'review.md': reviewOf({ blocking: [['RB1. Fuite', 'exception acceptée (Opack, cas sans usage)']], discuss: [['RD1. Nom', 'écarté (lisible ainsi)']] }),
          'decisions.md': journalOf(journalEntry('format de sortie', ['Écarté : XML, parce que verbeux'])),
        },
      })
      reopenTests(directory, '')
      const { entries, toPresent, unmarkedCount } = decisionsOf(directory)
      assert.deepEqual({ shown: entries.length, unmarkedCount, toPresent }, { shown: 3, unmarkedCount: 1, toPresent: false }, level)
    }
  })

  it('en light comme en full, pas à présenter quand une tranche sans TDD, dont le plan donne la raison, modifie du code, même si elle retire une ligne d’un test existant [FEAT-147 AC-12]', () => {
    const planWith = (...tdd) => `# Plan : ${ID}\n\n## Tranches\n${tdd.map((value, index) => `${index + 1}. Étape ${index + 1} — AC couverts : AC-1 — TDD : ${value} — Supervision : full\n`).join('')}`
    const assertNotPresented = (directory, expected, label) => {
      const { entries, toPresent } = decisionsOf(directory)
      assert.deepEqual(entries.map(({ category, reference, problems }) => ({ category, reference, problems })), expected, label)
      assert.equal(toPresent, false, label)
    }
    for (const level of ['light', 'full']) {
      const single = atReview(level, { drafted: { 'plan.md': planWith('non (rendu visuel)') } })
      setHeader(single, ID, { slice_tdd: 'no' })
      commitFiles(single, { 'src/one.mjs': 'export const one = 1\n' }, 'feat: one')
      assertNotPresented(single, [{ category: 3, reference: 'tranche 1', problems: [] }], `code seul, ${level}`)

      // Slice 2 without TDD changes a test of slice 1, then the review of the work item starts.
      const sliced = atReview(level, { drafted: { 'plan.md': planWith('oui', 'non (rendu visuel)') } })
      commitFiles(sliced, { [TEST]: 'ligne a\nligne b\n' }, 'test: one')
      setHeader(sliced, ID, { slice: '2', slice_base: headOf(sliced), slice_tdd: 'no' })
      commitFiles(sliced, { 'src/two.mjs': 'export const two = 2\n', [TEST]: 'ligne a\n' }, 'feat: two')
      setHeader(sliced, ID, { ...WHOLE, slice_base: headOf(sliced), slice_tdd: '' })
      assertNotPresented(sliced, [
        { category: 2, reference: 'tranche 2', problems: [] },
        { category: 3, reference: 'tranche 2', problems: [] },
      ], `ligne de test retirée, ${level}`)
    }
  })

  it('un TDD ou un niveau changé pendant la tranche n’est à présenter que si l’IA l’a décidé, même quand le plan ne donne pas de raison à la tranche sans TDD [FEAT-147 AC-11, AC-12]', () => {
    const plan = `# Plan : ${ID}\n\n## Tranches\n1. Tout — AC couverts : AC-1 — TDD : oui — Supervision : full\n`
    for (const [ai, expected] of [[[], false], [['--ai'], true]]) {
      const directory = atReview('full', { drafted: { 'plan.md': plan } })
      atelierOk(directory, 'set-tdd', ...ai, 'no', 'rendu visuel')
      atelierOk(directory, 'set-supervision', 'light', 'textes seuls')
      commitFiles(directory, { 'src/one.mjs': 'export const one = 1\n' }, 'feat: one')
      const decisions = decisionsOf(directory)
      assert.deepEqual(referencesOf(decisions, 3), ['tranche 1'])
      assert.equal(decisions.toPresent, expected, `--ai : ${expected}`)
    }
  })

  it('en light comme en full, pas à présenter quand une preuve ponctuelle du plan n’est citée par aucune entrée marquée, bien que signalée au dossier [FEAT-147 AC-12]', () => {
    const proof = 'test/old.test.mjs › ancien nom absent'
    const plan = `# Plan : ${ID}\n\n## Tranches\n1. Tout — AC couverts : AC-1 — TDD : oui — Supervision : full\n\n## Preuves ponctuelles\n- L’ancien nom a disparu : \`${proof}\` — écrite en tranche 1, retirée en tranche 1\n`
    for (const level of ['light', 'full']) {
      const { entries, toPresent } = decisionsOf(atReview(level, { drafted: { 'plan.md': plan } }))
      assert.deepEqual(entries.map(({ category, reference }) => ({ category, reference })), [{ category: 4, reference: proof }], level)
      assert.match(entries[0].problems.join('\n'), /non marqué Claude/, level)
      assert.equal(toPresent, false, level)
    }
  })

  it('en light comme en full, à présenter quand le commit de début ou de fin d’une tranche sans TDD est introuvable, son code modifié étant inconnu [FEAT-147 AC-12]', () => {
    const unknownCommit = '0123456789abcdef0123456789abcdef01234567'
    const plan = `# Plan : ${ID}\n\n## Tranches\n1. Un — AC couverts : AC-1 — TDD : oui — Supervision : full\n2. Deux — AC couverts : AC-1 — TDD : non (rendu visuel) — Supervision : full\n`
    for (const level of ['light', 'full']) {
      for (const [bound, start, end] of [['début', unknownCommit, null], ['fin', null, unknownCommit]]) {
        const label = `${bound} introuvable, ${level}`
        const directory = atReview(level, { drafted: { 'plan.md': plan } })
        setHeader(directory, ID, { slice: '2', slice_base: start ?? headOf(directory), slice_tdd: 'no' })
        commitFiles(directory, { 'src/two.mjs': 'export const two = 2\n' }, 'feat: two')
        setHeader(directory, ID, { ...WHOLE, slice_base: end ?? headOf(directory), slice_tdd: '' })
        const decisions = decisionsOf(directory)
        assert.deepEqual(referencesOf(decisions, 3), ['tranche 2'], label)
        assert.match(entryOf(decisions, 'tranche 2').problems.join('\n'), /introuvable/, label)
        assert.equal(decisions.toPresent, true, label)
      }
    }
  })
})
