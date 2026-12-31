import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { moveEntry } from '../lib/pointer-move.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { assertLine, atelierRun, git, makeRepository, setHeader } from './helpers.mjs'
import { pseudoVocabulary } from './helpers-language.mjs'
import { entriesOfToday } from './helpers-move.mjs'
import { branchWith, decisionsOf, pointerOf, specOf } from './helpers-pointer.mjs'

// The entry that `atelier move` writes in decisions.md, in the language of the work item. The headings and
// keywords are written in full, never taken from the vocabulary under test.
const DATE = '2026-12-23'
const FACTS = { date: DATE, id: 'FEAT-1', from: 'feat/x', to: 'feat/y', reason: 'clearer name' }
// Every form of the entry: the old branch still exists (in the project or in a companion), or not.
const FORMS = [{}, { companion: true }, { fromExists: false }]

const wordsOf = (text) => new Set(text.toLowerCase().match(/\p{L}+/gu) ?? [])
// The words that `entry` shares with the `french` one, those of the data (`given`) left out.
const frenchWordsOf = (entry, french, given) => [...wordsOf(entry)].filter((word) => wordsOf(french).has(word) && !wordsOf(given).has(word))
const DATA = Object.values(FACTS).join(' ')

describe('entry of a move written in the language of the work item', () => {
  it('l’entrée d’un chantier anglais a un titre, des mots-clés et un texte anglais [FEAT-62 AC-5]', () => {
    for (const form of FORMS) {
      const entry = moveEntry({ ...FACTS, ...form }, VOCABULARIES.en)
      const [title, reason, consequence, ...rest] = entry.split('\n')
      assert.equal(title, `## ${DATE} : official branch of FEAT-1 : feat/x → feat/y`)
      assert.equal(reason, '- Reason : clearer name')
      assert.match(consequence, form.fromExists === false ? /^- Consequence : feat\/y \p{L}/u : /^- Consequence : feat\/x \p{L}.*feat\/y \p{L}/u)
      assert.deepEqual(rest, [])
      assert.deepEqual(frenchWordsOf(entry, moveEntry({ ...FACTS, ...form }), DATA), [], `mots français dans :\n${entry}`)
    }
  })

  it('l’entrée d’un chantier français reste en français [FEAT-62 AC-5]', () => {
    const consequences = ['feat/x existe encore avec son en-tête périmé ; feat/y fait foi.', 'feat/x existe encore dans le projet ; feat/y fait foi.', 'feat/y fait foi.']
    for (const [index, form] of FORMS.entries()) {
      assert.equal(moveEntry({ ...FACTS, ...form }, VOCABULARIES.fr), `## ${DATE} : branche officielle de FEAT-1 : feat/x → feat/y\n- Raison : clearer name\n- Conséquence : ${consequences[index]}`)
    }
  })
})

describe('entry of a move in a pseudo-language', () => {
  // What writing the entry must do with any vocabulary, given the function that does it: every word comes
  // from the vocabulary (written between marks) or from the facts of the move.
  function assertEntryInPseudoLanguage(write) {
    for (const form of FORMS) {
      const entry = write({ ...FACTS, ...form }, pseudoVocabulary)
      const [title, reason, consequence] = entry.split('\n')
      assert.equal(title, `## ${DATE} : [branche officielle de~] FEAT-1 : feat/x → feat/y`)
      assert.equal(reason, '- [Raison~] : clearer name')
      assert.ok(consequence.startsWith('- [Conséquence~] : '), consequence)
      const written = [...wordsOf(entry.replace(/\[[^\]]*~\]/g, ' '))].filter((word) => !wordsOf(DATA).has(word))
      assert.deepEqual(written, [], `mots hors du vocabulaire dans :\n${entry}`)
    }
  }

  it('chaque mot de l’entrée vient du vocabulaire, et un texte français en dur la fait échouer [FEAT-62 AC-15]', () => {
    assertEntryInPseudoLanguage(moveEntry)
    assert.throws(() => assertEntryInPseudoLanguage((facts) => moveEntry(facts, VOCABULARIES.fr)), { code: 'ERR_ASSERTION' })
    assert.throws(() => assertEntryInPseudoLanguage((facts, vocabulary) => `${moveEntry(facts, vocabulary)} fait foi.`), { code: 'ERR_ASSERTION' })
  })
})

describe('atelier move on a work item in another language', () => {
  const englishTemplate = readFileSync(fileURLToPath(new URL('../templates/en/decisions.md', import.meta.url)), 'utf8')

  // FEAT-1 declared by `declared` in its spec, moved from there to feat/y with `atelier move`: its decisions.md.
  function movedDecisions(relations) {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1', relations }])
    git(directory, 'switch', '-q', '-c', 'feat/y')
    const { status, output } = atelierRun(directory, 'move', 'FEAT-1', '--reason', 'clearer name')
    assert.equal(status, 0, output)
    return decisionsOf(directory, 'FEAT-1')
  }

  it('decisions.md est créé depuis le modèle anglais et reçoit une entrée anglaise [FEAT-62 AC-5]', () => {
    const decisions = movedDecisions({ language: 'en' })
    const fromTemplate = englishTemplate.replaceAll('{{ID}}', 'FEAT-1').replaceAll('{{TITLE}}', 'Essai FEAT-1').trimEnd()
    assert.ok(decisions.startsWith(`${fromTemplate}\n\n## `), decisions)
    const entries = entriesOfToday(decisions)
    assert.equal(entries.length, 1, decisions)
    assert.match(entries[0], /^## [\d-]+ : official branch of FEAT-1 : feat\/x → feat\/y\n- Reason : clearer name\n- Consequence : /)
  })

  it('l’absence d’ancienne branche s’écrit aussi en anglais [FEAT-62 AC-5]', () => {
    const [french] = entriesOfToday(movedDecisions({ branch: '' }))
    const [english] = entriesOfToday(movedDecisions({ branch: '', language: 'en' }))
    assert.match(french, /aucune branche déclarée → feat\/y/)
    assert.match(english, /^## [\d-]+ : official branch of FEAT-1 : \p{L}[^→]* → feat\/y\n/u)
    assert.deepEqual(frenchWordsOf(english, french, DATA), [], `mots français dans :\n${english}`)
  })

  it('refuse un chantier de langue inconnue avant d’écrire, en nommant sa spec, la valeur et les valeurs admises [FEAT-62 AC-4]', () => {
    const directory = makeRepository('main')
    branchWith(directory, 'feat/x', [{ id: 'FEAT-1' }])
    setHeader(directory, 'FEAT-1', { language: 'de' })
    git(directory, 'switch', '-q', '-c', 'feat/y')
    const spec = specOf(directory, 'FEAT-1')
    const { status, output } = atelierRun(directory, 'move', 'FEAT-1')
    assert.notEqual(status, 0, output)
    assertLine(output, [/FEAT-1-x\/spec\.md/, /language/, /["«]\s*de\s*["»]/, /\bfr\b.{1,6}\ben\b/])
    assert.equal(specOf(directory, 'FEAT-1'), spec, 'spec intacte')
    assert.equal(decisionsOf(directory, 'FEAT-1'), null, 'decisions.md non créé')
    assert.equal(pointerOf(directory), null, 'pointeur intact')
  })
})
