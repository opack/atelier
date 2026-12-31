import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseFrontMatter } from '../lib/common.mjs'
import { decide } from './helpers.mjs'

// The review trace fields of the spec header (FEAT-109): written by `atelier record-review`, erased by
// the commands that make them pointless, never by the edit tools.

const relativePath = 'docs/work-items/FEAT-12-x/spec.md'
const TRACE_FIELDS = { spec_reviewed_at: '2026-12-09', tests_reviewed_at: '2026-12-09', overfit_checked_at: '2026-12-09', adrs_reviewed: '0035, 0036' }
const OTHER_VALUES = { spec_reviewed_at: '2026-12-10', tests_reviewed_at: '2026-12-10', overfit_checked_at: '2026-12-10', adrs_reviewed: '0035' }

// Spec text with the given header `fields` (in that order) after the fixed ones.
function specWith(status, fields = {}) {
  const signature = status === 'draft' ? 'signed_by:\nsigned_at:' : 'signed_by: Ana\nsigned_at: 2026-11-20'
  const extra = Object.entries(fields).map(([field, value]) => `${field}: ${value}`).join('\n')
  return `---\nid: FEAT-12\ntype: FEAT\ntitle: Essai\nstatus: ${status}\ntdd: yes\n${signature}\n${extra ? `${extra}\n` : ''}---\n# FEAT-12\n\n## 1. Contexte\nTexte.\n\n## Amendements\n- 2026-11-21 : entrée existante\n`
}

function write(existingText, proposedText, toolName = 'Edit') {
  return decide({ relativePath, toolName, existingSpec: parseFrontMatter(existingText), proposedSpec: parseFrontMatter(proposedText) })
}

describe('write guard on the review trace fields', () => {
  for (const status of ['draft', 'signed']) {
    for (const [field, value] of Object.entries(TRACE_FIELDS)) {
      it(`refuse d’ajouter, de modifier ou d’effacer ${field} sur une spec ${status === 'draft' ? 'en brouillon' : 'signée'}, en nommant le champ [FEAT-109 AC-23]`, () => {
        const cases = {
          ajouté: [specWith(status), specWith(status, { [field]: value })],
          modifié: [specWith(status, { [field]: value }), specWith(status, { [field]: OTHER_VALUES[field] })],
          effacé: [specWith(status, { [field]: value }), specWith(status)],
        }
        for (const [label, [existing, proposed]] of Object.entries(cases)) {
          const decision = write(existing, proposed)
          assert.equal(decision.allowed, false, `${field} ${label}`)
          assert.match(decision.reason, new RegExp(field), `${field} ${label} : le message nomme le champ`)
        }
      })
    }
  }

  it('refuse la réécriture d’un brouillon par Write qui oublie un champ de trace, en nommant le champ [FEAT-109 AC-23]', () => {
    const decision = write(specWith('draft', TRACE_FIELDS), specWith('draft', { spec_reviewed_at: TRACE_FIELDS.spec_reviewed_at }), 'Write')
    assert.equal(decision.allowed, false)
    assert.match(decision.reason, /tests_reviewed_at/)
  })

  it('laisse éditer un brouillon qui porte des traces sans y toucher [FEAT-109 AC-23]', () => {
    const existing = specWith('draft', TRACE_FIELDS)
    assert.equal(write(existing, existing.replace('Texte.', 'Texte corrigé.')).allowed, true, 'édition du corps')
    assert.equal(write(existing, existing.replace('title: Essai', 'title: Essai renommé'), 'Write').allowed, true, 'réécriture qui garde les traces')
  })
})
