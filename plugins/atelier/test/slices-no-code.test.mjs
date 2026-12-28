import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, commit, commitFiles, git, headOf, makeSlicedRepository, pointTo, setHeader, specFileText, writeWorkItem } from './helpers.mjs'
import { writeReview } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'

// A slice that the plan declares without code deliverable (« — sans livrable de code » at the end of
// its entry): outside a companion, `set-reviewed` accepts it once a document of the work item's
// folder other than spec.md and review.md was committed since the start of the slice, and `status`
// proposes its review. An undeclared slice keeps the « tranche vide » refusal of FIX-48.

const ownFolder = 'docs/work-items/FEAT-20-x'
const emptySlice = /tranche vide/i
const reviewPattern = /Implémentation commitée : faire relire : \/atelier:review/
const noCode = ' — sans livrable de code'

// A plan of three slices without TDD; `second` is the end of the entry of slice 2, `third` that of slice 3.
function planWith({ second = noCode, third = '' } = {}) {
  return [
    '# Plan : FEAT-20',
    '',
    '## Tranches',
    '<!-- 1. <tranche> — AC couverts : AC-1 — TDD : oui|non -->',
    '1. Code — AC couverts : AC-1 — TDD : non — Supervision : full',
    `2. Journal de l’essai — AC couverts : AC-2 — TDD : non — Supervision : full${second}`,
    `3. Site — AC couverts : AC-3 — TDD : non — Supervision : full${third}`,
    '',
    '## Risques et points d’attention',
    '- aucun',
    '',
  ].join('\n')
}

// FEAT-20 (without TDD) in slice 2, slice 1's code committed before slice_base.
function atSliceTwo(plan = planWith()) {
  const directory = makeSlicedRepository({ id: 'FEAT-20', tdd: 'no', plan })
  commitFiles(directory, { 'src/one.mjs': 'export const one = 1\n' }, 'feat: one')
  setHeader(directory, 'FEAT-20', { slice: '2', slice_base: headOf(directory), slice_tdd: 'no' })
  return directory
}

function assertAccepted(directory, label) {
  writeReview(directory, 'FEAT-20', ['tranche 2'])
  const result = atelierRun(directory, 'set-reviewed')
  assert.doesNotMatch(result.output, emptySlice, label)
  assert.equal(result.status, 0, `${label} : ${result.output}`)
}

function assertRefusedAsEmpty(directory, label) {
  const before = specFileText(directory, 'FEAT-20')
  const result = atelierRun(directory, 'set-reviewed')
  assert.equal(result.status, 2, `${label} : ${result.output}`)
  assert.match(result.output, emptySlice, label)
  assert.equal(specFileText(directory, 'FEAT-20'), before, `${label} : spec inchangée`)
  return result.output
}

const status = (directory) => JSON.parse(atelierOk(directory, 'status', '--json'))

describe('slice declared without code deliverable: set-reviewed', () => {
  it('un document du dossier du chantier autre que spec.md et review.md commité dans la tranche suffit [TEC-64 AC-11]', () => {
    const documents = {
      'journal de decisions.md': { [`${ownFolder}/decisions.md`]: '# Décisions\n\n## 2026-12-10 : essai\n' },
      'ADR proposé dans adr/': { [`${ownFolder}/adr/0099-essai.md`]: '# ADR 0099\n' },
      'autre document du chantier': { [`${ownFolder}/notes.md`]: 'notes\n' },
    }
    for (const [label, files] of Object.entries(documents)) {
      const directory = atSliceTwo()
      commitFiles(directory, files, 'docs(work-items): [FEAT-20] document')
      assertAccepted(directory, label)
    }
  })

  it('seuls spec.md, review.md ou .atelier/ commités, ou rien : la tranche déclarée reste vide [TEC-64 AC-11]', () => {
    const cases = {
      'rien de commité': null,
      'spec amendée': { [`${ownFolder}/spec.md`]: null },
      'revue écrite': { [`${ownFolder}/review.md`]: '# Revue\n' },
      'état atelier': { '.atelier/state.json': '{}\n' },
    }
    for (const [label, files] of Object.entries(cases)) {
      const directory = atSliceTwo()
      if (label === 'spec amendée') {
        setHeader(directory, 'FEAT-20', { title: 'Essai FEAT-20 amendé' })
      } else if (files) {
        commitFiles(directory, files, 'docs(work-items): [FEAT-20] files')
      }
      assert.equal(git(directory, 'status', '--porcelain').trim(), '', `${label} : tout est commité`)
      assertRefusedAsEmpty(directory, label)
    }
  })

  it('le refus d’une tranche déclarée vide nomme la déclaration « sans livrable de code » [TEC-64 AC-11]', () => {
    const directory = atSliceTwo()
    commitFiles(directory, { [`${ownFolder}/review.md`]: '# Revue\n' }, 'docs(work-items): [FEAT-20] review')
    assert.match(assertRefusedAsEmpty(directory, 'revue seule'), /sans livrable de code/i)
  })

  it('un document du dossier du chantier apporté par une fusion de la branche par défaut ne compte pas [TEC-64 AC-11]', () => {
    const directory = atSliceTwo()
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, { [`${ownFolder}/decisions.md`]: '# Décisions venues de main\n', 'src/main.mjs': 'export const main = 1\n' }, 'docs: main')
    git(directory, 'switch', '-q', 'feat/FEAT-20-x')
    git(directory, 'merge', '-q', '--no-edit', 'main')
    assertRefusedAsEmpty(directory, 'fusion seule')

    commitFiles(directory, { [`${ownFolder}/decisions.md`]: '# Décisions\n\n## 2026-12-10 : essai\n' }, 'docs(work-items): [FEAT-20] decisions')
    assertAccepted(directory, 'document commité après la fusion')
  })

  it('la déclaration se lit en fin de ligne de tranche, casse et tiret ignorés, plan en CRLF compris [TEC-64 AC-11]', () => {
    const spellings = {
      'tiret cadratin': planWith(),
      'tiret demi-cadratin, majuscules': planWith({ second: ' – Sans Livrable De Code' }),
      'capitales, CRLF': planWith({ second: ' — SANS LIVRABLE DE CODE' }).replace(/\n/g, '\r\n'),
    }
    for (const [label, plan] of Object.entries(spellings)) {
      const directory = atSliceTwo(plan)
      commitFiles(directory, { [`${ownFolder}/decisions.md`]: '# Décisions\n' }, 'docs(work-items): [FEAT-20] decisions')
      assertAccepted(directory, label)
    }
  })
})

describe('slice not declared without code deliverable: set-reviewed', () => {
  it('une tranche non déclarée qui ne livre qu’un document de son dossier garde le refus « tranche vide » [TEC-64 AC-11]', () => {
    const plans = {
      'aucune déclaration': planWith({ second: '' }),
      'tranche suivante déclarée, pas la tranche en cours': planWith({ second: '', third: noCode }),
      'mots dans le titre, pas en segment de fin': planWith({ second: '' }).replace('Journal de l’essai', 'Journal sans livrable de code'),
    }
    for (const [label, plan] of Object.entries(plans)) {
      const directory = atSliceTwo(plan)
      commitFiles(directory, { [`${ownFolder}/decisions.md`]: '# Décisions\n' }, 'docs(work-items): [FEAT-20] decisions')
      assertRefusedAsEmpty(directory, label)
    }
  })

  it('une tranche non déclarée qui livre du code passe toujours [TEC-64 AC-11]', () => {
    const directory = atSliceTwo(planWith({ second: '' }))
    commitFiles(directory, { 'src/two.mjs': 'export const two = 2\n' }, 'feat: two')
    assertAccepted(directory, 'code livré')
  })
})

describe('slice declared without code deliverable: status', () => {
  it('status propose la revue dès qu’un document du dossier autre que spec.md et review.md est commité, le build avant [TEC-64 AC-11]', () => {
    const directory = atSliceTwo()
    commitFiles(directory, { [`${ownFolder}/review.md`]: '# Revue\n' }, 'docs(work-items): [FEAT-20] review')
    const before = status(directory)
    assert.equal(before.workItem.codeCommitted, false, 'revue seule')
    assert.doesNotMatch(before.nextStep, reviewPattern, 'revue seule')
    assert.match(before.nextStep, /\/atelier:build/, 'revue seule')

    commitFiles(directory, { [`${ownFolder}/decisions.md`]: '# Décisions\n' }, 'docs(work-items): [FEAT-20] decisions')
    const after = status(directory)
    assert.equal(after.workItem.codeCommitted, true, 'journal commité')
    assert.match(after.nextStep, reviewPattern, 'journal commité')
  })

  it('dans une tranche non déclarée, un document du dossier ne fait pas proposer la revue [TEC-64 AC-11]', () => {
    const directory = atSliceTwo(planWith({ second: '' }))
    commitFiles(directory, { [`${ownFolder}/decisions.md`]: '# Décisions\n' }, 'docs(work-items): [FEAT-20] decisions')
    const summary = status(directory)
    assert.equal(summary.workItem.codeCommitted, false)
    assert.doesNotMatch(summary.nextStep, reviewPattern)
  })
})

describe('slice declared without code deliverable: check-plan', () => {
  // TEC-20 (its spec carries AC-1), with `plan` written as its plan.md.
  function checkPlan(plan) {
    const directory = makeSlicedRepository({ id: 'TEC-20', tdd: 'no', plan })
    return atelierRun(directory, 'check-plan')
  }
  const tecPlan = (tdd) => `# Plan : TEC-20\n\n## Tranches\n1. Code — AC couverts : AC-1 — TDD : non — Supervision : full\n2. Journal — AC couverts : AC-1 — TDD : ${tdd} — Supervision : full — sans livrable de code\n`

  it('check-plan refuse une tranche déclarée sans livrable de code et « TDD : oui » [TEC-64 AC-11]', () => {
    const result = checkPlan(tecPlan('oui'))
    assert.equal(result.status, 2, result.output)
    const line = result.output.split(/\r?\n/).find((candidate) => /sans livrable de code/i.test(candidate))
    assert.ok(line, result.output)
    assert.match(line, /Tranche 2/)
    assert.match(line, /TDD : oui/)
  })

  it('check-plan accepte une tranche déclarée sans livrable de code et « TDD : non » [TEC-64 AC-11]', () => {
    const result = checkPlan(tecPlan('non'))
    assert.equal(result.status, 0, result.output)
  })
})

describe('slice declared without code deliverable: companion', () => {
  it('en compagnon, la déclaration est ignorée : un document commité dans le compagnon ne rend pas la tranche non vide [TEC-64 AC-11]', () => {
    const configDir = configDirectory()
    const project = clientWithDecoys()
    git(project, 'switch', '-q', '-c', 'feature/login')
    commitFiles(project, { 'src/login.js': 'export const login = 1\n' }, 'feat: login')
    const companion = companionRepository([])
    writeWorkItem(companion, {
      id: 'FEAT-20',
      tdd: 'no',
      relations: { slice: 2, slice_base: headOf(project), slice_tdd: 'no' },
      files: { 'plan.md': planWith() },
    })
    git(companion, 'add', '.')
    commit(companion, 'docs(work-items): [FEAT-20] spec')
    writeRegistry(configDir, { 'github.com/client/app': companion })
    pointTo(project, 'FEAT-20')
    commitFiles(companion, { [`${ownFolder}/decisions.md`]: '# Décisions\n' }, 'docs(work-items): [FEAT-20] decisions')

    const result = inClient(project, configDir, 'set-reviewed')
    assert.equal(result.status, 2, result.output)
    assert.match(result.output, emptySlice)
  })
})

describe('slice declared without code deliverable: review commit of the previous slice', () => {
  // set-reviewed sets slice_base before the review commit of the previous slice, which often carries
  // decisions.md: that commit touches spec.md or review.md, so its documents do not count.
  const reviewCommits = {
    'revue et décisions': () => ({ [`${ownFolder}/review.md`]: '# Revue\n', [`${ownFolder}/decisions.md`]: '# Décisions\n\n## 2026-12-10 : revue\n' }),
    'spec, revue et décisions': (directory) => ({
      [`${ownFolder}/spec.md`]: `${specFileText(directory, 'FEAT-20')}\nrevue de la tranche 1\n`,
      [`${ownFolder}/review.md`]: '# Revue\n',
      [`${ownFolder}/decisions.md`]: '# Décisions\n\n## 2026-12-10 : revue\n',
    }),
  }

  it('le commit de revue qui porte decisions.md juste après slice_base ne rend pas la tranche déclarée livrée [TEC-64 AC-11]', () => {
    for (const [label, filesOf] of Object.entries(reviewCommits)) {
      const directory = atSliceTwo()
      commitFiles(directory, filesOf(directory), 'docs(work-items): [FEAT-20] review 1')
      assertRefusedAsEmpty(directory, label)

      commitFiles(directory, { [`${ownFolder}/decisions.md`]: '# Décisions\n\n## 2026-12-10 : revue\n\n## 2026-12-10 : essai\n' }, 'docs(work-items): [FEAT-20] decisions')
      assertAccepted(directory, `${label}, puis journal commité seul`)
    }
  })

  it('après le commit de revue qui porte decisions.md, status propose le build, pas la revue [TEC-64 AC-11]', () => {
    const directory = atSliceTwo()
    commitFiles(directory, reviewCommits['revue et décisions'](directory), 'docs(work-items): [FEAT-20] review 1')
    const summary = status(directory)
    assert.equal(summary.workItem.codeCommitted, false)
    assert.doesNotMatch(summary.nextStep, reviewPattern)
    assert.match(summary.nextStep, /\/atelier:build/)
  })
})

describe('slice declared without code deliverable: companion refusal', () => {
  it('en compagnon, le refus d’une tranche déclarée ne cite pas la déclaration « sans livrable de code » [TEC-64 AC-11]', () => {
    const configDir = configDirectory()
    const project = clientWithDecoys()
    git(project, 'switch', '-q', '-c', 'feature/login')
    commitFiles(project, { 'src/login.js': 'export const login = 1\n' }, 'feat: login')
    const companion = companionRepository([])
    writeWorkItem(companion, {
      id: 'FEAT-20',
      tdd: 'no',
      relations: { slice: 2, slice_base: headOf(project), slice_tdd: 'no' },
      files: { 'plan.md': planWith() },
    })
    git(companion, 'add', '.')
    commit(companion, 'docs(work-items): [FEAT-20] spec')
    writeRegistry(configDir, { 'github.com/client/app': companion })
    pointTo(project, 'FEAT-20')
    commitFiles(companion, { [`${ownFolder}/decisions.md`]: '# Décisions\n' }, 'docs(work-items): [FEAT-20] decisions')

    const result = inClient(project, configDir, 'set-reviewed')
    assert.equal(result.status, 2, result.output)
    assert.match(result.output, emptySlice)
    assert.doesNotMatch(result.output, /sans livrable de code/i)
  })
})
