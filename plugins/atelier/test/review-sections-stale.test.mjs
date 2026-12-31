import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, commit, commitFiles, epicPlan, git, headOf, pointTo, reviewTextOf, specData, specFileText, tracedSlice, workItemDirectoryOf, makeRepository, writeReview, writeWorkItem } from './helpers.mjs'

// Once the review of the whole work item is recorded (`reviewed_commit`), code committed afterwards
// is not recorded again without a new pass of the reviewer: `atelier set-reviewed` only counts a
// section of the scope under review whose reviewed commit (`- Commit revu :`) comes after the
// recorded `reviewed_commit`. The commit to write in the section is given by the CLI (`head` of
// `atelier status --json`), never drawn from git by the skill (FEAT-109).

// The review of the whole work item recorded at R (sliced work item after its last slice, or work
// item with a single slice), then the spec and review.md committed with code written after the review.
function staleWholeReview(kind) {
  const { directory, base } = kind === 'sliced'
    ? tracedSlice({ slice: 'work-item', extra: { last_slice: '3' } })
    : tracedSlice({ slice: 1, plan: null })
  writeReview(directory, 'FEAT-20', ['chantier'])
  atelierOk(directory, 'set-reviewed')
  const reviewed = specData(directory, 'FEAT-20').reviewed_commit
  assert.equal(reviewed, headOf(directory), 'précondition : revue du chantier enregistrée')
  commitFiles(directory, { 'src/later.mjs': 'export const later = 1\n' }, 'feat: later')
  return { directory, base, reviewed }
}

// Writes (uncommitted) a review.md holding the first review of the work item (at `reviewed`) and
// a second « chantier » section whose reviewed commit is `commit` (no `- Commit revu :` line when null).
function writeSecondReview(directory, reviewed, commit) {
  let text = reviewTextOf([
    { title: 'Revue 1 : chantier : 2026-12-10', commit: reviewed },
    { title: 'Revue 2 : chantier : 2026-12-11', commit: commit ?? 'SANS-COMMIT' },
  ])
  if (commit === null) {
    text = text.replace('- Commit revu : SANS-COMMIT\n', '')
  }
  writeFileSync(join(workItemDirectoryOf(directory, 'FEAT-20'), 'review.md'), text)
}

// Asserts that `atelier set-reviewed` is refused with code 2, naming the reviewer to run and its
// skill, citing the recorded reviewed_commit (abbreviated) and `atelier status --json`, which gives
// the commit to write, the spec (and its reviewed_commit) left as it was.
function assertNewPassRequired(directory, label, reviewed, id = 'FEAT-20') {
  const before = specFileText(directory, id)
  const { status, output } = atelierRun(directory, 'set-reviewed')
  assert.equal(status, 2, `${label} : code 2 attendu\n${output}`)
  assert.match(output, /(?<![-\w])reviewer\b/, `${label} : le message nomme reviewer\n${output}`)
  assert.match(output, /\/atelier:review\b/, `${label} : le message nomme /atelier:review\n${output}`)
  assert.ok(output.includes(reviewed.slice(0, 7)), `${label} : le message cite le reviewed_commit\n${output}`)
  assert.match(output, /atelier status --json/, `${label} : le message nomme atelier status --json\n${output}`)
  assert.equal(specFileText(directory, id), before, `${label} : spec inchangée`)
}

// Asserts that `atelier set-reviewed` records the review at HEAD.
function assertRecordedAtHead(directory, label, id = 'FEAT-20') {
  const { status, output } = atelierRun(directory, 'set-reviewed')
  assert.equal(status, 0, `${label} : revue enregistrée attendue\n${output}`)
  assert.equal(specData(directory, id).reviewed_commit, headOf(directory), `${label} : reviewed_commit au HEAD`)
}

// EPIC-1, signed, with an integration branch, its children all closed: its overall review recorded
// at R, then the spec and review.md committed with code merged afterwards on the integration branch.
function staleOverallReview() {
  const directory = makeRepository('main')
  git(directory, 'switch', '-q', '-c', 'epic/EPIC-1-x')
  writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' }, files: epicPlan })
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): [EPIC-1] plan')
  pointTo(directory, 'EPIC-1')
  commitFiles(directory, { 'src/merged.mjs': 'export const merged = 1\n' }, 'feat(merged): [EPIC-1] merged lots')
  writeReview(directory, 'EPIC-1', ['ensemble'])
  atelierOk(directory, 'set-reviewed')
  const reviewed = specData(directory, 'EPIC-1').reviewed_commit
  assert.equal(reviewed, headOf(directory), 'précondition : revue d’ensemble enregistrée')
  commitFiles(directory, { 'src/later.mjs': 'export const later = 1\n' }, 'feat(later): [EPIC-1] later lot')
  return { directory, reviewed }
}

const KINDS = [['sliced', 'revue du chantier'], ['single', 'chantier à tranche unique']]

describe('atelier set-reviewed : revue du chantier périmée', () => {
  for (const [kind, label] of KINDS) {
    it(`${label} : refuse sans nouvelle section, en nommant reviewer et /atelier:review [FEAT-109 AC-22]`, () => {
      const { directory, reviewed } = staleWholeReview(kind)
      assertNewPassRequired(directory, label, reviewed)
    })

    it(`${label} : enregistre la revue avec une nouvelle section « chantier » au HEAD [FEAT-109 AC-22]`, () => {
      const { directory, reviewed } = staleWholeReview(kind)
      writeSecondReview(directory, reviewed, headOf(directory))
      assertRecordedAtHead(directory, label)
    })
  }

  it('ne compte pas une nouvelle section dont le commit revu est le reviewed_commit enregistré [FEAT-109 AC-22]', () => {
    const { directory, reviewed } = staleWholeReview('sliced')
    writeSecondReview(directory, reviewed, reviewed)
    assertNewPassRequired(directory, 'commit égal au reviewed_commit', reviewed)
    writeSecondReview(directory, reviewed, reviewed.slice(0, 7))
    assertNewPassRequired(directory, 'commit égal au reviewed_commit, abrégé', reviewed)
  })

  it('ne compte pas une section dont le commit revu est introuvable ou absent [FEAT-109 AC-22]', () => {
    const { directory, reviewed } = staleWholeReview('sliced')
    for (const [commit, label] of [['f'.repeat(40), 'hash complet inconnu'], ['abc1234', 'hash abrégé inconnu'], ['HEAD', 'pas un hash'], [git(directory, 'rev-parse', '--abbrev-ref', 'HEAD').trim(), 'nom de la branche courante'], [null, 'ligne « Commit revu » absente']]) {
      writeSecondReview(directory, reviewed, commit)
      assertNewPassRequired(directory, label, reviewed)
    }
  })

  it('ne compte pas une section dont le commit revu précède le reviewed_commit ou n’en descend pas [FEAT-109 AC-22]', () => {
    const { directory, base, reviewed } = staleWholeReview('sliced')
    git(directory, 'switch', '-q', '-c', 'side', base)
    commitFiles(directory, { 'src/side.mjs': 'export const side = 1\n' }, 'feat: side')
    const side = headOf(directory)
    git(directory, 'switch', '-q', '-')

    writeSecondReview(directory, reviewed, base)
    assertNewPassRequired(directory, 'commit antérieur', reviewed)
    writeSecondReview(directory, reviewed, side)
    assertNewPassRequired(directory, 'commit d’une autre branche', reviewed)
  })

  it('compte une section dont le commit revu, abrégé, est postérieur au reviewed_commit [FEAT-109 AC-22]', () => {
    const { directory, reviewed } = staleWholeReview('sliced')
    writeSecondReview(directory, reviewed, git(directory, 'rev-parse', '--short', 'HEAD').trim())
    assertRecordedAtHead(directory, 'hash abrégé')
  })

  it('compte une section dont le commit revu est postérieur au reviewed_commit sans être le HEAD [FEAT-109 AC-22]', () => {
    const { directory, reviewed } = staleWholeReview('sliced')
    const between = headOf(directory)
    commitFiles(directory, { 'src/latest.mjs': 'export const latest = 1\n' }, 'feat: latest')
    writeSecondReview(directory, reviewed, between)
    assertRecordedAtHead(directory, 'commit intermédiaire')
  })

  it('ne compte que les sections de la portée en cours, même postérieures [FEAT-109 AC-22]', () => {
    const { directory, reviewed } = staleWholeReview('sliced')
    const head = headOf(directory)
    writeReview(directory, 'FEAT-20', ['tranche 3', 'chantier', 'ensemble'], [head, reviewed, head])
    assertNewPassRequired(directory, 'sections postérieures d’autres portées', reviewed)
  })

  it('après un rebase, ne compte pas la section au reviewed_commit disparu et compte une section au nouveau HEAD [FEAT-109 AC-22]', () => {
    const { directory } = tracedSlice({ slice: 1, plan: null })
    writeReview(directory, 'FEAT-20', ['chantier'])
    atelierOk(directory, 'set-reviewed')
    const reviewed = specData(directory, 'FEAT-20').reviewed_commit
    const reviewPath = join(workItemDirectoryOf(directory, 'FEAT-20'), 'review.md')
    const spec = specFileText(directory, 'FEAT-20')
    const review = readFileSync(reviewPath, 'utf8')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    writeFileSync(join(workItemDirectoryOf(directory, 'FEAT-20'), 'spec.md'), spec)
    writeFileSync(reviewPath, review)
    commitFiles(directory, { 'src/now.mjs': 'export const now = 2\n' }, 'feat: now, rebased')
    assert.throws(() => git(directory, 'merge-base', '--is-ancestor', reviewed, 'HEAD'), 'précondition : reviewed_commit hors de l’historique')
    writeSecondReview(directory, reviewed, reviewed)
    assertNewPassRequired(directory, 'section au reviewed_commit disparu', reviewed)
    writeSecondReview(directory, reviewed, headOf(directory))
    assertRecordedAtHead(directory, 'section au nouveau HEAD')
  })

  it('sans revue du chantier enregistrée, ne contrôle pas le commit revu de la section [FEAT-109 AC-22]', () => {
    const { directory } = tracedSlice({ slice: 'work-item', extra: { last_slice: '3' } })
    writeReview(directory, 'FEAT-20', ['chantier'], ['abc1234'])
    assertRecordedAtHead(directory, 'première revue du chantier')
  })
})

describe('atelier set-reviewed : revue d’ensemble d’un EPIC périmée', () => {
  it('refuse sans nouvelle section « ensemble » postérieure, enregistre avec elle [FEAT-109 AC-22]', () => {
    const { directory, reviewed } = staleOverallReview()
    assertNewPassRequired(directory, 'revue d’ensemble', reviewed, 'EPIC-1')
    writeReview(directory, 'EPIC-1', ['ensemble', 'chantier'], [reviewed, headOf(directory)])
    assertNewPassRequired(directory, 'section « chantier » postérieure', reviewed, 'EPIC-1')
    writeReview(directory, 'EPIC-1', ['ensemble', 'ensemble'], [reviewed, headOf(directory)])
    assertRecordedAtHead(directory, 'section « ensemble » postérieure', 'EPIC-1')
  })
})

describe('atelier status --json : le commit à écrire dans une section de revue', () => {
  it('donne head, le hash complet du HEAD du projet [FEAT-109 AC-22]', () => {
    const { directory } = staleWholeReview('sliced')
    const status = JSON.parse(atelierOk(directory, 'status', '--json'))
    assert.equal(status.head, headOf(directory))
    assert.match(status.head, /^[0-9a-f]{40}$/)
  })

  it('donne head pendant une tranche et avant la première revue du chantier [FEAT-109 AC-22]', () => {
    for (const [options, label] of [[{ slice: 2 }, 'tranche 2'], [{ slice: 'work-item', extra: { last_slice: '3' } }, 'revue du chantier'], [{ slice: 1, plan: null }, 'tranche unique']]) {
      const { directory } = tracedSlice(options)
      const status = JSON.parse(atelierOk(directory, 'status', '--json'))
      assert.equal(status.head, headOf(directory), label)
    }
  })
})
