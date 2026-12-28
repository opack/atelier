import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sliceRecords } from '../lib/decisions-slices.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { assertLine, atelierOk, commitFiles, git, headOf, setHeader } from './helpers.mjs'
import { commitDocuments, decisionsOf, decisionsRepository, entryOf, inTdd, planOfSlices, referencesOf, reviewOf, withoutTdd, writeDocuments } from './helpers-decisions.mjs'

// The slices without TDD that change code, third category of `atelier decisions` (FEAT-82). A slice runs
// from its `slice_base` to that of the next one, both read in the history of spec.md with the TDD it
// followed (`slice_tdd`); « code » is what reviewCodeFiles keeps of the files it really changed, tests included.
// Contract of the JSON: see helpers-decisions.mjs, and for the entries of category 3:
//   work item signed `tdd: yes`: one entry per slice, `reference` « tranche N », `reason` holding the one the
//     plan gives (« Détail » of the « TDD » row of the slice), `commit` that of this row (`null` for a slice no
//     longer in the plan, whose defect is « retirée du plan », never « pas encore commitée »).
//   work item signed `tdd: no`: one entry for all, `reference` « TDD écarté à la signature : tranches 2, 3 »,
//     `commit` that of the `signed_at` line; the plan owes no reason.
//   Wordings of `problems` read here: « raison » (the plan gives none), « introuvable » (a bound of the slice is
//     not an ancestor of HEAD, even if the repository still has it; what it changed is unknown, so it is shown;
//     the grouped entry names those slices, and only those), « retirée du plan ».

const ID = 'FEAT-20'
const UNKNOWN_COMMIT = '0123456789abcdef0123456789abcdef01234567'
const GROUPED = 'TDD écarté à la signature'

// Work item signed with its plan, in slice 1: as after `atelier check-plan`, the header has the TDD of the slice, not its number.
function slicedRepository({ plan, tdd = 'yes', sliceTdd = 'yes' }) {
  const directory = decisionsRepository({ signed: false, drafted: plan ? { 'plan.md': plan } : {} })
  const planned = headOf(directory)
  setHeader(directory, ID, { status: 'signed', signed_by: 'Test', signed_at: '2026-01-02', tdd })
  const signed = headOf(directory)
  if (plan) setHeader(directory, ID, { slice_tdd: sliceTdd })
  return { directory, planned, signed }
}

// Moves to slice `slice` (a number, or `work-item` for the review of the work item), as `atelier set-reviewed` does.
function startSlice(directory, slice, sliceTdd = '', base = headOf(directory)) {
  setHeader(directory, ID, { slice: String(slice), slice_base: base, slice_tdd: sliceTdd })
}

const commitCode = (directory, name) => commitFiles(directory, { [`src/${name}.mjs`]: `export const ${name} = 1\n` }, `feat: ${name}`)
const commitGuide = (directory, name) => commitFiles(directory, { [`docs/${name}.md`]: `# ${name}\n` }, `docs: ${name}`)
// A commit the repository has but HEAD does not descend from, as a rebase leaves behind.
const commitOutsideHistory = (directory) => git(directory, 'commit-tree', 'HEAD^{tree}', '-p', 'HEAD', '-m', 'feat: rewritten').trim()
const problemsOf = (directory, reference) => entryOf(decisionsOf(directory), reference).problems.join('\n')

describe('atelier decisions: the slices without TDD of a work item in TDD', () => {
  it('seule la tranche sans TDD qui modifie du code figure, avec la raison du plan [FEAT-82 AC-7]', () => {
    const { directory, planned } = slicedRepository({
      plan: planOfSlices([inTdd, withoutTdd('textes, vérifiés par la revue'), withoutTdd('script de mesure, vérifié à la main'), withoutTdd('documentation')]),
    })
    commitCode(directory, 'one')
    startSlice(directory, 2, 'no')
    commitGuide(directory, 'two')
    startSlice(directory, 3, 'no')
    commitCode(directory, 'three')
    startSlice(directory, 4, 'no')
    commitGuide(directory, 'four')
    startSlice(directory, 'work-item')
    commitCode(directory, 'reviewed')
    const { entries } = decisionsOf(directory)
    assert.deepEqual(entries.map((entry) => [entry.category, entry.reference]), [[3, 'tranche 3']])
    assert.ok(entries[0].reason.includes('script de mesure, vérifié à la main'), entries[0].reason)
    assert.equal(entries[0].commit, planned)
    assert.deepEqual(entries[0].problems, [])
  })

  it('elles sortent après les bloquants et avant le reste, chacune avec le commit de sa ligne du plan [FEAT-82 AC-4]', () => {
    const { directory, planned } = slicedRepository({ plan: planOfSlices([inTdd, withoutTdd('script jetable'), withoutTdd('réglage')]) })
    startSlice(directory, 2, 'no')
    commitCode(directory, 'two')
    startSlice(directory, 3, 'no')
    commitCode(directory, 'three')
    const rewritten = commitDocuments(directory, 5, { 'plan.md': planOfSlices([inTdd, withoutTdd('script jetable'), withoutTdd('réglage sans logique')]) })
    commitDocuments(directory, 6, { 'review.md': reviewOf({ blocking: [['RB1. Fuite', 'écarté (Claude, faux positif)']], discuss: [['RD1. Nom', 'écarté (Claude, lisible)']] }) })
    const decisions = decisionsOf(directory)
    assert.deepEqual(decisions.entries.map((entry) => entry.category), [1, 3, 3, 4])
    assert.equal(entryOf(decisions, 'tranche 2').commit, planned)
    assert.equal(entryOf(decisions, 'tranche 3').commit, rewritten)
    const output = atelierOk(directory, 'decisions')
    const positions = ['RB1', 'tranche 2', 'RD1'].map((reference) => output.indexOf(reference))
    assert.ok(positions[0] >= 0 && positions[0] < positions[1] && positions[1] < positions[2], output)
    for (const text of ['script jetable', planned.slice(0, 7), 'réglage sans logique', rewritten.slice(0, 7)]) assert.ok(output.includes(text), `« ${text} » absent de\n${output}`)
    assert.ok(!output.includes('undefined'), output)
  })

  it('la première tranche, sans numéro dans l’en-tête, et la tranche en cours figurent ; une tranche à venir non [FEAT-82 AC-7]', () => {
    const { directory } = slicedRepository({ plan: planOfSlices([withoutTdd('réglage'), withoutTdd('script'), withoutTdd('mesure')]), sliceTdd: 'no' })
    commitCode(directory, 'one')
    assert.deepEqual(referencesOf(decisionsOf(directory), 3), ['tranche 1'])
    startSlice(directory, 2, 'no')
    commitFiles(directory, { 'test/two.test.mjs': 'test\n' }, 'test: two')
    assert.deepEqual(referencesOf(decisionsOf(directory), 3), ['tranche 1', 'tranche 2'])
  })

  it('la tranche unique d’un plan figure dès qu’elle modifie du code [FEAT-82 AC-7]', () => {
    const { directory } = slicedRepository({ plan: planOfSlices([withoutTdd('script')]), sliceTdd: 'no' })
    commitCode(directory, 'one')
    assert.deepEqual(referencesOf(decisionsOf(directory), 3), ['tranche 1'])
  })

  it('le code reçu par une fusion de la branche par défaut n’est pas celui de la tranche [FEAT-82 AC-7]', () => {
    const { directory } = slicedRepository({ plan: planOfSlices([inTdd, withoutTdd('documentation'), withoutTdd('script')]) })
    const branch = git(directory, 'rev-parse', '--abbrev-ref', 'HEAD').trim()
    startSlice(directory, 2, 'no')
    commitGuide(directory, 'two')
    git(directory, 'switch', '-q', 'main')
    commitCode(directory, 'elsewhere')
    git(directory, 'switch', '-q', branch)
    git(directory, 'merge', '-q', '--no-edit', 'main')
    startSlice(directory, 3, 'no')
    commitCode(directory, 'three')
    assert.deepEqual(referencesOf(decisionsOf(directory), 3), ['tranche 3'])
  })

  it('le TDD suivi à la fin de la tranche décide, pas celui que le plan annonce [FEAT-82 AC-5, AC-7]', () => {
    const { directory } = slicedRepository({ plan: planOfSlices([inTdd, withoutTdd('script'), inTdd]) })
    startSlice(directory, 2, 'no')
    setHeader(directory, ID, { slice_tdd: 'yes' })
    commitCode(directory, 'two')
    startSlice(directory, 3, 'yes')
    setHeader(directory, ID, { slice_tdd: 'no' })
    commitCode(directory, 'three')
    startSlice(directory, 'work-item')
    assert.deepEqual(referencesOf(decisionsOf(directory), 3), ['tranche 3'])
    assert.match(problemsOf(directory, 'tranche 3'), /raison/)
  })
})

describe('atelier decisions: a slice without TDD with a defect', () => {
  it('le « Détail » de la ligne TDD est donné tel quel comme raison ; sans « Détail », la raison est signalée absente [FEAT-134 AC-22]', () => {
    const detail = 'Textes (site, doc) : relus en `revue` — sans logique, AC-1 compris'
    // The « Détail » of another row is never taken for the reason.
    const unexplainedSlice = { ...withoutTdd(), agents: { implementer: { model: 'fable', detail: 'cœur de la règle' } } }
    const { directory } = slicedRepository({ plan: planOfSlices([inTdd, withoutTdd(detail), unexplainedSlice]) })
    startSlice(directory, 2, 'no')
    commitCode(directory, 'two')
    startSlice(directory, 3, 'no')
    commitCode(directory, 'three')
    const decisions = decisionsOf(directory)
    const [explained, unexplained] = ['tranche 2', 'tranche 3'].map((reference) => entryOf(decisions, reference))
    assert.equal(explained.reason, detail)
    assert.deepEqual(explained.problems, [])
    assert.equal(unexplained.reason, '')
    assertLine(unexplained.problems.join('\n'), [/raison/, /« Détail »/])
  })

  it('une tranche dont le plan ne donne pas la raison est signalée [FEAT-82 AC-5]', () => {
    const { directory, planned } = slicedRepository({ plan: planOfSlices([inTdd, withoutTdd()]) })
    startSlice(directory, 2, 'no')
    commitCode(directory, 'two')
    assert.match(problemsOf(directory, 'tranche 2'), /raison/)
    assert.equal(entryOf(decisionsOf(directory), 'tranche 2').commit, planned)
    assertLine(atelierOk(directory, 'decisions'), [/Défaut/, /raison/])
  })

  it('une tranche dont la ligne du plan est modifiée sans commit est signalée [FEAT-82 AC-5]', () => {
    const { directory } = slicedRepository({ plan: planOfSlices([inTdd, withoutTdd()]) })
    startSlice(directory, 2, 'no')
    commitCode(directory, 'two')
    writeDocuments(directory, { 'plan.md': planOfSlices([inTdd, withoutTdd('script')]) })
    const entry = entryOf(decisionsOf(directory), 'tranche 2')
    assert.equal(entry.commit, null)
    assert.match(entry.problems.join('\n'), /pas encore commitée/)
  })

  it('une tranche dont le commit de début ou de fin est introuvable figure, signalée, même si elle n’a peut-être pas modifié de code [FEAT-82 AC-5]', () => {
    const unknown = () => UNKNOWN_COMMIT
    const cases = [['début absent du dépôt', unknown, undefined], ['fin absente du dépôt', undefined, unknown], ['début hors de l’historique de HEAD', commitOutsideHistory, undefined], ['fin hors de l’historique de HEAD', undefined, commitOutsideHistory]]
    for (const [label, start, end] of cases) {
      const { directory, planned } = slicedRepository({ plan: planOfSlices([inTdd, withoutTdd('documentation'), inTdd]) })
      startSlice(directory, 2, 'no', start?.(directory))
      commitGuide(directory, 'two')
      startSlice(directory, 3, 'yes', end?.(directory))
      const decisions = decisionsOf(directory)
      assert.deepEqual(referencesOf(decisions, 3), ['tranche 2'], label)
      const entry = entryOf(decisions, 'tranche 2')
      assert.match(entry.problems.join('\n'), /introuvable/, label)
      assert.ok(entry.reason.includes('documentation'), label)
      assert.equal(entry.commit, planned, label)
    }
  })

  it('une tranche retirée du plan après avoir modifié du code figure, signalée [FEAT-82 AC-5]', () => {
    const { directory } = slicedRepository({ plan: planOfSlices([inTdd, inTdd, withoutTdd('script')]) })
    startSlice(directory, 2, 'yes')
    startSlice(directory, 3, 'no')
    commitCode(directory, 'three')
    startSlice(directory, 'work-item')
    commitDocuments(directory, 5, { 'plan.md': planOfSlices([inTdd, inTdd]) })
    const entry = entryOf(decisionsOf(directory), 'tranche 3')
    assert.equal(entry.commit, null)
    const problems = entry.problems.join('\n')
    assert.match(problems, /retirée du plan/)
    assert.doesNotMatch(problems, /pas encore commitée/)
  })
})

describe('atelier decisions: a work item signed without TDD', () => {
  const signedWithoutTdd = (sliceCount) => slicedRepository({ plan: planOfSlices(Array(sliceCount).fill(withoutTdd())), tdd: 'no', sliceTdd: 'no' })

  it('les tranches qui modifient du code tiennent sur une seule ligne, au commit de la signature, sans raison exigée du plan [FEAT-82 AC-7]', () => {
    const { directory, signed } = signedWithoutTdd(3)
    commitGuide(directory, 'one')
    startSlice(directory, 2, 'no')
    commitCode(directory, 'two')
    startSlice(directory, 3, 'no')
    commitCode(directory, 'three')
    const { entries } = decisionsOf(directory)
    assert.deepEqual(entries.map((entry) => [entry.category, entry.reference]), [[3, `${GROUPED} : tranches 2, 3`]])
    assert.equal(entries[0].commit, signed)
    assert.deepEqual(entries[0].problems, [])
    assertLine(atelierOk(directory, 'decisions'), [new RegExp(`${GROUPED} : tranches 2, 3`), new RegExp(signed.slice(0, 7))])
  })

  it('une tranche dont un commit est introuvable est sur la ligne, qui la nomme dans son défaut [FEAT-82 AC-5]', () => {
    const { directory } = signedWithoutTdd(4)
    startSlice(directory, 2, 'no', UNKNOWN_COMMIT)
    commitGuide(directory, 'two')
    startSlice(directory, 3, 'no')
    commitCode(directory, 'three')
    // The end of slice 1 is unknown too.
    const reference = `${GROUPED} : tranches 1, 2, 3`
    assert.deepEqual(referencesOf(decisionsOf(directory), 3), [reference])
    const problems = problemsOf(directory, reference)
    for (const expected of [/introuvable/, /\b1\b/, /\b2\b/]) assert.match(problems, expected)
    assert.doesNotMatch(problems, /\b3\b/)
  })

  it('un chantier à tranche unique, sans plan, y figure dès qu’il modifie du code [FEAT-82 AC-7]', () => {
    const { directory, signed } = slicedRepository({ plan: null, tdd: 'no' })
    commitGuide(directory, 'one')
    assert.deepEqual(decisionsOf(directory).entries, [])
    commitCode(directory, 'one')
    const { entries } = decisionsOf(directory)
    assert.deepEqual(entries.map((entry) => [entry.category, entry.commit]), [[3, signed]])
    assert.ok(entries[0].reference.startsWith(GROUPED), entries[0].reference)
  })

  it('dans un chantier anglais, une tranche qui a perdu des lignes de test a son entrée « slice N », avant celle qui groupe les tranches [FEAT-62 AC-5]', () => {
    const records = sliceRecords({
      slices: [{ number: 2, unknown: false, lost: [{ file: 'test/a.test.mjs' }] }], planText: null, signedWithoutTdd: true, signatureLine: 1,
    }, VOCABULARIES.en)
    assert.deepEqual(records.map(({ category, reference }) => [category, reference]), [[2, 'slice 2'], [3, 'TDD dropped at signature : slice 2']])
  })
})
