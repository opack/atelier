import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { pathToFileURL } from 'node:url'
import { assertLine, atelierOk, commitFiles, git, headOf, pointTo, setHeader, temporaryDirectory } from './helpers.mjs'
import { commitDocuments, decisionsOf, decisionsRepository, entryOf, journalEntry, journalOf, referencesOf, reviewOf } from './helpers-decisions.mjs'

// `atelier decisions` in a shallow clone (FEAT-82): git gives the oldest commit it has for every older line, and the
// history of spec.md stops there. What it cannot tell is said, never given wrong nor left out.
// Contract of the JSON: see helpers-decisions.mjs, and for an entry whose lines were all written at or before the
// limit of the history: `commit` null, « commit inconnu » in `problems`, without « pas encore commitée ».
// A slice the plan declares « TDD : non » that ended before the limit is in category 3 with the defect « introuvable »
// (see decisions-slices.test.mjs): whether it changed code is unknown. The plan is trusted: a slice it declares in TDD
// is not shown.
// `signatureInHistory`, next to `unmarkedCount`: true in general; false when the signature was written at or before the
// limit, so that what decisions.md held then is unknown. `unmarkedCount` is then that of the whole file, and the last
// line of the text says that all are counted, without « depuis la signature ».
// `warning`: only in a shallow clone, whether or not the signature is in the history. Without the common ancestor of a
// merge of the default branch, git gives to the work item what that branch changed: the text says that the history is cut
// short and gives `git fetch --unshallow`. Without `--json`, the same text comes before the first entry. Also in companion
// mode, when only one of the two repositories is shallow; it then names the one or ones concerned (« projet »,
// « compagnon »), because the command fails in a complete repository (see decisions-companion.test.mjs).

const ID = 'FEAT-20'

// Clone holding the last `depth` commits of the branch of the work item, the default branch being main; the source is
// left on its branch.
function shallowCloneOf(source, depth) {
  const branch = git(source, 'rev-parse', '--abbrev-ref', 'HEAD').trim()
  git(source, 'switch', '-q', 'main')
  const directory = temporaryDirectory('atelier-decisions-shallow-')
  git(directory, 'clone', '-q', '--depth', String(depth), '--no-single-branch', '--branch', branch, pathToFileURL(source).href, '.')
  git(source, 'switch', '-q', branch)
  assert.equal(git(directory, 'rev-list', '--count', 'HEAD').trim(), String(depth), 'témoin : historique tronqué')
  pointTo(directory, ID)
  return directory
}

// Work item in TDD whose plan has four slices, the second and the fourth without TDD, in its slice 3; the last two
// commits are the start of this slice and its code.
function sourceInThirdSlice() {
  const source = decisionsRepository({
    signed: false,
    drafted: { 'plan.md': `# Plan : ${ID}\n\n## Tranches\n${['oui', 'non (réglage)', 'oui', 'non (mesure)'].map((tdd, index) => `${index + 1}. Étape ${index + 1} — AC couverts : AC-1 — TDD : ${tdd}\n`).join('')}` },
  })
  setHeader(source, ID, { status: 'signed', signed_by: 'Test', signed_at: '2026-01-02', slice_tdd: 'yes' })
  setHeader(source, ID, { slice: '2', slice_base: headOf(source), slice_tdd: 'no' })
  commitFiles(source, { 'src/two.mjs': 'export const two = 2\n' }, 'feat: two')
  setHeader(source, ID, { slice: '3', slice_base: headOf(source), slice_tdd: 'yes' })
  commitFiles(source, { 'src/three.mjs': 'export const three = 3\n' }, 'feat: three')
  return source
}

// Work item in its slice 2, without TDD, whose last commit merges a main that removed a line of a test in the first of
// its four commits. From this merge, the signature is the third commit and the common ancestor the fifth.
function sourceWithMergeOfMain() {
  const source = decisionsRepository({
    drafted: {
      'plan.md': `# Plan : ${ID}\n\n## Tranches\n1. Étape 1 — AC couverts : AC-1 — TDD : oui\n2. Étape 2 — AC couverts : AC-1 — TDD : non (réglage)\n`,
      'decisions.md': journalOf(journalEntry('cache en mémoire', ['Écarté : un fichier, parce que trop lent'], { marker: true })),
    },
  })
  const branch = git(source, 'rev-parse', '--abbrev-ref', 'HEAD').trim()
  git(source, 'switch', '-q', 'main')
  commitFiles(source, { 'test/one.test.mjs': 'ligne a\nligne b\n' }, 'test: one')
  git(source, 'switch', '-q', branch)
  git(source, 'rebase', '-q', 'main')
  setHeader(source, ID, { slice: '2', slice_base: headOf(source), slice_tdd: 'no' })
  git(source, 'switch', '-q', 'main')
  commitFiles(source, { 'test/one.test.mjs': 'ligne a\n' }, 'test: change')
  for (const name of ['two', 'three', 'four']) commitFiles(source, { [`src/${name}.mjs`]: `export const ${name} = 1\n` }, `feat: ${name}`)
  git(source, 'switch', '-q', branch)
  git(source, 'merge', '-q', '--no-edit', 'main')
  return source
}

// Clone of `source`, on its branch, holding the last `depth` commits of each line of history but not the common ancestor
// of the parents of the merge, the default branch being main.
function cloneWithoutMergeBase(source, depth) {
  const directory = temporaryDirectory('atelier-decisions-shallow-')
  git(directory, 'clone', '-q', '--depth', String(depth), '--no-single-branch', pathToFileURL(source).href, '.')
  git(directory, 'remote', 'set-head', 'origin', 'main')
  assert.throws(() => git(directory, 'merge-base', 'HEAD^1', 'HEAD^2'), 'témoin : base commune hors du clone')
  pointTo(directory, ID)
  return directory
}

// A slice that ended before the limit, whose line of the plan was written before it too.
function assertEndedBeforeLimit(decisions, reference, planReason) {
  const { reason, commit, problems } = entryOf(decisions, reference)
  assert.ok(reason.includes(planReason), `${reference} : ${reason}`)
  assert.equal(commit, null, reference)
  for (const expected of [/introuvable/, /commit inconnu/]) assert.match(problems.join('\n'), expected, reference)
}

describe('atelier decisions in a shallow clone', () => {
  it('une décision écrite avant la limite de l’historique est signalée « commit inconnu », sans citer un autre commit ; écrite ou réécrite après, elle garde le sien [FEAT-82 AC-5]', () => {
    const source = decisionsRepository()
    const old = ['RD1. Nom', 'écarté (Claude, lisible)']
    const entry = (title, reason) => journalEntry(title, ['Contexte : lenteur', `Écarté : un fichier, parce que ${reason}`], { marker: true })
    commitDocuments(source, 3, {
      'review.md': reviewOf({ discuss: [old] }),
      'decisions.md': journalOf(entry('cache en mémoire', 'trop lent'), entry('ordre des colonnes', 'long')),
    })
    commitFiles(source, { 'src/one.mjs': 'export const one = 1\n' }, 'feat: one')
    const recent = commitDocuments(source, 5, {
      'review.md': reviewOf({ discuss: [old, ['RD2. Doublon', 'écarté (Claude, voulu)']] }),
      'decisions.md': journalOf(entry('cache en mémoire', 'trop lent'), entry('ordre des colonnes', 'moins lisible')),
    })
    const directory = shallowCloneOf(source, 2)
    const decisions = decisionsOf(directory)
    for (const reference of ['RD1', '2026-01-05 : cache en mémoire']) {
      const { commit, problems } = entryOf(decisions, reference)
      assert.equal(commit, null, reference)
      assert.match(problems.join('\n'), /commit inconnu/, reference)
      assert.doesNotMatch(problems.join('\n'), /pas encore commitée/, reference)
    }
    for (const reference of ['RD2', '2026-01-05 : ordre des colonnes']) {
      assert.equal(entryOf(decisions, reference).commit, recent, reference)
      assert.deepEqual(entryOf(decisions, reference).problems, [], reference)
    }
    assertLine(atelierOk(directory, 'decisions'), [/Défaut/, /commit inconnu/])
  })

  it('une tranche déclarée sans TDD et finie avant la limite de l’historique figure, signalée « introuvable » et « commit inconnu » ; une tranche en TDD ou à venir non [FEAT-82 AC-5]', () => {
    const decisions = decisionsOf(shallowCloneOf(sourceInThirdSlice(), 2))
    assert.deepEqual(referencesOf(decisions, 3), ['tranche 2'])
    assertEndedBeforeLimit(decisions, 'tranche 2', 'réglage')
  })

  it('pendant la revue du chantier, toutes les tranches déclarées sans TDD figurent ainsi, la dernière comprise [FEAT-82 AC-5]', () => {
    const source = sourceInThirdSlice()
    setHeader(source, ID, { slice: '4', slice_base: headOf(source), slice_tdd: 'no' })
    commitFiles(source, { 'src/four.mjs': 'export const four = 4\n' }, 'feat: four')
    setHeader(source, ID, { slice: 'work-item', last_slice: '4', slice_base: headOf(source), slice_tdd: '' })
    commitFiles(source, { 'src/reviewed.mjs': 'export const reviewed = 5\n' }, 'fix: review')
    const decisions = decisionsOf(shallowCloneOf(source, 2))
    assert.deepEqual(referencesOf(decisions, 3), ['tranche 2', 'tranche 4'])
    assertEndedBeforeLimit(decisions, 'tranche 2', 'réglage')
    assertEndedBeforeLimit(decisions, 'tranche 4', 'mesure')
  })

  it('toutes les entrées sans marqueur sont comptées, et la dernière ligne le dit, quand la signature est antérieure à la limite de l’historique ; sinon, seulement celles écrites depuis [FEAT-82 AC-5]', () => {
    const drafted = journalEntry('format de sortie', ['Écarté : XML, parce que verbeux'], { date: '2026-01-01' })
    const beforeLimit = journalEntry('ordre des colonnes', ['Écarté : alphabétique, parce que long'])
    const marked = journalEntry('cache en mémoire', ['Écarté : un fichier, parce que trop lent'], { marker: true })
    const afterLimit = journalEntry('nom de la commande', ['Écarté : dossier, parce que vague'])
    // Commits of the branch, the most recent first: day 5, day 4, day 3, signature, draft.
    const source = decisionsRepository({ drafted: { 'decisions.md': journalOf(drafted) } })
    commitDocuments(source, 3, { 'decisions.md': journalOf(drafted, beforeLimit) })
    commitDocuments(source, 4, { 'decisions.md': journalOf(drafted, beforeLimit, marked) })
    commitDocuments(source, 5, { 'decisions.md': journalOf(drafted, beforeLimit, marked, afterLimit) })
    const countOf = (directory) => {
      const { unmarkedCount, signatureInHistory } = decisionsOf(directory)
      return { unmarkedCount, signatureInHistory, line: atelierOk(directory, 'decisions').trimEnd().split(/\r?\n/).at(-1) }
    }

    const known = countOf(shallowCloneOf(source, 5))
    assert.equal(known.unmarkedCount, 2, 'témoin : signature dans l’historique')
    assert.match(known.line, /depuis la signature.*\b2\b.*accord humain présumé/)

    const unknown = countOf(shallowCloneOf(source, 2))
    assert.equal(unknown.unmarkedCount, 3)
    assert.match(unknown.line, /\b3\b/)
    assert.match(unknown.line, /toutes/i)
    assert.match(unknown.line, /accord humain présumé/)
    assert.doesNotMatch(unknown.line, /depuis la signature/)
    assert.deepEqual([known.signatureInHistory, unknown.signatureInHistory], [true, false])
  })

  it('un clone superficiel, signature dans l’historique ou non, donne avant la première entrée un avertissement et la commande qui récupère l’historique ; un dépôt complet n’en donne pas [FEAT-82 AC-5]', () => {
    const source = sourceWithMergeOfMain()
    assert.equal('warning' in decisionsOf(source), false)
    assert.doesNotMatch(atelierOk(source, 'decisions'), /unshallow/)

    for (const [depth, signatureInHistory] of [[4, true], [2, false]]) {
      const directory = cloneWithoutMergeBase(source, depth)
      const decisions = decisionsOf(directory)
      assert.equal(decisions.signatureInHistory, signatureInHistory, `témoin : profondeur ${depth}`)
      const text = atelierOk(directory, 'decisions')
      const firstEntry = text.indexOf(`- ${decisions.entries[0].reference}`)
      assert.notEqual(firstEntry, -1, text)
      for (const [place, warning] of Object.entries({ json: decisions.warning ?? '', text: text.slice(0, firstEntry) })) {
        assert.match(warning, /git fetch --unshallow/, `${place}, profondeur ${depth}`)
        assert.match(warning, /superficiel|tronqué/i, `${place}, profondeur ${depth}`)
      }
    }
  })
})
