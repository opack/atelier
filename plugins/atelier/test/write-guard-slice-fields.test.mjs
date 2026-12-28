import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { applyToolEdit, parseFrontMatter } from '../lib/common.mjs'
import { decide } from './helpers.mjs'

describe('slice fields written by the command', () => {
  it('le hook refuse que l’agent écrive ou modifie slice, slice_base ou last_slice [FEAT-7 AC-5]', () => {
    const relativePath = 'docs/work-items/FEAT-20-x/spec.md'
    const signedText = '---\nid: FEAT-20\ntype: FEAT\ntitle: X\nstatus: signed\ntdd: yes\nslice: 2\n---\n# FEAT-20\n'
    for (const [field, newValue] of [['slice', 'slice: 3'], ['slice_base', 'slice: 2\nslice_base: abc'], ['last_slice', 'slice: 2\nlast_slice: 3']]) {
      const proposed = applyToolEdit(signedText, 'Edit', { old_string: 'slice: 2', new_string: newValue })
      const decision = decide({
        relativePath,
        existingSpec: parseFrontMatter(signedText),
        proposedSpec: parseFrontMatter(proposed),
        committedSpec: parseFrontMatter(signedText),
      })
      assert.equal(decision.allowed, false, field)
      assert.match(decision.reason, new RegExp(`« ${field} »`), field)
    }
  })
})

describe('slice TDD written by the command', () => {
  it('le hook refuse que l’agent change ou retire slice_tdd d’une spec signée [FIX-20 AC-8]', () => {
    const relativePath = 'docs/work-items/FIX-20-x/spec.md'
    const signedText = '---\nid: FIX-20\ntype: FIX\ntitle: X\nstatus: signed\ntdd: yes\nslice: 2\nslice_tdd: yes\n---\n# FIX-20\n'
    for (const newValue of ['slice_tdd: no', 'slice_tdd:']) {
      const proposed = applyToolEdit(signedText, 'Edit', { old_string: 'slice_tdd: yes', new_string: newValue })
      const decision = decide({
        relativePath,
        existingSpec: parseFrontMatter(signedText),
        proposedSpec: parseFrontMatter(proposed),
        committedSpec: parseFrontMatter(signedText),
      })
      assert.equal(decision.allowed, false, newValue)
      assert.match(decision.reason, /« slice_tdd »/, newValue)
    }
  })
})

describe('slice supervision written by the command', () => {
  it('le hook refuse que l’agent écrive, change ou retire le niveau en vigueur d’une spec signée, même avec une entrée d’amendement [FEAT-147 AC-16]', () => {
    const relativePath = 'docs/work-items/FEAT-20-x/spec.md'
    const specWith = (level, amendments = '') => `---\nid: FEAT-20\ntype: FEAT\ntitle: X\nstatus: signed\nslice: 2\n${level}---\n# FEAT-20\n\n## Amendements\n${amendments}`
    const cases = [
      ['changé', 'slice_supervision: full\n', 'slice_supervision: minimal\n'],
      ['vidé', 'slice_supervision: full\n', 'slice_supervision:\n'],
      ['retiré', 'slice_supervision: full\n', ''],
      ['écrit', '', 'slice_supervision: light\n'],
    ]
    for (const [label, before, after] of cases) {
      for (const amendments of ['', '- 2026-12-27 : niveau de la tranche 2, à la demande de l’utilisateur\n']) {
        const signed = parseFrontMatter(specWith(before))
        const decision = decide({ relativePath, existingSpec: signed, proposedSpec: parseFrontMatter(specWith(after, amendments)), committedSpec: signed })
        assert.equal(decision.allowed, false, `${label}, ${amendments ? 'avec' : 'sans'} entrée d’amendement`)
        assert.match(decision.reason, /« slice_supervision »/, label)
      }
    }
  })
})
