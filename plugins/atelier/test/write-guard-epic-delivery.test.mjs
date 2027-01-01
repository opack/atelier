import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseFrontMatter } from '../lib/common.mjs'
import { decide, signedWorkItem, specText } from './helpers.mjs'

// The write guard on the header keys of a spec: `epic_delivery`, which the base of the children of an EPIC
// depends on, and the unknown keys, which make the spec unreadable.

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

describe('write guard on an edit that removes an unknown header key from a signed spec', () => {
  const unreadable = { integration_branch: 'no', rel_origin: 'FEAT-3' }
  const decideRemoval = (header, entries) => decideEdit(epicSpec({ header: unreadable }), epicSpec({ header, entries }))

  it('l’accepte avec une entrée d’amendement, et le refuse sans [FEAT-152 AC-23]', () => {
    const { allowed, reason } = decideRemoval({ rel_origin: 'FEAT-3' }, `${FIRST_ENTRY}${NEW_ENTRY}`)
    assert.equal(allowed, true, reason)
    assert.match(decideRemoval({ rel_origin: 'FEAT-3' }, FIRST_ENTRY).reason, /entrée « - AAAA-MM-JJ/)
  })

  it('refuse qu’une autre clé change dans la même édition [FEAT-152 AC-23]', () => {
    for (const [label, header] of [['modifiée', { rel_origin: 'FEAT-4' }], ['retirée', {}], ['ajoutée', { rel_origin: 'FEAT-3', branch_base: 'dev' }]]) {
      const { allowed, reason } = decideRemoval(header, `${FIRST_ENTRY}${NEW_ENTRY}`)
      assert.equal(allowed, false, label)
      assert.match(reason, /\bintegration_branch\b/, label)
    }
  })
})

describe('write guard on the successive edits that take unknown header keys out of a signed spec', () => {
  const readableHeader = { rel_origin: 'FEAT-3' }
  const unreadableHeader = { ...readableHeader, integration_branch: 'no', tdd: 'yes' }
  const TRACED = `${FIRST_ENTRY}${NEW_ENTRY}`

  it('accepte l’entrée d’amendement, puis le retrait des clés, face à la version commitée [FEAT-152 AC-23]', () => {
    const committedSpec = epicSpec({ header: unreadableHeader })
    const tracedSpec = epicSpec({ header: unreadableHeader, entries: TRACED })
    const correctedSpec = epicSpec({ header: readableHeader, entries: TRACED })
    for (const [label, existingSpec, proposedSpec] of [['entrée', committedSpec, tracedSpec], ['retrait', tracedSpec, correctedSpec]]) {
      const { allowed, reason } = decide({ relativePath, toolName: 'Edit', existingSpec, proposedSpec, committedSpec })
      assert.equal(allowed, true, `${label} : ${reason}`)
    }
  })

  it('tant que la clé reste, refuse toute autre édition que l’ajout d’une entrée à la fin [FEAT-152 AC-23]', () => {
    const isAllowed = (proposedSpec) => decideEdit(epicSpec({ header: unreadableHeader }), proposedSpec).allowed
    const tracedSpec = epicSpec({ header: unreadableHeader, entries: TRACED })
    assert.equal(isAllowed(tracedSpec), true, 'entrée seule')

    for (const [label, proposedSpec] of [
      ['corps modifié', { ...tracedSpec, body: tracedSpec.body.replace('Texte.', 'Autre texte.') }],
      ['champ connu modifié', epicSpec({ header: { ...unreadableHeader, rel_origin: 'FEAT-4' }, entries: TRACED })],
      ['entrée ajoutée avant les autres', epicSpec({ header: unreadableHeader, entries: `${NEW_ENTRY}${FIRST_ENTRY}` })],
      ['entrée existante remplacée', epicSpec({ header: unreadableHeader, entries: NEW_ENTRY })],
    ]) {
      assert.equal(isAllowed(proposedSpec), false, label)
    }
  })

  it('refuse l’entrée quand l’en-tête a aussi une valeur invalide, que seul l’utilisateur corrige [FEAT-152 AC-23]', () => {
    const decideEntry = (header) => decideEdit(epicSpec({ header }), epicSpec({ header, entries: TRACED }))
    assert.equal(decideEntry(unreadableHeader).allowed, true, 'clés inconnues seules')

    for (const [key, value] of [['language', 'de'], ['slice', 'chantier'], ['epic_delivery', 'yes']]) {
      assert.equal(decideEntry({ ...unreadableHeader, [key]: value }).allowed, false, key)
    }
  })
})

describe('write guard on an edit that adds a header key to a spec', () => {
  // The decision on an edit of a readable signed spec that leaves it with `header`, traced by a new entry.
  const decideAmendedHeader = (header) => decideEdit(
    epicSpec({ header: { rel_origin: 'FEAT-3' } }),
    epicSpec({ header, entries: `${FIRST_ENTRY}${NEW_ENTRY}` }),
  )

  it('refuse une clé inconnue, même avec une entrée d’amendement, et la nomme [FEAT-152 AC-23]', () => {
    for (const [label, header] of [
      ['ajoutée', { rel_origin: 'FEAT-3', rel_dependson: 'FEAT-4' }],
      ['ajoutée sans valeur', { rel_origin: 'FEAT-3', rel_dependson: '' }],
      ['à la place d’une clé connue', { rel_dependson: 'FEAT-3' }],
    ]) {
      const { allowed, reason } = decideAmendedHeader(header)
      assert.equal(allowed, false, label)
      assert.match(reason, /\brel_dependson\b/, label)
      // The agent corrects its own edit: the refusal does not send it back to the user.
      assert.doesNotMatch(reason, /seul l’utilisateur/, label)
    }
  })

  it('accepte une clé connue avec une entrée d’amendement [FEAT-152 AC-23]', () => {
    const { allowed, reason } = decideAmendedHeader({ rel_origin: 'FEAT-3', rel_depends_on: 'FEAT-4' })
    assert.equal(allowed, true, reason)
  })

  it('une clé inconnue ne bloque pas l’édition d’une spec en brouillon [FEAT-152 AC-23]', () => {
    const { allowed, reason } = decideEdit(
      epicSpec({ status: 'draft', header: {} }),
      epicSpec({ status: 'draft', header: { rel_dependson: 'FEAT-4' } }),
    )
    assert.equal(allowed, true, reason)
  })
})

describe('write guard on the code of a signed work item with an unknown header key', () => {
  const decideUnder = (header, writtenPath) => decide({
    relativePath: writtenPath,
    workItem: { ...signedWorkItem, spec: { data: { ...signedWorkItem.spec.data, ...header } } },
  })

  // The same write passes without the unknown key: only the key refuses it.
  function assertRefusedForKey(header, writtenPath, label) {
    assert.equal(decideUnder(header, writtenPath).allowed, true, `${label}, en-tête lisible`)

    const { allowed, reason } = decideUnder({ ...header, integration_branch: 'no' }, writtenPath)
    assert.equal(allowed, false, label)
    for (const pattern of [/docs\/work-items\/FEAT-12-x\/spec\.md/, /\bintegration_branch\b/]) {
      assert.match(reason, pattern, label)
    }
  }

  it('refuse un fichier de code en nommant la spec et la clé, tests figés ou sans TDD [FEAT-152 AC-23]', () => {
    assertRefusedForKey({ tests_commit: 'abc1234' }, 'src/app.mjs', 'tests figés')
    assertRefusedForKey({ slice_tdd: 'no' }, 'src/app.mjs', 'sans TDD')
  })

  it('refuse un fichier de test en nommant la spec et la clé [FEAT-152 AC-23]', () => {
    assertRefusedForKey({}, 'test/app.test.mjs', 'tests à écrire')
  })

  it('le refus dit de retirer la clé, par une entrée d’amendement ; pour une valeur invalide, il renvoie au seul utilisateur [FEAT-152 AC-23]', () => {
    const refusalUnder = (header) => decideUnder(header, 'src/app.mjs').reason
    const unknownKeyRefusal = refusalUnder({ integration_branch: 'no' })
    for (const pattern of [/retir/i, /amendement/i]) {
      assert.match(unknownKeyRefusal, pattern)
    }
    assert.doesNotMatch(unknownKeyRefusal, /seul l’utilisateur/)
    assert.match(refusalUnder({ slice: 'chantier' }), /seul l’utilisateur/)
  })
})

describe('write guard on the base declared by a signed spec', () => {
  // [label, header before, header after]
  const CHANGES = [
    ['changée', { branch_base: 'dev' }, { branch_base: 'release/1.x' }],
    ['ajoutée', {}, { branch_base: 'release/1.x' }],
    ['retirée', { branch_base: 'dev' }, {}],
  ]

  it('branch_base se modifie avec une entrée d’amendement [FEAT-152 AC-10]', () => {
    for (const [label, before, after] of CHANGES) {
      const { allowed, reason } = decideEdit(epicSpec({ header: before }), epicSpec({ header: after, entries: `${FIRST_ENTRY}${NEW_ENTRY}` }))
      assert.equal(allowed, true, `${label} : ${reason}`)
    }
  })

  it('sans entrée d’amendement, la modification de branch_base est refusée et l’entrée demandée [FEAT-152 AC-10]', () => {
    for (const [label, before, after] of CHANGES) {
      const { allowed, reason } = decideEdit(epicSpec({ header: before }), epicSpec({ header: after }))
      assert.equal(allowed, false, label)
      assert.match(reason, /entrée « - AAAA-MM-JJ/, label)
    }
  })
})
