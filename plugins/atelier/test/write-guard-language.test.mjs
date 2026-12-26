import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { applyToolEdit, parseFrontMatter } from '../lib/common.mjs'
import { decide, makeWorkItemsRepository, signedWorkItem, threeSlices, workItemDirectoryOf } from './helpers.mjs'
import { configDirectory, hookIn } from './helpers-companion.mjs'
import { headOf, setHeader } from './helpers.mjs'
import { englishPlan } from './helpers-language.mjs'

// The write guard on the documents of a work item in another language than French, and on `language` itself.
// The terms are written in full, never taken from the vocabulary under test.
const relativePath = 'docs/work-items/FEAT-12-x/spec.md'
const FIRST_ENTRY = '- 2026-11-01 : first criterion\n'
const NEW_ENTRY = '- 2026-11-20 : context detailed\n'
const ENGLISH_BODY = `## 1. Context\nInitial text.\n\n## Amendments\n<!-- After signature: one dated entry per change. -->\n${FIRST_ENTRY}`

// The edits, for the tool input: of the body, and of the amendments of ENGLISH_BODY.
const bodyEdit = { old_string: 'Initial text.', new_string: 'Corrected text.' }
const entryEdit = { old_string: FIRST_ENTRY, new_string: `${FIRST_ENTRY}${NEW_ENTRY}` }

const specOf = ({ status = 'signed', language = '', body }) =>
  `---\nid: FEAT-12\ntype: FEAT\ntitle: Budget\nstatus: ${status}\n${language}tdd: yes\nsigned_by: Ana\n---\n# FEAT-12\n\n${body}`

// The decision on a write that turns the committed spec `current` into `proposed`.
function decideOn(current, proposed, toolName = 'MultiEdit') {
  const spec = parseFrontMatter(current)
  return decide({ relativePath, toolName, existingSpec: spec, proposedSpec: parseFrontMatter(proposed), committedSpec: spec })
}

describe('write guard on a signed English spec', () => {
  const signed = specOf({ language: 'language: en\n', body: ENGLISH_BODY })
  const edit = (edits, current = signed) => decideOn(current, applyToolEdit(current, 'MultiEdit', { edits }))

  // Each write is refused by a message that cites the section to write in.
  function assertRefused(cases) {
    for (const [label, decision] of cases) {
      assert.equal(decision.allowed, false, label)
      assert.match(decision.reason, /« (## )?Amendments »/, label)
    }
  }

  it('accepte une modification accompagnée d’une nouvelle entrée sous Amendments, section créée si elle manque [FEAT-62 AC-18]', () => {
    const withoutSection = signed.replace(/\n## Amendments[^]*$/, '')
    for (const [label, decision] of [
      ['entrée ajoutée', edit([bodyEdit, entryEdit])],
      ['section créée', edit([{ old_string: 'Initial text.\n', new_string: `Corrected text.\n\n## Amendments\n${NEW_ENTRY}` }], withoutSection)],
    ]) {
      assert.equal(decision.allowed, true, `${label} : ${decision.reason}`)
    }
  })

  it('refuse une modification sans nouvelle entrée sous Amendments, même tracée sous un titre français [FEAT-62 AC-18]', () => {
    assertRefused([
      ['corps seul', edit([bodyEdit])],
      ['entrée sous une section française ajoutée', edit([bodyEdit, { old_string: FIRST_ENTRY, new_string: `${FIRST_ENTRY}\n## Amendements\n${NEW_ENTRY}` }])],
      ['section renommée en français', edit([bodyEdit, entryEdit, { old_string: '## Amendments', new_string: '## Amendements' }])],
    ])
  })

  it('refuse de modifier, d’effacer ou de précéder une entrée d’Amendments, même avec une nouvelle entrée [FEAT-62 AC-18]', () => {
    assertRefused([
      ['modifiée', edit([entryEdit, { old_string: 'first criterion', new_string: 'other criterion' }])],
      ['effacée', edit([{ old_string: FIRST_ENTRY, new_string: NEW_ENTRY }])],
      ['précédée', edit([{ old_string: FIRST_ENTRY, new_string: `${NEW_ENTRY}${FIRST_ENTRY}` }])],
    ])
  })

  it('refuse une seconde section Amendments et la réécriture complète [FEAT-62 AC-18]', () => {
    assertRefused([
      ['seconde section', edit([entryEdit, { old_string: '## 1. Context', new_string: '## Amendments\n\n## 1. Context' }])],
      ['réécriture', decideOn(signed, signed, 'Write')],
    ])
  })
})

describe('write guard on the language of a spec', () => {
  // [label, header line before, header line after]
  const CHANGES = [
    ['ajoutée', '', 'language: en\n'],
    ['ajoutée, égale au défaut', '', 'language: fr\n'],
    ['ajoutée, vide', '', 'language:\n'],
    ['changée', 'language: en\n', 'language: fr\n'],
    ['changée pour une valeur inconnue', 'language: en\n', 'language: de\n'],
    ['retirée', 'language: en\n', ''],
  ]
  const bodyIn = (language, entries) => `## ${language === 'language: en\n' ? 'Amendments' : 'Amendements'}\n${entries}`

  it('language ne s’ajoute, ne se change ni ne se retire sur une spec signée, avec ou sans amendement [FEAT-62 AC-18]', () => {
    for (const [label, before, after] of CHANGES) {
      const current = specOf({ language: before, body: bodyIn(before, FIRST_ENTRY) })
      for (const [amendment, entries] of [['sans amendement', FIRST_ENTRY], ['avec amendement', `${FIRST_ENTRY}${NEW_ENTRY}`]]) {
        const decision = decideOn(current, specOf({ language: after, body: bodyIn(before, entries) }))
        assert.equal(decision.allowed, false, `${label}, ${amendment}`)
        assert.match(decision.reason, /language/, `${label}, ${amendment}`)
      }
    }
  })

  it('language reste libre sur une spec en brouillon [FEAT-62 AC-18]', () => {
    for (const [label, before, after] of CHANGES) {
      const draftOf = (language) => specOf({ status: 'draft', language, body: ENGLISH_BODY })
      const decision = decideOn(draftOf(before), draftOf(after))
      assert.equal(decision.allowed, true, `${label} : ${decision.reason}`)
    }
  })
})

describe('write guard on a frozen ADR, from an English work item', () => {
  it('refuse d’écrire l’ADR et ne cite que le champ anglais à écrire dans le nouvel ADR [FEAT-62 AC-18]', () => {
    const workItem = { ...signedWorkItem, spec: { data: { ...signedWorkItem.spec.data, language: 'en' } } }
    const { allowed, reason } = decide({ workItem, relativePath: 'docs/adr/0001-naming-rule.md' })
    assert.equal(allowed, false)
    assert.ok(reason.includes('« Supersedes : NNNN »'), reason)
    assert.deepEqual([...new Set(reason.match(/(?<=« )(Supersedes|Remplace)\b/g))], ['Supersedes'], reason)
  })
})

describe('write guard hook with an unknown language', () => {
  // A repository on the branch of FEAT-20, active, whose committed spec has `language` and an English body.
  function repositoryOf({ language, status = 'signed', plan = null }) {
    const spec = { id: 'FEAT-20', status, tdd: 'yes', relations: { language }, body: ENGLISH_BODY, files: plan ? { 'plan.md': plan } : {} }
    return makeWorkItemsRepository({ branches: { 'feat/FEAT-20-x': [spec] }, checkout: 'feat/FEAT-20-x' })
  }
  const specPathOf = (directory) => join(workItemDirectoryOf(directory, 'FEAT-20'), 'spec.md')

  // The reason of the refusal of the hook, null when it lets the write through.
  function refusal(directory, toolName, filePath, toolInput) {
    const input = { cwd: directory, tool_name: toolName, tool_input: { file_path: filePath, ...toolInput } }
    const { status, stdout, stderr } = hookIn(directory, configDirectory(), 'hook-guard', input)
    assert.equal(status, 0, stderr)
    const output = stdout.trim() ? JSON.parse(stdout).hookSpecificOutput : null
    return output?.permissionDecision === 'deny' ? output.permissionDecisionReason : null
  }
  const editSpec = (directory, ...edits) => refusal(directory, 'MultiEdit', specPathOf(directory), { edits })
  const writeCode = (directory) => refusal(directory, 'Write', join(directory, 'src', 'app.mjs'), { content: 'export const a = 1\n' })
  const toEnglish = { old_string: 'language: de', new_string: 'language: en' }

  // The refusal names the spec, the value and the accepted ones, and who can correct it.
  function assertUserMustCorrectSpec(reason, label) {
    assert.ok(reason, `${label} : écriture acceptée`)
    const expected = [/docs\/work-items\/FEAT-20-x\/spec\.md/, /language/, /["«]\s*de\s*["»]/, /\bfr\b.{1,6}\ben\b/, /utilisateur/, /corrig/]
    for (const pattern of expected) assert.match(reason, pattern, label)
    assert.doesNotMatch(reason, /atelier\.json/, `${label} : la configuration n’est pas en cause`)
  }

  it('une spec signée de langue inconnue ne se modifie pas, même avec une entrée d’amendement ; le refus renvoie l’utilisateur à la spec [FEAT-62 AC-18]', () => {
    // Without a plan, nothing but the check of the spec itself reads the language.
    const directory = repositoryOf({ language: 'de' })
    const frenchSection = { old_string: FIRST_ENTRY, new_string: `${FIRST_ENTRY}\n## Amendements\n${NEW_ENTRY}` }
    for (const [label, edits] of [
      ['entrée sous Amendments', [bodyEdit, entryEdit]],
      ['entrée sous Amendements', [bodyEdit, frenchSection]],
      ['language corrigée par l’agent', [toEnglish, entryEdit]],
    ]) {
      assertUserMustCorrectSpec(editSpec(directory, ...edits), label)
    }
  })

  it('le code d’un chantier signé de langue inconnue est refusé en renvoyant l’utilisateur à la spec [FEAT-62 AC-18]', () => {
    assertUserMustCorrectSpec(writeCode(repositoryOf({ language: 'de', plan: threeSlices })), 'code')
  })

  it('le code d’un chantier signé dont la valeur de slice est inconnue est refusé de même : tests à écrire, tests figés ou sans TDD [FEAT-62 AC-13]', () => {
    for (const [label, headerOf] of [
      ['tests à écrire', () => ({})],
      ['tests figés', (directory) => ({ tests_commit: headOf(directory) })],
      ['sans TDD', () => ({ tdd: 'no' })],
    ]) {
      const directory = repositoryOf({ language: 'en', plan: englishPlan })
      setHeader(directory, 'FEAT-20', { slice: 'chantier', ...headerOf(directory) })
      const reason = writeCode(directory)
      assert.ok(reason, `${label} : écriture acceptée`)
      // The spec, the key, the value, the accepted one, and who can correct it.
      const expected = [/docs\/work-items\/FEAT-20-x\/spec\.md/, /\bslice\b/, /["«]\s*chantier\s*["»]/, /\bwork-item\b/, /utilisateur/, /corrig/]
      for (const pattern of expected) assert.match(reason, pattern, label)
    }
  })

  it('la spec signée, même avec une entrée d’amendement, et les fichiers de test d’un chantier dont la valeur de slice est inconnue sont refusés de même [FEAT-62 AC-13]', () => {
    const directory = repositoryOf({ language: 'en', plan: englishPlan })
    const refusals = () => [
      ['spec amendée', editSpec(directory, bodyEdit, entryEdit)],
      ['fichier de test', refusal(directory, 'Write', join(directory, 'test', 'app.test.mjs'), { content: 'export {}\n' })],
    ]
    // The same writes pass with a known value: only `slice` refuses them.
    setHeader(directory, 'FEAT-20', { slice: '1' })
    for (const [label, reason] of refusals()) {
      assert.equal(reason, null, `${label}, slice connue`)
    }
    setHeader(directory, 'FEAT-20', { slice: 'chantier' })
    for (const [label, reason] of refusals()) {
      assert.ok(reason, `${label} : écriture acceptée`)
      const expected = [/docs\/work-items\/FEAT-20-x\/spec\.md/, /\bslice\b/, /["«]\s*chantier\s*["»]/, /\bwork-item\b/, /utilisateur/, /corrig/]
      for (const pattern of expected) assert.match(reason, pattern, label)
    }
  })

  it('un ADR figé reste refusé depuis un chantier signé de langue inconnue [FEAT-62 AC-18]', () => {
    const directory = repositoryOf({ language: 'de' })
    const reason = refusal(directory, 'Write', join(directory, 'docs', 'adr', '0001-naming-rule.md'), { content: 'x' })
    assert.ok(reason, 'ADR figé accepté')
  })

  it('la langue inconnue d’une spec en brouillon se corrige [FEAT-62 AC-18]', () => {
    assert.equal(editSpec(repositoryOf({ language: 'de', status: 'draft' }), toEnglish), null)
  })

  it('une langue inconnue dans la configuration ne laisse passer ni le code, ni une spec signée, ni un ADR figé [FEAT-62 AC-3]', () => {
    const directory = repositoryOf({ language: 'en', plan: threeSlices })
    for (const language of ['de', null]) {
      writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', language }))
      for (const [label, reason] of [
        ['code avant les tests', writeCode(directory)],
        ['spec modifiée sans amendement', editSpec(directory, bodyEdit)],
        ['ADR figé', refusal(directory, 'Write', join(directory, 'docs', 'adr', '0001-naming-rule.md'), { content: 'x' })],
      ]) {
        assert.ok(reason, `${label} accepté avec ${JSON.stringify(language)}`)
      }
    }
  })
})
