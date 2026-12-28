import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { assertLine, atelierRun, commit, commitFiles, epicPlan, git, headOf, makeRepository, makeWorkItemsRepository, pointTo, setHeader, writeWorkItem } from './helpers.mjs'
import { atelierBin, threeSlices } from './helpers.mjs'
import { atelierOk, commitSpec, planOf, writeReview } from './helpers.mjs'
import { clientWithDecoys, companionRepository, configDirectory, inClient, writeRegistry } from './helpers-companion.mjs'

// Folder of the ADR read from the configuration, never the default one: the guard must read it there.
const ADR_DIR = 'notes/adr'
const SPIKE_BRANCH = 'spike/SPIKE-20-x'
const EPIC_BRANCH = 'epic/EPIC-1-x'

const closeCheck = (directory) => atelierRun(directory, 'close-check')

function accepted(directory, label) {
  const result = closeCheck(directory)
  assert.equal(result.status, 0, `${label}\n${result.output}`)
}

function refused(directory, label) {
  const result = closeCheck(directory)
  assert.notEqual(result.status, 0, `${label}\n${result.output}`)
  return result.output
}

// Asserts that `file` is named as code to remove, and on no line as a follow-up.
function namedAsCode(output, file) {
  const name = new RegExp(file.replaceAll('.', '\\.'))
  assertLine(output, [name, /retir/i], `${file} : code à retirer`)
  assert.ok(!output.split(/\r?\n/).some((line) => name.test(line) && /suite/i.test(line)), `${file} présenté comme une suite\n${output}`)
}

// Asserts that `file` is named as a follow-up to report, and on no line as code to remove.
function namedAsFollowUp(output, file) {
  const name = new RegExp(file.replaceAll('.', '\\.'))
  assertLine(output, [name, /suite/i], `${file} : à reporter en suite`)
  assert.ok(!output.split(/\r?\n/).some((line) => name.test(line) && /retir|jeter/i.test(line)), `${file} présenté comme du code à jeter\n${output}`)
}

// main with the ADR folder configured and `mainFiles`, then SPIKE-20 (signed, without TDD, report
// conforming) on its own branch `spike/SPIKE-20-x`, which it declares.
function spikeRepository({ defaultBranch = 'main', mainFiles = {} } = {}) {
  const directory = makeRepository(defaultBranch)
  writeFileSync(join(directory, '.claude', 'atelier.json'), JSON.stringify({ workItemsDir: 'docs/work-items', adrDir: ADR_DIR }))
  commitFiles(directory, { 'src/kept.mjs': 'export const kept = 1\n', ...mainFiles }, 'chore: project')
  git(directory, 'switch', '-q', '-c', SPIKE_BRANCH)
  writeWorkItem(directory, { id: 'SPIKE-20', tdd: 'no' })
  git(directory, 'add', '-A')
  commit(directory, 'docs(work-items): [SPIKE-20] spec')
  pointTo(directory, 'SPIKE-20')
  return directory
}

// Records the review of the whole work item `id` at HEAD, the code of the exploration still there.
function recordReview(directory, id = 'SPIKE-20') {
  setHeader(directory, id, { reviewed_commit: headOf(directory) })
}

describe('close of a SPIKE: only its documents are delivered', () => {
  it('refuse le code et les tests du diff net, package.json compris, en les nommant comme code à retirer [FIX-54 AC-1]', () => {
    const directory = spikeRepository()
    commitFiles(directory, {
      'src/explore.mjs': 'export const explore = 1\n',
      'src/kept.mjs': 'export const kept = 2\n',
      'test/explore.test.mjs': 'test\n',
      'package.json': '{}\n',
    }, 'chore: explore')
    const output = refused(directory, 'code de l’exploration')
    for (const file of ['src/explore.mjs', 'src/kept.mjs', 'test/explore.test.mjs', 'package.json']) {
      namedAsCode(output, file)
    }
  })

  it('accepte un SPIKE dont le code a été retiré par un commit et qui ajoute un ADR dans un sous-dossier du dossier des ADR configuré [FIX-54 AC-2]', () => {
    const directory = spikeRepository()
    commitFiles(directory, { 'src/explore.mjs': 'export const explore = 1\n', 'src/kept.mjs': 'export const kept = 2\n' }, 'chore: explore')
    commitFiles(directory, { [`${ADR_DIR}/proposed/0001-choix.md`]: '# ADR 0001\n', 'docs/work-items/SPIKE-20-x/decisions.md': '# Décisions\n' }, 'docs(work-items): [SPIKE-20] adr')
    recordReview(directory)
    refused(directory, 'précondition : code de l’exploration présent')
    commitFiles(directory, { 'src/explore.mjs': null, 'src/kept.mjs': 'export const kept = 1\n' }, 'chore: remove exploration code')
    accepted(directory, 'documents du chantier et ADR seulement')
  })

  it('refuse un fichier hors code hors du chantier et des ADR en le désignant comme une suite, pas comme du code à jeter [FIX-54 AC-3]', () => {
    const directory = spikeRepository({ mainFiles: { 'README.md': '# Projet\n' } })
    commitFiles(directory, {
      'README.md': '# Projet\n\nNote du SPIKE.\n',
      'CLAUDE.md': '# Consignes\n',
      '.claude/settings.json': '{}\n',
      'docs/guide.md': '# Guide\n',
      'docs/work-items/FEAT-9-x/report.md': '# Bilan d’un autre chantier\n',
    }, 'docs: notes')
    const output = refused(directory, 'fichiers hors code')
    for (const file of ['README.md', 'CLAUDE.md', '.claude/settings.json', 'docs/guide.md', 'docs/work-items/FEAT-9-x/report.md']) {
      namedAsFollowUp(output, file)
    }
  })

  it('ne signale pas les fichiers apportés par une fusion de la branche par défaut qui a avancé [FIX-54 AC-4]', () => {
    const directory = spikeRepository()
    commitFiles(directory, { 'src/explore.mjs': 'export const explore = 1\n' }, 'chore: explore')
    recordReview(directory)
    git(directory, 'switch', '-q', 'main')
    commitFiles(directory, { 'src/main-only.mjs': 'export const m = 1\n', 'src/kept.mjs': 'export const kept = 3\n' }, 'feat(m): [FEAT-9] code on main')
    git(directory, 'switch', '-q', SPIKE_BRANCH)
    git(directory, 'merge', '-q', '--no-edit', 'main')
    const output = refused(directory, 'code propre au SPIKE encore présent')
    namedAsCode(output, 'src/explore.mjs')
    assert.doesNotMatch(output, /main-only\.mjs|kept\.mjs/)
    commitFiles(directory, { 'src/explore.mjs': null }, 'chore: remove exploration code')
    accepted(directory, 'seuls les fichiers de la fusion restent dans le diff depuis la base d’origine')
  })

  it('compare un SPIKE enfant d’un EPIC à branche d’intégration à cette branche, sans signaler le code des frères [FIX-54 AC-5]', () => {
    const directory = makeRepository('main')
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' }, files: epicPlan })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [EPIC-1] spec')
    git(directory, 'switch', '-q', '-c', 'fix/FIX-4-x')
    commitFiles(directory, { 'src/sibling.mjs': 'export const sibling = 1\n' }, 'fix(sibling): [FIX-4] deliver')
    git(directory, 'switch', '-q', EPIC_BRANCH)
    git(directory, 'merge', '-q', '--no-ff', '--no-edit', 'fix/FIX-4-x')
    git(directory, 'switch', '-q', '-c', 'spike/SPIKE-3-x')
    writeWorkItem(directory, { id: 'SPIKE-3', tdd: 'no', relations: { rel_parent: 'EPIC-1' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [SPIKE-3] spec')
    pointTo(directory, 'SPIKE-3')
    commitFiles(directory, { 'src/own.mjs': 'export const own = 1\n' }, 'chore: explore')
    recordReview(directory, 'SPIKE-3')
    const output = refused(directory, 'code propre au SPIKE')
    namedAsCode(output, 'src/own.mjs')
    assert.doesNotMatch(output, /sibling\.mjs/)
    commitFiles(directory, { 'src/own.mjs': null }, 'chore: remove exploration code')
    accepted(directory, 'le code du frère vient de la branche d’intégration')
  })

  it('refuse avec un message sur la base quand elle est introuvable ou que la branche d’intégration a divergé [FIX-54 AC-6]', () => {
    const orphan = spikeRepository({ defaultBranch: 'trunk' })
    assert.match(refused(orphan, 'ni origin, ni main, ni master'), /base/i)

    const directory = makeRepository('main')
    git(directory, 'remote', 'add', 'origin', directory)
    git(directory, 'update-ref', 'refs/remotes/origin/main', 'main')
    git(directory, 'switch', '-q', '-c', EPIC_BRANCH)
    writeWorkItem(directory, { id: 'EPIC-1', relations: { integration_branch: 'yes' }, files: epicPlan })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [EPIC-1] spec')
    git(directory, 'switch', '-q', '-c', 'spike/SPIKE-3-x')
    writeWorkItem(directory, { id: 'SPIKE-3', tdd: 'no', relations: { rel_parent: 'EPIC-1' } })
    git(directory, 'add', '-A')
    commit(directory, 'docs(work-items): [SPIKE-3] spec')
    pointTo(directory, 'SPIKE-3')
    git(directory, 'switch', '-q', EPIC_BRANCH)
    commit(directory, 'docs(work-items): [EPIC-1] remote side')
    git(directory, 'update-ref', `refs/remotes/origin/${EPIC_BRANCH}`, 'HEAD')
    git(directory, 'reset', '-q', '--hard', 'HEAD~1')
    commit(directory, 'docs(work-items): [EPIC-1] local side')
    git(directory, 'switch', '-q', 'spike/SPIKE-3-x')
    const output = refused(directory, 'branche d’intégration divergée')
    assert.match(output, /epic\/EPIC-1-x/)
    assert.match(output, /diverg/i)
  })

  it('refuse la clôture sur une branche que déclare aussi un autre chantier, ouvert ou clos [FIX-54 AC-7]', () => {
    for (const status of ['signed', 'done']) {
      const directory = spikeRepository()
      writeWorkItem(directory, { id: 'FEAT-21', status })
      git(directory, 'add', '-A')
      commit(directory, 'docs(work-items): [FEAT-21] spec')
      assert.match(refused(directory, `autre chantier ${status}`), /propre branche/i, status)
    }
  })

  it('refuse la clôture d’un SPIKE hors de la branche que déclare son branch: [FIX-54 AC-13]', () => {
    const onMain = makeWorkItemsRepository({ main: [{ id: 'SPIKE-20', relations: { branch: SPIKE_BRANCH } }] })
    pointTo(onMain, 'SPIKE-20')
    assert.match(refused(onMain, 'sur la branche par défaut'), /propre branche/i)

    const elsewhere = spikeRepository()
    git(elsewhere, 'switch', '-q', '-c', 'spike/autre')
    pointTo(elsewhere, 'SPIKE-20')
    assert.match(refused(elsewhere, 'sur une autre branche'), /propre branche/i)
  })

  it('ne s’applique pas à un FEAT ni à un FIX revus dont le diff contient du code et des fichiers hors code [FIX-54 AC-10]', () => {
    for (const id of ['FEAT-20', 'FIX-20']) {
      const branch = `${id.split('-')[0].toLowerCase()}/${id}-x`
      const directory = makeWorkItemsRepository({ branches: { [branch]: [{ id, tdd: 'no' }] }, checkout: branch })
      commitFiles(directory, { 'src/a.mjs': 'export const a = 1\n', 'README.md': '# Projet\n', 'package.json': '{}\n' }, `feat(a): [${id}] a`)
      setHeader(directory, id, { reviewed_commit: headOf(directory) })
      accepted(directory, id)
    }
  })
})

// Stop hook of the session, run as Claude Code runs it.
function hookGate(directory) {
  const result = spawnSync(process.execPath, [atelierBin, 'hook-gate'], {
    cwd: directory,
    encoding: 'utf8',
    input: JSON.stringify({ cwd: directory }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: directory },
  })
  return { status: result.status, output: `${result.stdout ?? ''}${result.stderr ?? ''}` }
}

const PLAN_PATH = 'docs/work-items/SPIKE-20-x/plan.md'
const KEPT_TEST = 'kept test\n'

// SPIKE-20 in TDD at the review of the whole work item, on its own branch: the project holds
// `src/kept.mjs` and `test/kept.test.mjs`; the frozen tests add `test/explore.test.mjs` and change
// the kept test, the code adds `src/explore.mjs` and changes `src/kept.mjs`; the review is recorded there.
function reviewedTddSpike() {
  const directory = spikeRepository({ mainFiles: { 'test/kept.test.mjs': KEPT_TEST } })
  commitFiles(directory, { 'test/explore.test.mjs': 'explore test\n', 'test/kept.test.mjs': `${KEPT_TEST}spike line\n` }, 'test(explore): [SPIKE-20] add failing tests')
  const testsCommit = git(directory, 'rev-parse', '--short', 'HEAD').trim()
  commitFiles(directory, { 'src/explore.mjs': 'export const explore = 1\n', 'src/kept.mjs': 'export const kept = 2\n', [PLAN_PATH]: threeSlices }, 'feat(explore): [SPIKE-20] explore')
  setHeader(directory, 'SPIKE-20', { tdd: 'yes', slice: 'work-item', last_slice: '3', tests_commit: testsCommit, reviewed_commit: headOf(directory) })
  return directory
}

// After the review, everything the exploration changed brought back to the base (added files removed).
const backToBase = { 'src/explore.mjs': null, 'src/kept.mjs': 'export const kept = 1\n', 'test/explore.test.mjs': null, 'test/kept.test.mjs': KEPT_TEST }

describe('close of a SPIKE: code removed after the review', () => {
  it('un SPIKE en TDD refusé pour du code à retirer renvoie vers /atelier:close, pas vers /atelier:review (OD5) [FIX-54 AC-1]', () => {
    const output = refused(reviewedTddSpike(), 'code de l’exploration revu, pas encore retiré')
    namedAsCode(output, 'src/explore.mjs')
    assert.match(output, /\/atelier:close/)
    assert.doesNotMatch(output, /\/atelier:review/)
  })

  it('ne périme pas la revue, ne signale aucun test figé et ne bloque pas le hook quand le code et les tests sont ramenés à la base [FIX-54 AC-8]', () => {
    const directory = reviewedTddSpike()
    commitFiles(directory, backToBase, 'chore(explore): [SPIKE-20] remove exploration code')
    accepted(directory, 'retrait après la revue')
    const changed = atelierRun(directory, 'tests-changed')
    assert.equal(changed.status, 0, changed.output)
    const hook = hookGate(directory)
    assert.equal(hook.status, 0, hook.output)
    assert.doesNotMatch(hook.output, /kept\.test\.mjs|explore\.test\.mjs/)
  })

  it('périme la revue et signale le test figé modifiés autrement qu’en les ramenant à la base [FIX-54 AC-9]', () => {
    const directory = reviewedTddSpike()
    commitFiles(directory, { ...backToBase, 'src/kept.mjs': 'export const kept = 3\n', 'test/kept.test.mjs': `${KEPT_TEST}other line\n` }, 'chore(explore): [SPIKE-20] change after review')
    const output = refused(directory, 'code et test changés après la revue')
    assertLine(output, [/obsol/i, /src\/kept\.mjs/], 'revue périmée par src/kept.mjs')
    const stale = output.split(/\r?\n/).filter((line) => /obsol/i.test(line))
    assert.ok(stale.every((line) => !/explore\.mjs/.test(line)), `fichier ramené à la base compté dans la péremption\n${output}`)
    const changed = atelierRun(directory, 'tests-changed')
    assert.notEqual(changed.status, 0, changed.output)
    assert.match(changed.output, /test\/kept\.test\.mjs/)
    assert.doesNotMatch(changed.output, /explore\.test\.mjs/)
  })

  it('périme la revue d’un FEAT dont le code est ramené à la base après la revue [FIX-54 AC-10]', () => {
    const branch = 'feat/FEAT-20-x'
    const directory = makeWorkItemsRepository({ branches: { [branch]: [{ id: 'FEAT-20', tdd: 'no' }] }, checkout: branch })
    commitFiles(directory, { 'src/a.mjs': 'export const a = 1\n' }, 'feat(a): [FEAT-20] a')
    setHeader(directory, 'FEAT-20', { reviewed_commit: headOf(directory) })
    commitFiles(directory, { 'src/a.mjs': null }, 'chore(a): [FEAT-20] remove a')
    assertLine(refused(directory, 'code retiré après la revue'), [/obsol/i, /src\/a\.mjs/])
  })

  it('refuse un SPIKE sans commit propre, sur la branche par défaut qu’il déclare ou sur sa branche encore vide (OD1) [FIX-54 AC-13]', () => {
    const onMain = makeWorkItemsRepository({ main: [{ id: 'SPIKE-20', relations: { branch: 'main' } }] })
    pointTo(onMain, 'SPIKE-20')
    assert.match(refused(onMain, 'branch: main, sur main'), /propre branche/i)

    const empty = makeWorkItemsRepository({ main: [{ id: 'SPIKE-20', relations: { branch: SPIKE_BRANCH } }] })
    git(empty, 'switch', '-q', '-c', SPIKE_BRANCH)
    pointTo(empty, 'SPIKE-20')
    assert.match(refused(empty, 'branche du SPIKE sans commit'), /propre branche/i)
  })
})

describe('close of a SPIKE without TDD: its review', () => {
  it('refuse sans revue enregistrée, même sans code restant, puis accepte une fois la revue faite et le code retiré [FEAT-147 AC-3]', () => {
    const directory = spikeRepository()
    commitFiles(directory, { [PLAN_PATH]: planOf([1], { tdd: 'no' }), 'src/explore.mjs': 'export const explore = 1\n' }, 'feat(explore): [SPIKE-20] explore')
    const removal = { 'src/explore.mjs': null }
    const reviewed = headOf(directory)
    commitFiles(directory, removal, 'chore(explore): [SPIKE-20] remove exploration code')
    const output = refused(directory, 'aucune revue')
    assertLine(output, [/aucune revue enregistrée/i], 'revue exigée')
    assert.match(output, /\/atelier:review/)

    git(directory, 'reset', '-q', '--hard', reviewed)
    writeReview(directory, 'SPIKE-20', ['chantier'])
    atelierOk(directory, 'set-reviewed')
    commitSpec(directory)
    commitFiles(directory, removal, 'chore(explore): [SPIKE-20] remove exploration code')
    accepted(directory, 'revue faite avant le retrait du code')
  })

  it('refuse tant qu’une tranche est en cours ou que la revue du chantier n’est pas enregistrée [FEAT-147 AC-3]', () => {
    const directory = spikeRepository()
    commitFiles(directory, { [PLAN_PATH]: planOf([1, 2], { tdd: 'no' }) }, 'docs(work-items): [SPIKE-20] plan')
    assert.match(refused(directory, 'tranche 1 en cours'), /tranche 1\/2/i)
    setHeader(directory, 'SPIKE-20', { slice: 'work-item', last_slice: '2', slice_tdd: '' })
    assert.match(refused(directory, 'revue du chantier à faire'), /revue du chantier non enregistrée/i)
  })
})

describe('frozen tests of a SPIKE before the review of the work item', () => {
  it('signale un test figé supprimé ou une modification figée annulée tant que la revue du chantier n’est pas enregistrée (OB1) [FIX-54 AC-9]', () => {
    for (const header of [{ slice: '1' }, { slice: 'work-item', last_slice: '3' }]) {
      const directory = spikeRepository({ mainFiles: { 'test/kept.test.mjs': KEPT_TEST } })
      commitFiles(directory, { 'test/explore.test.mjs': 'explore test\n', 'test/kept.test.mjs': `${KEPT_TEST}spike line\n` }, 'test(explore): [SPIKE-20] add failing tests')
      const testsCommit = git(directory, 'rev-parse', '--short', 'HEAD').trim()
      commitFiles(directory, { [PLAN_PATH]: threeSlices }, 'docs(work-items): [SPIKE-20] plan')
      setHeader(directory, 'SPIKE-20', { tdd: 'yes', tests_commit: testsCommit, ...header })
      commitFiles(directory, { 'src/explore.mjs': 'export const explore = 1\n', 'test/explore.test.mjs': null, 'test/kept.test.mjs': KEPT_TEST }, 'feat(explore): [SPIKE-20] explore')
      const changed = atelierRun(directory, 'tests-changed')
      assert.notEqual(changed.status, 0, `slice ${header.slice}\n${changed.output}`)
      assert.match(changed.output, /test\/explore\.test\.mjs/)
      assert.match(changed.output, /test\/kept\.test\.mjs/)
      const hook = hookGate(directory)
      assert.notEqual(hook.status, 0, `slice ${header.slice}\n${hook.output}`)
      assert.match(hook.output, /explore\.test\.mjs/)
    }
  })
})

describe('close of a SPIKE with a single slice: code removed after the review', () => {
  it('ne périme pas la revue et ne signale aucun test figé quand le code et un test figé sont ramenés à la base, sans tranches au plan (RD14) [FIX-54 AC-8]', () => {
    const directory = spikeRepository({ mainFiles: { 'test/kept.test.mjs': KEPT_TEST } })
    commitFiles(directory, { 'test/explore.test.mjs': 'explore test\n', 'test/kept.test.mjs': `${KEPT_TEST}spike line\n` }, 'test(explore): [SPIKE-20] add failing tests')
    const testsCommit = git(directory, 'rev-parse', '--short', 'HEAD').trim()
    commitFiles(directory, { 'src/explore.mjs': 'export const explore = 1\n', 'src/kept.mjs': 'export const kept = 2\n' }, 'feat(explore): [SPIKE-20] explore')
    setHeader(directory, 'SPIKE-20', { tdd: 'yes', slice: '1', tests_commit: testsCommit, reviewed_commit: headOf(directory) })
    commitFiles(directory, backToBase, 'chore(explore): [SPIKE-20] remove exploration code')
    accepted(directory, 'retrait après la revue, tranche unique')
    const changed = atelierRun(directory, 'tests-changed')
    assert.equal(changed.status, 0, changed.output)
  })
})

// ---------- FEAT-52 (RD28): close of a SPIKE in a companion ----------

// A client repository with decoys on the branch `spike/explore`, without any commit of its own, and
// its registered companion (`adrDir`: docs/adr) holding SPIKE-20, signed, without TDD,
// with a conforming report, active on that branch.
function spikeInCompanion() {
  const configDir = configDirectory()
  const companion = companionRepository([], { adrDir: 'docs/adr' })
  writeWorkItem(companion, { id: 'SPIKE-20', tdd: 'no' })
  git(companion, 'add', '-A')
  commit(companion, 'docs(work-items): [SPIKE-20] spec')
  const project = clientWithDecoys()
  writeRegistry(configDir, { 'github.com/client/app': companion })
  git(project, 'switch', '-q', '-c', 'spike/explore')
  pointTo(project, 'SPIKE-20')
  return { configDir, companion, project }
}

describe('close of a SPIKE in a companion', () => {
  it('signale un fichier du projet sous docs/adr/ comme tout autre fichier de son diff net [FEAT-52 AC-26]', () => {
    const { configDir, project } = spikeInCompanion()
    commitFiles(project, { 'docs/adr/0001-choix.md': '# ADR du client\n', 'docs/guide.md': '# Guide\n' }, 'docs: notes')
    const run = inClient(project, configDir, 'close-check')
    assert.notEqual(run.status, 0, run.output)
    namedAsCode(run.output, 'docs/guide.md')
    namedAsCode(run.output, 'docs/adr/0001-choix.md')
  })

  it('accepte un SPIKE sans aucun commit dans le projet [FEAT-52 AC-26]', () => {
    const { configDir, companion, project } = spikeInCompanion()
    setHeader(companion, 'SPIKE-20', { reviewed_commit: headOf(project), reviewed_companion_commit: headOf(companion) })
    const run = inClient(project, configDir, 'close-check')
    assert.equal(run.status, 0, run.output)
  })
})
