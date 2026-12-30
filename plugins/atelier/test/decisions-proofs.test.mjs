import assert from 'node:assert/strict'
import { appendFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, commitFiles, commitSpec, headOf, setHeader, specData, workItemDirectoryOf } from './helpers.mjs'
import { decisionsOf, decisionsRepository, entryOf, inTdd, journalEntry, journalOf, planOfSlices, referencesOf, withoutTdd } from './helpers-decisions.mjs'
import { atelierRun } from './helpers.mjs'
import { assertNamesPlan, writePlan } from './helpers-plan-unreadable.mjs'

// The one-off proofs (« preuves ponctuelles ») read by `atelier decisions` (FEAT-82): named in the section
// `## Preuves ponctuelles` of the plan, or of the spec without a plan, one item per proof holding `fichier › nom` in
// inline code. The lines of a proof removed as a whole are not lost; every other line still is, in the second category.
// Contract of the JSON: see helpers-decisions.mjs, and decisions-frozen-tests.test.mjs for the second category. Here:
//   category 2, lines lost in the file of a removed proof without belonging to it (imports, fixtures): `reason` also
//     holds « non rattaché », the proof as `fichier › nom`, and these lines, not those of the proof. A line lost in
//     another file is cited by that file only, without « non rattaché » nor the proof.
//   category 4, proof that no marked entry of decisions.md cites, whether it is removed, still there or not written yet:
//     `reference` « fichier › nom » as the plan writes it, `reason` holding what it proves, `commit` that of its item in
//     the plan (or the spec), and the only one of `problems` is « non marqué Claude », as for a point of review.md.
//     An entry cites a proof by `fichier › nom` in its title or its body; the trace of a removal has no marker.

const ID = 'FEAT-20'
const NAME = 'ancien nom absent'
const LABEL = '[FEAT-20 AC-1]'
const OLD = 'test/old.test.mjs'
const OTHER = 'test/other.test.mjs'
const ONE = 'test/one.test.mjs'
const UNMARKED = /non marqué Claude/
const PROOF = `${OLD} › ${NAME}`
const OTHER_PROOF = `${OTHER} › ancienne option absente`

const GONE = "  assert.ok(!names.includes('old'))\n"
const test = (name, ...assertions) => `it('${name}', () => {\n  const names = Object.keys(api)\n\n${assertions.join('')}})\n`
const proofTest = (name = `${NAME} ${LABEL}`) => test(name, "  assert.ok(names.length > 0)\n", GONE)
const otherTest = "it('ancienne option absente [FEAT-20 AC-1]', () => {\n  assert.equal(options.legacy, undefined)\n})\n"
const lasting = "it('le double de 1 vaut 2', () => {\n  assert.equal(double(1), 2)\n})\n"
const suite = (title, ...tests) => `describe('${title}', () => {\n${tests.join('\n').replace(/^(?=.)/gm, '  ')}})\n`

const item = (proof, proves = 'L’ancien nom a disparu') => `- ${proves} : \`${proof}\` — écrite en tranche 1, retirée en tranche 2\n`
// The comment of templates/plan.md, whose example is not a proof.
const COMMENT = "<!-- Tests qui ne valident que ce chantier (migration, renommage, forme retirée, valeurs d'avant un REF) et qui ne se réécrivent pas en invariant durable : retirés de la suite avant la revue de la dernière tranche qui livre du code. « Aucune. » s'il n'y en a pas.\n- <ce qu'elle prouve> : `fichier › nom` — écrite en tranche N, retirée en tranche M -->\n"
const sectionOf = (...items) => `\n## Preuves ponctuelles\n${COMMENT}${items.join('') || 'Aucune.\n'}`
const planOf = (...items) => `${planOfSlices([inTdd, withoutTdd('réglage'), withoutTdd('script')])}${sectionOf(...items)}\n## Risques et points d'attention\n- aucun\n`

// The entry of decisions.md by which the AI names a proof, and the trace written before its removal, without a marker.
const named = (proof) => journalEntry(`preuve ponctuelle \`${proof}\``, ['Écarté : la garder, parce que propre au chantier'], { marker: true })
const trace = (proof) => journalEntry(`preuve ponctuelle \`${proof}\``, ['Commit où elle figurait : abc1234', 'Dernier lancement : réussi, le 2026-01-05'])

function freeze(directory) {
  atelierOk(directory, 'freeze-tests')
  commitSpec(directory)
}

// Work item in TDD whose slice 1 froze `tests`. `plan` and `journal`: plan.md and decisions.md, none when null;
// `specSection`: added to the spec. `drafted`: the commit that wrote these documents.
function frozenRepository(tests, { plan = null, journal = null, specSection = '' } = {}) {
  const directory = decisionsRepository({ signed: false, drafted: { ...(plan && { 'plan.md': plan }), ...(journal && { 'decisions.md': journal }) } })
  const drafted = headOf(directory)
  if (specSection) appendFileSync(join(workItemDirectoryOf(directory, ID), 'spec.md'), specSection)
  setHeader(directory, ID, { status: 'signed', signed_by: 'Test', signed_at: '2026-01-02', slice_tdd: 'yes', tests_reviewed_at: '2026-01-03' })
  commitFiles(directory, tests, 'test: one')
  freeze(directory)
  return { directory, drafted }
}

const startSlice = (directory, slice) => setHeader(directory, ID, { slice: String(slice), slice_base: headOf(directory), slice_tdd: 'no', tests_commit: '' })

// The ways frozen tests change, each committing `files`; returns the reference of its entry of category 2.
function reopen(directory, files) {
  const reference = `gel quitté : ${specData(directory, ID).tests_commit}`
  atelierOk(directory, 'reopen-tests', '--ai', 'retrait de la preuve')
  setHeader(directory, ID, { tests_reviewed_at: '2026-01-04' })
  commitFiles(directory, files, 'test: change')
  freeze(directory)
  return reference
}

function changeInSliceWithoutTdd(directory, files) {
  startSlice(directory, 2)
  commitFiles(directory, files, 'test: change')
  return 'tranche 2'
}

function changeInWorkItemReview(directory, files) {
  startSlice(directory, 2)
  startSlice(directory, 3)
  setHeader(directory, ID, { slice: 'work-item', last_slice: '3', slice_base: headOf(directory), slice_tdd: '' })
  commitFiles(directory, files, 'test: change')
  return 'revue du chantier'
}

// `slices`: the entries of category 3, the tests changed by a slice without TDD being code.
const WAYS = [
  { way: 'réouverture', change: reopen, slices: [] },
  { way: 'tranche sans TDD', change: changeInSliceWithoutTdd, slices: ['tranche 2'] },
  { way: 'revue du chantier', change: changeInWorkItemReview, slices: [] },
]

const summary = ({ entries }) => entries.map((entry) => [entry.category, entry.reference])

describe('atelier decisions: a one-off proof removed as a whole', () => {
  it('elle ne figure que par l’entrée « (Claude) » qui la nomme, sans défaut même avec sa trace de retrait, qu’une réouverture, une tranche sans TDD ou la revue du chantier la retire [FEAT-82 AC-4, AC-5, AC-6]', () => {
    for (const { way, change, slices } of WAYS) {
      const { directory } = frozenRepository({ [OLD]: suite('noms', lasting, proofTest()) }, { plan: planOf(item(PROOF)), journal: journalOf(named(PROOF), trace(PROOF)) })
      change(directory, { [OLD]: suite('noms', lasting) })
      const decisions = decisionsOf(directory)
      const entry = `2026-01-05 : preuve ponctuelle \`${PROOF}\``
      assert.deepEqual(summary(decisions), [...slices.map((slice) => [3, slice]), [4, entry]], way)
      assert.deepEqual(entryOf(decisions, entry).problems, [], way)
    }
  })

  it('son bloc est reconnu seul dans son fichier, nommé avec son étiquette, ou écrit en Python sous un décorateur [FEAT-82 AC-6]', () => {
    const python = 'test/test_old.py'
    const lastingPython = 'def test_double():\n    assert double(1) == 2\n'
    const proofPython = "@pytest.mark.parametrize('name', ['old', 'older'])\ndef test_old_names_are_gone(name):\n    names = vars(api)\n\n    assert name not in names\n"
    const csharp = 'test/OldTests.cs'
    const fact = (name, ...statements) => `    [Fact]\n    public void ${name}()\n    {\n${statements.map((statement) => `        ${statement}\n`).join('')}    }\n`
    const factsOf = (...methods) => `public class OldTests\n{\n${methods.join('\n')}}\n`
    const lastingFact = fact('DoubleOfOneIsTwo', 'Assert.Equal(2, Double(1));')
    const proofFact = fact('OldNameIsGone', 'var names = Api.Names();', 'Assert.DoesNotContain("old", names);')
    for (const [label, proof, before, after] of [
      ['fichier supprimé', PROOF, { [OLD]: proofTest() }, { [OLD]: null }],
      ['nom avec son étiquette', `${PROOF} ${LABEL}`, { [OLD]: `${proofTest()}\n${lasting}` }, { [OLD]: lasting }],
      ['Python', `${python} › test_old_names_are_gone`, { [python]: `${proofPython}\n\n${lastingPython}` }, { [python]: lastingPython }],
      ['C#', `${csharp} › OldNameIsGone`, { [csharp]: factsOf(proofFact, lastingFact) }, { [csharp]: factsOf(lastingFact) }],
    ]) {
      const { directory } = frozenRepository(before, { plan: planOf(item(proof)), journal: journalOf(named(proof)) })
      reopen(directory, after)
      assert.deepEqual(referencesOf(decisionsOf(directory), 2), [], label)
    }
  })

  it('les lignes parties avec elle sans être à elle figurent en une seule entrée, qui les cite avec la preuve [FEAT-82 AC-6]', () => {
    const imports = ["import { api } from '../src/api.mjs'", "import { fixture } from './fixture.mjs'"]
    for (const { way, change } of WAYS) {
      const { directory } = frozenRepository({ [OLD]: `${imports.join('\n')}\n\n${proofTest()}` }, { plan: planOf(item(PROOF)), journal: journalOf(named(PROOF)) })
      const reference = change(directory, { [OLD]: null })
      const decisions = decisionsOf(directory)
      assert.deepEqual(referencesOf(decisions, 2), [reference], way)
      const { reason } = decisions.entries.find((entry) => entry.category === 2)
      for (const text of ['non rattaché', PROOF, ...imports]) assert.ok(reason.includes(text), `${way} : « ${text} » absent de « ${reason} »`)
      assert.ok(!reason.includes(GONE.trim()), `${way} : ligne de la preuve citée dans « ${reason} »`)
    }
  })

  it('elle se lit dans la spec sans plan ; dès que le plan a ses tranches, lui seul fait foi [FEAT-82 AC-5, AC-6]', () => {
    for (const [label, plan, isRead] of [['sans plan', null, true], ['plan qui ne la nomme pas', planOf(), false]]) {
      const { directory } = frozenRepository({ [OLD]: `${proofTest()}\n${lasting}` }, { plan, journal: journalOf(trace(PROOF)), specSection: sectionOf(item(PROOF)) })
      const reference = reopen(directory, { [OLD]: lasting })
      assert.deepEqual(summary(decisionsOf(directory)), [isRead ? [4, PROOF] : [2, reference]], label)
    }
  })
})

describe('atelier decisions: the lines that a one-off proof does not cover', () => {
  // Another proof leaves with them, as a whole: its file is never cited.
  it('une ligne perdue figure dès qu’elle ne se rattache pas sûrement à une preuve retirée, avec son seul fichier [FEAT-82 AC-6]', () => {
    const neighbour = (...more) => test('nom actuel présent', "  assert.ok(names.includes('current'))\n", ...more)
    const twin = test(NAME, "  assert.ok(!names.includes('older'))\n")
    const oneLine = (name) => `it('${name}', () => assert.ok(!('old' in api)))\n`
    const suites = ({ proof = [], other = [] }) => `${suite('noms', lasting, ...proof)}\n${suite('ailleurs', neighbour(), ...other)}`
    const twins = { [OLD]: suites({ proof: [proofTest(NAME)], other: [twin] }) }
    const csharp = 'test/OldTests.cs'
    const facts = (...methods) => `public class OldTests\n{\n${methods.map((method) => `    [Fact] public void ${method}\n`).join('')}}\n`
    for (const [label, before, after, { proof = item(PROOF), lost = OLD } = {}] of [
      ['nom en double, les deux tests retirés', twins, { [OLD]: suites({}) }],
      ['nom en double, l’autre test retiré', twins, { [OLD]: suites({ proof: [proofTest(NAME)] }) }],
      ['preuve affaiblie', { [OLD]: `${proofTest()}\n${lasting}` }, { [OLD]: `${proofTest().replace(GONE, '')}\n${lasting}` }],
      ['preuve affaiblie en passant dans un autre fichier', { [OLD]: `${proofTest()}\n${lasting}` }, { [OLD]: lasting, [ONE]: proofTest().replace(GONE, '') }],
      ['ligne partagée avec un test voisin, qui la perd aussi', { [OLD]: `${proofTest()}\n${neighbour(GONE)}` }, { [OLD]: neighbour() }],
      ['ligne partagée avec un test d’un autre fichier, qui la perd aussi', { [OLD]: proofTest(), [ONE]: neighbour(GONE) }, { [OLD]: null, [ONE]: neighbour() }, { lost: ONE }],
      ['preuve d’une ligne, collée à un test d’une ligne retiré aussi', { [OLD]: `${oneLine(`${NAME} ${LABEL}`)}${oneLine('nom hérité absent')}\n${lasting}` }, { [OLD]: lasting }],
      ['preuve en C#, collée à un test annoté sur sa propre ligne, retiré aussi', { [csharp]: facts('Keep() => Assert.Equal(1, Total());', 'Old() => Assert.Null(x);') }, { [csharp]: facts() }, { proof: item(`${csharp} › Old`), lost: csharp }],
      ['fichier supprimé avec un autre test', { [OLD]: `${proofTest()}\n${lasting}` }, { [OLD]: null }],
      ['plan qui ne donne que le début du nom', { [OLD]: `${proofTest()}\n${lasting}` }, { [OLD]: lasting }, { proof: item(`${OLD} › ancien nom`) }],
      ['plan qui nomme un autre fichier', { [OLD]: `${proofTest()}\n${lasting}` }, { [OLD]: lasting }, { proof: item(`${ONE} › ${NAME}`) }],
      ['puce du plan sans « fichier › nom »', { [OLD]: `${proofTest()}\n${lasting}` }, { [OLD]: lasting }, { proof: `- L’ancien nom a disparu : ${OLD}, ${NAME} — écrite en tranche 1, retirée en tranche 2\n` }],
    ]) {
      const { directory } = frozenRepository({ ...before, [OTHER]: otherTest }, { plan: planOf(proof, item(OTHER_PROOF)), journal: journalOf(named(PROOF), named(OTHER_PROOF)) })
      const reference = reopen(directory, { ...after, [OTHER]: null })
      const decisions = decisionsOf(directory)
      assert.deepEqual(referencesOf(decisions, 2), [reference], label)
      const { reason } = entryOf(decisions, reference)
      for (const file of [OLD, ONE, OTHER]) assert.equal(reason.includes(file), file === lost, `${label} : ${file} dans « ${reason} »`)
      assert.ok(reason.includes(lost), `${label} : ${lost} absent de « ${reason} »`)
    }
  })

  // Nothing is exempted: the file is cited (a proof exempted as a whole would hide it), without « non rattaché » (exempted in part).
  const assertNothingExempted = (before, after, name) => {
    const proof = `${OLD} › ${name}`
    const { directory } = frozenRepository({ [OLD]: before }, { plan: planOf(item(proof)), journal: journalOf(named(proof)) })
    const reference = reopen(directory, { [OLD]: after })
    const { category, reason } = entryOf(decisionsOf(directory), reference)
    assert.equal(category, 2)
    assert.ok(reason.includes(OLD), reason)
    assert.ok(!reason.includes('non rattaché'), reason)
  }

  it('un nom cité ailleurs que dans une déclaration de test n’exempte aucune ligne : la boucle retirée figure en entier [FEAT-82 AC-6]', () => {
    const loop = "for (const name of ['old', 'older']) {\n  it(name, () => {\n    assert.equal(api[name], undefined)\n  })\n}\n"
    assertNothingExempted(`${loop}\n${lasting}`, lasting, 'old')
  })

  it('un nom porté par deux tests retirés n’exempte aucun des deux [FEAT-82 AC-6]', () => {
    const twin = test(NAME, "  assert.ok(!names.includes('older'))\n")
    assertNothingExempted(`${proofTest(NAME)}\n${twin}\n${lasting}`, lasting, NAME)
  })
})

describe('atelier decisions: a one-off proof that no entry of the AI cites', () => {
  it('elle figure parmi les autres décisions, signalée, avec le commit qui l’a nommée, avant comme après son retrait, même avec sa trace ; citée dans le corps d’une entrée « (Claude) », non [FEAT-82 AC-5]', () => {
    const unwritten = 'test/later.test.mjs › ancien format absent'
    const choices = journalEntry('choix du plan', [`Preuve ponctuelle : \`${OTHER_PROOF}\`, parce que propre au chantier`], { marker: true })
    const { directory, drafted } = frozenRepository({ [OLD]: `${proofTest()}\n${lasting}`, [OTHER]: otherTest }, {
      plan: planOf(item(PROOF), item(OTHER_PROOF, 'L’option a disparu'), item(unwritten, 'Le format a disparu')),
      journal: journalOf(choices, trace(PROOF), trace(OTHER_PROOF)),
    })
    const assertFlagged = (step) => {
      const decisions = decisionsOf(directory)
      assert.deepEqual(referencesOf(decisions, 4), ['2026-01-05 : choix du plan', unwritten, PROOF], step)
      for (const [proof, proves] of [[PROOF, 'L’ancien nom a disparu'], [unwritten, 'Le format a disparu']]) {
        const { reason, commit, problems } = entryOf(decisions, proof)
        assert.ok(reason.includes(proves), `${step} : ${reason}`)
        assert.equal(commit, drafted, `${step} : ${proof}`)
        assert.equal(problems.length, 1, `${step} : ${problems.join('\n')}`)
        assert.match(problems[0], UNMARKED, step)
      }
    }
    assertFlagged('avant le retrait')
    reopen(directory, { [OLD]: lasting, [OTHER]: null })
    assertFlagged('après le retrait')
  })
})

describe('atelier decisions: what would hide one-off proofs', () => {
  it('un commentaire HTML non refermé dans la section des preuves du plan fait refuser le dossier, en nommant le plan et ce commentaire [FEAT-134 AC-7]', () => {
    // The tests are frozen with a readable plan: freeze-tests refuses an unreadable one too.
    const { directory } = frozenRepository({ [OLD]: proofTest() }, { plan: planOf(item(PROOF)) })
    writePlan(directory, ID, planOf('<!-- à compléter\n', item(PROOF)))

    const { status, stdout, stderr } = atelierRun(directory, 'decisions', '--json')
    assert.notEqual(status, 0, `dossier rendu\n${stdout}`)
    assertNamesPlan(stderr, [/commentaire HTML non refermé/i])
    assert.equal(stdout, '')
  })

  it('sans plan, un commentaire HTML non refermé dans la section des preuves de la spec est signalé au dossier, en première catégorie [FEAT-82 AC-5]', () => {
    const { directory } = frozenRepository({ [OLD]: proofTest() }, { specSection: sectionOf('<!-- à compléter\n', item(PROOF)) })
    const { category, problems } = entryOf(decisionsOf(directory), 'spec.md')
    assert.equal(category, 1)
    assert.match(problems.join('\n'), /non refermé/)
  })
})
