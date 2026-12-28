import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseFrontMatter } from '../lib/common.mjs'
import { decide } from './helpers.mjs'

// The delivery fields of the spec header: written by `atelier record-pr` and `atelier record-delivery`,
// never by the edit tools.

const VALUES = {
  pr_url: ['https://github.com/client/app/pull/7', 'https://github.com/client/app/pull/8'],
  delivered_at: ['2026-12-20', '2026-12-21'],
}

// A spec with the given header line and amendment entries (a new one makes any other change acceptable).
function specWith(status, headerLine, entries) {
  return parseFrontMatter(`---\nid: FEAT-12\ntype: FEAT\ntitle: Essai\nstatus: ${status}\ntdd: yes\n${headerLine}---\n# FEAT-12\n\n## Amendements\n${entries}`)
}

describe('write guard on the delivery fields', () => {
  for (const [field, [value, otherValue]] of Object.entries(VALUES)) {
    it(`refuses to add, change or remove ${field} with an edit tool, naming the field [FEAT-146 AC-8]`, () => {
      const line = `${field}: ${value}\n`
      const cases = { added: ['', line], changed: [line, `${field}: ${otherValue}\n`], removed: [line, ''] }
      for (const status of ['draft', 'signed', 'done']) {
        for (const [label, [before, after]] of Object.entries(cases)) {
          const existingSpec = specWith(status, before, '')
          const decision = decide({
            relativePath: 'docs/work-items/FEAT-12-x/spec.md',
            existingSpec,
            committedSpec: existingSpec,
            proposedSpec: specWith(status, after, '- 2026-12-22 : livraison\n'),
          })
          assert.equal(decision.allowed, false, `${status}, ${label}`)
          assert.match(decision.reason, new RegExp(`« ${field} »`), `${status}, ${label}`)
        }
      }
    })
  }
})
