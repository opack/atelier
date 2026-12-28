import assert from 'node:assert/strict'
import { rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, commit, commitFiles, epicPlan, git, headOf, makeRepository, planOf, pointTo, reviewTextOf, specData, specFileText, tracedSlice, workItemDirectoryOf, writeReview, writeWorkItem } from './helpers.mjs'
import { planNotAccepted } from './helpers.mjs'

// `atelier set-reviewed` requires, in review.md, a `## Revue …` section whose title carries the scope
// under review: `tranche N` for slice N, `chantier` for the review of the whole work item and for a
// work item with a single slice, `ensemble` for the overall review of an EPIC with an integration
// branch. A `## Revue …` title without a well-formed scope is refused, whatever the scope under
// review; the other level-2 titles are ignored. No bypass (FEAT-109).

const EXPECTED_FORM = /## Revue N : <portée> : <date>/

// Asserts that `output` cites the title `## <title>` besides the expected form, which already holds
// `## Revue`.
function assertCites(output, title) {
  assert.ok(output.replaceAll('## Revue N : <portée> : <date>', '').includes(`## ${title}`), `le message cite le titre « ## ${title} »\n${output}`)
}

// Writes (uncommitted) a review.md whose sections have the given titles, each reviewing HEAD.
function writeTitles(directory, id, titles) {
  const head = headOf(directory)
  writeFileSync(join(workItemDirectoryOf(directory, id), 'review.md'), reviewTextOf(titles.map((title) => ({ title, commit: head }))))
}

// Asserts that `atelier set-reviewed` is refused with code 2, the spec of `id` left as it was, and
// returns the message.
function assertRefused(directory, label, id = 'FEAT-20') {
  const before = specFileText(directory, id)
  const { status, output } = atelierRun(directory, 'set-reviewed')
  assert.equal(status, 2, `${label} : code 2 attendu\n${output}`)
  assert.equal(specFileText(directory, id), before, `${label} : spec inchangée`)
  return output
}

// Asserts a refusal that names the reviewer to run (`reviewer`, not `test-reviewer`) and its skill.
function assertSectionMissing(directory, label, id = 'FEAT-20') {
  const output = assertRefused(directory, label, id)
  assert.match(output, /(?<![-\w])reviewer\b/, `${label} : le message nomme reviewer\n${output}`)
  assert.match(output, /\/atelier:review\b/, `${label} : le message nomme /atelier:review\n${output}`)
}

// Asserts that `atelier set-reviewed` records the review.
function assertRecorded(directory, label) {
  const { status, output } = atelierRun(directory, 'set-reviewed')
  assert.equal(status, 0, `${label} : revue enregistrée attendue\n${output}`)
}

// EPIC-1, signed, with an integration branch, its children all closed: in its overall review, with
// code committed on the integration branch.
function epicInOverallReview() {
  const directory = makeRepository('main')
  git(directory, 'switch', '-q', '-c', 'epic/EPIC-1-x')
  writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' }, files: epicPlan })
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): [EPIC-1] plan')
  pointTo(directory, 'EPIC-1')
  commitFiles(directory, { 'src/merged.mjs': 'export const merged = 1\n' }, 'feat(merged): [EPIC-1] merged lots')
  return directory
}

describe('atelier set-reviewed : section de revue exigée pour la portée en cours', () => {
  it('refuse sans review.md, avec un review.md vide ou sans section de revue, en nommant reviewer et /atelier:review [FEAT-109 AC-11]', () => {
    const absent = tracedSlice({ slice: 2 }).directory
    rmSync(join(workItemDirectoryOf(absent, 'FEAT-20'), 'review.md'), { force: true })
    assertSectionMissing(absent, 'review.md absent')
    assert.equal(specData(absent, 'FEAT-20').slice, '2', 'toujours en tranche 2')

    const empty = tracedSlice({ slice: 2 }).directory
    writeFileSync(join(workItemDirectoryOf(empty, 'FEAT-20'), 'review.md'), '')
    assertSectionMissing(empty, 'review.md vide')

    const headerOnly = tracedSlice({ slice: 2 }).directory
    writeFileSync(join(workItemDirectoryOf(headerOnly, 'FEAT-20'), 'review.md'), '# Revue : FEAT-20 Essai\n\n<!-- consigne -->\n')
    assertSectionMissing(headerOnly, 'review.md sans section')

    const otherTitles = tracedSlice({ slice: 2 }).directory
    writeTitles(otherTitles, 'FEAT-20', ['Notes de relecture', 'Synthèse'])
    assertSectionMissing(otherTitles, 'review.md sans titre « Revue »')
  })

  it('refuse sans section la revue d’un chantier à tranche unique, sans écrire reviewed_commit [FEAT-109 AC-11]', () => {
    for (const plan of [null, planOf([1])]) {
      const directory = tracedSlice({ slice: 1, plan }).directory
      assertSectionMissing(directory, `tranche unique, plan ${plan === null ? 'absent' : 'à une tranche'}`)
      assert.ok(!specData(directory, 'FEAT-20').reviewed_commit, 'reviewed_commit non écrit')
    }
  })

  it('refuse sans section la revue du chantier, sans écrire reviewed_commit [FEAT-109 AC-11]', () => {
    const directory = tracedSlice({ slice: 'work-item', extra: { last_slice: '3' } }).directory
    assertSectionMissing(directory, 'revue du chantier')
    assert.ok(!specData(directory, 'FEAT-20').reviewed_commit, 'reviewed_commit non écrit')
  })

  it('refuse sans section la revue d’ensemble d’un EPIC à branche d’intégration [FEAT-109 AC-11]', () => {
    const directory = epicInOverallReview()
    rmSync(join(workItemDirectoryOf(directory, 'EPIC-1'), 'review.md'), { force: true })
    assertSectionMissing(directory, 'revue d’ensemble', 'EPIC-1')
    assert.ok(!specData(directory, 'EPIC-1').reviewed_commit, 'reviewed_commit non écrit')
  })

  it('refuse d’abord des tests non figés, avant de réclamer la section de revue [FEAT-109 AC-11]', () => {
    const directory = tracedSlice({ slice: 2, extra: { tests_commit: '' } }).directory
    const output = assertRefused(directory, 'tests non figés')
    assert.match(output, /pas figés/, output)
    assert.doesNotMatch(output, /\/atelier:review\b/, output)
  })

  it('refuse sans section la revue d’une tranche hors TDD, chantier sans TDD ou tranche « TDD : non » [FEAT-109 AC-11]', () => {
    const withoutTdd = tracedSlice({ slice: 2, tdd: 'no' }).directory
    assertSectionMissing(withoutTdd, 'chantier sans TDD')
    const noTddSlice = tracedSlice({ slice: 2, extra: { slice_tdd: 'no', tests_commit: '' } }).directory
    assertSectionMissing(noTddSlice, 'tranche « TDD : non »')
  })

  it('refuse d’abord des tests changés depuis leur gel, avant de réclamer la section de revue [FEAT-109 AC-11]', () => {
    const directory = tracedSlice({ slice: 2 }).directory
    commitFiles(directory, { 'test/now.test.mjs': 'changé\n' }, 'test: change')
    const output = assertRefused(directory, 'tests changés')
    assert.match(output, /ont changé/, output)
    assert.doesNotMatch(output, /\/atelier:review\b/, output)
  })

  it('enregistre la revue d’une tranche une fois sa section écrite [FEAT-109 AC-11]', () => {
    const directory = tracedSlice({ slice: 2 }).directory
    assertSectionMissing(directory, 'avant la section')
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    assertRecorded(directory, 'section « tranche 2 »')
    assert.equal(specData(directory, 'FEAT-20').slice, '3')
  })
})

describe('atelier set-reviewed : les sections des autres portées ne comptent pas', () => {
  it('pendant une tranche, ne compte ni les autres tranches ni « chantier » [FEAT-109 AC-12]', () => {
    const directory = tracedSlice({ slice: 2 }).directory
    writeReview(directory, 'FEAT-20', ['tranche 1', 'tranche 3', 'chantier', 'ensemble'])
    assertSectionMissing(directory, 'autres portées')
    assert.equal(specData(directory, 'FEAT-20').slice, '2', 'toujours en tranche 2')
  })

  it('ne prend pas « tranche 12 » ni « tranche 22 » pour la tranche 2 [FEAT-109 AC-12]', () => {
    const directory = tracedSlice({ slice: 2 }).directory
    writeReview(directory, 'FEAT-20', ['tranche 12', 'tranche 22'])
    assertSectionMissing(directory, 'numéro voisin')
  })

  it('pendant la revue du chantier, ne compte pas les sections des tranches [FEAT-109 AC-12]', () => {
    const directory = tracedSlice({ slice: 'work-item', extra: { last_slice: '3' } }).directory
    writeReview(directory, 'FEAT-20', ['tranche 1', 'tranche 2', 'tranche 3'])
    assertSectionMissing(directory, 'revue du chantier')
    assert.ok(!specData(directory, 'FEAT-20').reviewed_commit, 'reviewed_commit non écrit')
  })

  it('dans un chantier à tranche unique, ne compte pas une section « tranche 1 » [FEAT-109 AC-12]', () => {
    const directory = tracedSlice({ slice: 1, plan: null }).directory
    writeReview(directory, 'FEAT-20', ['tranche 1'])
    assertSectionMissing(directory, 'tranche unique')
  })

  it('pendant la revue d’ensemble d’un EPIC, ne compte pas une section « chantier » [FEAT-109 AC-12]', () => {
    const directory = epicInOverallReview()
    writeReview(directory, 'EPIC-1', ['chantier'])
    assertSectionMissing(directory, 'revue d’ensemble', 'EPIC-1')
  })

  it('hors revue d’ensemble d’un EPIC, ne compte pas une section « ensemble » [FEAT-109 AC-12]', () => {
    const single = tracedSlice({ slice: 1, plan: null }).directory
    writeReview(single, 'FEAT-20', ['ensemble'])
    assertSectionMissing(single, 'tranche unique')
    const whole = tracedSlice({ slice: 'work-item', extra: { last_slice: '3' } }).directory
    writeReview(whole, 'FEAT-20', ['ensemble'])
    assertSectionMissing(whole, 'revue du chantier')
  })

  it('compte la section de la portée en cours parmi celles des autres portées [FEAT-109 AC-12]', () => {
    const directory = tracedSlice({ slice: 2 }).directory
    writeReview(directory, 'FEAT-20', ['tranche 1', 'tranche 2', 'chantier'])
    assertRecorded(directory, 'portée en cours présente')
    assert.equal(specData(directory, 'FEAT-20').slice, '3')
  })
})

describe('atelier set-reviewed : portées « chantier » et « ensemble »', () => {
  it('compte une section « chantier » dans un chantier à tranche unique et écrit reviewed_commit [FEAT-109 AC-13]', () => {
    for (const plan of [null, planOf([1])]) {
      const directory = tracedSlice({ slice: 1, plan }).directory
      writeReview(directory, 'FEAT-20', ['chantier'])
      const head = headOf(directory)
      assertRecorded(directory, `tranche unique, plan ${plan === null ? 'absent' : 'à une tranche'}`)
      assert.equal(specData(directory, 'FEAT-20').reviewed_commit, head)
    }
  })

  it('compte une section « ensemble » dans la revue d’ensemble d’un EPIC à branche d’intégration [FEAT-109 AC-13]', () => {
    const directory = epicInOverallReview()
    writeReview(directory, 'EPIC-1', ['ensemble'])
    const head = headOf(directory)
    assertRecorded(directory, 'revue d’ensemble')
    assert.equal(specData(directory, 'EPIC-1').reviewed_commit, head)
  })
})

describe('atelier set-reviewed : plan accepté exigé', () => {
  it('refuse une revue prête tant que le plan n’est pas accepté, en renvoyant à /atelier:plan, sans rien écrire [FEAT-147 AC-1]', () => {
    for (const [scope, slice, plan] of [['tranche 2', 2, planOf([1, 2, 3])], ['chantier', 1, planOf([1])], ['chantier', 1, null]]) {
      const { directory } = tracedSlice({ slice, plan, tdd: 'no', extra: planNotAccepted })
      writeReview(directory, 'FEAT-20', [scope])
      assert.match(assertRefused(directory, scope), /\/atelier:plan\b/, scope)
    }
    const epic = epicInOverallReview()
    commitFiles(epic, { 'docs/work-items/EPIC-1-x/plan.md': null }, 'docs(work-items): [EPIC-1] remove the plan')
    writeReview(epic, 'EPIC-1', ['ensemble'])
    assert.match(assertRefused(epic, 'EPIC sans plan.md', 'EPIC-1'), /\/atelier:plan\b/)
  })
})

describe('atelier set-reviewed : titres de revue mal formés', () => {
  const malformed = [
    'Revue',
    'Revue 1 : 2026-12-10',
    'Revue : 2026-12-10',
    'Revue 2 : tranche : 2026-12-10',
    'Revue 1 : tranche deux : 2026-12-10',
    'Revue 1 : lot 2 : 2026-12-10',
  ]

  for (const title of malformed) {
    it(`refuse le titre « ## ${title} » en le citant avec la forme attendue, même à côté d’une section valide [FEAT-109 AC-14]`, () => {
      const directory = tracedSlice({ slice: 2 }).directory
      writeTitles(directory, 'FEAT-20', ['Revue 1 : tranche 2 : 2026-12-10', title])
      const output = assertRefused(directory, title)
      assertCites(output, title)
      assert.match(output, EXPECTED_FORM, `le message donne la forme attendue\n${output}`)
      assert.equal(specData(directory, 'FEAT-20').slice, '2', 'toujours en tranche 2')
    })
  }

  it('refuse un titre mal formé quelle que soit la portée en cours [FEAT-109 AC-14]', () => {
    const single = tracedSlice({ slice: 1, plan: null }).directory
    writeTitles(single, 'FEAT-20', ['Revue 1 : chantier : 2026-12-10', 'Revue 1 : 2026-12-09'])
    const singleOutput = assertRefused(single, 'tranche unique')
    assert.match(singleOutput, EXPECTED_FORM)
    assertCites(singleOutput, 'Revue 1 : 2026-12-09')

    const whole = tracedSlice({ slice: 'work-item', extra: { last_slice: '3' } }).directory
    writeTitles(whole, 'FEAT-20', ['Revue 1 : tranche 3 : 2026-12-09', 'Revue 1 : chantier : 2026-12-10', 'Revue 2 : 2026-12-10'])
    const wholeOutput = assertRefused(whole, 'revue du chantier')
    assert.match(wholeOutput, EXPECTED_FORM)
    assertCites(wholeOutput, 'Revue 2 : 2026-12-10')

    const epic = epicInOverallReview()
    writeTitles(epic, 'EPIC-1', ['Revue 1 : ensemble : 2026-12-10', 'Revue : 2026-12-10'])
    const epicOutput = assertRefused(epic, 'revue d’ensemble', 'EPIC-1')
    assert.match(epicOutput, EXPECTED_FORM)
    assertCites(epicOutput, 'Revue : 2026-12-10')
  })

  it('ignore les autres titres de niveau 2 et lit un titre sans numéro ni date [FEAT-109 AC-14]', () => {
    const directory = tracedSlice({ slice: 2 }).directory
    writeTitles(directory, 'FEAT-20', ['Notes de relecture', 'Revue : tranche 2', 'Synthèse'])
    assertRecorded(directory, 'autres titres ignorés')
    assert.equal(specData(directory, 'FEAT-20').slice, '3')
  })
})

describe('atelier set-reviewed : débrayage sans effet sur la section de revue', () => {
  it('refuse de même sous débrayage actif, puis enregistre la revue une fois la section écrite [FEAT-109 AC-16]', () => {
    const directory = tracedSlice({ slice: 2 }).directory
    atelierOk(directory, 'bypass', 'on', 'urgence de production')
    assertSectionMissing(directory, 'débrayage actif, sans section')
    writeTitles(directory, 'FEAT-20', ['Revue 1 : 2026-12-10'])
    assert.match(assertRefused(directory, 'débrayage actif, titre mal formé'), EXPECTED_FORM)
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    assertRecorded(directory, 'débrayage actif, section écrite')
    assert.equal(specData(directory, 'FEAT-20').slice, '3')
  })
})

// ---------- Slice 7: review.md text hidden by an unclosed block (OD4), choices of the build (OD5) ----------

// Writes (uncommitted) the review.md of FEAT-20: a valid section « tranche 2 » reviewing HEAD, with
// `before` inserted before its title and `after` appended at the end.
function writeAroundSection(directory, before = '', after = '') {
  const text = reviewTextOf([{ title: 'Revue 1 : tranche 2 : 2026-12-10', commit: headOf(directory) }])
  writeFileSync(join(workItemDirectoryOf(directory, 'FEAT-20'), 'review.md'), text.replace('## Revue 1', `${before}## Revue 1`) + after)
}

describe('atelier set-reviewed : review.md masqué par un commentaire ou un bloc de code non refermé', () => {
  const unclosed = [
    ['commentaire HTML ouvert avant la section', '<!-- brouillon\n\n', '', /commentaire HTML non refermé/],
    ['bloc de code ouvert avant la section', '```\n\n', '', /bloc de code non refermé/],
    ['commentaire HTML ouvert après la section', '', '\n<!-- suite\n| RB9 | a.mjs | |\n', /commentaire HTML non refermé/],
    ['bloc de code ouvert après la section', '', '\n~~~\n| RB9 | a.mjs | |\n', /bloc de code non refermé/],
  ]

  for (const [label, before, after, expected] of unclosed) {
    it(`refuse un ${label} en le nommant, sans renvoyer vers reviewer [FEAT-109 AC-11]`, () => {
      const directory = tracedSlice({ slice: 2 }).directory
      writeAroundSection(directory, before, after)
      const output = assertRefused(directory, label)
      assert.match(output, expected, output)
      assert.match(output, /review\.md/, output)
      assert.doesNotMatch(output, /\/atelier:review\b/, output)
      assert.equal(specData(directory, 'FEAT-20').slice, '2', 'toujours en tranche 2')
    })
  }

  it('enregistre la revue quand le commentaire et le bloc de code sont refermés [FEAT-109 AC-11]', () => {
    const directory = tracedSlice({ slice: 2 }).directory
    writeAroundSection(directory, '<!-- note\nfermée -->\n\n```\ncode\n```\n\n')
    assertRecorded(directory, 'blocs refermés')
  })
})

describe('atelier set-reviewed : titres dans un commentaire ou un bloc de code, et formes lues', () => {
  it('ne compte pas une section dont le titre est dans un commentaire HTML ou un bloc de code [FEAT-109 AC-11]', () => {
    for (const [open, close] of [['<!--', '-->'], ['```', '```'], ['~~~', '~~~']]) {
      const directory = tracedSlice({ slice: 2 }).directory
      writeFileSync(join(workItemDirectoryOf(directory, 'FEAT-20'), 'review.md'), `# Revue : FEAT-20 Essai\n\n${open}\n## Revue 1 : tranche 2 : 2026-12-10\n- Commit revu : ${headOf(directory)}\n${close}\n`)
      assertSectionMissing(directory, `titre dans ${open}`)
    }
  })

  it('ignore un titre mal formé dans un commentaire HTML ou un bloc de code [FEAT-109 AC-14]', () => {
    const directory = tracedSlice({ slice: 2 }).directory
    writeAroundSection(directory, '<!--\n## Revue 1 : 2026-12-09\n-->\n\n```\n## Revue de code\n```\n\n')
    assertRecorded(directory, 'titres mal formés masqués')
  })

  it('ignore « ## Revues … » et « ## revue … », qui ne comptent pas comme section [FEAT-109 AC-14]', () => {
    const alone = tracedSlice({ slice: 2 }).directory
    writeTitles(alone, 'FEAT-20', ['Revues 1 : tranche 2 : 2026-12-10', 'revue 1 : tranche 2 : 2026-12-10'])
    assertSectionMissing(alone, 'titres ignorés seuls')

    const beside = tracedSlice({ slice: 2 }).directory
    writeTitles(beside, 'FEAT-20', ['Revues de la tranche', 'revue 1 : 2026-12-10', 'Revue 1 : tranche 2 : 2026-12-10'])
    assertRecorded(beside, 'titres ignorés à côté d’une section valide')
  })

  const malformed = [
    'Revue de code',
    'Revue 1 : tranche 2 : 2026-13-01',
    'Revue 1 : tranche 2 : 2026-02-30',
    'Revue 1 : tranche 2 : 10/12/2026',
    'Revue 1 : tranche 2 : 2026-12-10 bis',
    'Revue 0 : tranche 2 : 2026-12-10',
    'Revue 1 : tranche 0 : 2026-12-10',
    'Revue 1 : Tranche 2 : 2026-12-10',
  ]

  for (const title of malformed) {
    it(`refuse le titre « ## ${title} » en le citant avec la forme attendue [FEAT-109 AC-14]`, () => {
      const directory = tracedSlice({ slice: 2 }).directory
      writeTitles(directory, 'FEAT-20', ['Revue 1 : tranche 2 : 2026-12-10', title])
      const output = assertRefused(directory, title)
      assertCites(output, title)
      assert.match(output, EXPECTED_FORM, output)
    })
  }

  for (const title of ['Revue 2: tranche 2 :2026-12-10', 'Revue : tranche 2 : 2026-12-10', 'Revue 3 :  tranche  2', 'Revue 1 : tranche 2 : 2024-02-29']) {
    it(`compte le titre « ## ${title} » pour la tranche 2 [FEAT-109 AC-14]`, () => {
      const directory = tracedSlice({ slice: 2 }).directory
      writeTitles(directory, 'FEAT-20', [title])
      assertRecorded(directory, title)
      assert.equal(specData(directory, 'FEAT-20').slice, '3')
    })
  }
})
