import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { assertLine, atelierOk, commitFiles, commitSpec, git, headOf, setHeader, specData, workItemDirectoryOf } from './helpers.mjs'
import { commitDocuments, decisionsOf, decisionsRepository, entryOf, referencesOf, reviewOf } from './helpers-decisions.mjs'

// The lines of frozen tests changed or removed, second category of `atelier decisions` (FEAT-82). A line moved as it
// is, in its file or to another test file, is not lost (see unmatchedRemovedLines); nor is one changed by a merge of main.
// Contract of the JSON: see helpers-decisions.mjs, and for the entries of category 2, one per origin that lost a line:
//   reopening (« tests rouverts » of the amendments), compared from the freeze it left to its « tests regelés », else to
//     HEAD: `reference` « gel quitté : <hash as written> », `reason` holding that of the reopening, `commit` that of its line.
//     A reopening before the first freeze of the slice, or during the review below, left the start of the slice or of the
//     review: it also holds what was lost from there to its amendment.
//   slice without TDD, from its start to its end: `reference` « tranche N », `reason` holding the one the plan gives,
//     `commit` that of its line of the plan. In a work item signed `tdd: no`, plan or not, `commit` is that of the
//     `signed_at` line and no reason is owed. Every test present at the start of the slice counts, even never frozen by
//     the work item (tests of the project before it). The slice is in category 3 too, its tests being code.
//   review of the work item after a last slice without TDD: `reference` « revue du chantier », `commit` always null,
//     without the defect « pas encore commitée ». Only when no reopening was made during this review.
//   `reason` also holds the path of each file that lost a line, and of no other.
//   Wordings of `problems` read here: « sans marqueur » (reopening without `(Claude)`), « introuvable » (a commit of the
//     reopening is not an ancestor of HEAD: what it changed is unknown, so it is always shown).

const ID = 'FEAT-20'
const REASON = 'le calcul attendu était faux'
const UNKNOWN_COMMIT = '0123456'

const check = (value, expected = value * 2) => `it('double de ${value}', () => {\n  assert.equal(double(${value}), ${expected})\n})\n`
const ONE = 'test/one.test.mjs'
const TWO = 'test/two.test.mjs'

// A plan with one slice per item, the text after « TDD : ».
const planOf = (...slices) => `# Plan : ${ID}\n\n## Tranches\n${slices.map((tdd, index) => `${index + 1}. Étape ${index + 1} — AC couverts : AC-1 — TDD : ${tdd}\n`).join('')}`

// Work item in TDD, its slice 1 with the tests ONE (doubles of 1 and 2) and TWO (double of 3) frozen.
function frozenRepository({ secondSlice = 'oui', thirdSlice = 'oui' } = {}) {
  const directory = decisionsRepository({ signed: false, drafted: { 'plan.md': planOf('oui', secondSlice, thirdSlice) } })
  const planned = headOf(directory)
  setHeader(directory, ID, { status: 'signed', signed_by: 'Test', signed_at: '2026-01-02', slice_tdd: 'yes', tests_reviewed_at: '2026-01-03' })
  commitFiles(directory, { [ONE]: `${check(1)}\n${check(2)}`, [TWO]: check(3) }, 'test: one')
  freeze(directory)
  return { directory, planned }
}

function freeze(directory) {
  atelierOk(directory, 'freeze-tests')
  commitSpec(directory)
}

// Reopens the tests, by the AI unless `ai: false`, commits `files`, then refreezes.
function reopen(directory, files, { ai = true } = {}) {
  const { tests_commit: frozen, slice_base: sliceBase } = specData(directory, ID)
  const reference = `gel quitté : ${frozen || sliceBase}`
  atelierOk(directory, 'reopen-tests', ...(ai ? ['--ai'] : []), REASON)
  setHeader(directory, ID, { tests_reviewed_at: '2026-01-04' })
  const amended = headOf(directory)
  commitFiles(directory, files, 'test: change')
  freeze(directory)
  return { reference, amended }
}

// Moves to slice `slice`, as `atelier set-reviewed` does.
function startSlice(directory, slice, sliceTdd) {
  setHeader(directory, ID, { slice: String(slice), slice_base: headOf(directory), slice_tdd: sliceTdd, tests_commit: '' })
}

// Moves from slice 3 to the review of the work item, as `atelier set-reviewed` does: it leaves `tests_commit` as it is,
// already empty after a slice without TDD.
function startWorkItemReview(directory) {
  setHeader(directory, ID, { slice: 'work-item', last_slice: '3', slice_base: headOf(directory), slice_tdd: '' })
}

// Commits `files` on main, then merges it into the branch of the work item.
function mergeFromMain(directory, files) {
  const branch = git(directory, 'rev-parse', '--abbrev-ref', 'HEAD').trim()
  git(directory, 'switch', '-q', 'main')
  commitFiles(directory, files, 'test: main')
  git(directory, 'switch', '-q', branch)
  git(directory, 'merge', '-q', '--no-edit', 'main')
}

// Work item whose slice 1, without TDD, starts from ONE (doubles of 1, 2 and 3) and leaves it as `fromSlice`; during
// slice 2, main, which leaves it as `fromMain`, is merged into the branch.
function mainMergedAfterFirstSlice({ fromSlice, fromMain }) {
  const directory = decisionsRepository({ signed: false, drafted: { 'plan.md': planOf('non (réglage)', 'oui') } })
  mergeFromMain(directory, { [ONE]: `${check(1)}\n${check(2)}\n${check(3)}` })
  setHeader(directory, ID, { status: 'signed', signed_by: 'Test', signed_at: '2026-01-02', slice_tdd: 'no' })
  commitFiles(directory, { [ONE]: fromSlice }, 'feat: one')
  startSlice(directory, 2, 'yes')
  mergeFromMain(directory, { [ONE]: fromMain })
  return directory
}

// The only entry of category 2 with this reference: a slice may also be in category 3.
function lossOf({ entries }, reference) {
  return entryOf({ entries: entries.filter((entry) => entry.category === 2) }, reference)
}

function assertFiles({ reference, reason }, lost, kept) {
  for (const file of lost) assert.ok(reason.includes(file), `${reference} : ${file} absent de « ${reason} »`)
  for (const file of kept) assert.ok(!reason.includes(file), `${reference} : ${file} cité dans « ${reason} »`)
}

describe('atelier decisions: the frozen tests changed by a reopening', () => {
  it('une ligne modifiée, une ligne retirée ou un fichier supprimé figure, avec son fichier, la raison et le commit de la réouverture [FEAT-82 AC-6]', () => {
    for (const [label, content] of [
      ['ligne modifiée', `${check(1)}\n${check(2, 5)}`],
      ['ligne retirée', `${check(1)}\n${check(2).replace('  assert.equal(double(2), 4)\n', '')}`],
      ['fichier supprimé', null],
    ]) {
      const { directory } = frozenRepository()
      const { reference, amended } = reopen(directory, { [ONE]: content, [TWO]: `${check(3)}\n${check(4)}` })
      const { entries } = decisionsOf(directory)
      assert.deepEqual(entries.map((entry) => [entry.category, entry.reference]), [[2, reference]], label)
      assertFiles(entries[0], [ONE], [TWO])
      assert.ok(entries[0].reason.includes(REASON), `${label} : ${entries[0].reason}`)
      assert.equal(entries[0].commit, amended, label)
      assert.deepEqual(entries[0].problems, [], label)
    }
  })

  it('une réouverture qui ne fait qu’ajouter, déplacer ou renommer n’y figure pas, même suivie d’une autre qui perd une ligne [FEAT-82 AC-6]', () => {
    const { directory } = frozenRepository()
    reopen(directory, { [TWO]: `${check(3)}\n${check(4)}` })
    reopen(directory, { [ONE]: check(1), [TWO]: `${check(4)}\n${check(3)}\n${check(2)}` }, { ai: false })
    reopen(directory, { [ONE]: null, 'test/renamed.test.mjs': check(1) })
    const { reference } = reopen(directory, { [TWO]: `${check(4)}\n${check(3, 7)}\n${check(2)}` })
    assert.deepEqual(decisionsOf(directory).entries.map((entry) => entry.reference), [reference])
  })

  it('une réouverture avant le premier gel de sa tranche cite aussi la ligne perdue plus tôt dans cette tranche [FEAT-82 AC-6]', () => {
    const { directory } = frozenRepository()
    startSlice(directory, 2, 'yes')
    commitFiles(directory, { [ONE]: check(1) }, 'test: two')
    const { reference, amended } = reopen(directory, { [TWO]: `${check(3)}\n${check(4)}` })
    const { entries } = decisionsOf(directory)
    assert.deepEqual(entries.map((entry) => [entry.category, entry.reference]), [[2, reference]])
    assertFiles(entries[0], [ONE], [TWO])
    assert.equal(entries[0].commit, amended)
    assert.deepEqual(entries[0].problems, [])
  })

  it('une réouverture pendant la revue du chantier, après une dernière tranche en TDD, figure seule [FEAT-82 AC-6]', () => {
    const { directory } = frozenRepository()
    startSlice(directory, 2, 'yes')
    startSlice(directory, 3, 'yes')
    commitFiles(directory, { [TWO]: `${check(3)}\n${check(4)}` }, 'test: three')
    freeze(directory)
    startWorkItemReview(directory)
    const { reference } = reopen(directory, { [ONE]: check(1) })
    const decisions = decisionsOf(directory)
    assert.deepEqual(referencesOf(decisions, 2), [reference])
    assertFiles(lossOf(decisions, reference), [ONE], [TWO])
  })

  it('une réouverture sans « (Claude) » figure aussi, signalée ; chacune ne cite que les fichiers qu’elle a changés [FEAT-82 AC-6]', () => {
    const { directory } = frozenRepository()
    const marked = reopen(directory, { [ONE]: check(1) })
    const unmarked = reopen(directory, { [TWO]: check(3, 7) }, { ai: false })
    const decisions = decisionsOf(directory)
    assert.deepEqual(referencesOf(decisions, 2), [marked.reference, unmarked.reference].sort())
    assertFiles(lossOf(decisions, marked.reference), [ONE], [TWO])
    assert.deepEqual(lossOf(decisions, marked.reference).problems, [])
    assertFiles(lossOf(decisions, unmarked.reference), [TWO], [ONE])
    assert.match(lossOf(decisions, unmarked.reference).problems.join('\n'), /sans marqueur/)
    assert.equal(lossOf(decisions, unmarked.reference).commit, unmarked.amended)
    assertLine(atelierOk(directory, 'decisions'), [/Défaut/, /sans marqueur/])
  })

  it('une réouverture dont seule la raison cite Claude entre parenthèses est signalée sans marqueur [FEAT-82 AC-6]', () => {
    const { directory } = frozenRepository()
    const reference = `gel quitté : ${specData(directory, ID).tests_commit}`
    atelierOk(directory, 'reopen-tests', 'le titre attendu doit porter (Claude) après la date')
    commitSpec(directory)
    commitFiles(directory, { [ONE]: check(1) }, 'test: change')
    const { problems } = lossOf(decisionsOf(directory), reference)
    assert.equal(problems.length, 1, problems.join('\n'))
    assert.match(problems[0], /sans marqueur/)
  })

  it('une réouverture pas encore regelée figure dès que les tests changés sont commités, signalée tant que son amendement ne l’est pas [FEAT-82 AC-5, AC-6]', () => {
    const { directory } = frozenRepository()
    const reference = `gel quitté : ${specData(directory, ID).tests_commit}`
    atelierOk(directory, 'reopen-tests', '--ai', REASON)
    writeFileSync(join(directory, ONE), check(1))
    git(directory, 'commit', '-q', '-m', 'test: change', '--', ONE)
    const entry = lossOf(decisionsOf(directory), reference)
    assertFiles(entry, [ONE], [TWO])
    assert.equal(entry.commit, null)
    assert.match(entry.problems.join('\n'), /pas encore commitée/)
  })

  it('une réouverture dont un commit est introuvable figure, signalée, même si elle n’a peut-être rien perdu [FEAT-82 AC-5]', () => {
    // A commit the repository has but HEAD does not descend from, as a rebase leaves behind.
    const outsideHistory = (directory) => git(directory, 'commit-tree', 'HEAD^{tree}', '-p', 'HEAD', '-m', 'test: rewritten').trim().slice(0, 7)
    const unknown = () => UNKNOWN_COMMIT
    for (const [label, written, commitOf] of [
      ['gel quitté absent du dépôt', /(?<=gel quitté : )[0-9a-f]+/, unknown],
      ['regel absent du dépôt', /(?<=tests regelés : )[0-9a-f]+/, unknown],
      ['gel quitté hors de l’historique de HEAD', /(?<=gel quitté : )[0-9a-f]+/, outsideHistory],
      ['regel hors de l’historique de HEAD', /(?<=tests regelés : )[0-9a-f]+/, outsideHistory],
    ]) {
      const { directory } = frozenRepository()
      reopen(directory, { [TWO]: `${check(3)}\n${check(4)}` })
      const specPath = join(workItemDirectoryOf(directory, ID), 'spec.md')
      const text = readFileSync(specPath, 'utf8')
      const rewritten = text.replace(written, commitOf(directory))
      assert.notEqual(rewritten, text, label)
      writeFileSync(specPath, rewritten)
      commitSpec(directory)
      const { entries } = decisionsOf(directory)
      const left = /gel quitté : [0-9a-f]+/.exec(rewritten)[0]
      assert.deepEqual(entries.map((entry) => [entry.category, entry.reference]), [[2, left]], label)
      assert.match(entries[0].problems.join('\n'), /introuvable/, label)
      assert.ok(entries[0].reason.includes(REASON), `${label} : ${entries[0].reason}`)
    }
  })
})

describe('atelier decisions: the frozen tests changed without a reopening', () => {
  it('une ligne perdue pendant une tranche sans TDD est citée sous cette tranche ; une tranche sans TDD qui ne fait qu’ajouter des tests ne l’est pas [FEAT-82 AC-6]', () => {
    const { directory, planned } = frozenRepository({ secondSlice: 'non (réglage)', thirdSlice: 'non (script)' })
    commitFiles(directory, { 'src/one.mjs': 'export const one = 1\n' }, 'feat: one')
    startSlice(directory, 2, 'no')
    commitFiles(directory, { [ONE]: check(1), [TWO]: `${check(3)}\n${check(4)}` }, 'feat: two')
    startSlice(directory, 3, 'no')
    commitFiles(directory, { [TWO]: `${check(4)}\n${check(3)}\n${check(5)}`, 'src/one.mjs': 'export const one = 2\n' }, 'feat: three')
    const decisions = decisionsOf(directory)
    assert.deepEqual(referencesOf(decisions, 2), ['tranche 2'])
    const entry = lossOf(decisions, 'tranche 2')
    assertFiles(entry, [ONE], [TWO])
    assert.ok(entry.reason.includes('réglage'), entry.reason)
    assert.equal(entry.commit, planned)
    assert.deepEqual(entry.problems, [])
    assert.deepEqual(referencesOf(decisions, 3), ['tranche 2', 'tranche 3'])
  })

  it('après une dernière tranche sans TDD, une ligne perdue pendant la revue du chantier est citée sous cette revue, pas sous la tranche [FEAT-82 AC-6]', () => {
    const { directory } = frozenRepository({ thirdSlice: 'non (script)' })
    startSlice(directory, 2, 'yes')
    startSlice(directory, 3, 'no')
    commitFiles(directory, { [ONE]: check(1) }, 'feat: three')
    startWorkItemReview(directory)
    commitFiles(directory, { [TWO]: check(3, 7) }, 'fix: review')
    const decisions = decisionsOf(directory)
    assert.deepEqual(referencesOf(decisions, 2), ['revue du chantier', 'tranche 3'])
    const review = lossOf(decisions, 'revue du chantier')
    assertFiles(review, [TWO], [ONE])
    assert.equal(review.commit, null)
    assert.deepEqual(review.problems, [])
    assertFiles(lossOf(decisions, 'tranche 3'), [ONE], [TWO])
  })

  it('une ligne perdue pendant cette revue, par une réouverture ou avant elle, n’est citée que sous la réouverture [FEAT-82 AC-6]', () => {
    const { directory } = frozenRepository({ secondSlice: 'non (réglage)', thirdSlice: 'non (script)' })
    startSlice(directory, 2, 'no')
    startSlice(directory, 3, 'no')
    commitFiles(directory, { 'src/three.mjs': 'export const three = 3\n' }, 'feat: three')
    startWorkItemReview(directory)
    commitFiles(directory, { [ONE]: check(1) }, 'fix: review')
    const { reference, amended } = reopen(directory, { [TWO]: check(3, 7) })
    const decisions = decisionsOf(directory)
    assert.deepEqual(referencesOf(decisions, 2), [reference])
    const reopening = lossOf(decisions, reference)
    assertFiles(reopening, [ONE, TWO], [])
    assert.ok(reopening.reason.includes(REASON), reopening.reason)
    assert.equal(reopening.commit, amended)
  })

  it('une réouverture d’une tranche passée n’empêche pas de citer une ligne perdue pendant cette revue [FEAT-82 AC-6]', () => {
    const { directory } = frozenRepository({ thirdSlice: 'non (script)' })
    const { reference } = reopen(directory, { [ONE]: check(1) })
    startSlice(directory, 2, 'yes')
    startSlice(directory, 3, 'no')
    commitFiles(directory, { 'src/three.mjs': 'export const three = 3\n' }, 'feat: three')
    startWorkItemReview(directory)
    commitFiles(directory, { [TWO]: check(3, 7) }, 'fix: review')
    const decisions = decisionsOf(directory)
    assert.deepEqual(referencesOf(decisions, 2), [reference, 'revue du chantier'])
    assertFiles(lossOf(decisions, reference), [ONE], [TWO])
    assertFiles(lossOf(decisions, 'revue du chantier'), [TWO], [ONE])
  })

  it('un test du projet antérieur au chantier compte dès la première tranche sans TDD, même si aucun test n’a été figé [FEAT-82 AC-6]', () => {
    for (const [label, drafted, header] of [
      ['première tranche d’un chantier en TDD', { 'plan.md': planOf('non (réglage)', 'oui') }, { tdd: 'yes', slice_tdd: 'no' }],
      ['chantier sans TDD, avec un plan', { 'plan.md': planOf('non', 'non') }, { tdd: 'no', slice_tdd: 'no' }],
      ['chantier sans TDD ni plan', {}, { tdd: 'no', slice_tdd: 'no' }],
    ]) {
      const directory = decisionsRepository({ signed: false, drafted })
      const planned = headOf(directory)
      mergeFromMain(directory, { [ONE]: `${check(1)}\n${check(2)}`, [TWO]: check(3) })
      setHeader(directory, ID, { status: 'signed', signed_by: 'Test', signed_at: '2026-01-02', ...header })
      const signed = headOf(directory)
      commitFiles(directory, { [ONE]: check(1), [TWO]: `${check(3)}\n${check(4)}` }, 'feat: one')
      const decisions = decisionsOf(directory)
      assert.deepEqual(referencesOf(decisions, 2), ['tranche 1'], label)
      const entry = lossOf(decisions, 'tranche 1')
      assertFiles(entry, [ONE], [TWO])
      assert.equal(entry.commit, header.tdd === 'no' ? signed : planned, label)
      assert.deepEqual(entry.problems, [], label)
      if (header.tdd === 'yes') assert.ok(entry.reason.includes('réglage'), entry.reason)
    }
  })

  it('un test changé par la seule fusion de la branche par défaut n’est pas cité [FEAT-82 AC-6]', () => {
    const { directory } = frozenRepository({ secondSlice: 'non (réglage)' })
    const shared = 'test/shared.test.mjs'
    mergeFromMain(directory, { [shared]: check(8) })
    startSlice(directory, 2, 'no')
    mergeFromMain(directory, { [shared]: check(8, 17) })
    commitFiles(directory, { [ONE]: check(1) }, 'feat: two')
    assertFiles(lossOf(decisionsOf(directory), 'tranche 2'), [ONE], [shared])
  })

  it('une ligne changée par la branche par défaut, fusionnée après la première tranche, n’est pas citée sous cette tranche [FEAT-82 AC-6]', () => {
    const directory = mainMergedAfterFirstSlice({
      fromSlice: `${check(1)}\n${check(2)}\n${check(3)}\n${check(4)}`,
      fromMain: `${check(1, 3)}\n${check(2)}\n${check(3)}`,
    })
    const decisions = decisionsOf(directory)
    assert.deepEqual(referencesOf(decisions, 2), [])
    assert.deepEqual(referencesOf(decisions, 3), ['tranche 1'])
  })

  it('un test retiré par la première tranche est cité sous elle, même si la branche par défaut, fusionnée ensuite, l’a retiré aussi [FEAT-82 AC-6]', () => {
    const withoutSecond = `${check(1)}\n${check(3)}`
    const directory = mainMergedAfterFirstSlice({ fromSlice: withoutSecond, fromMain: withoutSecond })
    const decisions = decisionsOf(directory)
    assert.deepEqual(referencesOf(decisions, 2), ['tranche 1'])
    assertFiles(lossOf(decisions, 'tranche 1'), [ONE], [])
  })
})

describe('atelier decisions: the frozen tests among the other decisions', () => {
  it('elles sortent après les bloquants et avant les tranches sans TDD, avec leur raison et leur commit, en texte comme en --json [FEAT-82 AC-4]', () => {
    const { directory } = frozenRepository({ secondSlice: 'non (script jetable)' })
    const { reference, amended } = reopen(directory, { [ONE]: check(1) })
    startSlice(directory, 2, 'no')
    commitFiles(directory, { 'src/two.mjs': 'export const two = 2\n' }, 'feat: two')
    commitDocuments(directory, 6, { 'review.md': reviewOf({ blocking: [['RB1. Fuite', 'écarté (Claude, faux positif)']], discuss: [['RD1. Nom', 'écarté (Claude, lisible)']] }) })
    const ordered = ['RB1', reference, 'tranche 2', 'RD1']
    assert.deepEqual(decisionsOf(directory).entries.map((entry) => [entry.category, entry.reference]), ordered.map((name, index) => [index + 1, name]))
    const output = atelierOk(directory, 'decisions')
    const positions = ordered.map((name) => output.indexOf(name))
    assert.ok(positions[0] >= 0 && positions.every((position, index) => index === 0 || position > positions[index - 1]), output)
    for (const text of [ONE, REASON, amended.slice(0, 7)]) assert.ok(output.includes(text), `« ${text} » absent de\n${output}`)
    assert.ok(!output.includes('undefined'), output)
  })
})
