import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { locateFile } from '../lib/companion.mjs'
import { atelierBin, commit, commitFiles, git, headOf, planOf, pointTo, workItemDirectoryOf, writeWorkItem } from './helpers.mjs'
import { atelierWithEnv, clientWithCompanionInside, GIT_ENV, hookIn, inClient, statusOf } from './helpers-companion.mjs'

// What counts as code with a companion inside the project's tree (FEAT-111): its files belong to the atelier
// root, never to the code, and the commands that tell the companion mode treat it as a companion next to the
// project. `notes/companion` is not hidden by the `.atelier/**` of the paths that are not code.

const PLACES = ['.atelier/companion', 'notes/companion']

// Writes the work item `item` in the companion and commits it there.
function seed(companion, item) {
  writeWorkItem(companion, item)
  git(companion, 'add', '-A')
  commit(companion, `docs(work-items): [${item.id}] seed`)
}

// The project on the branch `feature/login` with one commit of code, active on FEAT-1 of its companion.
function onBranch(place, config = {}) {
  const setup = clientWithCompanionInside({ relativePath: place, config })
  git(setup.project, 'switch', '-q', '-c', 'feature/login')
  commitFiles(setup.project, { 'src/one.js': 'export const one = 1\n' }, 'feat: one')
  pointTo(setup.project, 'FEAT-1')
  return setup
}

// Changes the decisions of FEAT-1 in the companion and commits them there.
function commitInCompanion(companion, text = '- 2026-12-11 : décision\n') {
  appendFileSync(join(workItemDirectoryOf(companion, 'FEAT-1'), 'decisions.md'), text)
  git(companion, 'add', '-A')
  commit(companion, 'docs(work-items): [FEAT-1] decisions')
}

describe('locating a file with a companion inside the project', () => {
  it('situe un fichier du compagnon dans la racine atelier, le reste de l’arbre dans le code [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const roots = { codeRoot: '/w/app', atelierRoot: `/w/app/${place}` }
      assert.deepEqual(locateFile(roots, `/w/app/${place}/docs/work-items/FEAT-1-x/plan.md`), { root: 'atelier', relativePath: 'docs/work-items/FEAT-1-x/plan.md' }, place)
      assert.deepEqual(locateFile(roots, `/w/app/${place}/.claude/atelier.json`), { root: 'atelier', relativePath: '.claude/atelier.json' }, place)
      assert.deepEqual(locateFile(roots, `/w/app/${place}-old/x.md`), { root: 'code', relativePath: `${place}-old/x.md` }, place)
      assert.deepEqual(locateFile(roots, '/w/app/src/a.js'), { root: 'code', relativePath: 'src/a.js' }, place)
    }
    const roots = { codeRoot: '/w/app', atelierRoot: '/w/app/.atelier/companion' }
    assert.deepEqual(locateFile(roots, '/w/app/.atelier/bypass.json'), { root: 'code', relativePath: '.atelier/bypass.json' })
    assert.deepEqual(locateFile(roots, '/W/App/.Atelier/Companion/notes.md', true), { root: 'atelier', relativePath: 'notes.md' })
  })
})

describe('the files of a companion inside the project are not code', () => {
  it('le hook d’arrêt ne signale pas un fichier du compagnon modifié puis commité, mais signale le code [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const { configDir, companion, project } = clientWithCompanionInside({ relativePath: place })
      commitInCompanion(companion)
      writeFileSync(join(workItemDirectoryOf(companion, 'FEAT-1'), 'plan.md'), '# Plan\n')
      const quiet = hookIn(project, configDir, 'hook-gate')
      assert.equal(quiet.status, 0, `${place} : ${quiet.stderr}`)
      assert.equal(quiet.stdout.trim(), '', place)
      writeFileSync(join(project, 'app.js'), 'x\n')
      const code = hookIn(project, configDir, 'hook-gate')
      assert.equal(code.status, 2, `${place} : ${code.stdout}`)
      assert.match(code.stderr, /app\.js/, place)
      assert.ok(!code.stderr.includes('companion'), `${place} : ${code.stderr}`)
    }
  })

  it('set-reviewed juge vide une tranche qui n’a livré que des fichiers du compagnon [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const { configDir, companion, project } = onBranch(place)
      const relations = { slice: '2', slice_base: headOf(project), slice_tdd: 'no', branch: 'feature/login' }
      seed(companion, { id: 'FEAT-1', tdd: 'no', relations, files: { 'plan.md': planOf([1, 2]) } })
      commitInCompanion(companion)
      const empty = inClient(project, configDir, 'set-reviewed')
      assert.equal(empty.status, 2, `${place} : ${empty.output}`)
      assert.match(empty.output, /tranche vide/i, place)
      commitFiles(project, { 'src/two.js': 'export const two = 2\n' }, 'feat: two')
      const delivered = inClient(project, configDir, 'set-reviewed')
      assert.equal(delivered.status, 0, `${place} : ${delivered.output}`)
    }
  })

  it('une revue reste à jour après un commit du compagnon, et close-check ne la dit pas obsolète [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const { configDir, companion, project } = onBranch(place)
      seed(companion, { id: 'FEAT-1', tdd: 'no', relations: { branch: 'feature/login' } })
      const reviewed = inClient(project, configDir, 'set-reviewed')
      assert.equal(reviewed.status, 0, `${place} : ${reviewed.output}`)
      git(companion, 'add', '-A')
      commit(companion, 'docs(work-items): [FEAT-1] review')
      commitInCompanion(companion)
      assert.equal(statusOf(project, configDir).workItem.reviewState, 'current', place)
      const close = inClient(project, configDir, 'close-check')
      assert.doesNotMatch(close.output, /Revue obsolète|companion/, place)
    }
  })

  it('les contrôles verts ne se relancent pas après un commit du compagnon, mais après un changement de code [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const { configDir, companion, project } = clientWithCompanionInside({ relativePath: place, config: { checks: [{ name: 'vert', command: 'node -e ""' }] } })
      const first = inClient(project, configDir, 'checks')
      assert.equal(first.status, 0, `${place} : ${first.output}`)
      assert.doesNotMatch(first.output, /déjà verts/, place)
      commitInCompanion(companion)
      writeFileSync(join(workItemDirectoryOf(companion, 'FEAT-1'), 'plan.md'), '# Plan\n')
      const reused = inClient(project, configDir, 'checks')
      assert.match(reused.output, /déjà verts/, place)
      commitFiles(project, { 'src/app.js': 'x\n' }, 'feat: app')
      const rerun = inClient(project, configDir, 'checks')
      assert.doesNotMatch(rerun.output, /déjà verts/, place)
    }
  })
})

describe('the companion mode with a companion inside the project', () => {
  it('check-commits ne juge que les commits du projet depuis la base, jamais ceux du compagnon [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const { configDir, companion, project } = onBranch(place, { commitFormat: '<ID>: <description>' })
      commitFiles(project, { 'src/b.js': 'b\n' }, 'wip')
      commitFiles(project, { 'src/a.js': 'a\n' }, 'FEAT-1: add a')
      commitInCompanion(companion)
      const run = inClient(project, configDir, 'check-commits')
      assert.equal(run.status, 2, `${place} : ${run.output}`)
      assert.match(run.stderr, /wip/, place)
      assert.match(run.stderr, /feat: one/, place)
      assert.doesNotMatch(run.stderr, /add a|decisions|FEAT-9|chore: init/, place)
    }
  })

  it('close-follow-up donne le chemin complet du bilan, que commit-docs commite dans le compagnon [FEAT-111 AC-6]', () => {
    for (const place of PLACES) {
      const { configDir, companion, project } = clientWithCompanionInside({ relativePath: place, config: { branchFormat: null } })
      seed(companion, {
        id: 'FEAT-1', status: 'done', relations: { done_at: '2026-11-01' },
        files: { 'report.md': '# Bilan : FEAT-1\n\n## 7. Suites\n- F1 : vérifier la connexion lente.\n' },
      })
      const env = { ...process.env, CLAUDE_PROJECT_DIR: project, CLAUDE_CONFIG_DIR: configDir, ...GIT_ENV }
      const closed = spawnSync(process.execPath, [atelierBin, 'close-follow-up', 'FEAT-1/F1', 'done'], {
        cwd: project, encoding: 'utf8', env, input: 'vérifié à la main',
      })
      assert.equal(closed.status, 0, `${place} : ${closed.stdout}${closed.stderr}`)
      const report = join(workItemDirectoryOf(companion, 'FEAT-1'), 'report.md')
      assert.ok(closed.stdout.split('\n').includes(report.replaceAll('\\', '/')), `${place} : ${closed.stdout}`)
      assert.match(readFileSync(report, 'utf8'), /vérifié à la main/, place)
      const committed = atelierWithEnv(project, { CLAUDE_CONFIG_DIR: configDir, ...GIT_ENV }, 'commit-docs', 'FEAT-1', 'close FEAT-1/F1', report)
      assert.equal(committed.status, 0, `${place} : ${committed.output}`)
      assert.match(git(companion, 'log', '-1', '--format=%s'), /close FEAT-1\/F1/, place)
      assert.equal(git(project, 'status', '--porcelain').trim(), '', place)
    }
  })
})
