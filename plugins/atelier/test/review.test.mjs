import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { reviewCodeFiles, reviewProblems, reviewState, setReviewedRefusal } from '../lib/review.mjs'
import { DEFAULT_CONFIG } from '../lib/common.mjs'
import { amendmentsDiffer } from '../lib/spec.mjs'
import { signedWorkItem, draftWorkItem, implementingWorkItem, signedTec, git, atelier, atelierRun, specData, planOf, threeSlices, makeSlicedRepository, commitFiles, headOf, commitSpec, setHeader, specFileText, atelierOk, atSliceTwo, implementedSlice, tracedSlice, writeReview } from './helpers.mjs'
import { reviewTextOf } from './helpers.mjs'

describe('review state', () => {
  const current = { reviewedCommit: 'a'.repeat(40), found: true, isAncestor: true, codeFilesSince: [], amendmentsChanged: false }

  it('is none without a reviewed commit, current when nothing changed since', () => {
    assert.equal(reviewState({ reviewedCommit: null }), 'none')
    assert.equal(reviewState(current), 'current')
    assert.deepEqual(reviewProblems(current), [])
  })

  it('is stale after code, a rebase, a lost commit, an amendment or a git error', () => {
    const cases = {
      code: [{ codeFilesSince: ['src/a.ts'] }, /src\/a\.ts/],
      'not an ancestor': [{ isAncestor: false }, /ancêtre/],
      'commit not found': [{ found: false, isAncestor: undefined }, /introuvable/],
      amendment: [{ amendmentsChanged: true }, /amendée/],
      'git error': [{ gitError: 'fatal: bad object' }, /bad object/],
    }
    for (const [name, [overrides, message]] of Object.entries(cases)) {
      const facts = { ...current, ...overrides }
      assert.equal(reviewState(facts), 'stale', name)
      assert.match(reviewProblems(facts).join('\n'), message, name)
    }
  })

  it('counts tests and .claude as code, but not documentation, chantier documents or atelier state', () => {
    const files = ['src/a.ts', 'src/a.test.ts', '.claude/atelier.json', '.claude/settings.json', 'docs/notes.md', 'README.md', 'docs/work-items/TEC-3-x/spec.md', '.atelier/gate.json']
    assert.deepEqual(reviewCodeFiles(files, DEFAULT_CONFIG), ['src/a.ts', 'src/a.test.ts', '.claude/atelier.json', '.claude/settings.json'])
    assert.deepEqual(reviewCodeFiles(['.CLAUDE/atelier.json', 'DOCS/x.md'], { ...DEFAULT_CONFIG, ignoreCase: true }), ['.CLAUDE/atelier.json'])
    // OD1 of TEC-39: the declared work item folder is not code, even out of docs/.
    assert.deepEqual(reviewCodeFiles(['suivi/items/FEAT-1-x/spec.md', 'src/a.ts'], { ...DEFAULT_CONFIG, workItemsDir: 'suivi/items' }), ['src/a.ts'])
  })

  it('keeps .claude as code even when a free path pattern covers it', () => {
    const config = { ...DEFAULT_CONFIG, freePaths: [...DEFAULT_CONFIG.freePaths, '**/*.json', '**/*.md'] }
    assert.deepEqual(reviewCodeFiles(['.claude/settings.json', '.claude/agents/x.md', 'package.json', 'src/a.ts'], config), ['.claude/settings.json', '.claude/agents/x.md', 'src/a.ts'])
  })

  it('tells an amendment since the review from an unchanged list of entries', () => {
    const spec = '---\nid: TEC-3\n---\n# T\n\n## Amendements\n<!-- x -->\n- 2026-11-01 : a\n'
    assert.equal(amendmentsDiffer(spec, spec.replace(/\n/g, '\r\n').replace('# T', '# T modifié')), false)
    assert.equal(amendmentsDiffer(spec, `${spec}- 2026-11-20 : b\n`), true)
  })

  it('records a review only on a signed, committed chantier with frozen, unchanged tests', () => {
    const reviewText = reviewTextOf([{ title: 'Revue 1 : chantier : 2026-12-10' }])
    const clean = { workItem: { ...signedTec, reviewText }, uncommittedCode: [], specUncommitted: false, changedTests: [] }
    const checkedImplementing = { ...implementingWorkItem, spec: { data: { ...implementingWorkItem.spec.data, overfit_checked_at: '2026-12-10' } }, reviewText }
    assert.equal(setReviewedRefusal(clean), null)
    assert.equal(setReviewedRefusal({ ...clean, workItem: checkedImplementing }), null)
    assert.match(setReviewedRefusal({ ...clean, workItem: draftWorkItem }), /pas signée/)
    assert.match(setReviewedRefusal({ ...clean, uncommittedCode: ['src/a.ts'] }), /src\/a\.ts/)
    assert.match(setReviewedRefusal({ ...clean, specUncommitted: true }), /spec/)
    assert.match(setReviewedRefusal({ ...clean, workItem: signedWorkItem }), /pas figés/)
    assert.match(setReviewedRefusal({ ...clean, workItem: implementingWorkItem, changedTests: ['src/a.test.ts'] }), /a\.test\.ts/)
  })
})

describe('review and next slice', () => {
  it('la revue validée de la tranche 2 sur 3 passe à la tranche 3 [FEAT-7 AC-14]', () => {
    const { directory } = tracedSlice({ slice: 2 })
    const head = headOf(directory)
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    const output = atelierOk(directory, 'set-reviewed')
    const data = specData(directory, 'FEAT-20')
    assert.equal(data.slice, '3')
    assert.equal(data.slice_base, head)
    assert.equal(data.tests_commit ?? '', '')
    assert.ok(!data.reviewed_commit)
    assert.match(output, /[Tt]ranche 3/)
    assert.match(output, /\/atelier:write-tests/)
  })

  for (const [label, plan] of [['tranche 3 sur 3', threeSlices], ['tranche 3 retirée d’un plan à 2', planOf([1, 2])]]) {
    it(`la revue validée de la dernière tranche passe à la revue du chantier (${label}) [FEAT-7 AC-15]`, () => {
      const { directory, testsCommit } = tracedSlice({ slice: 3, plan })
      const head = headOf(directory)
      writeReview(directory, 'FEAT-20', ['tranche 3'])
      const output = atelierOk(directory, 'set-reviewed')
      const data = specData(directory, 'FEAT-20')
      assert.equal(data.slice, 'work-item')
      assert.equal(data.last_slice, '3')
      assert.equal(data.slice_base, head)
      assert.equal(data.tests_commit, testsCommit)
      assert.ok(!data.reviewed_commit)
      assert.match(output, /revue du chantier/i)
      assert.match(output, /\/atelier:review/)
    })
  }

  it('status signale une tranche en cours absente du plan [FEAT-7 AC-15]', () => {
    const { directory } = implementedSlice({ slice: 3, plan: planOf([1, 2]) })
    assert.match(atelierOk(directory, 'status'), /tranche 3 absente du plan/i)
  })

  it('en revue du chantier, set-reviewed écrit reviewed_commit sans toucher à slice [FEAT-7 AC-16]', () => {
    const { directory } = implementedSlice({ slice: 'work-item', extra: { last_slice: '3' } })
    const head = headOf(directory)
    writeReview(directory, 'FEAT-20', ['chantier'])
    atelierOk(directory, 'set-reviewed')
    const data = specData(directory, 'FEAT-20')
    assert.equal(data.reviewed_commit, head)
    assert.equal(data.slice, 'work-item')
  })

  it('un chantier à tranche unique enregistre le commit revu dans reviewed_commit [FEAT-7 AC-16]', () => {
    for (const plan of [null, planOf([1], { tdd: 'no' })]) {
      const directory = makeSlicedRepository({ tdd: 'no', plan })
      commitFiles(directory, { 'src/a.mjs': 'code\n' }, 'feat: a')
      const head = headOf(directory)
      writeReview(directory, 'FEAT-20', ['chantier'])
      atelierOk(directory, 'set-reviewed')
      assert.equal(specData(directory, 'FEAT-20').reviewed_commit, head, String(plan))
    }
  })

  it('sans TDD, la revue de la tranche 1 sur 2 passe à la tranche 2 ; prochaine étape /atelier:build [FEAT-7 AC-18]', () => {
    const directory = makeSlicedRepository({ tdd: 'no', plan: planOf([1, 2], { tdd: 'no' }) })
    commitFiles(directory, { 'src/a.mjs': 'code\n' }, 'feat: a')
    const head = headOf(directory)
    writeReview(directory, 'FEAT-20', ['tranche 1'])
    atelierOk(directory, 'set-reviewed')
    const data = specData(directory, 'FEAT-20')
    assert.equal(data.slice, '2')
    assert.equal(data.slice_base, head)
    commitSpec(directory)
    assert.match(JSON.parse(atelierOk(directory, 'status', '--json')).nextStep, /\/atelier:build/)
  })

  it('un set-reviewed refusé (code non commité, tests modifiés ou non figés) ne change pas de tranche [FEAT-7 AC-19]', () => {
    const uncommitted = implementedSlice({ slice: 2 }).directory
    writeFileSync(join(uncommitted, 'src', 'pending.mjs'), 'code\n')
    const testsChanged = implementedSlice({ slice: 2 }).directory
    commitFiles(testsChanged, { 'test/now.test.mjs': 'test modifié\n' }, 'test: change')
    const notFrozen = atSliceTwo().directory
    commitFiles(notFrozen, { 'src/two.mjs': 'code\n' }, 'feat: two')
    for (const [label, directory] of [['code non commité', uncommitted], ['tests modifiés', testsChanged], ['tests non figés', notFrozen]]) {
      const before = specFileText(directory, 'FEAT-20')
      assert.notEqual(atelierRun(directory, 'set-reviewed').status, 0, label)
      assert.equal(specFileText(directory, 'FEAT-20'), before, label)
    }
  })

  it('refuse de passer une tranche sans commit de code depuis son début [FEAT-7 AC-20]', () => {
    const sliceTwo = makeSlicedRepository({ tdd: 'no' })
    commitFiles(sliceTwo, { 'src/one.mjs': 'code\n' }, 'feat: one')
    setHeader(sliceTwo, 'FEAT-20', { slice: '2', slice_base: headOf(sliceTwo) })
    const sliceOne = makeSlicedRepository({ tdd: 'no' })
    for (const [label, directory] of [['tranche 2', sliceTwo], ['tranche 1', sliceOne]]) {
      writeReview(directory, 'FEAT-20', [label])
      const before = specFileText(directory, 'FEAT-20')
      const { status, output } = atelierRun(directory, 'set-reviewed')
      assert.notEqual(status, 0, label)
      assert.match(output, /tranche vide/i, label)
      assert.equal(specFileText(directory, 'FEAT-20'), before, label)
    }
  })

  it('en TDD, une tranche dont seuls les tests ont été commités est vide [FEAT-7 AC-20]', () => {
    const directory = makeSlicedRepository({ tdd: 'yes' })
    commitFiles(directory, { 'src/one.mjs': 'code\n' }, 'feat: one')
    const base = headOf(directory)
    commitFiles(directory, { 'test/two.test.mjs': 'test\n' }, 'test: two')
    const testsCommit = git(directory, 'rev-parse', '--short', 'HEAD').trim()
    setHeader(directory, 'FEAT-20', { slice: '2', slice_base: base, tests_commit: testsCommit, tests_reviewed_at: '2026-12-10', overfit_checked_at: '2026-12-10' })
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    const before = specFileText(directory, 'FEAT-20')
    const { status, output } = atelierRun(directory, 'set-reviewed')
    assert.notEqual(status, 0)
    assert.match(output, /tranche vide/i)
    assert.equal(specFileText(directory, 'FEAT-20'), before)
  })
})

describe('commit hint of set-reviewed and the declared commit format', () => {
  // Commits the configuration with `commitFormat` (undefined: key absent) on top of the implemented slice.
  function withCommitFormat(directory, commitFormat) {
    const config = JSON.parse(readFileSync(join(directory, '.claude', 'atelier.json'), 'utf8'))
    const declared = commitFormat === undefined ? config : { ...config, commitFormat }
    commitFiles(directory, { '.claude/atelier.json': JSON.stringify(declared) }, 'chore: commit format')
    return directory
  }

  const cases = [
    ['sans clé', undefined, 'docs(work-items): [FEAT-20] review 2'],
    ['<ID>: <description>', '<ID>: <description>', 'FEAT-20: review 2'],
    ['<prefix>/<scope> <ID> <description>', '<prefix>/<scope> <ID> <description>', 'docs/work-items FEAT-20 review 2'],
  ]
  for (const [label, commitFormat, subject] of cases) {
    it(`la tranche validée propose le sujet ${subject} (${label}) [FEAT-47 AC-12]`, () => {
      const directory = withCommitFormat(tracedSlice({ slice: 2 }).directory, commitFormat)
      writeReview(directory, 'FEAT-20', ['tranche 2'])
      const output = atelierOk(directory, 'set-reviewed')
      assert.match(output, new RegExp(`: ${subject.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`))
    })
  }

  it('avec commitFormat à null, le sujet proposé est « review 2 », sans identifiant [FEAT-47 AC-12]', () => {
    const directory = withCommitFormat(tracedSlice({ slice: 2 }).directory, null)
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    const output = atelierOk(directory, 'set-reviewed')
    assert.match(output, /: review 2\s*$/)
    assert.doesNotMatch(output, /FEAT-20/)
  })

  it('la revue du chantier propose le sujet construit selon le format déclaré [FEAT-47 AC-12]', () => {
    const { directory } = implementedSlice({ slice: 'work-item', extra: { last_slice: '3' } })
    withCommitFormat(directory, '<ID>: <description>')
    writeReview(directory, 'FEAT-20', ['chantier'])
    const output = atelierOk(directory, 'set-reviewed')
    assert.match(output, /: FEAT-20: review chantier\s*$/)
  })

  it('set-reviewed sort en erreur (code 1) sur un commitFormat refusé, sans rien écrire dans la spec [FEAT-47 AC-3]', () => {
    const directory = withCommitFormat(tracedSlice({ slice: 2 }).directory, '<ID>: $<description>')
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    const before = specFileText(directory, 'FEAT-20')
    const result = atelierRun(directory, 'set-reviewed')
    assert.equal(result.status, 1, result.output)
    assert.match(result.output, /commitFormat/)
    assert.equal(specFileText(directory, 'FEAT-20'), before)
  })
})

// TEC-96, slice 5, review 1, RD33: `atelier repo-state` reuses this rule for `project.uncommittedCode`;
// in companion mode, the local settings of Claude Code written by `atelier companion` are not code,
// the other files of `.claude/` still are.
describe('review code files in companion mode', () => {
  it('leaves .claude/settings.local.json out in companion mode, keeps the rest of .claude [TEC-96 AC-3]', () => {
    const config = { ...DEFAULT_CONFIG, mode: 'companion', freePaths: [] }
    const files = ['.claude/settings.local.json', '.claude/settings.json', '.claude/atelier.json', 'docs/work-items/x.txt', '.atelier/pointer.json', 'src/a.ts']
    assert.deepEqual(reviewCodeFiles(files, config), ['.claude/settings.json', '.claude/atelier.json', 'docs/work-items/x.txt', 'src/a.ts'])
    assert.deepEqual(reviewCodeFiles(['.claude/settings.local.json'], { ...DEFAULT_CONFIG, mode: 'project' }), ['.claude/settings.local.json'])
  })
})
