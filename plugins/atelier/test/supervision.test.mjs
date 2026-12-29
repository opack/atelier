import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, atSliceTwo, commitFiles, commitSpec, git, makeSlicedRepository, planNotAccepted, planOf, specData, specFileText, tracedSlice, workItemDirectoryOf, writeReview } from './helpers.mjs'
import { frenchToEnglishTerms, wholeTerm } from './helpers-language.mjs'
import { entriesOfToday } from './helpers-move.mjs'

// `atelier set-supervision <level> [reason]` changes the level in force (`slice_supervision`) of the slice in progress,
// or of the review of the whole work item during it, and nothing else in the spec nor in the plan. The change is an
// entry of decisions.md, « ## AAAA-MM-JJ : … », which holds the slice (or the review), the old level, then the new
// one, and the reason when there is one. Exit code: 0 done or level already in force, 2 refused by the state of the
// work item.

const ID = 'FEAT-20'
const planOfLevels = (...levels) => `# Plan : ${ID}\n\n## Tranches\n${levels.map((level, index) => `${index + 1}. Étape ${index + 1} — AC couverts : AC-${index + 1} — TDD : oui — Supervision : ${level}\n`).join('')}`

const documentOf = (directory, name) => {
  const path = join(workItemDirectoryOf(directory, ID), name)
  return existsSync(path) ? readFileSync(path, 'utf8') : ''
}
const entriesOf = (directory) => entriesOfToday(documentOf(directory, 'decisions.md'))
const workItemStatus = (directory) => JSON.parse(atelierOk(directory, 'status', '--json')).workItem
const levelOf = (directory) => specData(directory, ID).slice_supervision

function assertNothingWritten(directory, label) {
  assert.equal(git(directory, 'status', '--porcelain'), '', `${label} : rien n’est écrit`)
}

describe('atelier set-supervision in a slice', () => {
  it('ne change que le niveau en vigueur de la tranche en cours, unique ou non, et l’inscrit dans decisions.md sans en faire une tranche reprise [FEAT-147 AC-9]', () => {
    const cases = [
      [2, atSliceTwo({ plan: planOfLevels('full', 'full', 'full') }).directory],
      [1, makeSlicedRepository({ plan: planOf([1]) })],
    ]
    for (const [slice, directory] of cases) {
      const label = `tranche ${slice}`
      const [spec, plan] = [specFileText(directory, ID), documentOf(directory, 'plan.md')]
      atelierOk(directory, 'set-supervision', 'light', 'textes', 'seuls')
      assert.equal(specFileText(directory, ID), spec.replace('\nslice_supervision: full\n', '\nslice_supervision: light\n'), `${label} : rien d’autre ne change dans la spec`)
      assert.equal(documentOf(directory, 'plan.md'), plan, `${label} : plan inchangé`)
      const entries = entriesOf(directory)
      assert.equal(entries.length, 1, `${label}\n${documentOf(directory, 'decisions.md')}`)
      assert.match(entries[0], /^## \d{4}-\d{2}-\d{2} : /, label)
      assert.match(entries[0], new RegExp(`tranche ${slice}\\b`), label)
      assert.match(entries[0], /\bfull\b.*\blight\b/, `${label} : ancien puis nouveau niveau`)
      assert.match(entries[0], /textes seuls/, label)
      const { supervision, resumedSlice } = workItemStatus(directory)
      assert.deepEqual({ supervision, resumedSlice }, { supervision: 'light', resumedSlice: false }, label)
    }
  })

  it('ajoute une entrée à chaque changement, sans toucher aux précédentes ; la raison est facultative [FEAT-147 AC-9]', () => {
    const directory = makeSlicedRepository()
    const journal = `# Décisions : ${ID}\n\n## 2026-12-10 : format de sortie\n- Écarté : XML, parce que verbeux\n`
    commitFiles(directory, { [`docs/work-items/${ID}-x/decisions.md`]: journal }, 'docs: decisions')
    atelierOk(directory, 'set-supervision', 'light', 'textes seuls')
    const once = documentOf(directory, 'decisions.md')
    assert.ok(once.startsWith(journal), once)
    atelierOk(directory, 'set-supervision', 'minimal')
    assert.ok(documentOf(directory, 'decisions.md').startsWith(once), documentOf(directory, 'decisions.md'))
    const entries = entriesOf(directory)
    assert.equal(entries.length, 2, entries.join('\n'))
    assert.match(entries[1], /\blight\b.*\bminimal\b/)
    assert.doesNotMatch(entries[1], /raison/i)
  })

  it('la tranche suivante prend le niveau de son entrée au plan [FEAT-147 AC-9]', () => {
    const { directory } = tracedSlice({ slice: 1, plan: planOfLevels('full', 'light', 'full') })
    atelierOk(directory, 'set-supervision', 'minimal', 'textes seuls')
    commitSpec(directory)
    writeReview(directory, ID, ['tranche 1'])
    atelierOk(directory, 'set-reviewed')
    const { slice, supervision } = workItemStatus(directory)
    assert.deepEqual({ slice, supervision }, { slice: 2, supervision: 'light' })
  })

  it('écrit son entrée dans la langue du chantier [FEAT-147 AC-9]', () => {
    const plan = `# Plan : ${ID}\n\n## Slices\n1. One — ACs covered : AC-1 — TDD : yes — Supervision : full\n2. Two — ACs covered : AC-2 — TDD : yes — Supervision : full\n`
    const { directory } = atSliceTwo({ plan, header: { language: 'en' } })
    atelierOk(directory, 'set-supervision', 'light', 'texts only')
    const [entry = '', ...others] = entriesOf(directory)
    assert.deepEqual(others, [])
    for (const expected of [/\bslice 2\b/, /\bfull\b.*\blight\b/, /\bReason : texts only/]) assert.match(entry, expected)
    const french = frenchToEnglishTerms().map(([term]) => term).filter((term) => new RegExp(wholeTerm(term), 'iu').test(entry))
    assert.deepEqual(french, [], `termes français dans :\n${entry}`)
  })
})

describe('atelier set-supervision refused, or without effect', () => {
  it('refuse un chantier non signé, clos, sans plan accepté ou un EPIC, avec la raison et sans rien écrire [FEAT-147 AC-10]', () => {
    const cases = [
      ['brouillon', { header: { status: 'draft', ...planNotAccepted } }, /signée|brouillon/],
      ['clos', { header: { status: 'done' } }, /\bdone\b|\bclos\b/],
      ['abandonné', { header: { status: 'abandoned' } }, /\babandoned\b|abandonné/],
      ['plan pas encore accepté', { header: planNotAccepted }, /\/atelier:plan/],
      ['EPIC', { id: 'EPIC-20', plan: null }, /\bEPIC\b(?!-)/],
    ]
    for (const [label, options, reason] of cases) {
      const directory = makeSlicedRepository(options)
      const { status, output } = atelierRun(directory, 'set-supervision', 'light', 'textes seuls')
      assert.equal(status, 2, `${label}\n${output}`)
      assert.match(output, reason, label)
      assertNothingWritten(directory, label)
    }
  })

  it('refuse une valeur invalide ou absente en donnant les valeurs admises, sans rien écrire [FEAT-147 AC-10]', () => {
    const directory = makeSlicedRepository()
    for (const values of [['Light', 'textes seuls'], ['minimale'], []]) {
      const label = JSON.stringify(values)
      const { status, output } = atelierRun(directory, 'set-supervision', ...values)
      assert.notEqual(status, 0, `${label}\n${output}`)
      for (const level of ['full', 'light', 'minimal']) assert.match(output, new RegExp(`\\b${level}\\b`), label)
      assertNothingWritten(directory, label)
    }
  })

  it('avec le niveau déjà en vigueur, le dit et n’écrit rien [FEAT-147 AC-10]', () => {
    const directory = makeSlicedRepository({ header: { slice_supervision: 'light' } })
    const output = atelierOk(directory, 'set-supervision', 'light', 'textes seuls')
    assert.match(output, /déjà/)
    assert.match(output, /\blight\b/)
    assertNothingWritten(directory, 'niveau déjà en vigueur')
  })
})

describe('atelier set-supervision on an unreadable level and at the review of the work item', () => {
  it('remplace un niveau en vigueur invalide, et l’entrée cite l’ancienne valeur telle quelle [FEAT-147 AC-10]', () => {
    const directory = makeSlicedRepository({ header: { slice_supervision: 'Complète' } })
    atelierOk(directory, 'set-supervision', 'light')
    assert.equal(levelOf(directory), 'light')
    assert.equal(workItemStatus(directory).supervisionProblem, null)
    assert.match(entriesOf(directory).join('\n'), /Complète.*\blight\b/)
  })

  it('pendant la revue du chantier, change le niveau de cette revue, et l’entrée la nomme [FEAT-147 AC-10]', () => {
    const directory = makeSlicedRepository({ header: { slice: 'work-item', last_slice: '3' } })
    atelierOk(directory, 'set-supervision', 'minimal', 'textes seuls')
    const { slice, supervision } = workItemStatus(directory)
    assert.deepEqual({ slice, supervision }, { slice: 'work-item', supervision: 'minimal' })
    const [entry = '', ...others] = entriesOf(directory)
    assert.deepEqual(others, [])
    assert.match(entry, /revue du chantier/)
    assert.match(entry, /\bfull\b.*\bminimal\b/)
    assert.doesNotMatch(entry, /tranche/)
  })

  it('les messages qui renvoient à une commande de conduite donnent sa raison comme facultative [FEAT-147 AC-10]', () => {
    const directory = makeSlicedRepository({ plan: planOf([1]), header: { slice_tdd: 'no', slice_supervision: 'Light' } })
    commitFiles(directory, { [`docs/work-items/${ID}-x/spec.md`]: `${specFileText(directory, ID)}\n- AC-1 : un.\n` }, 'docs: spec')
    const gaps = atelierOk(directory, 'check-plan')
    assert.ok(gaps.includes('atelier set-tdd yes [raison]'), gaps)
    assert.ok(gaps.includes('atelier set-supervision full [raison]'), gaps)
    const { supervisionProblem } = workItemStatus(directory)
    assert.ok(supervisionProblem.includes('atelier set-supervision <niveau> [raison]'), supervisionProblem)
  })
})
