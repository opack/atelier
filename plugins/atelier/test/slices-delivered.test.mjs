import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { atelierOk, atelierRun, commitFiles, git, headOf, makeSlicedRepository, makeWorkItemsRepository, planOf, pointTo, setHeader, slicesSection, specFileText, threeSlices, writeReview, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv, clientWithDecoys, companionRepository, configDirectory, GIT_ENV, statusOf, writeRegistry } from './helpers-companion.mjs'
import { withoutAtelierWrites } from '../lib/slices.mjs'

// Files delivered by a slice: everything committed since its start outside the active work item's
// own folder (and .atelier/), tests excluded in a slice in TDD.
describe('files delivered by a slice', () => {
  const ownFolder = 'docs/work-items/FEAT-20-x'
  const status = (directory) => JSON.parse(atelierOk(directory, 'status', '--json'))
  const shortHead = (directory) => git(directory, 'rev-parse', '--short', 'HEAD').trim()
  const reviewPattern = /Implémentation commitée : faire relire : \/atelier:review/

  // Slice 2 of a work item with `tdd` (work item), slice 1's code committed before slice_base.
  function atSliceTwo(tdd) {
    const directory = makeSlicedRepository({ id: 'FEAT-20', tdd })
    commitFiles(directory, { 'src/one.mjs': 'export const one = 1\n' }, 'feat: one')
    setHeader(directory, 'FEAT-20', { slice: '2', slice_base: headOf(directory), slice_tdd: tdd })
    return directory
  }

  // Slice 2 in TDD: the tests frozen, then `after` committed.
  function tddSliceTwo({ after = null }) {
    const directory = atSliceTwo('yes')
    commitFiles(directory, { 'test/two.test.mjs': 'test\n' }, 'test: two')
    setHeader(directory, 'FEAT-20', { tests_commit: shortHead(directory), tests_reviewed_at: '2026-12-10', overfit_checked_at: '2026-12-10' })
    if (after) commitFiles(directory, after, 'docs: after')
    return directory
  }

  function assertEmptySliceRefusal(directory, label) {
    writeReview(directory, 'FEAT-20', ['tranche 2'])
    const before = specFileText(directory, 'FEAT-20')
    const { status: exitCode, output } = atelierRun(directory, 'set-reviewed')
    assert.equal(exitCode, 2, `${label} : ${output}`)
    assert.match(output, /tranche vide/i, label)
    assert.equal(specFileText(directory, 'FEAT-20'), before, label)
    return output
  }

  const deliveredOutsideCode = {
    'README.md': '# Projet\n',
    'docs/guide.md': '# Guide\n',
    'CLAUDE.md': '# Consignes\n',
    'docs/work-items/FEAT-21-y/report.md': '# Bilan\n',
    [`${ownFolder}-bis/report.md`]: '# Bilan voisin\n',
  }

  it('tranche sans TDD qui ne livre que de la doc ou des documents d’autres chantiers : set-reviewed ne la dit pas vide [FIX-48 AC-1]', () => {
    for (const [file, content] of Object.entries(deliveredOutsideCode)) {
      const directory = atSliceTwo('no')
      commitFiles(directory, { [file]: content }, 'docs: delivered')
      writeReview(directory, 'FEAT-20', ['tranche 2'])
      const result = atelierRun(directory, 'set-reviewed')
      assert.doesNotMatch(result.output, /tranche vide/i, file)
      assert.equal(result.status, 0, `${file} : ${result.output}`)
    }
  })

  it('tranche sans TDD qui ne touche que son propre dossier ou .atelier/ : set-reviewed la dit vide [FIX-48 AC-2]', () => {
    const cases = {
      'plan du chantier': { [`${ownFolder}/plan.md`]: `${threeSlices}\nNote.\n` },
      'autre fichier du chantier': { [`${ownFolder}/notes.md`]: 'notes\n' },
      'revue du chantier': { [`${ownFolder}/review.md`]: '# Revue\n' },
      'état atelier': { '.atelier/state.json': '{}\n' },
    }
    for (const [label, files] of Object.entries(cases)) {
      const directory = atSliceTwo('no')
      commitFiles(directory, files, 'docs: own folder')
      assert.equal(git(directory, 'status', '--porcelain').trim(), '', `${label} : tout est commité`)
      assertEmptySliceRefusal(directory, label)
    }
  })

  it('tranche TDD : tests seuls = vide ; README commité après le gel, ou code commité puis tests rouverts et regelés = non vide [FIX-48 AC-3]', () => {
    assertEmptySliceRefusal(tddSliceTwo({}), 'tests seuls')

    const refrozen = tddSliceTwo({ after: { 'src/two.mjs': 'export const two = 2\n' } })
    atelierOk(refrozen, 'reopen-tests', 'test faux')
    commitFiles(refrozen, {}, 'docs: reopen tests')
    atelierOk(refrozen, 'record-review', 'test-reviewer')
    commitFiles(refrozen, { 'test/two.test.mjs': 'test corrigé\n' }, 'test: fix two')
    atelierOk(refrozen, 'freeze-tests')
    atelierOk(refrozen, 'record-review', 'overfit-checker')
    commitFiles(refrozen, {}, 'docs: freeze tests')

    for (const [label, directory] of [['README après le gel', tddSliceTwo({ after: { 'README.md': '# Projet\n' } })], ['regel après implémentation', refrozen]]) {
      writeReview(directory, 'FEAT-20', ['tranche 2'])
      const result = atelierRun(directory, 'set-reviewed')
      assert.doesNotMatch(result.output, /tranche vide/i, label)
      assert.equal(result.status, 0, `${label} : ${result.output}`)
    }
  })

  it('status : codeCommitted vrai et revue proposée dès qu’un README est commité, faux pour le seul dossier du chantier [FIX-48 AC-4]', () => {
    const sliceTwo = atSliceTwo('no')
    commitFiles(sliceTwo, { [`${ownFolder}/notes.md`]: 'notes\n' }, 'docs: notes')
    assert.equal(status(sliceTwo).workItem.codeCommitted, false, 'tranche 2, dossier du chantier seul')
    commitFiles(sliceTwo, { 'README.md': '# Projet\n' }, 'docs: readme')

    const single = makeSlicedRepository({ id: 'FEAT-20', tdd: 'no', plan: planOf([1], { tdd: 'no' }) })
    commitFiles(single, { [`${ownFolder}/notes.md`]: 'notes\n' }, 'docs: notes')
    assert.equal(status(single).workItem.codeCommitted, false, 'tranche unique, dossier du chantier seul')
    commitFiles(single, { 'README.md': '# Projet\n' }, 'docs: readme')

    const tdd = tddSliceTwo({ after: { 'README.md': '# Projet\n' } })

    for (const [label, directory] of [['tranche 2 sans TDD', sliceTwo], ['tranche unique', single], ['tranche TDD', tdd]]) {
      const summary = status(directory)
      assert.equal(summary.workItem.codeCommitted, true, label)
      assert.match(summary.nextStep, reviewPattern, label)
    }
  })

  it('le refus d’une tranche vide dit que rien n’est commité hors du dossier du chantier, et en TDD que les tests ne comptent pas [FIX-48 AC-5]', () => {
    const outsideFolder = /hors du dossier du chantier/i
    const withoutTdd = atSliceTwo('no')
    const plain = assertEmptySliceRefusal(withoutTdd, 'sans TDD')
    assert.match(plain, outsideFolder)
    assert.doesNotMatch(plain, /tests ne comptent pas/i)
    const tdd = assertEmptySliceRefusal(tddSliceTwo({}), 'TDD')
    assert.match(tdd, outsideFolder)
    assert.match(tdd, /tests ne comptent pas/i)
  })
})

// What atelier itself writes in the folder of another work item is not a deliverable of the slice: the
// closing of a follow-up (the report named by the subject of the commit) and the plan of the parent EPIC.

const FOLLOW_UP_CLOSING = 'docs(work-items): [FEAT-9] close FEAT-9/F1'
const toBuild = { codeCommitted: false, nextCommand: '/atelier:build' }
const toReview = { codeCommitted: true, nextCommand: '/atelier:review' }
const pathIn = (id, name) => `docs/work-items/${id}-x/${name}`
const reportWith = (closing = '') => `# Bilan : essai\n\n## 7. Suites\n- F1 : relire les messages\n${closing}`
const closedReport = reportWith('  - écartée le 2026-12-20 : déjà fait\n')
const epicPlanWith = (child = '') => `# Plan : EPIC\n\n## Lots\n| Ordre | Chantier | Lot | Type envisagé | Dépendances pressenties | AC globaux couverts |\n|---|---|---|---|---|---|\n| 1 | ${child} | lot 1 | FEAT | — | AC-1 |\n`

// main holds FEAT-9 and FEAT-90 (done, one open follow-up each) and two EPICs with their plan; `item`,
// signed, child of EPIC-5, is active on its branch, which carries its documents only.
function childBranch(item) {
  const branch = `feat/${item.id}-x`
  return makeWorkItemsRepository({
    main: [
      ...['FEAT-9', 'FEAT-90'].map((id) => ({ id, status: 'done', files: { 'report.md': reportWith() } })),
      ...['EPIC-5', 'EPIC-50'].map((id) => ({ id, files: { 'plan.md': epicPlanWith() } })),
    ],
    branches: { [branch]: [{ ...item, relations: { rel_parent: 'EPIC-5' } }] },
    checkout: branch,
  })
}

const singleSlice = () => childBranch({ id: 'FIX-20' })
const firstSlice = () => childBranch({ id: 'FEAT-20', files: { 'plan.md': planOf([1, 2, 3], { tdd: 'no' }) } })

// FEAT-20 in slice 2 of 3; the code of slice 1 and `config`, added to the configuration, are committed
// before slice_base.
function secondSlice({ tdd = 'no', plan = planOf([1, 2, 3], { tdd }), config = {} } = {}) {
  const directory = childBranch({ id: 'FEAT-20', tdd, files: { 'plan.md': plan } })
  commitFiles(directory, {
    'src/one.mjs': 'export const one = 1\n',
    '.claude/atelier.json': JSON.stringify({ workItemsDir: 'docs/work-items', ...config }),
  }, 'feat: one')
  setHeader(directory, 'FEAT-20', { slice: '2', slice_base: headOf(directory), slice_tdd: tdd })
  return directory
}

// Slice 2 in TDD, its tests frozen and both reviews recorded.
function frozenSecondSlice() {
  const directory = secondSlice({ tdd: 'yes' })
  commitFiles(directory, { 'test/two.test.mjs': 'test\n' }, 'test: two')
  setHeader(directory, 'FEAT-20', { tests_commit: git(directory, 'rev-parse', '--short', 'HEAD').trim(), tests_reviewed_at: '2026-12-10', overfit_checked_at: '2026-12-10' })
  return directory
}

// Writes `files` ({ path: content }) of `documents` and commits them by `atelier commit-docs` run in
// `directory`, the repository of the documents unless it is a companion.
function commitDocuments(directory, id, description, files, { documents = directory, env = {} } = {}) {
  const paths = Object.entries(files).map(([path, content]) => {
    writeFileSync(join(documents, path), content)
    return join(documents, path)
  })
  const result = atelierWithEnv(directory, { ...GIT_ENV, ...env }, 'commit-docs', id, description, ...paths)
  assert.equal(result.status, 0, result.output)
}

// Closes FEAT-9/F1 as /atelier:follow-ups does.
function closeFollowUp(directory, options) {
  commitDocuments(directory, 'FEAT-9', 'close FEAT-9/F1', { [pathIn('FEAT-9', 'report.md')]: closedReport }, options)
  return directory
}

// Registers the child in a lot of EPIC-5: its plan goes in the commit of the child's draft.
function registerInLot(directory, id) {
  commitDocuments(directory, id, 'spec draft', { [pathIn('EPIC-5', 'plan.md')]: epicPlanWith(id) })
  return directory
}

const stepOf = ({ workItem, nextCommand }) => ({ codeCommitted: workItem.codeCommitted, nextCommand })
const readStep = (directory) => stepOf(JSON.parse(atelierOk(directory, 'status', '--json')))

// The step read in the repository of each case, by label: one assertion shows every wrong case.
const stepsOf = (cases) => Object.fromEntries(Object.entries(cases).map(([label, directory]) => [label, readStep(directory)]))
const sameStep = (cases, step) => Object.fromEntries(Object.keys(cases).map((label) => [label, step]))

// Runs set-reviewed on FEAT-20, the review of slice `slice` written: { status, output, unchanged (spec) }.
function setReviewed(directory, slice) {
  writeReview(directory, 'FEAT-20', [`tranche ${slice}`])
  const before = specFileText(directory, 'FEAT-20')
  const { status, output } = atelierRun(directory, 'set-reviewed')
  return { status, output, unchanged: specFileText(directory, 'FEAT-20') === before }
}

function assertRefusedAsEmpty(directory, slice) {
  const { status, output, unchanged } = setReviewed(directory, slice)
  assert.equal(status, 2, output)
  assert.match(output, /tranche vide/i)
  assert.ok(unchanged, 'spec inchangée')
  return output
}

describe('closing of a follow-up of another work item in a slice', () => {
  it('status propose le build tant que la tranche ne porte que la fermeture d’une suite d’un autre chantier [FIX-130 AC-1]', () => {
    const cases = {
      'tranche unique sans TDD': closeFollowUp(singleSlice()),
      'tranche 2 sans TDD': closeFollowUp(secondSlice()),
      'tranche en TDD, fermeture après le gel': closeFollowUp(frozenSecondSlice()),
    }
    assert.deepEqual(stepsOf(cases), sameStep(cases, toBuild))
  })

  it('le bilan de la suite fermée ne compte pas quand le dossier des chantiers ne diffère que par la casse, sauf si le projet la distingue [FIX-130 AC-1]', () => {
    const report = pathIn('FEAT-9', 'report.md')
    const keptWith = (ignoreCase) => withoutAtelierWrites([{ subject: FOLLOW_UP_CLOSING, files: [report] }], {
      workItemFolder: 'Docs/work-items/FIX-20-x',
      parentPlans: [],
      config: { commitFormat: '<prefix>(<scope>): [<ID>] <description>', ignoreCase },
    }).flat()
    assert.deepEqual({ ignored: keptWith(true), distinguished: keptWith(false) }, { ignored: [], distinguished: [report] })
  })

  it('set-reviewed dit vide la tranche qui ne porte que la fermeture d’une suite [FIX-130 AC-2]', () => {
    assertRefusedAsEmpty(closeFollowUp(secondSlice()), 2)
  })

  it('set-reviewed dit vide la tranche déclarée sans livrable de code qui ne porte que la fermeture d’une suite [FIX-130 AC-2]', () => {
    const slices = [1, 2, 3].map((number) => ({ criteria: [`AC-${number}`], tdd: 'no', noCode: number === 2 }))
    const plan = `# Plan : FEAT-20\n\n${slicesSection(slices)}`
    const output = assertRefusedAsEmpty(closeFollowUp(secondSlice({ plan })), 2)
    assert.match(output, /déclarée « sans livrable de code »/)
  })

  it('une fermeture annulée par git revert ne compte pas, son annulation non plus [FIX-130 AC-4]', () => {
    const directory = closeFollowUp(secondSlice())
    git(directory, 'revert', '--no-edit', 'HEAD')
    assert.deepEqual(readStep(directory), toBuild)
  })

  it('la fermeture est reconnue quel que soit le commitFormat du projet, null ou sans <ID> compris [FIX-130 AC-5]', () => {
    const cases = Object.fromEntries([null, '<prefix>: <description>', '<ID>: <description>']
      .map((commitFormat) => [String(commitFormat), closeFollowUp(secondSlice({ config: { commitFormat } }))]))
    assert.deepEqual(stepsOf(cases), sameStep(cases, toBuild))
  })

  it('avec un commitFormat refusé, le code commité dans la tranche compte [FIX-130 AC-5]', () => {
    const directory = secondSlice({ config: { commitFormat: '<ticket> <description>' } })
    commitFiles(directory, { 'src/two.mjs': 'export const two = 2\n' }, 'feat: two')
    assert.deepEqual(readStep(directory), toReview)
  })
})

describe('plan of the parent EPIC in a slice', () => {
  it('status propose le build tant que la tranche ne porte que le plan de l’EPIC parent [FIX-130 AC-3]', () => {
    const underEpic = firstSlice()
    commitDocuments(underEpic, 'EPIC-5', 'lots', { [pathIn('EPIC-5', 'plan.md')]: epicPlanWith('FEAT-20') })
    const cases = {
      'tranche unique': registerInLot(singleSlice(), 'FIX-20'),
      'tranche 1 sur 3': registerInLot(firstSlice(), 'FEAT-20'),
      'tranche 1 sur 3, plan commité au nom de l’EPIC': underEpic,
    }
    assert.deepEqual(stepsOf(cases), sameStep(cases, toBuild))
  })

  it('set-reviewed dit vide la tranche 1 qui ne porte que le plan de l’EPIC parent [FIX-130 AC-3]', () => {
    assertRefusedAsEmpty(registerInLot(firstSlice(), 'FEAT-20'), 1)
  })
})

describe('what a slice delivers beside the documents written by atelier', () => {
  it('le code, la documentation et les autres documents des autres chantiers comptent : status propose la revue, set-reviewed ne dit pas la tranche vide [FIX-130 AC-6]', () => {
    const report = pathIn('FEAT-9', 'report.md')
    const cases = {
      code: [{ 'src/two.mjs': 'export const two = 2\n' }],
      'README.md': [{ 'README.md': '# Projet\n' }],
      'CLAUDE.md': [{ 'CLAUDE.md': '# Consignes\n' }],
      'page du site': [{ 'site/guide.md': '# Guide\n' }],
      ADR: [{ 'docs/adr/0001-essai.md': '# 0001. Essai\n' }],
      'bilan migré': [{ [report]: closedReport }, 'docs(work-items): [FEAT-20] migrate reports'],
      'bilan sous un sujet qui cite seulement la fermeture': [{ [report]: closedReport }, 'docs(work-items): [FEAT-20] migrate reports, close FEAT-9/F1'],
      'bilan sous le sujet d’un commit de code': [{ [report]: closedReport }, 'fix(cli): [FEAT-9] close FEAT-9/F1'],
      'code dans le commit d’une fermeture': [{ [report]: closedReport, 'src/two.mjs': 'export const two = 2\n' }, FOLLOW_UP_CLOSING],
      'autre document du chantier dans le commit de sa fermeture': [{ [report]: closedReport, [pathIn('FEAT-9', 'decisions.md')]: '# Décisions\n' }, FOLLOW_UP_CLOSING],
      'bilan d’un chantier que la fermeture ne nomme pas': [{ [pathIn('FEAT-90', 'report.md')]: closedReport }, FOLLOW_UP_CLOSING],
      'plan d’un EPIC qui n’est pas le parent': [{ [pathIn('EPIC-50', 'plan.md')]: epicPlanWith('FEAT-20') }],
      'autre document de l’EPIC parent': [{ [pathIn('EPIC-5', 'decisions.md')]: '# Décisions\n' }],
    }
    const repositories = Object.fromEntries(Object.entries(cases).map(([label, [files, subject = 'docs: delivered']]) => {
      const directory = secondSlice()
      commitFiles(directory, files, subject)
      return [label, directory]
    }))
    const migratedAfterClosing = closeFollowUp(secondSlice())
    commitFiles(migratedAfterClosing, { [report]: `${closedReport}\nMigré.\n` }, 'docs(work-items): [FEAT-20] migrate reports')
    repositories['bilan migré après la fermeture de sa suite'] = migratedAfterClosing

    assert.deepEqual(stepsOf(repositories), sameStep(repositories, toReview))
    for (const [label, directory] of Object.entries(repositories)) {
      const { status, output } = setReviewed(directory, 2)
      assert.doesNotMatch(output, /tranche vide/i, label)
      assert.equal(status, 0, `${label} : ${output}`)
    }
  })
})

describe('files delivered by a slice in companion mode', () => {
  // A client project and its companion, which holds FEAT-9 (done), EPIC-5 and its child FEAT-20, active in
  // slice 2 on the branch of the client.
  function clientInSecondSlice() {
    const configDir = configDirectory()
    const project = clientWithDecoys()
    git(project, 'switch', '-q', '-c', 'feature/login')
    commitFiles(project, { 'src/login.js': 'export const login = 1\n' }, 'feat: login')
    const companion = companionRepository([])
    writeWorkItem(companion, { id: 'FEAT-9', status: 'done', files: { 'report.md': reportWith() } })
    writeWorkItem(companion, { id: 'EPIC-5', files: { 'plan.md': epicPlanWith('FEAT-20') } })
    writeWorkItem(companion, { id: 'FEAT-20', relations: { rel_parent: 'EPIC-5', slice: 2, slice_base: headOf(project), slice_tdd: 'no' }, files: { 'plan.md': planOf([1, 2, 3], { tdd: 'no' }) } })
    commitFiles(companion, {}, 'docs(work-items): [FEAT-20] spec')
    writeRegistry(configDir, { 'github.com/client/app': companion })
    pointTo(project, 'FEAT-20')
    return { configDir, project, companion }
  }

  it('un fichier sous docs/work-items/ du dépôt du client compte, même sous un sujet de fermeture [FIX-130 AC-7]', () => {
    for (const path of [pathIn('FEAT-9', 'report.md'), pathIn('EPIC-5', 'plan.md')]) {
      const { configDir, project } = clientInSecondSlice()
      commitFiles(project, { [path]: 'fichier du client\n' }, FOLLOW_UP_CLOSING)
      assert.deepEqual(stepOf(statusOf(project, configDir)), toReview, path)
    }
  })

  it('une suite fermée dans le compagnon ne compte pas [FIX-130 AC-7]', () => {
    const { configDir, project, companion } = clientInSecondSlice()
    closeFollowUp(project, { documents: companion, env: { CLAUDE_CONFIG_DIR: configDir } })
    assert.equal(git(companion, 'log', '-1', '--format=%s').trim(), FOLLOW_UP_CLOSING)
    assert.deepEqual(stepOf(statusOf(project, configDir)), toBuild)
  })
})

describe('refusal of an empty slice', () => {
  it('le refus dit que rien n’est commité hors du dossier du chantier, et que la fermeture d’une suite et le plan de l’EPIC parent ne comptent pas [FIX-130 AC-9]', () => {
    const output = assertRefusedAsEmpty(secondSlice(), 2)
    assert.match(output, /rien n.a été commité hors du dossier du chantier/i)
    assert.match(output, /fermeture d.une suite et le plan de l.EPIC parent ne comptent pas/i)
  })
})
