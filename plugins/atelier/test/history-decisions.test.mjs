import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import * as historyDecisions from '../lib/history-decisions.mjs'
import { VOCABULARIES } from '../lib/vocabulary.mjs'
import { pseudoVocabulary } from './helpers-language.mjs'

// Pure functions of the human decisions of the history (lib/history-decisions.mjs).

describe('verdict of a report in a pseudo-language', () => {
  // « Verdict » and « Date » are the same words in French and in English: only the pseudo-language tells them apart.
  function assertVerdictInPseudoLanguage(read) {
    assert.deepEqual(read('# x\n\n- [Date~]: 2026-12-14\n- [Verdict~] : aceptado\n', pseudoVocabulary), { date: '2026-12-14', verdict: 'aceptado' })
    assert.equal(read('# x\n\n- Date : 2026-12-14\n- Verdict : accepté\n', pseudoVocabulary), null)
  }

  it('le verdict et sa date se lisent avec un vocabulaire factice, et un terme français en dur fait échouer leur lecture [FEAT-62 AC-15]', () => {
    assertVerdictInPseudoLanguage(historyDecisions.verdictOf)
    assert.throws(() => assertVerdictInPseudoLanguage((text) => historyDecisions.verdictOf(text, VOCABULARIES.fr)), { code: 'ERR_ASSERTION' })
  })
})
