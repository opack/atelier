import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseFrontMatter } from '../lib/common.mjs'
import { decide, specText } from './helpers.mjs'

// The write guard on `epic_delivery`, which the base of the children of an EPIC depends on.

const relativePath = 'docs/work-items/EPIC-12-x/spec.md'
const FIRST_ENTRY = '- 2026-11-01 : vision précisée\n'
const NEW_ENTRY = '- 2026-11-20 : livraison changée\n'

// The spec of EPIC-12 with the header fields `header` and the amendments `entries`.
const epicSpec = ({ status = 'signed', header, entries = FIRST_ENTRY }) => parseFrontMatter(specText({
  id: 'EPIC-12', status, relations: header, body: `## 1. Vision\nTexte.\n\n## Amendements\n${entries}`,
}))

// The decision on an edit that turns the committed spec into `proposedSpec`.
const decideEdit = (committedSpec, proposedSpec) => decide({ relativePath, toolName: 'MultiEdit', existingSpec: committedSpec, proposedSpec, committedSpec })

describe('write guard on the delivery of an EPIC', () => {
  // [label, header before, header after]
  const CHANGES = [
    ['changé', { epic_delivery: 'whole' }, { epic_delivery: 'by_lot' }],
    ['ajouté', {}, { epic_delivery: 'whole' }],
    ['retiré', { epic_delivery: 'whole' }, {}],
  ]

  it('epic_delivery ne change plus après la signature, même avec une entrée d’amendement [FEAT-152 AC-10]', () => {
    for (const [label, before, after] of CHANGES) {
      const { allowed, reason } = decideEdit(epicSpec({ header: before }), epicSpec({ header: after, entries: `${FIRST_ENTRY}${NEW_ENTRY}` }))
      assert.equal(allowed, false, label)
      assert.match(reason, /« epic_delivery »/, label)
    }
  })

  it('epic_delivery reste libre sur une spec en brouillon [FEAT-152 AC-10]', () => {
    for (const [label, before, after] of CHANGES) {
      const { allowed, reason } = decideEdit(epicSpec({ status: 'draft', header: before }), epicSpec({ status: 'draft', header: after }))
      assert.equal(allowed, true, `${label} : ${reason}`)
    }
  })
})

describe('write guard on a signed spec with an unknown header key', () => {
  it('l’agent ne la corrige pas : le refus nomme la spec et la clé, et renvoie à l’utilisateur [FEAT-152 AC-23]', () => {
    const { allowed, reason } = decideEdit(
      epicSpec({ header: { integration_branch: 'no' } }),
      epicSpec({ header: { epic_delivery: 'by_lot' }, entries: `${FIRST_ENTRY}${NEW_ENTRY}` }),
    )
    assert.equal(allowed, false)
    for (const pattern of [/docs\/work-items\/EPIC-12-x\/spec\.md/, /\bintegration_branch\b/, /utilisateur/]) {
      assert.match(reason, pattern)
    }
  })
})
